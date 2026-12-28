// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 11:10 AM Johnny Chu - Chu Hoàng Anh] P3-2 — MODEL thuần: chia tiền nhiều hình thức. ADAPT từ open-pos@104b3075:react/packages/pos-core/src/split.ts (bày sẵn mọi hình thức,
//   phần chênh tự dồn về dòng cân bằng) — đổi sang chuỗi thập phân + bigint, câu chữ ra ngoài (i18n).
// [2026-12-28 05:20 PM Johnny Chu - Chu Hoàng Anh] L1-VOUCHER-GIAY — thêm mỗi loại voucher giấy một dòng: tick thì điền số tờ tối đa còn vừa, gõ tay thì phải là bội số mệnh giá; luật tờ ở retail-kernel (paperFill, paperIssue).
import { SCALE, fromScaled, paperFill, paperIssue, toScaled, type PaperIssue } from '@open-kiot/retail-kernel';
import type { PaymentPart } from './attempt';

/** Hình thức thu tại quầy. CK = thu ngân đã thấy tiền; QR = đơn chờ tiền về. Cửa hàng nhận được QR thì ẩn Chuyển khoản (payMethods). */
export const PAY_METHODS = ['TM', 'CK', 'POS', 'QR'] as const;
export type PayMethod = (typeof PAY_METHODS)[number];
/** Giá trị ô "Hình thức TT": một hình thức hoặc SPLIT = Đa hình thức. */
export type PayChoice = PayMethod | 'SPLIT';
export const PAY_CHOICES: readonly PayChoice[] = [...PAY_METHODS, 'SPLIT'];
/** Cửa hàng nhận được chuyển khoản QR chưa; null = chưa biết (lỗi mạng): không khoá gì, máy chủ vẫn kiểm lúc lập mã. */
export type QrReady = boolean | null;
/** Có QR thì ẩn Chuyển khoản: cùng tài khoản nhận nhưng ghi hai tài khoản 112 khác nhau (salePayMethods, open-pos@104b3075:react/src/features/sale/payMethod.ts:48). QR chưa dùng được thì vẫn nêu tên, nhưng khoá.
 *  Đơn đổi hàng giữ Chuyển khoản: OpenPOS cho phần chênh đi QR trong Đa hình thức, còn ở đây đơn đổi không để chờ tiền nên khách chuyển trước rồi thu ngân ghi Chuyển khoản. */
export const payMethods = (qr: QrReady, exchange = false): PayMethod[] => PAY_METHODS.filter((m) => !(m === 'CK' && qr === true && !exchange));
export const payLocked = (c: PayChoice, qr: QrReady): boolean => c === 'QR' && qr === false;
/** Hình thức của hoá đơn, chỉ khi còn trong ô và không bị khoá; không thì coi như chưa chọn (chosenPayOption, payMethod.ts:14). */
export const chosenPay = (c: PayChoice | undefined, qr: QrReady, exchange = false): PayChoice | undefined => (c && (c === 'SPLIT' || payMethods(qr, exchange).includes(c)) && !payLocked(c, qr) ? c : undefined);
/** F8 = Chuyển khoản / QR: dòng đầu tiên trong ô còn dùng được (payMethod.ts:43). */
export const transferChoice = (qr: QrReady, exchange = false): PayMethod => (qr === true && !exchange ? 'QR' : 'CK');
/** Phím ghi kèm trong ô. */
export const payKeyOf = (c: PayChoice, qr: QrReady, exchange = false): string | undefined => (c === 'TM' ? 'F7' : c === 'SPLIT' ? 'F9' : c === transferChoice(qr, exchange) ? 'F8' : undefined);
/** Các dòng của hộp chia tiền. Đổi hàng: phần QR phải thu xong mới lập đơn nên không có dòng đó. */
export const splitMethods = (qr: QrReady, exchange: boolean): PayMethod[] => payMethods(qr, exchange).filter((m) => m !== 'QR' || (qr !== false && !exchange));
/** Dòng nhận phần chênh: hình thức đã chọn; Đa hình thức ⇒ QR → thẻ → tiền mặt (balanceMethod, pos-core/src/split.ts:17). Chưa biết có QR không thì chưa dồn vào QR. */
export const balanceOf = (c: PayChoice, methods: readonly PayMethod[], qr: QrReady): PayMethod =>
  c !== 'SPLIT' && methods.includes(c) ? c : qr === true && methods.includes('QR') ? 'QR' : methods.includes('POS') ? 'POS' : 'TM';
/** Loại voucher giấy quầy được nhận. */
export interface PaperVoucher { code: string; name: string; denomination: string }
export interface SplitRow { method: PayMethod | 'VOUCHER'; amount: string; active: boolean; voucher?: PaperVoucher }

const M = (v: string) => toScaled(v, SCALE.money);
const S = (v: bigint) => fromScaled(v, SCALE.money);
const max0 = (v: bigint) => (v > 0n ? v : 0n);

/** Mở hộp: cả tổng đơn nằm ở một hình thức (dòng cân bằng). */
export const initialSplit = (total: string, balance: PayMethod = 'TM', methods: readonly PayMethod[] = PAY_METHODS, papers: readonly PaperVoucher[] = []): SplitRow[] =>
  [...methods.map((method) => ({ method, active: method === balance, amount: method === balance ? total : '0' })), ...papers.map((voucher) => ({ method: 'VOUCHER' as const, active: false, amount: '0', voucher }))];

// [2026-12-28 07:36 PM Johnny Chu - Chu Hoàng Anh] L1-HOI-HINH-THUC — ADAPT open-pos@104b3075:react/src/features/checkout/SplitDialog.tsx:54
/** Hộp mở thẳng vào hình thức có câu hỏi lại thì chưa dùng hình thức đó, hỏi trước. */
export function askFirst(rows: SplitRow[], needs: (r: SplitRow) => boolean): { rows: SplitRow[]; asking: number | null } {
  const i = rows.findIndex((r) => r.active && needs(r));
  return i < 0 ? { rows, asking: null } : { rows: rows.map((r, k) => (k === i ? { ...r, active: false, amount: '0' } : r)), asking: i };
}

/** Còn thiếu (âm = thừa), không tính dòng `except`. */
export function remaining(rows: readonly SplitRow[], total: string, except = -1): string {
  return S(rows.reduce((t, r, i) => (i === except || !r.active ? t : t - M(r.amount)), M(total)));
}

function rebalance(rows: SplitRow[], total: string, balance: PayMethod, edited: number): SplitRow[] {
  const i = rows.findIndex((r) => r.method === balance);
  if (i < 0 || i === edited || !rows[i]!.active) return rows;
  return rows.map((r, k) => (k === i ? { ...r, amount: S(max0(M(remaining(rows, total, i)))) } : r));
}

export function toggleRow(rows: readonly SplitRow[], index: number, total: string, balance: PayMethod): SplitRow[] {
  const missing = S(max0(M(remaining(rows, total, index))));
  const next = rows.map((r, i) => (i !== index ? r : { ...r, active: !r.active, amount: r.active ? '0' : r.voucher ? paperFill(missing, r.voucher.denomination).amount : missing }));
  return rebalance(next, total, balance, index);
}

/** Làm tròn về đồng, nửa đồng thì lên (Math.round của setSplitAmount). */
const toDong = (v: bigint) => { const one = M('1'); return ((v + one / 2n) / one) * one; };

/** Gõ tiền một dòng: làm tròn đồng, kẹp trong 0..tổng đơn, có tiền là tự tick (pos-core/src/split.ts:61). */
export function setAmount(rows: readonly SplitRow[], index: number, value: string, total: string, balance: PayMethod): SplitRow[] {
  const typed = toDong(max0(M(value))), v = typed > M(total) ? total : S(typed);
  return rebalance(rows.map((r, i) => (i === index ? { ...r, amount: v, active: M(v) > 0n ? true : r.active } : r)), total, balance, index);
}

/** Lỗi riêng của một dòng voucher giấy đang dùng: chưa đủ một tờ, hoặc lẻ mệnh giá. */
export const sheetIssue = (r: SplitRow): PaperIssue | null => (r.active && r.voucher ? paperIssue(r.amount, r.voucher.denomination) : null);
/** Số tờ của dòng voucher đang đúng mệnh giá; null = không có gì để ghi. */
export const sheetsOf = (r: SplitRow): number | null => (r.active && r.voucher && !sheetIssue(r) ? paperFill(r.amount, r.voucher.denomination).count : null);

export type SplitIssue = { code: 'none' } | { code: 'sheets' } | { code: 'zero'; method: SplitRow['method'] } | { code: 'short' | 'over'; amount: string } | { code: 'tendered' };

export function splitIssue(rows: readonly SplitRow[], total: string, tendered: string | null): SplitIssue | null {
  const on = rows.filter((r) => r.active);
  if (on.length === 0) return { code: 'none' };
  if (on.some((r) => sheetIssue(r))) return { code: 'sheets' };
  const zero = on.find((r) => M(r.amount) <= 0n);
  if (zero) return { code: 'zero', method: zero.method };
  const left = M(remaining(rows, total));
  if (left !== 0n) return { code: left > 0n ? 'short' : 'over', amount: S(left > 0n ? left : -left) };
  const cash = on.find((r) => r.method === 'TM');
  return cash && tendered !== null && M(tendered) < M(cash.amount) ? { code: 'tendered' } : null;
}

/** Các phần gửi máy chủ; tiền khách đưa chỉ gắn vào phần tiền mặt. */
export const splitParts = (rows: readonly SplitRow[], tendered: string | null): PaymentPart[] =>
  rows.filter((r) => r.active).map((r) => ({ method: r.method, amount: r.amount, ...(r.voucher ? { voucher_type: r.voucher.code, voucher_count: sheetsOf(r)! } : {}), ...(r.method === 'TM' && tendered !== null ? { tendered } : {}) }));

/** Ghi nợ phần còn thiếu: chỉ thu số khách đưa; đưa 0 đồng thì không có dòng thu. */
export const owedCashParts = (given: string): PaymentPart[] => (M(given) > 0n ? [{ method: 'TM', amount: given, tendered: given }] : []);

/** Đổi hàng ngang giá: khách không trả thêm ⇒ không có dòng thu. */
export const cashParts = (total: string, tendered: string | null): PaymentPart[] => (M(total) > 0n ? [{ method: 'TM', amount: total, tendered: tendered ?? total }] : []);
