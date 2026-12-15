// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — tính một đơn bán ở máy chủ (thuần, không SQL): giá theo DM14 (resolveUnitPrices) → priceLine từng dòng
//   → cộng các dòng đã tròn (ADR-0011) → khớp thanh toán. Máy khách không gửi tiền dòng / tổng; có gửi `expectedTotal` thì lệch ⇒ báo giá đổi.
import { SCALE, divRound, fromScaled, toScaled } from './decimal.js';
import { priceLine, sumLines, type LineResult, type Totals } from './money.js';
import { resolveUnitPrices, type PriceMap, type UnitDef } from './price-list.js';

/** Thông tin bán của một mặt hàng tại cửa hàng, do tầng CSDL nạp. */
export interface SaleItem {
  itemId: string;
  sku: string;
  name: string;
  /** ĐVT gốc (tỉ lệ 1) + ĐVT quy đổi còn dùng. */
  units: readonly UnitDef[];
  /** Mã thuế theo danh mục kế toán: KCT, R00, R05, R08, R10. */
  taxCode: string;
  isMain: boolean;
  shopPrices: PriceMap;
  companyPrices: PriceMap;
}

export interface QuoteLineInput {
  lineKey: string;
  itemId: string;
  /** Mặc định ĐVT gốc. */
  unit?: string;
  qty: string;
  discountGross?: string;
  isGift?: boolean;
}

export interface QuotedLine extends LineResult {
  lineKey: string;
  itemId: string;
  sku: string;
  name: string;
  unit: string;
  unitQty: string;
  unitRatio: string;
  unitPriceGross: string;
  discountGross: string;
  isGift: boolean;
}

export interface Quote { lines: QuotedLine[]; totals: Totals }

export interface PaymentInput { method: string; amount: string; tendered?: string; reference?: string }
export interface Settlement { paidTotal: string; change: string; paymentStatus: 'paid' }

/** Lỗi nghiệp vụ có mã (tầng app đổi thành lỗi chuẩn bizcity_errors@1). */
export class SaleRuleError extends Error {
  constructor(readonly code: string, message: string, readonly lineKey?: string) {
    super(message);
    this.name = 'SaleRuleError';
  }
}

const METHOD_RE = /^(TM|CK|QR|POS|VOUCHER|CONGNO)$/; // S-3; DOI_TRU chỉ có ở đổi hàng
const LINE_KEY_RE = /^[A-Za-z0-9_.-]{1,64}$/;

/** R08 → "8", KCT → "KCT" (thuế suất cho priceLine). */
export function rateOfTaxCode(code: string): string {
  if (code === 'KCT') return 'KCT';
  const m = /^R(\d{2})$/.exec(code);
  if (!m) throw new SaleRuleError('TAX_CODE_INVALID', `Mã thuế "${code}" không theo danh mục kế toán`);
  return String(Number(m[1]));
}

/** Giá DM14 có thể 4 số lẻ (quy đổi ĐVT); giá dòng giữ theo xu, làm tròn nửa xa 0. */
function toMoney(price: string): string {
  return fromScaled(divRound(toScaled(price, 4), 100n), SCALE.money);
}

function quoteLine(l: QuoteLineInput, item: SaleItem | undefined): QuotedLine {
  if (!LINE_KEY_RE.test(l.lineKey)) throw new SaleRuleError('LINE_KEY_INVALID', `Mã dòng "${l.lineKey}" không hợp lệ`, l.lineKey);
  if (!item) throw new SaleRuleError('ITEM_NOT_SELLABLE', 'Mặt hàng không có hoặc chưa khai thuế / giá bán ở cửa hàng', l.lineKey);
  const unit = l.unit ?? item.units[0]?.unit ?? '';
  const def = item.units.find((u) => u.unit === unit);
  if (!def) throw new SaleRuleError('UNIT_INVALID', `Mặt hàng không có ĐVT "${unit}"`, l.lineKey);
  if (toScaled(l.qty, SCALE.qty) <= 0n) throw new SaleRuleError('QTY_INVALID', 'Số lượng phải > 0', l.lineKey);
  const isGift = l.isGift === true;
  let unitPriceGross = '0';
  if (!isGift) {
    const price = resolveUnitPrices({ isMain: item.isMain, units: item.units, shop: item.shopPrices, company: item.companyPrices })[unit];
    if (price === null || price === undefined) throw new SaleRuleError('PRICE_MISSING', `Chưa có giá bán cho ${item.name} (${unit})`, l.lineKey);
    unitPriceGross = toMoney(price);
  }
  const discountGross = isGift ? '0' : (l.discountGross ?? '0');
  const r = priceLine({ unitPriceGross, unitQty: l.qty, unitRatio: def.ratio, discountGross, taxRate: rateOfTaxCode(item.taxCode) });
  return { ...r, taxCode: item.taxCode, lineKey: l.lineKey, itemId: item.itemId, sku: item.sku, name: item.name, unit, unitQty: l.qty,
    unitRatio: def.ratio, unitPriceGross, discountGross, isGift };
}

/** Báo giá cả đơn: mỗi dòng tròn riêng rồi cộng. Lỗi ở dòng nào nói đúng dòng đó. */
export function quoteSale(lines: readonly QuoteLineInput[], items: ReadonlyMap<string, SaleItem>): Quote {
  if (lines.length === 0) throw new SaleRuleError('EMPTY_SALE', 'Đơn chưa có dòng hàng');
  const keys = new Set<string>();
  const out = lines.map((l) => {
    if (keys.has(l.lineKey)) throw new SaleRuleError('LINE_KEY_DUPLICATE', `Mã dòng "${l.lineKey}" bị trùng`, l.lineKey);
    keys.add(l.lineKey);
    return quoteLine(l, items.get(l.itemId));
  });
  return { lines: out, totals: sumLines(out) };
}

/** Khớp thanh toán với tổng: Σ số tiền = tổng (nợ thì phương thức CONGNO); chỉ tiền mặt có tiền khách đưa, tiền thừa trả lại. */
export function settlePayments(total: string, payments: readonly PaymentInput[]): Settlement {
  let paid = 0n, change = 0n;
  for (const p of payments) {
    if (!METHOD_RE.test(p.method)) throw new SaleRuleError('PAYMENT_METHOD_INVALID', `Phương thức "${p.method}" không có trong danh mục`);
    const amount = toScaled(p.amount, SCALE.money);
    if (amount <= 0n) throw new SaleRuleError('PAYMENT_AMOUNT_INVALID', 'Số tiền thanh toán phải > 0');
    if (p.tendered !== undefined) {
      if (p.method !== 'TM') throw new SaleRuleError('TENDERED_NOT_CASH', 'Chỉ tiền mặt có tiền khách đưa');
      const tendered = toScaled(p.tendered, SCALE.money);
      if (tendered < amount) throw new SaleRuleError('TENDERED_TOO_LOW', 'Tiền khách đưa ít hơn số thu');
      change += tendered - amount;
    }
    paid += amount;
  }
  const due = toScaled(total, SCALE.money);
  if (paid !== due) throw new SaleRuleError('PAYMENT_MISMATCH', `Thanh toán ${fromScaled(paid, 2)} ≠ tổng đơn ${fromScaled(due, 2)}`);
  return { paidTotal: fromScaled(paid, SCALE.money), change: fromScaled(change, SCALE.money), paymentStatus: 'paid' };
}

/** Số lượng theo ĐVT nhỏ nhất cần xuất cho từng mặt hàng (cộng các dòng, kể cả quà). */
export function stockNeeds(lines: readonly Pick<QuotedLine, 'itemId' | 'qtyBase'>[]): Map<string, string> {
  const need = new Map<string, bigint>();
  for (const l of lines) need.set(l.itemId, (need.get(l.itemId) ?? 0n) + toScaled(l.qtyBase, SCALE.qty));
  return new Map([...need].map(([k, v]) => [k, fromScaled(v, SCALE.qty)]));
}
