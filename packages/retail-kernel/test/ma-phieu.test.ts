// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-27 06:13 PM Johnny Chu - Chu Hoàng Anh] P5-MP — mã phiếu theo cửa hàng; số đối chứng lấy từ hoanganh8389/open-pos@104b3075:docs/ma-phieu-hai-che-do.md:14-28.
import { describe, expect, it } from 'vitest';
import { cashCode, cashSeqOf, CODE_START, CodeRangeError, returnCode, returnSeqOf, saleCode, saleSeqMax, saleSeqOf, shopCode } from '../src/index.js';

describe('P5-MP mã phiếu', () => {
  it('mã phiếu bán hai kiểu, tràn 99999 sang dải chữ kế, hết dải thì báo', () => {
    expect([saleCode('26001', 'htsoft', 20505), saleCode('26001', 'bt', CODE_START.bt.sale + 1)]).toEqual(['26001AA20505', '26001BT10000']);
    expect([99999, 100000, 199998, 199999].map((n) => saleCode('26001', 'htsoft', n))).toEqual(['26001AA99999', '26001AB00001', '26001AB99999', '26001AC00001']);
    expect([saleCode('26001', 'bt', 100000), saleCode('26001', 'htsoft', 99999 + 123)]).toEqual(['26001BU00001', '26001AB00123']);
    expect([saleCode('26001', 'htsoft', saleSeqMax('htsoft')), saleCode('26001', 'bt', saleSeqMax('bt'))]).toEqual(['26001BS99999', '26001ZZ99999']);
    for (const bad of [0, 1.5, saleSeqMax('bt') + 1]) expect(() => saleCode('26001', 'bt', bad)).toThrow(CodeRangeError);
  });
  it('mã phiếu trả: A hoặc B theo kiểu, không chia dải', () => {
    expect([returnCode('26001', 'htsoft', 269), returnCode('26001', 'bt', 1), returnCode('26001', 'bt', 100000)]).toEqual(['26001.A00269', '26001.B00001', '26001.B100000']);
  });
  it('mã cửa hàng: tối đa 5 ký tự, giữ số 0 đứng đầu, để trống thì CNTES', () => {
    expect(['CNTEST', '02011', ' hn-01 ', ''].map(shopCode)).toEqual(['CNTES', '02011', 'HN01', 'CNTES']);
  });
  it('đọc ngược ra đúng số; mã của kiểu kia, cửa hàng khác hoặc mã thường thì không nhận', () => {
    for (const style of ['bt', 'htsoft'] as const) for (const n of [1, 9999, 99999, 100000, 1_234_567, saleSeqMax(style)]) {
      expect([saleSeqOf(saleCode('26001', style, n), '26001', style), saleSeqOf(`${saleCode('26001', style, n)}Z`, '26001', style), returnSeqOf(returnCode('26001', style, n), '26001', style)]).toEqual([n, n, n]);
    }
    expect([saleSeqOf('26001AA00005', '26001', 'bt'), saleSeqOf('26001BT00005', '26001', 'htsoft'), saleSeqOf('26002BT00005', '26001', 'bt'), saleSeqOf('HD-2026-0001', '26001', 'bt'), returnSeqOf('26001.A00001', '26001', 'bt')]).toEqual([0, 0, 0, 0, 0]);
  });
  // [2026-12-28 07:49 PM Johnny Chu - Chu Hoàng Anh] L3-MA-THU-CHI — số đối chứng từ hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-sale-code.php:1313-1329, 1919-1990
  it('mã phiếu thu, phiếu chi tròn 12 ký tự; hết 100000 số thì sang chữ kế, hết 20 chữ thì dài thêm chứ không chặn', () => {
    expect([cashCode('26003', 'receipt', 701_235), cashCode('26003', 'payment', 701_235)]).toEqual(['26003T01K234', '26003C01K234']);
    expect([1, 2, 100_000, 100_001, 2_000_000, 2_000_001].map((n) => cashCode('26003', 'receipt', n))).toEqual(['26003T00A000', '26003T00A001', '26003T99A999', '26003T00D000', '26003T99Y999', '26003T20A00000']);
    expect(cashCode('Q1', 'payment', 1)).toHaveLength(12);
    expect(() => cashCode('26003', 'receipt', 0)).toThrow(CodeRangeError);
  });
  it('mã phiếu thu, phiếu chi đọc ngược ra đúng số dù OpenPOS đặt chữ ở chỗ nào; cửa hàng khác, loại khác, chữ lạ thì không nhận', () => {
    for (const n of [1, 99_999, 100_001, 701_235, 2_000_000, 2_000_001]) expect(cashSeqOf(cashCode('26003', 'receipt', n), '26003', 'receipt')).toBe(n);
    expect(['26003T0K1234', '26003T01K234', '26003T012K34'].map((c) => cashSeqOf(c, '26003', 'receipt'))).toEqual([701_235, 701_235, 701_235]);
    expect(['26003C01K234', '26004T01K234', '26003T01B234', '26003T01234', 'TN-2026-0001'].map((c) => cashSeqOf(c, '26003', 'receipt'))).toEqual([0, 0, 0, 0, 0]);
  });
});
