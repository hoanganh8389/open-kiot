// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — báo giá đơn bán thuần: G01 (một dòng VAT 8%), G06 (TM + QR), quà, ĐVT quy đổi, lỗi đúng dòng.
import { describe, expect, it } from 'vitest';
import { quoteSale, settlePayments, stockNeeds, SaleRuleError, type SaleItem } from '../src/index.js';

const SUA: SaleItem = {
  itemId: '01JDZ5K8Q2V3X4Y5Z6A7B8C9D0', sku: 'SUA400', name: 'Sữa bột 400g', taxCode: 'R08', isMain: false,
  units: [{ unit: 'Lon', ratio: '1' }, { unit: 'Lốc_6', ratio: '6' }],
  shopPrices: { Lon: '430000' }, companyPrices: {},
};
const items = new Map([[SUA.itemId, SUA]]);
const code = (fn: () => unknown) => { try { fn(); } catch (e) { return (e as SaleRuleError).code; } return 'none'; };

describe('P3-1 quoteSale', () => {
  it('G01 một dòng VAT 8%: 430.000 = 398.148 + 31.852 (khớp ban-hang.json)', () => {
    const q = quoteSale([{ lineKey: '1', itemId: SUA.itemId, qty: '1' }], items);
    expect(q.lines[0]).toMatchObject({ unit: 'Lon', unitPriceGross: '430000', gross: '430000', net: '398148', tax: '31852', taxCode: 'R08', qtyBase: '1' });
    expect(q.totals).toEqual({ beforeTax: '398148', tax: '31852', total: '430000' });
  });

  it('ĐVT quy đổi lấy giá DM14 (Lốc_6 = 6 × 430.000), số lượng quy về Lon', () => {
    const q = quoteSale([{ lineKey: '1', itemId: SUA.itemId, unit: 'Lốc_6', qty: '2' }], items);
    expect(q.lines[0]).toMatchObject({ unitPriceGross: '2580000', gross: '5160000', qtyBase: '12' });
  });

  it('quà tặng: 0 đồng, vẫn xuất kho', () => {
    const q = quoteSale([{ lineKey: '1', itemId: SUA.itemId, qty: '1' }, { lineKey: 'q', itemId: SUA.itemId, qty: '1', isGift: true }], items);
    expect(q.lines[1]).toMatchObject({ gross: '0', net: '0', tax: '0', isGift: true });
    expect(q.totals.total).toBe('430000');
    expect(stockNeeds(q.lines).get(SUA.itemId)).toBe('2');
  });

  it('lỗi nói đúng dòng: không giá, ĐVT lạ, SL 0, trùng dòng, hàng không bán', () => {
    const noPrice = new Map([[SUA.itemId, { ...SUA, shopPrices: {} }]]);
    expect(code(() => quoteSale([{ lineKey: '1', itemId: SUA.itemId, qty: '1' }], noPrice))).toBe('PRICE_MISSING');
    expect(code(() => quoteSale([{ lineKey: '1', itemId: SUA.itemId, unit: 'Thùng', qty: '1' }], items))).toBe('UNIT_INVALID');
    expect(code(() => quoteSale([{ lineKey: '1', itemId: SUA.itemId, qty: '0' }], items))).toBe('QTY_INVALID');
    expect(code(() => quoteSale([{ lineKey: '1', itemId: SUA.itemId, qty: '1' }, { lineKey: '1', itemId: SUA.itemId, qty: '1' }], items))).toBe('LINE_KEY_DUPLICATE');
    expect(code(() => quoteSale([{ lineKey: '1', itemId: '01JDZ5K8Q2V3X4Y5Z6A7B8C9D1', qty: '1' }], items))).toBe('ITEM_NOT_SELLABLE');
    expect(code(() => quoteSale([], items))).toBe('EMPTY_SALE');
  });
});

describe('P3-1 settlePayments', () => {
  it('G06 TM 230.000 (khách đưa 250.000) + QR 200.000 cho 430.000: thối 20.000', () => {
    expect(settlePayments('430000', [{ method: 'TM', amount: '230000', tendered: '250000' }, { method: 'QR', amount: '200000' }]))
      .toEqual({ paidTotal: '430000', change: '20000', paymentStatus: 'paid' });
  });

  it('thiếu / thừa tiền, phương thức lạ, tiền khách đưa ở QR đều bị từ chối', () => {
    expect(code(() => settlePayments('430000', [{ method: 'TM', amount: '400000' }]))).toBe('PAYMENT_MISMATCH');
    expect(code(() => settlePayments('430000', [{ method: 'BITCOIN', amount: '430000' }]))).toBe('PAYMENT_METHOD_INVALID');
    expect(code(() => settlePayments('430000', [{ method: 'QR', amount: '430000', tendered: '500000' }]))).toBe('TENDERED_NOT_CASH');
    expect(code(() => settlePayments('430000', [{ method: 'TM', amount: '430000', tendered: '400000' }]))).toBe('TENDERED_TOO_LOW');
  });
});
