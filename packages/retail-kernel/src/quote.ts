// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — tính một đơn bán ở máy chủ (thuần, không SQL): giá theo DM14 (resolveUnitPrices) → priceLine từng dòng
//   → cộng các dòng đã tròn (ADR-0011) → khớp thanh toán. Máy khách không gửi tiền dòng / tổng; có gửi `expectedTotal` thì lệch ⇒ báo giá đổi.
import { DecimalError, SCALE, divRound, fromScaled, toScaled } from './decimal.js';
import { priceLine, sumLines, type LineResult, type Totals } from './money.js';
import { findUnit, resolveUnitPrices, type PriceMap, type UnitDef } from './price-list.js';
import { sellPriceOf } from './sell-price.js';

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
  /** false: mã không gửi lên thuế (L2-Z). Không khai ⇒ có gửi. */
  sendTax?: boolean;
  /** Mã quy định không được bán, chỉ dùng xuất điều chỉnh. */ noSale?: boolean;
  shopPrices: PriceMap;
  companyPrices: PriceMap;
}

export interface QuoteLineInput {
  lineKey: string;
  itemId: string;
  /** Mặc định ĐVT gốc. */ unit?: string;
  qty: string;
  discountGross?: string;
  isGift?: boolean;
  /** Quà thu ngân đưa sang bill Z: không gửi thuế dù mã có gửi. */
  zBill?: boolean;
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
  sendTax: boolean;
}

export interface Quote { lines: QuotedLine[]; totals: Totals }

export interface PaymentInput { method: string; amount: string; tendered?: string; reference?: string; /** Loại voucher giấy: mỗi loại là một phần thu riêng. */ paperType?: string }
// [2026-12-27 11:19 AM Johnny Chu - Chu Hoàng Anh] L2-NO — thêm phần khách nợ lại
export type PaymentStatus = 'paid' | 'partially_paid' | 'unpaid';
export interface Settlement { paidTotal: string; debt: string; change: string; paymentStatus: PaymentStatus }

/** Lỗi nghiệp vụ có mã (tầng app đổi thành lỗi chuẩn bizcity_errors@1). */
export class SaleRuleError extends Error {
  constructor(readonly code: string, message: string, readonly lineKey?: string) { super(message); this.name = 'SaleRuleError'; }
}

// [2026-12-27 11:19 AM Johnny Chu - Chu Hoàng Anh] L2-NO — bỏ CONGNO khỏi hình thức thu: ghi nợ là số riêng `debt`, không phải tiền đã thu (open-ketoan@e387cf7f4:modules/pos/api/domain/order.ts:379-382)
const METHOD_RE = /^(TM|CK|QR|POS|VOUCHER)$/; // S-3; DOI_TRU chỉ có ở đổi hàng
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

// [2026-12-27 11:05 AM Johnny Chu - Chu Hoàng Anh] L2-DOC — một chỗ tính giá niêm yết của một ĐVT, dùng cho cả báo giá và tìm hàng (màn hình và đơn không lệch giá)
/** Giá gồm VAT của một ĐVT theo DM14, tròn về xu; chưa khai giá ⇒ null. */
export function unitPriceOf(item: Pick<SaleItem, 'isMain' | 'units' | 'shopPrices' | 'companyPrices'>, unit: string): string | null {
  const price = resolveUnitPrices({ isMain: item.isMain, units: item.units, shop: item.shopPrices, company: item.companyPrices })[unit];
  return price === null || price === undefined ? null : toMoney(price);
}

const qtyOf = (l: QuoteLineInput): bigint => {
  try { return toScaled(l.qty, SCALE.qty); } catch { throw new SaleRuleError('QTY_INVALID', `Số lượng "${l.qty}" không hợp lệ (tối đa 4 số lẻ)`, l.lineKey); }
};

function quoteLine(l: QuoteLineInput, item: SaleItem | undefined): QuotedLine {
  if (!LINE_KEY_RE.test(l.lineKey)) throw new SaleRuleError('LINE_KEY_INVALID', `Mã dòng "${l.lineKey}" không hợp lệ`, l.lineKey);
  if (!item) throw new SaleRuleError('ITEM_NOT_SELLABLE', 'Mặt hàng không có hoặc chưa khai thuế / giá bán ở cửa hàng', l.lineKey);
  // [2026-12-28 01:24 AM Johnny Chu - Chu Hoàng Anh] L3-QUET-MAY-CHU — open-pos@104b3075:functions/class-tgs-pos-material-policy.php:718 (chặn mọi dòng, cả quà); react/packages/pos-core/src/units.ts:35 (so tên ĐVT)
  if (item.noSale) throw new SaleRuleError('ITEM_NOT_FOR_SALE', `Mặt hàng ${item.sku} được quy định không được bán, chỉ dùng xuất điều chỉnh. Bỏ dòng này rồi thanh toán lại`, l.lineKey);
  const def = findUnit(item.units, l.unit);
  if (!def) throw new SaleRuleError('UNIT_INVALID', `Mặt hàng không có ĐVT "${l.unit ?? ''}"`, l.lineKey);
  const unit = def.unit;
  if (qtyOf(l) <= 0n) throw new SaleRuleError('QTY_INVALID', 'Số lượng phải > 0', l.lineKey);
  const isGift = l.isGift === true;
  let unitPriceGross = '0';
  if (!isGift) {
    const price = sellPriceOf(item, unit);
    if (price === null) throw new SaleRuleError('PRICE_MISSING', `Chưa có giá bán cho ${item.name} (${unit})`, l.lineKey);
    unitPriceGross = price;
  }
  const discountGross = isGift ? '0' : (l.discountGross ?? '0');
  // [2026-12-27 11:19 AM Johnny Chu - Chu Hoàng Anh] L2-NO — giảm quá tiền dòng là lỗi của người nhập, báo đúng dòng (order.ts:245); trước đây lọt thành lỗi máy chủ
  let r: LineResult;
  try { r = priceLine({ unitPriceGross, unitQty: l.qty, unitRatio: def.ratio, discountGross, taxRate: rateOfTaxCode(item.taxCode) }); } catch (e) {
    if (e instanceof DecimalError) throw new SaleRuleError('LINE_AMOUNT_INVALID', e.message, l.lineKey);
    throw e;
  }
  return { ...r, taxCode: item.taxCode, lineKey: l.lineKey, itemId: item.itemId, sku: item.sku, name: item.name, unit, unitQty: l.qty,
    unitRatio: def.ratio, unitPriceGross, discountGross, isGift, sendTax: item.sendTax !== false && l.zBill !== true };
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

const moneyOf = (v: string, code: string): bigint => {
  try { return toScaled(v, SCALE.money); } catch { throw new SaleRuleError(code, `Số tiền "${v}" không hợp lệ (tối đa 2 số lẻ)`); }
};
const wholeOf = (v: string): bigint => { const n = moneyOf(v, 'PAYMENT_AMOUNT_INVALID'); if (n % toScaled('1', SCALE.money) !== 0n) throw new SaleRuleError('PAYMENT_AMOUNT_INVALID', `Số tiền "${v}" phải là đồng nguyên`); return n; }; // [2026-12-28 07:52 PM Johnny Chu - Chu Hoàng Anh] L2-CA-DON-ONLINE — tiền thu là đồng nguyên (open-pos react/packages/pos-core/src/split.ts:114): hai phần lẻ xu cộng lại vừa tổng đơn cũng không nhận
/**
 * Khớp thanh toán với tổng: Σ số thu + nợ = tổng; chỉ tiền mặt có tiền khách đưa, tiền thừa trả lại.
 * Port open-ketoan@e387cf7f4:modules/pos/api/domain/order.ts:368-396 — nợ không quá số phải trả; ghi nợ thì không có tiền thối; mỗi hình thức một dòng.
 */
// [2026-12-27 11:19 AM Johnny Chu - Chu Hoàng Anh] L2-NO — thêm `debt` (mặc định 0 = thu đủ như cũ)
export function settlePayments(total: string, payments: readonly PaymentInput[], debtAmount = '0'): Settlement {
  let paid = 0n, change = 0n;
  const due = moneyOf(total, 'PAYMENT_AMOUNT_INVALID'), debt = moneyOf(debtAmount, 'DEBT_MISMATCH');
  if (debt < 0n || debt > due) throw new SaleRuleError('DEBT_MISMATCH', `Ghi nợ ${fromScaled(debt, 2)} lớn hơn số phải trả ${fromScaled(due, 2)}`);
  const seen = new Set<string>();
  for (const p of payments) {
    if (!METHOD_RE.test(p.method)) throw new SaleRuleError('PAYMENT_METHOD_INVALID', `Phương thức "${p.method}" không có trong danh mục`);
    const key = `${p.method}|${p.paperType ?? ''}`;
    if (seen.has(key)) throw new SaleRuleError('PAYMENT_METHOD_DUPLICATE', `Hình thức ${p.paperType ?? p.method} lặp lại`);
    seen.add(key);
    const amount = wholeOf(p.amount);
    if (amount <= 0n) throw new SaleRuleError('PAYMENT_AMOUNT_INVALID', 'Số tiền thanh toán phải > 0');
    if (p.tendered !== undefined) {
      if (p.method !== 'TM') throw new SaleRuleError('TENDERED_NOT_CASH', 'Chỉ tiền mặt có tiền khách đưa');
      const tendered = wholeOf(p.tendered);
      if (tendered < amount) throw new SaleRuleError('TENDERED_TOO_LOW', 'Tiền khách đưa ít hơn số thu');
      change += tendered - amount;
    }
    paid += amount;
  }
  if (debt > 0n && change > 0n) throw new SaleRuleError('DEBT_MISMATCH', 'Ghi nợ thì tiền khách đưa + nợ phải bằng số phải trả, không có tiền thối');
  if (paid + debt !== due) throw new SaleRuleError('PAYMENT_MISMATCH', `Thanh toán ${fromScaled(paid, 2)}${debt > 0n ? ` + ghi nợ ${fromScaled(debt, 2)}` : ''} ≠ tổng đơn ${fromScaled(due, 2)}`);
  return { paidTotal: fromScaled(paid, SCALE.money), debt: fromScaled(debt, SCALE.money), change: fromScaled(change, SCALE.money),
    paymentStatus: debt === 0n ? 'paid' : paid > 0n ? 'partially_paid' : 'unpaid' };
}

/** SĐT về dạng 0xxxxxxxxx: bỏ ký tự khác số, đầu 84 đổi thành 0 (open-ketoan order.ts:94-97). */
export function normalizePhone(raw: string): string {
  const d = raw.replace(/\D/g, '');
  return d.startsWith('84') && d.length === 11 ? `0${d.slice(2)}` : d;
}

export const WALK_IN = 'KHACH-LE';
export interface Buyer { code: string; name: string; phone: string }
/**
 * Khách của đơn (open-ketoan order.ts:205-218, 422-426): khách lẻ có nhập SĐT ⇒ thành khách mã = SĐT (10 số, đầu 0, phải có tên).
 * Ghi nợ phải có khách đủ tên + SĐT. `known` = khách trong danh mục khi đơn nêu mã.
 */
export function resolveBuyer(input: { code?: string; name?: string; phone?: string; debt: string }, known: Buyer | null): Buyer {
  const phone = normalizePhone(input.phone ?? ''), name = (input.name ?? '').trim();
  const walkIn = input.code === undefined || input.code === WALK_IN;
  let b: Buyer = { code: input.code ?? WALK_IN, name: name || (known?.name ?? ''), phone: phone || normalizePhone(known?.phone ?? '') };
  if (phone && !/^0\d{9}$/.test(phone)) throw new SaleRuleError('BAD_PHONE', 'SĐT khách phải có 10 số, bắt đầu bằng 0');
  if (walkIn && phone) {
    if (!name) throw new SaleRuleError('MISSING_NAME', 'Thiếu tên khách');
    b = { code: phone, name, phone };
  }
  if (toScaled(input.debt, SCALE.money) > 0n) {
    if (!walkIn && !known) throw new SaleRuleError('UNKNOWN_CUSTOMER', `Không có khách ${input.code}`);
    if (b.code === WALK_IN || !b.name || !b.phone) throw new SaleRuleError('DEBT_NEED_CUSTOMER', 'Ghi nợ phải có khách: nhập tên + SĐT người nợ');
  }
  return b;
}

/** Số lượng theo ĐVT nhỏ nhất cần xuất cho từng mặt hàng (cộng các dòng, kể cả quà). */
export function stockNeeds(lines: readonly Pick<QuotedLine, 'itemId' | 'qtyBase'>[]): Map<string, string> {
  const need = new Map<string, bigint>();
  for (const l of lines) need.set(l.itemId, (need.get(l.itemId) ?? 0n) + toScaled(l.qtyBase, SCALE.qty));
  return new Map([...need].map(([k, v]) => [k, fromScaled(v, SCALE.qty)]));
}
