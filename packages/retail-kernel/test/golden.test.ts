// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-01 11:05 PM Johnny Chu - Chu Hoàng Anh] P2-1 — chạy MỌI fixture vàng (tests/golden) qua retail-kernel. Thêm fixture mới ⇒ tự vào test, không sửa tệp này.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cumulativeRefunds, priceLine, sumAmounts, sumLines, toScaled } from '../src/index.js';

const GOLDEN = join(__dirname, '..', '..', '..', 'tests', 'golden');
const load = (dir: string) => readdirSync(join(GOLDEN, dir)).filter((f) => f.endsWith('.json'))
  .map((f) => ({ file: f, data: JSON.parse(readFileSync(join(GOLDEN, dir, f), 'utf8')) }));

describe('golden hệ cũ (tests/golden/legacy)', () => {
  for (const { file, data: fx } of load('legacy')) {
    if (fx.kind === 'price_lines') {
      it(`${fx.id} ${fx.title}`, () => {
        const got = fx.input.lines.map(priceLine);
        // lineKey chỉ là khoá nhận diện dòng trong fixture, không phải kết quả tính
        fx.expected.lines.forEach(({ lineKey: _k, ...exp }: Record<string, string>, i: number) => expect(got[i]).toMatchObject(exp));
        expect(sumLines(got)).toEqual(fx.expected.totals);
        if (fx.input.payments) expect(sumAmounts(fx.input.payments.map((p: { amount: string }) => p.amount))).toBe(fx.expected.totals.total);
      });
    } else if (fx.kind === 'refund_cumulative') {
      it(`${fx.id} ${fx.title}`, () => {
        const got = cumulativeRefunds(fx.input.lineTotal, fx.input.qtySold, fx.input.returns);
        expect(got).toEqual(fx.expected.refunds);
        expect(sumAmounts(got)).toBe(fx.expected.refundTotal);
      });
    } else if (fx.kind === 'price_resolution') {
      it.todo(`${fx.id} bộ giải giá DM14 (P2-3) — ${file}`);
    } else {
      it(`${file} có kind hợp lệ`, () => expect.fail(`kind lạ: ${fx.kind}`));
    }
  }
});

describe('ví dụ vàng open-ketoan (tests/golden/ketoan) — không sửa số mẫu', () => {
  for (const { file, data: doc } of load('ketoan')) {
    it(`${file}: mỗi dòng ra đúng amountBeforeTax + taxAmount, tổng khớp`, () => {
      for (const l of doc.lines.filter((x: { isGift?: boolean }) => !x.isGift)) {
        const r = priceLine({ unitPriceGross: String(l.amountBeforeTax + l.taxAmount), unitQty: '1', taxRate: l.taxCode === 'KCT' ? 'KCT' : String(Number(l.taxCode.slice(1))) });
        expect([r.net, r.tax, r.taxCode]).toEqual([String(l.amountBeforeTax), String(l.taxAmount), l.taxCode]);
      }
      const t = sumLines(doc.lines.map((l: { amountBeforeTax: number; taxAmount: number }) => ({ net: String(l.amountBeforeTax), tax: String(l.taxAmount), gross: String(l.amountBeforeTax + l.taxAmount) })));
      expect(t).toEqual({ beforeTax: String(doc.totals.beforeTax), tax: String(doc.totals.tax), total: String(doc.totals.total) });
      expect(sumAmounts(doc.payments.map((p: { amount: number }) => String(p.amount)))).toBe(String(doc.totals.total));
    });
  }
});

describe('biên và lỗi', () => {
  it('KCT và 0%: thuế 0, mã khác nhau', () => {
    expect(priceLine({ unitPriceGross: '10000', unitQty: '1', taxRate: 'KCT' })).toMatchObject({ net: '10000', tax: '0', taxCode: 'KCT' });
    expect(priceLine({ unitPriceGross: '10000', unitQty: '1', taxRate: '0' })).toMatchObject({ net: '10000', tax: '0', taxCode: 'R00' });
  });
  it('không nhận số kiểu mũ / hex / quá số lẻ', () => {
    for (const bad of ['1e3', '0x10', '1.234', ' ', '']) expect(() => toScaled(bad, 2)).toThrow();
  });
  it('chiết khấu lớn hơn thành tiền ⇒ lỗi, không ra âm', () => {
    expect(() => priceLine({ unitPriceGross: '1000', unitQty: '1', discountGross: '1001', taxRate: '8' })).toThrow();
  });
  it('thuế suất lẻ (3.5%) không có mã kế toán ⇒ lỗi rõ', () => {
    expect(() => priceLine({ unitPriceGross: '1000', unitQty: '1', taxRate: '3.5' })).toThrow(/không có mã kế toán/);
  });
  it('trả vượt số đã bán ⇒ lỗi', () => {
    expect(() => cumulativeRefunds('1000', '2', ['1', '2'])).toThrow(/vượt/);
  });
  it('số rất lớn không mất chính xác (vượt 2^53)', () => {
    const r = priceLine({ unitPriceGross: '9999999999999.99', unitQty: '1000', taxRate: '10' });
    expect(BigInt(r.net) + BigInt(r.tax)).toBe(BigInt(r.gross));
    expect(r.gross).toBe('9999999999999990');
  });
});
