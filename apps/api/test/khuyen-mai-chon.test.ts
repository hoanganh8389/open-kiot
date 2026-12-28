// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-28 07:09 PM Johnny Chu - Chu Hoàng Anh] L1-CHON-QUA — khách chọn 2 trong 3 quà; báo giá và chốt đơn. API thật trên PostgreSQL thử.
import { afterAll, beforeAll, expect, it } from 'vitest';
import { khung, pgq } from './quy-khung.js';

const A = 959000 + (Date.now() % 900);
let k: Awaited<ReturnType<typeof khung>>;
let Q = '', KHO = '', AO = '', BUT = '', QUA = '';
type Row = Record<string, any>;
const luu = (body: object) => k.goi('ql', 'POST', '/kiot/khuyen-mai', { active: true, allow_stack: false, ...body });
const ct = (code: string, kind: string, rules: object[]): Promise<Row> => k.ok(luu({ code, name: `CT ${code}`, kind, rules }));
const tat = (id: string) => k.ok(k.goi('ql', 'POST', `/kiot/khuyen-mai/${id}/luu-tru`, {}));
const dong = (item: string) => ({ line_key: '1', item_id: item, qty: '1' });
const gia = (lines: object[], promo: object = {}): Promise<Row> => k.ok(k.goi('tn', 'POST', '/kiot/ban-hang/bao-gia', { quay: Q, lines, promo }));
const ban = (lines: object[], tong: string, promo: object) => k.goi('tn', 'POST', '/kiot/ban-hang', { quay: Q, lines, payments: [{ method: 'TM', amount: tong }], promo });
const ton = async (item: string) => String((await pgq('SELECT qty_base::float8 AS q FROM kiot_stock_balance WHERE tenant_id = $1 AND item_id = $2 AND kho = $3', [A, item, KHO]))[0]!.q);

beforeAll(async () => {
  k = await khung('kiotkmc', { ql: { tenant: A, role: 'kiot_quan_ly', them: ['kiot:cau-hinh-sua'] }, tn: { tenant: A, role: 'kiot_thu_ngan' } });
  Q = `KC${k.RUN}`; KHO = `KH${k.RUN}`;
  await k.quay(A, Q, KHO, 'CN1');
  [AO, BUT, QUA] = [await k.hang('ql', `AOC${k.RUN}`, KHO, '1000'), await k.hang('ql', `BUTC${k.RUN}`, KHO, '1000'), await k.hang('ql', `QUAC${k.RUN}`, KHO, '5')];
});
afterAll(() => k?.dong());

it('khách chọn 2 trong 3 quà: chưa đủ thì chưa có quà, đủ thì cả hai trừ tồn; khai số chọn sai thì không lưu; chương trình không khai thì câu trả lời không thêm trường', async () => {
  const LY = await k.hang('ql', `LYC${k.RUN}`, KHO, '100'), gifts = [{ item_id: BUT, qty: 1 }, { item_id: LY, qty: 1 }, { item_id: QUA, qty: 1 }], luat = (choose?: number) => [{ type: 'buy_get', buy: [{ item_id: AO, qty: '1' }], gifts, ...(choose === undefined ? {} : { choose }) }];
  for (const n of [3, 0, 1.5]) expect((await luu({ code: 'CHONSAI', name: 'x', kind: 'buy_get', rules: luat(n) })).statusCode).toBeGreaterThanOrEqual(400);
  const cu = await ct('CHONCU', 'buy_get', luat()), g0 = await gia([dong(AO)]);
  expect(g0.promo.rows).toHaveLength(3);
  expect(g0.promo.rows.some((r: Row) => 'choose' in r)).toBe(false);
  expect(cu.rules[0]).not.toHaveProperty('choose');
  await tat(cu.id);
  const p = await ct('CHON2', 'buy_get', luat(2)), g = await gia([dong(AO)]), keyOf = (id: string) => g.promo.rows.find((r: Row) => r.item_id === id).key;
  expect(g.promo.rows.map((r: Row) => r.choose)).toEqual([2, 2, 2]);
  const mot = await gia([dong(AO)], { selected: [keyOf(BUT)] });
  expect([mot.promo.selected, mot.promo.gifts]).toEqual([[keyOf(BUT)], []]);
  const chon = [keyOf(BUT), keyOf(LY)], hai = await gia([dong(AO)], { selected: chon });
  expect(hai.promo.gifts.map((x: Row) => [x.key, x.qty]).sort()).toEqual(chon.map((x) => [x, '1']).sort());
  const t0 = [Number(await ton(BUT)), Number(await ton(LY))];
  await k.ok(ban([dong(AO)], '100000', { selected: chon, fingerprint: hai.promo.fingerprint }));
  expect([Number(await ton(BUT)), Number(await ton(LY))]).toEqual(t0.map((x) => x - 1));
  await tat(p.id);
});
