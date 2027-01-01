// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-01 11:05 PM Johnny Chu - Chu Hoàng Anh] P2-1 — động cơ tiền bán lẻ (ADR-0011): giá niêm yết gồm VAT → gross / net / tax theo đồng, làm tròn TỪNG DÒNG rồi cộng.
//   Mọi số là chuỗi thập phân ở biên, bigint bên trong.
// [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — Q-R0-2 / Q-R0-3: cùng luật module pos của open-ketoan (lineMoney order.ts:51-58, refundFor returns.ts:97-100):
//   net tính từ thành tiền CHƯA làm tròn; hoàn từng phần làm tròn từng lần, lần trả nốt nhận phần còn lại (thay hoàn luỹ kế).
import { SCALE, DecimalError, divRound, fromScaled, toScaled } from './decimal.js';

export type TaxRate = string; // "8", "10", "0" hoặc "KCT"

export interface LineInput {
  /** Giá gồm VAT của MỘT ĐVT bán (vd giá 1 lốc). */
  unitPriceGross: string;
  /** Số lượng theo ĐVT bán. */
  unitQty: string;
  /** Số ĐVT nhỏ nhất trong một ĐVT bán (mặc định 1). */
  unitRatio?: string;
  /** Chiết khấu cả dòng, gồm VAT. */
  discountGross?: string;
  taxRate: TaxRate;
}

export interface LineResult {
  /** SL quy về ĐVT nhỏ nhất (gửi kế toán là `qty`). */
  qtyBase: string;
  /** Thành tiền gồm VAT (đồng). */
  gross: string;
  /** Tiền trước thuế (đồng) — `amountBeforeTax`. */
  net: string;
  /** Tiền thuế (đồng) — `taxAmount`. */
  tax: string;
  /** Mã thuế theo danh mục kế toán: KCT, R00, R05, R08, R10… */
  taxCode: string;
}

export interface Totals {
  beforeTax: string;
  tax: string;
  total: string;
}

const isKct = (rate: TaxRate) => rate.trim().toUpperCase() === 'KCT';

export function taxCodeOf(rate: TaxRate): string {
  if (isKct(rate)) return 'KCT';
  const r = toScaled(rate, SCALE.rate);
  if (r < 0n || r % 100n !== 0n) throw new DecimalError(`Thuế suất "${rate}" không có mã kế toán (chỉ số nguyên %, hoặc KCT)`);
  return `R${(r / 100n).toString().padStart(2, '0')}`;
}

/** Một dòng bán: exact = giá × SL − CK (chưa làm tròn), gross = round(exact), net = round(exact / (1 + t)), tax = gross − net. */
export function priceLine(l: LineInput): LineResult {
  const unit = toScaled(l.unitPriceGross, SCALE.money);
  const qty = toScaled(l.unitQty, SCALE.qty);
  const ratio = toScaled(l.unitRatio ?? '1', SCALE.ratio);
  const disc = toScaled(l.discountGross ?? '0', SCALE.money);
  if (qty < 0n || unit < 0n || disc < 0n || ratio <= 0n) throw new DecimalError('Giá, số lượng, chiết khấu phải ≥ 0 và tỉ lệ ĐVT > 0');
  // [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — exact giữ đủ số lẻ (xu × 10^4) tới khi tách thuế; 1.104,6 gồm 10% ⇒ gross 1.105, net 1.004 (trước: 1.005)
  const exactScale = 10n ** BigInt(SCALE.money + SCALE.qty);
  const exact = unit * qty - disc * 10n ** BigInt(SCALE.qty);
  if (exact < 0n) throw new DecimalError('Chiết khấu lớn hơn thành tiền của dòng');
  const gross = divRound(exact, exactScale);
  const rate = isKct(l.taxRate) ? 0n : toScaled(l.taxRate, SCALE.rate);
  const net = rate === 0n ? gross : divRound(exact * 10_000n, (10_000n + rate) * exactScale);
  const qtyBase = divRound(qty * ratio, 10n ** BigInt(SCALE.ratio));
  return { qtyBase: fromScaled(qtyBase, SCALE.qty), gross: gross.toString(), net: net.toString(), tax: (gross - net).toString(), taxCode: taxCodeOf(l.taxRate) };
}

/** Tổng đơn = cộng các dòng đã làm tròn (không làm tròn lại tổng). */
export function sumLines(lines: readonly Pick<LineResult, 'gross' | 'net' | 'tax'>[]): Totals {
  let bt = 0n, tx = 0n, tt = 0n;
  for (const l of lines) { bt += BigInt(l.net); tx += BigInt(l.tax); tt += BigInt(l.gross); }
  return { beforeTax: bt.toString(), tax: tx.toString(), total: tt.toString() };
}

/** Tổng tiền dạng chuỗi số nguyên đồng (thanh toán, đối trừ). */
export function sumAmounts(amounts: readonly string[]): string {
  return amounts.reduce((s, a) => s + toScaled(a, 0), 0n).toString();
}

/**
 * Hoàn tiền nhiều lần cho một dòng (luật A, cùng open-ketoan `refundFor`): lần trả chưa nốt hoàn round(tiền dòng × SL trả lần này / đã bán);
 * lần trả nốt (cộng dồn = đã bán) nhận phần còn lại, nên tổng hoàn luôn bằng tiền dòng. Dòng 100 bán 3, trả 1 + 1 + 1 ⇒ 33 · 33 · 34.
 * Trả vượt số đã bán ⇒ lỗi.
 */
// [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — thay cumulativeRefunds (luỹ kế 33 · 34 · 33) bằng luật A
export function partialRefunds(lineTotal: string, qtySold: string, returns: readonly string[]): string[] {
  const total = toScaled(lineTotal, 0);
  const sold = toScaled(qtySold, SCALE.qty);
  if (sold <= 0n) throw new DecimalError('Số lượng đã bán phải > 0');
  let done = 0n, refunded = 0n;
  return returns.map((r) => {
    const q = toScaled(r, SCALE.qty);
    if (q <= 0n) throw new DecimalError('Số lượng trả phải > 0');
    done += q;
    if (done > sold) throw new DecimalError('Trả vượt số lượng đã bán');
    const refund = done === sold ? total - refunded : divRound(total * q, sold);
    refunded += refund;
    return refund.toString();
  });
}

// [2027-01-01 05:02 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — GIA-1 (ADR-0013 mục 2, 4, 5): quy đổi giá một ĐVT giữa trước thuế (6 số lẻ) và gồm thuế (4 số lẻ). Mọi nơi khác gọi hai hàm này, không tự nhân chia.
const percentOf = (rate: TaxRate): bigint => {
  const r = isKct(rate) ? 0n : toScaled(rate, SCALE.rate);
  if (r < 0n) throw new DecimalError(`Thuế suất "${rate}" phải ≥ 0`);
  return r;
};
const priceOf = (price: string, scale: number): bigint => {
  const p = toScaled(price, scale);
  if (p < 0n) throw new DecimalError('Giá phải ≥ 0');
  return p;
};
/** Giá gồm thuế → giá trước thuế: 430.000 gồm 8% ⇒ 398148.148148. */
export function netPriceOf(grossPrice: string, rate: TaxRate): string {
  return fromScaled(divRound(priceOf(grossPrice, SCALE.unitPrice) * 10n ** BigInt(SCALE.netPrice - SCALE.unitPrice) * 10_000n, 10_000n + percentOf(rate)), SCALE.netPrice);
}
/** Giá trước thuế → giá gồm thuế, chưa làm tròn theo luật giá niêm yết: 398148.148148 thuế 8% ⇒ 430000. Đi rồi về luôn ra đúng giá gồm thuế ban đầu. */
export function grossPriceOf(netPrice: string, rate: TaxRate): string {
  return fromScaled(divRound(priceOf(netPrice, SCALE.netPrice) * (10_000n + percentOf(rate)), 10_000n * 10n ** BigInt(SCALE.netPrice - SCALE.unitPrice)), SCALE.unitPrice);
}
