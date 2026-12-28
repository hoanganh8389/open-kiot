// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-27 12:36 PM Johnny Chu - Chu Hoàng Anh] L2-KM1 — quà khuyến mại: mua X tặng Y, quà theo tổng đơn, món rẻ nhất, kẹp tồn, kho quà chung (open-pos engine.ts:593-843, apply.ts:264-394)
import { describe, expect, it } from 'vitest';
import { computePromotions, type PromoInput, type PromoLine, type PromoProgram, type PromoRule } from '../src/index.js';

const RATIO: Record<string, string> = { Hộp: '1', Lốc: '4', Cái: '1' };
const NOW = { ms: 0, weekday: 1, time: '10:30', date: '2026-11-02' };
const pg = (id: string, kind: PromoProgram['kind'], rules: PromoRule[], over: Partial<PromoProgram> = {}): PromoProgram =>
  ({ id, code: `KM-${id}`, name: `KM ${id}`, kind, active: true, autoApply: true, priority: 0, startAt: null, endAt: null, branches: [], allowStack: true, rules, ...over });
const ln = (key: string, sku: string, qty: string, unitPrice: string, unit = 'Hộp'): PromoLine => ({ key, sku, unit, unitRatio: RATIO[unit]!, unitPrice, qty });
const run = (programs: PromoProgram[], lines: PromoLine[], over: Partial<PromoInput> = {}, stock: Record<string, string> = {}) => {
  const base = { programs, lines, now: NOW, branch: 'CN01', lookups: { unitRatio: (_: string, u?: string) => RATIO[u ?? 'Hộp'] ?? null, stock: (s: string) => stock[s] } };
  const selected = computePromotions({ ...base, ...over }).rows.filter((r) => r.type !== 'discount').map((r) => r.key);
  return computePromotions({ ...base, selected, ...over });
};
const gifts = (o: ReturnType<typeof run>) => o.gifts.map((g) => [g.sku, g.qty, g.cut ?? '']);
const buyGet = (qty: string, gift: number, over: Partial<PromoProgram> = {}, id = '1') => pg(id, 'buy_get', [{ type: 'buy_get', buy: [{ sku: 'SUA', qty }], gifts: [{ sku: 'QUA', qty: gift }] }], over);
const orderGift = (id: string, sku: string, over: Partial<PromoProgram> = {}) => pg(id, 'order_gift', [{ type: 'order_gift', gifts: [{ sku, qty: 1 }] }], { conditions: { minOrderTotal: '100000' }, ...over });

describe('suất quà', () => {
  it('mua 2 tặng 1: 1 → 0, 2 → 1, 3 → 1, 5 → 2 (bộ ca chung T031-RC-1)', () => {
    expect(['1', '2', '3', '5'].map((q) => run([buyGet('2', 1)], [ln('a', 'SUA', q, '10000')]).gifts[0]?.qty ?? '0')).toEqual(['0', '1', '1', '2']);
  });
  it('mã mua khai trùng chỉ tính một lần; mua theo lốc quy về hộp', () => {
    const rule: PromoRule = { type: 'buy_get', buy: [{ sku: 'SUA', qty: '1', unit: 'Lốc' }, { sku: 'SUA', qty: '1', unit: 'Lốc' }], gifts: [{ sku: 'QUA', qty: 1 }] };
    expect(gifts(run([pg('1', 'buy_get', [rule])], [ln('a', 'SUA', '3', '10000'), ln('b', 'SUA', '1', '40000', 'Lốc')]))).toEqual([['QUA', '1', '']]);
  });
  it('quà không tự chọn; nhiều món thì chọn đúng một', () => {
    const p = pg('1', 'buy_get', [{ type: 'buy_get', buy: [{ sku: 'SUA', qty: '1' }], gifts: [{ sku: 'QUA', qty: 1 }, { sku: 'LY', qty: 2 }] }]);
    const lines = [ln('a', 'SUA', '3', '10000')];
    expect(run([p], lines, { selected: [] }).gifts).toEqual([]);
    expect(gifts(run([p], lines))).toEqual([['QUA', '3', '']]);
    expect(gifts(run([p], lines, { selected: ['gift:1.0.SUA:1:LY'] }))).toEqual([['LY', '6', '']]);
  });
  it('quà theo tổng đơn nhân theo số lần đạt ngưỡng', () => {
    expect(['99999', '100000', '250000'].map((v) => run([orderGift('1', 'QUA')], [ln('a', 'SUA', '1', v)]).gifts[0]?.qty ?? '0')).toEqual(['0', '1', '2']);
  });
  it('mua đủ 6 hộp tặng món rẻ nhất theo giá mỗi hộp, tách từ chính dòng bán', () => {
    const p = pg('1', 'cheapest_free', [{ type: 'cheapest_free', skus: ['SUA', 'BANH'], required: 6, giftQty: 1 }]);
    const o = run([p], [ln('a', 'SUA', '2', '10000'), ln('b', 'BANH', '1', '36000', 'Lốc')], {}, { BANH: '0' });
    expect(o.gifts).toMatchObject([{ sku: 'BANH', qty: '1', sourceLineKey: 'b', unitRatio: '4' }]);
    expect(run([p], [ln('a', 'SUA', '2', '10000')]).gifts).toEqual([]);
  });
});

describe('số quà cuối cùng', () => {
  const lines = [ln('a', 'SUA', '6', '10000')];
  it('thu ngân hạ được số quà, không vượt mức chương trình', () => {
    const at = (n: number) => gifts(run([buyGet('2', 1)], lines, { giftQty: { 'gift:1.0.SUA:x:QUA': n } }))[0]![1];
    expect([at(1), at(0), at(9)]).toEqual(['1', '0', '3']);
  });
  it('quà không vượt tồn; hàng cùng mã đang bán dùng trước', () => {
    expect(gifts(run([buyGet('2', 1)], lines, {}, { QUA: '2' }))).toEqual([['QUA', '2', 'stock']]);
    expect(gifts(run([buyGet('2', 1)], [...lines, ln('b', 'QUA', '4', '5000', 'Cái')], {}, { QUA: '5' }))).toEqual([['QUA', '1', 'stock']]);
  });
  // [2026-12-28 Johnny Chu - Chu Hoàng Anh] L4-KHO-QUA — cùng số với open-pos@104b3075:react/packages/pos-core/src/promo/apply.legacy.test.ts:64 (NT-BH-028)
  it('kho quà riêng: hàng cùng mã đang bán không trừ vào tồn quà; kho quà hết thì không tặng dù đang bán', () => {
    const p = pg('1', 'buy_get', [{ type: 'buy_get', buy: [{ sku: 'SUA', qty: '2' }], gifts: [{ sku: 'SUA', qty: 1 }] }]), l = [ln('a', 'SUA', '3', '10000')];
    expect(gifts(run([p], l, {}, { SUA: '3' }))).toEqual([['SUA', '0', 'stock']]);
    expect(gifts(run([p], l, { giftStockSeparate: true }, { SUA: '1' }))).toEqual([['SUA', '1', '']]);
    expect(run([p], l, { giftStockSeparate: true }, { SUA: '0' }).rows).toMatchObject([{ selected: false, blocked: 'out_of_stock' }]);
  });
  it('hết tồn quà thì không chọn được', () => {
    expect(run([buyGet('2', 1)], lines, {}, { QUA: '0' })).toMatchObject({ selected: [], rows: [{ blocked: 'out_of_stock' }], gifts: [] });
  });
  it('kho quà chung: doanh thu của đơn chỉ được tính cho một lần quà, chương trình nào cũng tiêu từ đó', () => {
    const two = [orderGift('1', 'QUA'), orderGift('2', 'LY')], big = [ln('a', 'SUA', '1', '300000')];
    expect(gifts(run(two, big))).toEqual([['LY', '2', 'pool'], ['QUA', '1', 'pool']]);
    expect(gifts(run(two.map((p) => ({ ...p, giftPool: { shared: false, key: p.id } })), big))).toEqual([['LY', '3', ''], ['QUA', '3', '']]);
  });
});

// [2026-12-28 07:09 PM Johnny Chu - Chu Hoàng Anh] L1-CHON-QUA — khách chọn N món trong một nhóm quà (open-pos@104b3075:react/src/features/promotions/PromotionPanel.tsx:67)
describe('quà khách chọn N món', () => {
  const BA = [{ sku: 'QUA', qty: 1 }, { sku: 'LY', qty: 2 }, { sku: 'BUT', qty: 1 }], lines = [ln('a', 'SUA', '3', '100000')], K = { QUA: 'gift:1.0.SUA:0:QUA', LY: 'gift:1.0.SUA:1:LY', BUT: 'gift:1.0.SUA:2:BUT' };
  const mua = (choose?: number, over: Partial<PromoProgram> = {}) => pg('1', 'buy_get', [{ type: 'buy_get', buy: [{ sku: 'SUA', qty: '1' }], gifts: BA, ...(choose === undefined ? {} : { choose }) }], over);
  const don = (choose?: number, over: Partial<PromoProgram> = {}) => pg('1', 'order_gift', [{ type: 'order_gift', gifts: BA, ...(choose === undefined ? {} : { choose }) }], { conditions: { minOrderTotal: '100000' }, ...over });
  it('chưa đủ món thì chưa có quà nào; đủ thì tặng cả; chọn quá thì chỉ lấy đủ số', () => {
    const at = (...selected: string[]) => run([mua(2)], lines, { selected });
    expect([gifts(at(K.LY)), at(K.LY).selected, at(K.LY).rows.map((r) => r.choose)]).toEqual([[], [K.LY], [2, 2, 2]]);
    expect(gifts(at(K.QUA, K.BUT))).toEqual([['QUA', '3', ''], ['BUT', '3', '']]);
    expect(at(K.QUA, K.LY, K.BUT).selected).toHaveLength(2);
  });
  it('còn ít món có tồn hơn số phải chọn thì chọn hết món còn tồn là đủ', () => {
    const o = run([mua(2)], lines, { selected: [K.LY] }, { QUA: '0', BUT: '0' });
    expect([gifts(o), o.rows.map((r) => r.choose)]).toEqual([[['LY', '6', '']], [undefined, undefined, undefined]]);
  });
  it('kho quà chung: cả nhóm N món chỉ tiêu một lần quyền lợi', () => {
    const o = (p: PromoProgram, keys: string[]) => gifts(run([p], lines, { selected: keys }));
    expect(o(don(2), ['gift:1.0:0:QUA', 'gift:1.0:2:BUT'])).toEqual([['QUA', '3', ''], ['BUT', '3', '']]);
    expect(o(mua(2, { giftPool: { shared: true, key: 'k' } }), [K.QUA, K.LY])).toEqual([['QUA', '3', ''], ['LY', '6', '']]);
  });
  it('chương trình cũ không khai choose: kết quả y như trước, và y như khai 1', () => {
    const cu = (p: PromoProgram, keys: string[]) => run([p], lines, { selected: keys }, { QUA: '2', LY: '50', BUT: '0' });
    const dong = (key: string, sku: string, giftQty: string, group: string, giftStock: string, selected: boolean, blocked: string) => ({ key, programId: '1', code: 'KM-1', name: 'KM 1', type: 'gift', sku, unit: '', giftQty, giftStock, choiceGroup: group, selected, blocked });
    for (const c of [undefined, 1]) {
      const o = cu(mua(c), Object.values(K));
      expect(o.rows).toStrictEqual([dong(K.LY, 'LY', '6', '1.0.SUA', '50', true, ''), dong(K.QUA, 'QUA', '3', '1.0.SUA', '2', false, ''), dong(K.BUT, 'BUT', '3', '1.0.SUA', '0', false, 'out_of_stock')]);
      expect([o.selected, o.applied]).toStrictEqual([[K.LY], [{ programId: '1', code: 'KM-1', name: 'KM 1', viaCoupon: false, discount: '0' }]]);
      expect(o.gifts).toStrictEqual([{ key: K.LY, programId: '1', sku: 'LY', unit: '', unitRatio: '1', qty: '6', entitled: '6', buySku: 'SUA' }]);
      expect(gifts(cu(don(c), ['gift:1.0:0:QUA']))).toEqual([['QUA', '2', 'stock']]);
      expect(cu(mua(c), [])).toMatchObject({ selected: [], applied: [], gifts: [] });
    }
    for (const keys of [[], [K.QUA], [K.LY], [K.QUA, K.LY]]) expect(cu(mua(1), keys)).toStrictEqual(cu(mua(), keys));
  });
});
