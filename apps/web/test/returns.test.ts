// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:51 PM Johnny Chu - Chu Hoàng Anh] L1-TRA — chọn hàng trả: kẹp số lượng, tiền hoàn khớp đúng khi trả nốt, quà trả theo, thiếu gì báo nấy.
import { describe, expect, it } from 'vitest';
import { computeReturn } from '@open-kiot/retail-kernel';
import { clampQty, missing, overLeft, planReturn, type ReturnLine } from '../src/model/returns/draft';

const line = (x: Partial<ReturnLine>): ReturnLine => ({ key: 'a', itemId: '1', name: 'Khăn', sku: 'K', unit: 'Gói', gift: false, sold: '3', returned: '0', left: '3', total: '100000', refunded: '0', ...x });

describe('L1-TRA số lượng hoàn', () => {
  it('kẹp trong 0..còn trả được; chữ lạ, số âm là 0; hàng bán số nguyên thì bỏ phần lẻ', () => {
    const l = line({ returned: '1', left: '2' });
    expect(['', 'abc', '-1', '0', '1', '2', '9', '1,7'].map((x) => clampQty(x, l, { locale: 'vi' }))).toEqual(['0', '0', '0', '0', '1', '2', '2', '1']);
  });
  // [2027-01-02 05:32 PM Johnny Chu - Chu Hoàng Anh] TRA-QUA-SO
  it('gõ quá phần còn trả được thì báo; vừa đủ, trống, chữ lạ thì không', () => {
    const l = line({ returned: '2', left: '1' });
    expect(['2', '9', '1', '0', '', 'abc'].map((x) => overLeft(x, l, { locale: 'vi' }))).toEqual([true, true, false, false, false, false]);
  });
  it('hàng bán số lẻ thì trả được số lẻ, tối đa 3 chữ số', () => {
    const l = line({ sold: '1.5', left: '1.25' });
    expect(['0,5', '0,1234', '1,3'].map((x) => clampQty(x, l, { locale: 'vi' }))).toEqual(['0.5', '0.123', '1.25']);
  });
});

describe('L1-TRA tiền hoàn', () => {
  it('dòng 100.000 bán 3, trả từng cái: 33.333 · 33.333 · 33.334, cộng lại đúng tiền dòng và khớp máy chủ từng lần', () => {
    let refunded = 0, returned = 0;
    const got: string[] = [];
    for (let i = 0; i < 3; i++) {
      const p = planReturn([line({ returned: String(returned), left: String(3 - returned), refunded: String(refunded) })], { a: '1' });
      const s = computeReturn({ lines: [{ lineKey: 'a', itemId: '1', qty: '3', gross: '100000', net: '100000', tax: '0', taxRate: '0', isGift: false }], done: new Map([['a', { qty: String(returned), refund: String(refunded), net: String(refunded) }]]),
        request: [{ lineKey: 'a', qty: '1' }], reason: 'x', businessDate: '2026-12-27', today: '2026-12-27', days: 3, approved: false });
      expect(p.total).toBe(s.refund);
      got.push(p.total);
      refunded += Number(p.total); returned++;
    }
    expect(got).toEqual(['33333', '33333', '33334']);
  });
  it('còn giữ hàng mua thì quà ở lại; trả hết hàng mua thì quà tự vào phiếu với tiền hoàn 0', () => {
    const lines = [line({}), line({ key: 'g', gift: true, sold: '2', left: '2', total: '0' })];
    expect(planReturn(lines, { a: '2' }).picked.map((x) => x.line.key)).toEqual(['a']);
    const all = planReturn(lines, { a: '3' });
    expect(all.picked.map((x) => [x.line.key, x.qty, x.refund, x.forced])).toEqual([['a', '3', '100000', false], ['g', '2', '0', true]]);
    expect(all.total).toBe('100000');
  });
  it('quà của chương trình trả theo tỉ lệ hàng mua của chương trình đó; hàng khác không đòi quà; quà tự trả thêm thì giữ số đã gõ', () => {
    const lines = [line({ sold: '4', left: '4' }), line({ key: 'b', itemId: '2', sold: '5', left: '5' }), line({ key: 'g', itemId: '3', gift: true, sold: '2', left: '2', total: '0', ratio: '1', program: { programId: 'p', mainItems: ['1'] } })];
    const gift = (typed: Record<string, string>) => planReturn(lines, typed).rows[2]!.qty;
    expect([gift({ b: '5' }), gift({ a: '1' }), gift({ a: '2' }), gift({ a: '3' }), gift({ a: '4' }), gift({ g: '2' })]).toEqual(['0', '1', '1', '2', '2', '2']);
  });
});

it('L1-TRA thiếu gì báo nấy: hàng, rồi lý do; quá hạn đi đường yêu cầu duyệt nên không đòi thêm ở đây', () => {
  expect(missing({ picked: 0, reason: '' })).toBe('return_need_qty');
  expect(missing({ picked: 1, reason: '  ' })).toBe('return_need_reason');
  expect(missing({ picked: 1, reason: 'lỗi' })).toBeNull();
});
