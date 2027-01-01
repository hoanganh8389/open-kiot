// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-01 11:05 PM Johnny Chu - Chu Hoàng Anh] P2-1 — số thập phân dạng chuỗi ↔ bigint theo thang, không qua JS number (ràng buộc 8, ADR-0011).
//   Chuỗi vào phải là số thập phân thuần (không mũ, không hex, không khoảng trắng giữa); quá số lẻ của thang ⇒ lỗi, không làm tròn ngầm.

// [2027-01-01 05:02 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — thêm thang của đơn giá: gồm thuế 4 số lẻ (kiot_gia.gia), trước thuế 6 số lẻ
/** Thang dùng chung: tiền 2 số lẻ (xu), số lượng 4 số lẻ, tỉ lệ ĐVT 6 số lẻ, thuế suất 2 số lẻ (% × 100), đơn giá gồm thuế 4, đơn giá trước thuế 6. */
export const SCALE = { money: 2, qty: 4, ratio: 6, rate: 2, unitPrice: 4, netPrice: 6 } as const;

const DECIMAL_RE = /^-?\d+(\.\d+)?$/;

export class DecimalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DecimalError';
  }
}

/** "12.5" với thang 2 ⇒ 1250n. Không nhận number để tránh lọt float từ chỗ gọi. */
export function toScaled(value: string, scale: number): bigint {
  const s = value.trim();
  if (!DECIMAL_RE.test(s)) throw new DecimalError(`Không phải số thập phân: "${value}"`);
  const neg = s.startsWith('-');
  const [intPart, frac = ''] = s.replace('-', '').split('.') as [string, string?];
  if (frac.length > scale) throw new DecimalError(`"${value}" có quá ${scale} chữ số lẻ`);
  const v = BigInt(intPart + frac.padEnd(scale, '0'));
  return neg ? -v : v;
}

/** 1250n với thang 2 ⇒ "12.5" (bỏ số 0 thừa sau dấu chấm). */
export function fromScaled(value: bigint, scale: number): string {
  if (scale === 0) return value.toString();
  const neg = value < 0n;
  const digits = (neg ? -value : value).toString().padStart(scale + 1, '0');
  const out = `${digits.slice(0, -scale)}.${digits.slice(-scale)}`.replace(/\.?0+$/, '');
  return neg && out !== '0' ? `-${out}` : out;
}

/** Chia làm tròn nửa xa số 0 (như PHP round và roundMoney của open-ketoan). */
export function divRound(n: bigint, d: bigint): bigint {
  if (d === 0n) throw new DecimalError('Chia cho 0');
  const neg = (n < 0n) !== (d < 0n);
  const an = n < 0n ? -n : n;
  const ad = d < 0n ? -d : d;
  let q = an / ad;
  if ((an % ad) * 2n >= ad) q += 1n;
  return neg ? -q : q;
}
