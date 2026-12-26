// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-01 11:05 PM Johnny Chu - Chu Hoàng Anh] P2-1 — chạy MỌI fixture vàng (tests/golden) qua retail-kernel. Thêm fixture mới ⇒ tự vào test, không sửa tệp này.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { partialRefunds, priceLine, resolveUnitPrices, sumAmounts, sumLines, toScaled } from '../src/index.js';

const GOLDEN = join(__dirname, '..', '..', '..', 'tests', 'golden');
const load = (dir: string) => readdirSync(join(GOLDEN, dir)).filter((f) => f.endsWith('.json'))
  .map((f) => ({ file: f, data: JSON.parse(readFileSync(join(GOLDEN, dir, f), 'utf8')) }));

// [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — chạy thêm tests/golden/rule (vector luật open-ketoan), fixture hoàn đổi kind thành refund_partial
describe.each(['legacy', 'rule'])('golden tests/golden/%s', (dir) => {
  for (const { file, data: fx } of load(dir)) {
    if (fx.kind === 'price_lines') {
      it(`${fx.id} ${fx.title}`, () => {
        const got = fx.input.lines.map(priceLine);
        // lineKey chỉ là khoá nhận diện dòng trong fixture, không phải kết quả tính
        fx.expected.lines.forEach(({ lineKey: _k, ...exp }: Record<string, string>, i: number) => expect(got[i]).toMatchObject(exp));
        expect(sumLines(got)).toEqual(fx.expected.totals);
        if (fx.input.payments) expect(sumAmounts(fx.input.payments.map((p: { amount: string }) => p.amount))).toBe(fx.expected.totals.total);
      });
    } else if (fx.kind === 'refund_partial') {
      it(`${fx.id} ${fx.title}`, () => {
        const got = partialRefunds(fx.input.lineTotal, fx.input.qtySold, fx.input.returns);
        expect(got).toEqual(fx.expected.refunds);
        expect(sumAmounts(got)).toBe(fx.expected.refundTotal);
      });
    } else if (fx.kind === 'price_resolution') {
      // [2026-12-02 12:30 AM Johnny Chu - Chu Hoàng Anh] P2-3 — chạy từng ca của bộ giải giá DM14 (thay cho todo)
      const units = Object.entries(fx.input.units as Record<string, string>).map(([unit, ratio]) => ({ unit, ratio }));
      fx.cases.forEach((c: { isMain: boolean; shop: Record<string, string>; company: Record<string, string>; expected: Record<string, string | null> }, i: number) => {
        it(`${fx.id} ca ${i + 1} ${c.isMain ? 'hàng chính' : 'hàng thường'}: chi nhánh ${JSON.stringify(c.shop)} · công ty ${JSON.stringify(c.company)}`, () => {
          expect(resolveUnitPrices({ isMain: c.isMain, units, shop: c.shop, company: c.company })).toEqual(c.expected);
        });
      });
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
    expect(() => partialRefunds('1000', '2', ['1', '2'])).toThrow(/vượt/);
  });
  it('trả số lượng 0 ⇒ lỗi', () => {
    expect(() => partialRefunds('1000', '2', ['0'])).toThrow(/> 0/);
  });
  it('số rất lớn không mất chính xác (vượt 2^53)', () => {
    const r = priceLine({ unitPriceGross: '9999999999999.99', unitQty: '1000', taxRate: '10' });
    expect(BigInt(r.net) + BigInt(r.tax)).toBe(BigInt(r.gross));
    expect(r.gross).toBe('9999999999999990');
  });
});

// [2026-12-02 12:30 AM Johnny Chu - Chu Hoàng Anh] P2-3 — biên của bộ giải giá: quy đổi không chia hết giữ 4 số lẻ (không float), tỉ lệ ≤ 0 bị từ chối.
describe('giá DM14 — biên', () => {
  it('Lốc_3 = 10.000 ⇒ Hộp = 3333.3333 (4 số lẻ, làm tròn nửa xa 0)', () => {
    const r = resolveUnitPrices({ isMain: false, units: [{ unit: 'Hộp', ratio: '1' }, { unit: 'Lốc_3', ratio: '3' }], shop: { 'Lốc_3': '10000' }, company: {} });
    expect(r).toEqual({ 'Hộp': '3333.3333', 'Lốc_3': '10000' });
  });
  it('tỉ lệ ĐVT 0 ⇒ lỗi rõ', () => {
    expect(() => resolveUnitPrices({ isMain: true, units: [{ unit: 'Hộp', ratio: '0' }], shop: {}, company: {} })).toThrow(/Tỉ lệ ĐVT/);
  });
});
