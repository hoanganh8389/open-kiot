// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-02 05:22 PM Johnny Chu - Chu Hoàng Anh] GIA-GO-TAY — MODEL thuần: đọc số tiền gõ tay cho mọi ô tiền của Kiot. Viết rõ thì đọc; mơ hồ hoặc sai nhóm thì trả null để màn báo, không đoán.
//   Khác parseNum của lõi: parseNum bỏ chữ ("55k" ⇒ 55), ghép nhóm sai ("12.34.56" ⇒ 123456) và đọc "55,000" ⇒ 55.

const dots = new Map<string, boolean>(); // kiem-dem: miễn — dấu thập phân của locale, tính từ mã
/** Locale viết số lẻ bằng dấu chấm (en-US). Không truyền ⇒ kiểu Việt Nam. */
const dotDecimal = (locale: string): boolean => {
  let v = dots.get(locale);
  if (v === undefined) dots.set(locale, v = new Intl.NumberFormat(locale).format(1.5).includes('.'));
  return v;
};

/**
 * Chữ gõ ⇒ chuỗi thập phân không âm ("55000", "92592.59"); trống, mơ hồ, quá `scale` chữ số lẻ ⇒ null.
 * Kiểu Việt Nam: "55.000" là 55000, "55,5" và "55.5" là 55,5. "55,000" có thể là 55 nghìn hoặc 55 đồng ⇒ null.
 */
export function readAmount(text: string, scale: number, locale = 'vi-VN'): string | null {
  let s = text.replace(/\s/g, '').replace(/(₫|đ|vnđ|vnd)$/i, '');
  if (dotDecimal(locale)) s = s.replace(/[.,]/g, (c) => (c === '.' ? ',' : '.'));
  const grouped = /^([1-9]\d{0,2}(?:\.\d{3})+)(?:,(\d+))?$/.exec(s), plain = /^(\d+)(?:([.,])(\d+))?$/.exec(s);
  let int: string, frac = '';
  if (grouped) { int = grouped[1]!.replace(/\./g, ''); frac = grouped[2] ?? ''; }
  else if (plain) {
    int = plain[1]!; frac = plain[3] ?? '';
    const short = /^[1-9]\d{0,2}$/.test(int);
    if (frac.length === 3 && Number(int) > 0 && (short || plain[2] === '.')) return null; // "55,000", "1234.567": ba số sau dấu thường là hàng nghìn
    if (frac.length > 3 && short && plain[2] === '.') return null; // "1.2500": nhóm nghìn gõ thừa số
  } else return null;
  frac = frac.replace(/0+$/, '');
  int = int.replace(/^0+(?=\d)/, '');
  return frac.length > scale || int.length > 15 ? null : frac ? `${int}.${frac}` : int;
}
