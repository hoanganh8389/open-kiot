// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-01 11:05 PM Johnny Chu - Chu Hoàng Anh] P2-1 — động cơ tiền bán lẻ (ADR-0011): giá niêm yết gồm VAT → gross / net / tax theo đồng, làm tròn TỪNG DÒNG rồi cộng;
//   hoàn tiền làm tròn LUỸ KẾ (KB-TRA-02). Cùng thuật toán module pos của open-ketoan (khớp ban-hang.json). Mọi số là chuỗi thập phân ở biên, bigint bên trong.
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

/** Một dòng bán: gross = round(giá × SL − CK), net = round(gross / (1 + t)), tax = gross − net. */
export function priceLine(l: LineInput): LineResult {
  const unit = toScaled(l.unitPriceGross, SCALE.money);
  const qty = toScaled(l.unitQty, SCALE.qty);
  const ratio = toScaled(l.unitRatio ?? '1', SCALE.ratio);
  const disc = toScaled(l.discountGross ?? '0', SCALE.money);
  if (qty < 0n || unit < 0n || disc < 0n || ratio <= 0n) throw new DecimalError('Giá, số lượng, chiết khấu phải ≥ 0 và tỉ lệ ĐVT > 0');
  const grossCents = divRound(unit * qty, 10n ** BigInt(SCALE.qty)) - disc;
  if (grossCents < 0n) throw new DecimalError('Chiết khấu lớn hơn thành tiền của dòng');
  const gross = divRound(grossCents, 10n ** BigInt(SCALE.money));
  const rate = isKct(l.taxRate) ? 0n : toScaled(l.taxRate, SCALE.rate);
  const net = rate === 0n ? gross : divRound(gross * 10_000n, 10_000n + rate);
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
 * Hoàn tiền nhiều lần cho một dòng: lần k hoàn round(tổng × đã_trả_k / đã_bán) − round(tổng × đã_trả_{k-1} / đã_bán),
 * nên tổng các lần hoàn luôn đúng bằng tiền dòng khi trả hết (KB-TRA-02). Trả vượt số đã bán ⇒ lỗi.
 */
export function cumulativeRefunds(lineTotal: string, qtySold: string, returns: readonly string[]): string[] {
  const total = toScaled(lineTotal, 0);
  const sold = toScaled(qtySold, SCALE.qty);
  if (sold <= 0n) throw new DecimalError('Số lượng đã bán phải > 0');
  let done = 0n, before = 0n;
  return returns.map((r) => {
    done += toScaled(r, SCALE.qty);
    if (done > sold) throw new DecimalError('Trả vượt số lượng đã bán');
    const after = divRound(total * done, sold);
    const refund = after - before;
    before = after;
    return refund.toString();
  });
}
