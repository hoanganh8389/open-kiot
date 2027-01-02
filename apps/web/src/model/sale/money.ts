// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 11:10 AM Johnny Chu - Chu Hoàng Anh] P3-2 — MODEL thuần: hiện và đọc số tiền trên màn bán. Chuỗi thập phân của máy chủ ⇄ chữ trên màn; cộng trừ bằng bigint của retail-kernel (không float).
//   Chỉ xem trước (tiền thối, phần còn thiếu); số chính thức là của máy chủ (ADR-0006 mục 4).
import { money, parseNum, qty } from '@bizcity/web-shell/format';
import { SCALE, fromScaled, qtyFits, toScaled } from '@open-kiot/retail-kernel';
import { readAmount } from '../amount';

export type Fmt = { locale?: string };
const M = (v: string) => toScaled(v, SCALE.money);
const S = (v: bigint) => fromScaled(v, SCALE.money);

export const showMoney = (v: string | null | undefined, f: Fmt = {}): string => (v === null || v === undefined ? '' : money(Number(v), { ...f, decimals: /\.\d*[1-9]/.test(v) }));
export const showQty = (v: string, f: Fmt = {}): string => qty(Number(v), f);

// [2027-01-02 05:22 PM Johnny Chu - Chu Hoàng Anh] GIA-GO-TAY — đọc chặt: gõ mơ hồ ("55,000") thì coi như chưa đọc được; trước đây thành 55 đồng.
/** Chữ người dùng gõ ⇒ chuỗi thập phân không âm; trống hoặc không đọc được ⇒ null. */
export function readMoney(text: string, f: Fmt = {}): string | null {
  const v = readAmount(text, SCALE.money, f.locale);
  return v === null || !Number.isSafeInteger(Math.trunc(Number(v))) ? null : S(M(v));
}
/** Số lượng nguyên: đếm tờ tiền, nhận hàng, và ĐVT không bán số lẻ. */
export function readQty(text: string, f: Fmt = {}): string | null {
  const n = parseNum(text, SCALE.qty, f);
  return n === null || n <= 0 || n > 1e9 || !Number.isInteger(n) ? null : String(n);
}

// [2026-12-28 02:09 AM Johnny Chu - Chu Hoàng Anh] L1-SO-LE — số lượng của dòng bán theo số chữ số lẻ cho phép. PORT open-pos@104b3075:react/src/shared/ui/parseQty.ts.
/** Ô được gõ số lẻ thì chấm và phẩy đều là dấu thập phân ("0.250" là 0,25 chứ không phải 250); quá số chữ số lẻ ⇒ null, giữ số cũ. */
export function readSaleQty(text: string, decimals: number, f: Fmt = {}): string | null {
  if (decimals === 0) return readQty(text, f);
  const s = text.replace(/\s/g, '').replace(',', '.');
  if (!/^\d{1,9}(\.\d+)?$/.test(s)) return null;
  const v = s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return (v.split('.')[1]?.length ?? 0) > decimals || !qtyFits(v, decimals) || Number(v) <= 0 ? null : fromScaled(toScaled(v, SCALE.qty), SCALE.qty);
}
/** Số trong ô được gõ số lẻ: không ngăn hàng nghìn, để đọc lại đúng số đang hiện. */
export const plainQty = (v: string, f: Fmt = {}): string => v.replace('.', showQty('1.5', f)[1] ?? ',');

export const minus = (a: string, b: string): string => S(M(a) - M(b));
export const sum = (xs: readonly string[]): string => S(xs.reduce((t, x) => t + M(x), 0n));
export const sign = (a: string): -1 | 0 | 1 => { const v = M(a); return v < 0n ? -1 : v > 0n ? 1 : 0; };
export const abs = (a: string): string => a.replace(/^-/, '');

/** Gợi ý tiền khách đưa: đúng số, rồi làm tròn lên theo các bậc tiền (open-pos@104b3075:react/src/features/checkout/checkout.ts:175 quickCashAmounts). */
export function quickCash(total: string): string[] {
  const t = M(total);
  if (t <= 0n) return [];
  const out = new Set<bigint>([t]);
  for (const step of [10_000n, 50_000n, 100_000n, 200_000n, 500_000n]) {
    const s = step * 100n;
    out.add(((t + s - 1n) / s) * s);
  }
  return [...out].slice(0, 5).map(S);
}
export const sumQty = (xs: readonly string[]): string => fromScaled(xs.reduce((t, x) => t + toScaled(x, SCALE.qty), 0n), SCALE.qty);
