// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-27 06:13 PM Johnny Chu - Chu Hoàng Anh] P5-MP — mã phiếu bán, phiếu trả theo cửa hàng (open-pos docs/ma-phieu-hai-che-do.md §1; POS-RULE-144, 145). Bộ đếm là một số nguyên tăng dần, mã chỉ là cách viết số đó.

/** bt = mã riêng (bắt đầu từ 10000); htsoft = nối tiếp dãy số của phần mềm cũ. Hai kiểu dùng hai khoảng chữ không giao nhau. */
export type CodeStyle = 'bt' | 'htsoft';
export const SHOP_CODE_MAX = 5, SHOP_CODE_FALLBACK = 'CNTES';
const BAND = 99_999, A = 65;
const BANDS: Record<CodeStyle, readonly [first: number, last: number]> = { htsoft: [0, 44], bt: [45, 675] }; // AA…BS, BT…ZZ
/** Số vừa cấp khi chưa bán đơn nào: đơn đầu của bt là 10000, phiếu trả đầu là 00001. */
export const CODE_START = { bt: { sale: 9999, return: 0 }, htsoft: { sale: 0, return: 0 } } as const;
export const saleSeqMax = (style: CodeStyle): number => (BANDS[style][1] - BANDS[style][0] + 1) * BAND;

export class CodeRangeError extends Error {}
const whole = (n: number) => { if (!Number.isSafeInteger(n) || n < 1) throw new CodeRangeError('Số thứ tự phải là số nguyên từ 1'); return n; };
const pad = (n: number) => String(n).padStart(5, '0');
/** Mã cửa hàng trong mã phiếu: chữ hoa và số, lấy 5 ký tự đầu, giữ số 0 đứng đầu; để trống ⇒ CNTES. */
export const shopCode = (raw: string): string => raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, SHOP_CODE_MAX) || SHOP_CODE_FALLBACK;

export function saleCode(shop: string, style: CodeStyle, seq: number): string {
  const [first] = BANDS[style], n = whole(seq) - 1;
  if (seq > saleSeqMax(style)) throw new CodeRangeError(`Dãy mã phiếu bán của ${shop} đã hết số`);
  const band = first + Math.floor(n / BAND);
  return `${shop}${String.fromCharCode(A + Math.floor(band / 26), A + (band % 26))}${pad((n % BAND) + 1)}`;
}
/** Phiếu trả không chia dải: quá 99999 thì số dài thêm. Phiếu trả của bill Z dùng chung dãy này, không có đuôi Z. */
export const returnCode = (shop: string, style: CodeStyle, seq: number): string => `${shop}.${style === 'bt' ? 'B' : 'A'}${pad(whole(seq))}`;

/** Số thứ tự của một mã phiếu bán thuộc đúng dãy này (nhận cả mã bill Z); không thuộc ⇒ 0. */
export function saleSeqOf(code: string, shop: string, style: CodeStyle): number {
  const m = code.startsWith(shop) ? /^([A-Z])([A-Z])(\d{5})Z?$/.exec(code.slice(shop.length)) : null;
  if (!m) return 0;
  const band = (m[1]!.charCodeAt(0) - A) * 26 + m[2]!.charCodeAt(0) - A, [first, last] = BANDS[style], n = Number(m[3]);
  return band < first || band > last || n < 1 ? 0 : (band - first) * BAND + n;
}
export function returnSeqOf(code: string, shop: string, style: CodeStyle): number {
  const m = code.startsWith(`${shop}.`) ? /^([AB])(\d{5,})$/.exec(code.slice(shop.length + 1)) : null;
  return m && m[1] === (style === 'bt' ? 'B' : 'A') ? Number(m[2]) : 0;
}

// [2026-12-28 07:46 PM Johnny Chu - Chu Hoàng Anh] L3-MA-THU-CHI — mã phiếu thu, phiếu chi: {mã cửa hàng}T01K234, {mã cửa hàng}C01K234, tròn 12 ký tự (open-pos@104b3075:includes/class-tgs-pos-sale-code.php:1919-1990).
//   Cặp (chữ, dãy số) suy thẳng từ số chạy. OpenPOS đặt chữ ở chỗ ngẫu nhiên; Kiot luôn đặt sau hai chữ số nên cùng số chạy chỉ có một cách viết.
export type CashKind = 'receipt' | 'payment';
const CASH_MARK: Record<CashKind, string> = { receipt: 'T', payment: 'C' }, CASH_LETTERS = 'ADEFGHJKLMNPQRSUVWXY', CASH_LENGTH = 12;
const cashDigits = (shop: string) => CASH_LENGTH - shop.length - 2;
export function cashCode(shop: string, kind: CashKind, seq: number): string {
  const n = whole(seq) - 1, digits = cashDigits(shop), per = 10 ** digits, band = Math.floor(n / per);
  // hết 20 chữ thì số dài thêm một chữ số, không chặn bán
  const [letter, num] = band < CASH_LETTERS.length ? [CASH_LETTERS[band]!, String(n % per).padStart(digits, '0')] : ['A', String(n)];
  return `${shop}${CASH_MARK[kind]}${num.slice(0, 2)}${letter}${num.slice(2)}`;
}
/** Số chạy của một mã thu, chi thuộc đúng cửa hàng; chữ nằm ở đâu cũng đọc được (mã OpenPOS). Không thuộc ⇒ 0. */
export function cashSeqOf(code: string, shop: string, kind: CashKind): number {
  const head = `${shop}${CASH_MARK[kind]}`, m = code.startsWith(head) ? /^(\d+)([A-Z])(\d+)$/.exec(code.slice(head.length)) : null;
  if (!m) return 0;
  const num = m[1]! + m[3]!, digits = cashDigits(shop), band = CASH_LETTERS.indexOf(m[2]!);
  if (band < 0 || num.length < digits || num.length > 15) return 0;
  return num.length > digits ? Number(num) + 1 : band * 10 ** digits + Number(num) + 1;
}
