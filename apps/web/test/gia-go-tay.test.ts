// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-02 05:22 PM Johnny Chu - Chu Hoàng Anh] GIA-GO-TAY — số tiền gõ kiểu Việt Nam ở mọi ô tiền: 55.000 là năm mươi lăm nghìn, gõ mơ hồ thì không nhận.
import { describe, expect, it } from 'vitest';
import { readMoney } from '../src/model/sale/money';

const vi = { locale: 'vi-VN' }, en = { locale: 'en-US' };
const all = (xs: string[], f: { locale: string }) => xs.map((x) => readMoney(x, f));

describe('GIA-GO-TAY đọc số tiền gõ tay', () => {
  it('chấm ngăn nghìn đúng nhóm ba số là hàng nghìn', () => {
    expect(all(['55.000', '1.250.000', '55.000đ', '55 000', '55000', '1.250.000,50'], vi)).toEqual(['55000', '1250000', '55000', '55000', '55000', '1250000.5']);
    expect(all(['55,000', '1,250,000.50'], en)).toEqual(['55000', '1250000.5']);
  });
  it('số lẻ viết rõ thì giữ đúng số lẻ', () => {
    expect(all(['55,5', '55.5', '92.592,59', '506018.52', '0,5', '100000.0000'], vi)).toEqual(['55.5', '55.5', '92592.59', '506018.52', '0.5', '100000']);
  });
  it('mơ hồ hoặc sai nhóm thì từ chối, không đoán', () => {
    expect(all(['55,000', '12.34.56', '1.2500', '1234.567', '55k', '5 trăm', '1,250,000', '55.000.', '1.25.000'], vi)).toEqual([null, null, null, null, null, null, null, null, null]);
    expect(all(['55.000', '55.000,00'], en)).toEqual([null, null]);
  });
});
