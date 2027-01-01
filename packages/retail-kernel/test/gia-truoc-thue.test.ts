// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2027-01-01 05:05 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — GIA-1: mức thuế theo ngày của cửa hàng; quy đổi giá trước thuế 6 số lẻ đi về không lệch đồng nào.
import { describe, expect, it } from 'vitest';
import { DecimalError, TAX_SCHEDULE, divRound, grossPriceOf, netPriceOf, priceLine, taxCodeOn, taxRateOn, toScaled, vnDate } from '../src/index.js';

const shopDay = (iso: string) => vnDate(Math.floor(Date.parse(iso) / 1000));

describe('P9-GIA mức thuế có ngày hiệu lực', () => {
  it('31/12/2026 23:59:59 giờ cửa hàng còn 8%; 01/01/2027 00:00 là 10%', () => {
    expect(taxRateOn('R08', shopDay('2026-12-31T23:59:59.999+07:00'))).toBe('8');
    expect(taxRateOn('R08', shopDay('2027-01-01T00:00:00+07:00'))).toBe('10');
    expect(taxCodeOn('R08', '2026-12-31')).toBe('R08');
    expect(taxCodeOn('R08', '2027-01-01')).toBe('R10');
  });
  it('tính theo ngày của cửa hàng, không theo ngày UTC của máy chủ', () => {
    expect(taxRateOn('R08', shopDay('2026-12-31T16:59:59Z'))).toBe('8');
    expect(taxRateOn('R08', shopDay('2026-12-31T17:00:00Z'))).toBe('10'); // UTC còn 31/12, cửa hàng đã sang năm mới
  });
  it('0%, 5%, 10%, không chịu thuế không đổi qua mốc', () => {
    for (const day of ['2025-07-01', '2026-12-31', '2027-01-01', '2030-06-30']) {
      expect(['KCT', 'R00', 'R05', 'R10'].map((c) => taxRateOn(c, day))).toEqual(['KCT', '0', '5', '10']);
      expect(['KCT', 'R00', 'R05', 'R10'].map((c) => taxCodeOn(c, day))).toEqual(['KCT', 'R00', 'R05', 'R10']);
    }
  });
  it('mỗi loại: các khoảng nối liền, không hở, không chồng', () => {
    const next = (d: string) => new Date(Date.parse(d) + 86_400_000).toISOString().slice(0, 10);
    for (const periods of Object.values(TAX_SCHEDULE)) {
      expect([periods[0]!.from, periods.at(-1)!.to]).toEqual([null, null]);
      periods.slice(1).forEach((p, i) => expect(p.from).toBe(next(periods[i]!.to!)));
    }
  });
  it('loại lạ hoặc ngày sai dạng ⇒ lỗi, không lấy mức mặc định', () => {
    for (const [c, d] of [['R07', '2027-01-01'], ['toString', '2027-01-01'], ['', '2027-01-01'], ['R08', '01/01/2027'], ['R08', '']] as const) expect(() => taxRateOn(c, d)).toThrow(DecimalError);
  });
});

describe('P9-GIA quy đổi giá', () => {
  it('ví dụ của ADR-0013: 430.000 gồm 8% ⇒ 398.148,148148; giá gốc đó ở 10% ⇒ 437.962,963', () => {
    expect(netPriceOf('430000', '8')).toBe('398148.148148');
    expect(grossPriceOf('398148.148148', '8')).toBe('430000');
    expect(grossPriceOf('398148.148148', '10')).toBe('437962.963');
  });
  it('không chịu thuế và 0%: hai giá bằng nhau', () => {
    for (const rate of ['KCT', '0']) expect([netPriceOf('1234.5678', rate), grossPriceOf('1234.5678', rate)]).toEqual(['1234.5678', '1234.5678']);
  });
  it('giá âm, quá số lẻ, số mũ ⇒ lỗi', () => {
    for (const bad of ['-1', '1.12345', '1e3', '']) expect(() => netPriceOf(bad, '8')).toThrow(DecimalError);
    for (const bad of ['-1', '1.1234567']) expect(() => grossPriceOf(bad, '8')).toThrow(DecimalError);
    expect(() => netPriceOf('1', '-8')).toThrow(DecimalError);
  });
  it('gồm thuế → trước thuế → gồm thuế ra đúng số ban đầu, kể cả giá 4 số lẻ và giá rất lớn', () => {
    const prices = ['0', '0.0001', '0.0003', '36', '33333', '416666.6667', '430000', '999999999999.9999', '90071992547409.9301'];
    for (let p = 1n; p < 10_000_000n; p = p * 7n + 3n) prices.push(p.toString(), `${p}.${(p % 9999n + 1n).toString().padStart(4, '0')}`);
    for (const rate of ['KCT', '0', '5', '8', '10']) for (const p of prices) expect(toScaled(grossPriceOf(netPriceOf(p, rate), rate), 4), `${p} @ ${rate}`).toBe(toScaled(p, 4));
  });
  it('dòng tới 5.000 đơn vị: tính từ giá trước thuế 6 số lẻ ra cùng tiền hàng, thuế, tổng với cách đang bán', () => {
    let n = 0;
    for (const rate of ['0', '5', '8', '10']) for (const qty of ['1', '3', '7', '12', '99', '1000', '4999', '5000']) for (const price of ['500', '999', '1000', '8000', '33333', '35000', '99000', '215000', '430000', '1850000', '27777777']) {
      const sold = priceLine({ unitPriceGross: price, unitQty: qty, taxRate: rate }), exact = toScaled(netPriceOf(price, rate), 6) * BigInt(qty), pct = 100n + BigInt(rate);
      const gross = divRound(exact * pct, 100n * 1_000_000n), net = divRound(exact, 1_000_000n);
      expect([gross, net, gross - net].map(String), `${price} x ${qty} @ ${rate}`).toEqual([sold.gross, sold.net, sold.tax]);
      n++;
    }
    expect(n).toBe(352);
  });
  it('vì sao 6 số lẻ: 500đ gồm 5% × 1.000, giữ 4 số lẻ thì tiền hàng lệch 1 đồng dù tổng vẫn đúng', () => {
    const net = netPriceOf('500', '5'), four = divRound(toScaled(net, 6), 100n);
    expect(net).toBe('476.190476');
    expect(divRound(toScaled(net, 6) * 1000n, 1_000_000n)).toBe(476190n);
    expect(divRound(four * 1000n, 10_000n)).toBe(476191n); // sai 1 đồng
    expect(divRound(four * 1000n * 105n, 100n * 10_000n)).toBe(500000n); // tổng đúng nên nhìn tổng không thấy lỗi
    expect(priceLine({ unitPriceGross: '500', unitQty: '1000', taxRate: '5' })).toMatchObject({ net: '476190', tax: '23810', gross: '500000' });
  });
});
