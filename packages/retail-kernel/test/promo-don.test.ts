// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-28 10:50 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-2 — chuỗi khuyến mại của cả đơn: giỏ đã báo giá → dòng đơn đã giảm, quà, hạn mức.
import { describe, expect, it } from 'vitest';
import { promoteOrder, quoteSale, type PromoProgram, type QuoteLineInput, type Remaining, type SaleItem } from '../src/index.js';

const hang = (sku: string, gia: string, units = [{ unit: 'Hộp', ratio: '1' }]): SaleItem => ({ itemId: `id-${sku}`, sku, name: `Hàng ${sku}`, units, taxCode: 'R08', isMain: false, shopPrices: { [units[0]!.unit]: gia }, companyPrices: {} });
const SUA = hang('SUA', '100000', [{ unit: 'Hộp', ratio: '1' }, { unit: 'Thùng', ratio: '12' }]), QUA = hang('QUA', '20000');
const ct = (id: string, o: Partial<PromoProgram>): PromoProgram => ({ id, code: `KM${id}`, name: `CT ${id}`, kind: 'percent', active: true, autoApply: true, priority: 1, startAt: null, endAt: null, branches: [], allowStack: true, rules: [], ...o });
const GIAM = ct('1', { rules: [{ type: 'percent', sku: 'SUA', pct: '10' }] }), TANG = ct('2', { kind: 'buy_get', rules: [{ type: 'buy_get', buy: [{ sku: 'SUA', unit: ' thùng ', qty: '1' }], gifts: [{ sku: 'QUA', qty: 2 }] }] });
const tinh = (programs: PromoProgram[], lines: QuoteLineInput[], o: { con?: [string, Remaining][]; ton?: string; chon?: string[] } = {}) => {
  const items = [SUA, QUA], base = quoteSale(lines, new Map(items.map((i) => [i.itemId, i])));
  return promoteOrder({ lines, base, items, programs, now: { ms: 0, date: '2026-12-28', time: '10:00', weekday: 1 }, branch: 'CN1', selected: o.chon ?? [], autoSelect: true, stockOf: () => o.ton, remaining: new Map(o.con ?? []) });
};
const ban = (unit: string, qty: string, o: Partial<QuoteLineInput> = {}): QuoteLineInput => ({ lineKey: 'a', itemId: 'id-SUA', unit, qty, ...o });

describe('promoteOrder', () => {
  it('giảm vào dòng bán; hết hạn mức thì phần dư về giá thường và nói rõ', () => {
    const r = tinh([GIAM], [ban('Hộp', '3')]);
    expect([r.lines[0]!.discountGross, r.uses.map((u) => u.programId), r.limits]).toEqual(['30000', ['1'], []]);
    const k = tinh([GIAM], [ban('Hộp', '3')], { con: [['1', { gift: null, discountQty: '1' }]] });
    expect([k.lines[0]!.discountGross, k.outcome.applied[0]!.discount, k.limits]).toEqual(['10000', '10000', [{ programId: '1', code: 'KM1', dropped: false, text: 'Chương trình KM1 hết hạn mức, còn giảm 1 sản phẩm (phần còn lại giá thường)' }]]);
  });
  it('hạn mức còn 0 thì chương trình coi như không áp', () => {
    const r = tinh([GIAM], [ban('Hộp', '3')], { con: [['1', { gift: null, discountQty: '0' }]] });
    expect([r.lines[0]!.discountGross, r.outcome.applied, r.uses, r.limits.map((l) => l.dropped)]).toEqual([undefined, [], [], [true]]);
  });
  it('dòng giảm tay không nhận khuyến mại', () => {
    const r = tinh([GIAM], [ban('Hộp', '3', { discountGross: '5000' })]);
    expect([r.lines[0]!.discountGross, r.uses]).toEqual(['5000', []]);
  });
  it('quà thành dòng riêng; ĐVT trong luật khác hoa thường vẫn khớp; kẹp theo tồn; không biết tồn thì không kẹp', () => {
    const key = tinh([TANG], [ban('Thùng', '1')]).outcome.rows[0]!.key, qua = (ton?: string, con?: [string, Remaining][]) => { const r = tinh([TANG], [ban('Thùng', '1')], { ton, con, chon: [key] }); return [r.lines.filter((l) => l.isGift).map((l) => [l.itemId, l.qty]), r.outcome.gifts.map((g) => [g.qty, g.cut])]; };
    expect(qua()).toEqual([[['id-QUA', '2']], [['2', undefined]]]);
    expect(qua('1')).toEqual([[['id-QUA', '1']], [['1', 'stock']]]);
    expect(qua(undefined, [['2', { gift: '1', discountQty: null }]])).toEqual([[['id-QUA', '1']], [['1', 'limit']]]);
  });
});
