// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-28 08:12 PM Johnny Chu - Chu Hoàng Anh] L2-KIEU-BAY — hỏi một lần kiểu bày màn bán, API thật trên PostgreSQL thử.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { khung, pgq } from './quy-khung.js';

const A = 1_470_000 + (Date.now() % 9000), B = A + 10_000, C = A + 20_000;
type Row = Record<string, any>;
let k: Awaited<ReturnType<typeof khung>>;
const P = '/kiot/cai-dat/kieu-bay';
const shop = async (ten: string) => { const r = await k.ok(k.goi(ten, 'GET', '/kiot/cai-dat/cua-hang')); return [r.layout_ask, r.touch_on_pc]; };
const hoi = (ten: string, ask: boolean) => k.goi(ten, 'PUT', P, { ask, reason: 'thử hỏi kiểu bày' }), chon = (ten: string, choice: string) => k.goi(ten, 'POST', P, { choice });
const ma = (r: { statusCode: number; json: () => Row }) => [r.statusCode, r.json().error?.details?.code ?? r.json().error?.code ?? ''];
const dong = (t: number) => pgq('SELECT choice, chosen_by, chosen_by_name FROM kiot_kieu_bay WHERE tenant_id = $1', [t]);

beforeAll(async () => {
  const them = ['kiot:cau-hinh-xem', 'kiot:cau-hinh-sua'], vai = { role: 'kiot_thu_ngan' as const };
  k = await khung('kiotkb', { chu: { tenant: A, role: 'kiot_quan_ly', them }, tn: { tenant: A, ...vai }, tn2: { tenant: A, ...vai }, xem: { tenant: A, ...vai, bo: ['kiot:ban-hang-lap'] }, chuB: { tenant: B, role: 'kiot_quan_ly', them }, tnB: { tenant: B, ...vai }, chuC: { tenant: C, role: 'kiot_quan_ly', them }, tnC: { tenant: C, ...vai } });
});
afterAll(() => k?.dong());

describe('L2-KIEU-BAY', () => {
  it('mặc định không hỏi và bày bảng; chưa bật hỏi thì không nhận câu trả lời; thu ngân không bật được', async () => {
    expect([await shop('tn'), await shop('chu')]).toEqual([[false, false], [false, false]]);
    expect(await k.ok(k.goi('chu', 'GET', P))).toEqual({ ask: false, touch_on_pc: false, choice: null, by_name: '', at: null });
    expect(ma(await chon('tn', 'simple'))).toEqual([409, 'LAYOUT_ASK_OFF']);
    expect((await hoi('tn', true)).statusCode).toBe(403);
    expect([await dong(A), await shop('tn')]).toEqual([[], [false, false]]);
  });

  it('bật hỏi: người bán được thì được hỏi, người chỉ xem thì không; hai máy trả lời cùng lúc chỉ nhận một, ghi ai chọn, cả cửa hàng đổi theo; không hỏi lại', async () => {
    await k.ok(hoi('chu', true));
    expect([await shop('tn'), await shop('xem'), await shop('tnB')]).toEqual([[true, false], [false, false], [false, false]]);
    expect((await chon('xem', 'simple')).statusCode).toBe(403);
    expect((await chon('tn', 'khac')).statusCode).toBe(400);
    const r = await Promise.all([chon('tn', 'simple'), chon('tn2', 'simple')]), sau = r.map(ma).sort((a, b) => a[0] - b[0]);
    expect([sau[0]![0]! < 300, sau[1]]).toEqual([true, [409, 'LAYOUT_ANSWERED']]);
    const ai = r[0]!.statusCode < 300 ? 'tn' : 'tn2';
    expect(await dong(A)).toEqual([{ choice: 'simple', chosen_by: expect.stringContaining(ai), chosen_by_name: ai }]);
    expect(await k.ok(k.goi('chu', 'GET', P))).toEqual({ ask: true, touch_on_pc: true, choice: 'simple', by_name: ai, at: expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:]+Z$/) });
    expect([await shop('tn'), await shop('tnB')]).toEqual([[false, true], [false, false]]);
    expect([ma(await chon('chu', 'detail')), await shop('chu')]).toEqual([[409, 'LAYOUT_ANSWERED'], [false, true]]);
  });

  it('chọn Nhiều thông tin thì giữ bảng; đổi kiểu về sau không làm mất câu trả lời đầu và không hỏi lại', async () => {
    await k.ok(hoi('chuB', true));
    expect(await k.ok(chon('tnB', 'detail'))).toMatchObject({ choice: 'detail', touch_on_pc: false });
    expect(await shop('tnB')).toEqual([false, false]);
    await doi(B, 'on');
    expect(await k.ok(k.goi('chuB', 'GET', P))).toMatchObject({ choice: 'detail', touch_on_pc: true });
    await doi(B, 'off');
    expect(await shop('tnB')).toEqual([false, false]);
  });

  it('cửa hàng đã tự bật màn có hình thì thôi không hỏi, sổ vẫn ghi là chưa trả lời; tắt câu hỏi thì hết hỏi', async () => {
    await k.ok(hoi('chuC', true)); expect(await shop('tnC')).toEqual([true, false]);
    await doi(C, 'on');
    expect([await shop('tnC'), (await k.ok(k.goi('chuC', 'GET', P))).choice]).toEqual([[false, true], null]);
    await doi(C, 'off'); expect(await shop('tnC')).toEqual([true, false]);
    await k.ok(hoi('chuC', false)); expect(await shop('tnC')).toEqual([false, false]);
    expect(await dong(C)).toEqual([]);
  });
});

/** Công tắc màn có hình ở Thiết lập ghi thẳng khoá này, qua đường cài đặt chung của lõi. */
async function doi(tenant: number, value: 'on' | 'off') {
  const { setSetting } = await import('@bizcity/platform/core/settings'), { db } = await import('@bizcity/platform/db/client'), { withRequestContext } = await import('@bizcity/platform/core/request-context');
  await withRequestContext({ requestId: 'kb', correlationId: 'kb', tenantId: String(tenant) }, () => db.transaction().execute((tx) => setSetting(tx as never, { tenantId: String(tenant), actor: 'user:chu', can: () => true }, 'bizcity.kiot.touch_on_pc', { value, reason: 'đổi ở Thiết lập' })));
}
