// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-28 07:55 PM Johnny Chu - Chu Hoàng Anh] L2-GIAM-TAY — chọn đích danh nhân viên được giảm tay, tặng quà ngoài chương trình, HTTP thật trên PostgreSQL (vai kiot_app, RLS bật).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { khung, pgq } from './quy-khung.js';

const A = 1_740_000 + (Date.now() % 9000) * 2, B = A + 1;
const CHU = `${A}01`, LAN = `${A}02`, MINH = `${A}03`, NGHI = `${A}04`, KHAC = `${B}01`;
const PATH = '/kiot/cai-dat/nguoi-giam-tay', Q = 'GT01';
let k: Awaited<ReturnType<typeof khung>>, item = '', n = 0;
const list = (q = '', ai = CHU) => k.ok(k.goi(ai, 'GET', `${PATH}?q=${encodeURIComponent(q)}`));
const set = (user_id: string, allow: boolean, ai = CHU) => k.goi(ai, 'PUT', PATH, { user_id, allow });
const me = async (ai: string) => (await k.ok(k.goi(ai, 'GET', '/kiot/cai-dat/ban-hang'))).manual_promo_me as boolean;
const ban = async (ai: string, line: Record<string, unknown>, tien: string) => {
  const r = await k.goi(ai, 'POST', '/kiot/ban-hang', { quay: Q, lines: [{ line_key: '1', item_id: item, qty: '1' }, { line_key: '2', item_id: item, qty: '1', ...line }], payments: [{ method: 'TM', amount: tien }] });
  return [r.statusCode, r.json().error?.details?.code ?? ''];
};
const giam = (ai: string, them: object = {}) => ban(ai, { discount_gross: '10000', manual_reason: `khách quen ${++n}`, ...them }, '190000');
const qua = (ai: string) => ban(ai, { is_gift: true, manual_reason: 'tặng khách' }, '100000');

beforeAll(async () => {
  const sua = ['kiot:cau-hinh-sua'];
  k = await khung('kiotgt', { [CHU]: { tenant: A, role: 'kiot_quan_ly', them: sua }, [LAN]: { tenant: A, role: 'kiot_thu_ngan' }, [MINH]: { tenant: A, role: 'kiot_thu_ngan' }, [KHAC]: { tenant: B, role: 'kiot_quan_ly', them: sua } });
  for (const [id, tenant, ten, bat] of [[CHU, A, 'Chủ Quán', true], [LAN, A, 'Lan', true], [MINH, A, 'Minh', true], [NGHI, A, 'Người Đã Nghỉ', false], [KHAC, B, 'Lan Nơi Khác', true]] as const) {
    await pgq(`INSERT INTO users (id, tenant_id, email, full_name, password_hash, role, is_active) VALUES ($1, $2, $3, $4, 'x', 'kiot_thu_ngan', $5)`, [id, tenant, `u${id}@vi-du.test`, ten, bat]);
  }
  await k.quay(A, Q, 'KGT', 'CNGT'); await k.quay(B, Q, 'KGT', 'CNGT');
  item = await k.hang(CHU, `GT${k.RUN}`, 'KGT', '100');
});
afterAll(() => k?.dong());

describe('L2-GIAM-TAY chọn nhân viên được giảm tay', () => {
  it('chưa chọn ai: thu ngân bị chặn cả giảm tay lẫn quà tay; người có quyền theo vai trò thì được', async () => {
    expect(await list()).toMatchObject({ allowed: 0, total: 4 });
    expect([await me(LAN), await me(CHU)]).toEqual([false, true]);
    expect([await giam(LAN), await qua(LAN), await giam(CHU)]).toEqual([[403, 'MANUAL_DENIED'], [403, 'MANUAL_DENIED'], [201, '']]);
  });
  it('chọn một người: chỉ người đó được, vẫn phải có lý do; bỏ chọn thì đơn kế tiếp bị chặn ngay', async () => {
    expect((await k.ok(set(LAN, true))).allowed).toBe(1);
    expect((await k.ok(set(LAN, true))).allowed).toBe(1); // chọn lại không thêm
    const d = await list();
    expect(d.users[0]).toMatchObject({ id: LAN, allowed: true, active: true }); // người đang chọn đứng đầu
    expect([typeof d.users[0].granted_at, d.users[0].granted_by !== '']).toEqual(['string', true]);
    expect([await me(LAN), await me(MINH)]).toEqual([true, false]);
    expect([await giam(LAN), await qua(LAN), await giam(MINH)]).toEqual([[201, ''], [201, ''], [403, 'MANUAL_DENIED']]);
    expect(await giam(LAN, { manual_reason: ' ' })).toEqual([400, 'MANUAL_REASON_REQUIRED']);
    expect((await k.ok(set(LAN, false))).allowed).toBe(0);
    expect(await giam(LAN)).toEqual([403, 'MANUAL_DENIED']);
  });
  it('mức giảm trong khoảng cho phép: tới đúng tiền dòng thì nhận, quá tiền dòng thì từ chối', async () => {
    await k.ok(set(LAN, true));
    expect(await ban(LAN, { discount_gross: '100000', manual_reason: 'hỏng bao bì' }, '100000')).toEqual([201, '']);
    expect((await ban(LAN, { discount_gross: '100001', manual_reason: 'gõ nhầm' }, '99999'))[0]).toBe(400);
    await k.ok(set(LAN, false));
  });
  it('công tắc mở cho mọi nhân viên vẫn chạy như cũ', async () => {
    const doi = (on: boolean) => k.ok(k.goi(CHU, 'PUT', '/kiot/cai-dat/ban-hang', { manual_promo_all: on, reason: 'thử công tắc' }));
    await doi(true);
    try { expect([await me(MINH), await giam(MINH)]).toEqual([true, [201, '']]); } finally { await doi(false); }
    expect(await giam(MINH)).toEqual([403, 'MANUAL_DENIED']);
  });
  it('thu ngân không tự chọn mình; người đã khoá, người cửa hàng khác không chọn được; danh sách tách theo cửa hàng', async () => {
    expect((await set(LAN, true, LAN)).statusCode).toBe(403);
    expect((await k.goi(LAN, 'GET', PATH)).statusCode).toBe(403);
    expect([(await set(NGHI, true)).json().error.details.code, (await set(KHAC, true)).statusCode]).toEqual(['USER_INACTIVE', 404]);
    await k.ok(set(MINH, true));
    expect([(await list('', KHAC)).allowed, (await list('minh')).users.map((u: { id: string }) => u.id)]).toEqual([0, [MINH]]);
    await k.ok(set(MINH, false));
  });
});
