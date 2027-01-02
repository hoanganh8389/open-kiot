// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:50 PM Johnny Chu - Chu Hoàng Anh] L1-TRA — MODEL thuần: chọn hàng trả và tiền hoàn xem trước. Dùng thẳng luật của máy chủ (retail-kernel refundFor, requiredGiftReturns); số chính thức nằm ở phiếu máy chủ trả về.
//   Theo open-pos@104b3075:react/src/features/returns/ReturnDialog.tsx (kẹp số lượng, quà trả theo).
import { parseNum } from '@bizcity/web-shell/format';
import { SCALE, fromScaled, refundFor, requiredGiftReturns, toScaled, type ProgramGift, type ReturnableLine } from '@open-kiot/retail-kernel';
import type { Fmt } from '../sale/money';

export interface ReturnLine { key: string; itemId: string; name: string; sku: string; unit: string; gift: boolean; sold: string; returned: string; /** Còn trả được. */ left: string; /** Tiền dòng đã trả. */ total: string; refunded: string; /** Tỉ lệ ĐVT bán ra ĐVT gốc. */ ratio?: string; /** Quà của chương trình nào; không có = quà tay. */ program?: ProgramGift; /** Quà đổi điểm: không trả được. */ pointGift?: boolean }
export interface Picked { line: ReturnLine; qty: string; refund: string; /** Quà phải trả theo hàng mua. */ forced: boolean }

const Q = (v: string) => toScaled(v, SCALE.qty);
const whole = (v: string) => Q(v) % Q('1') === 0n;

/** Chữ gõ ở ô "Hoàn lần này" ⇒ số trong 0..còn trả được; không đọc được ⇒ 0. Dòng bán số lẻ thì trả được số lẻ (tối đa 3 chữ số). */
export function clampQty(text: string, l: ReturnLine, f: Fmt = {}): string {
  const n = parseNum(text, 3, f);
  if (n === null || !(n > 0)) return '0';
  const v = whole(l.sold) && whole(l.left) ? Math.floor(n) : n;
  if (v >= Number(l.left)) return l.left;
  return fromScaled(Q(v.toFixed(3)), SCALE.qty);
}

// [2027-01-02 05:32 PM Johnny Chu - Chu Hoàng Anh] TRA-QUA-SO — số gõ bị hạ về phần còn trả được thì màn phải nói, không hạ im lặng
/** Chữ gõ xin trả nhiều hơn phần còn trả được. */
export const overLeft = (text: string, l: ReturnLine, f: Fmt = {}): boolean => (parseNum(text, 3, f) ?? 0) > Number(l.left);

const server = (l: ReturnLine): ReturnableLine => ({ lineKey: l.key, itemId: l.itemId, isGift: l.gift, soldQty: l.sold, returnedQty: l.returned, returnableQty: l.left, lineTotal: l.total, refundedAmount: l.refunded, ...(l.ratio ? { unitRatio: l.ratio } : {}), ...(l.program ? { gift: l.program } : {}) });

/** Số trả của từng dòng (gồm quà phải trả theo) và tiền hoàn. */
export function planReturn(lines: readonly ReturnLine[], typed: Readonly<Record<string, string>>): { rows: Picked[]; picked: Picked[]; total: string } {
  const need = requiredGiftReturns(lines.map(server), new Map(lines.map((l) => [l.key, Q(typed[l.key] ?? '0')])));
  let total = 0n;
  const rows = lines.map((line) => {
    const own = Q(typed[line.key] ?? '0'), must = need.get(line.key) ?? 0n;
    const qty = fromScaled(own > must ? own : must, SCALE.qty);
    const refund = refundFor({ lineKey: line.key, itemId: line.itemId, qty: line.sold, gross: line.total, net: '0', tax: '0', taxRate: '0', isGift: line.gift }, { qty: line.returned, refund: line.refunded, net: '0' }, qty);
    total += refund;
    return { line, qty, refund: refund.toString(), forced: must > 0n };
  });
  return { rows, picked: rows.filter((r) => Q(r.qty) > 0n), total: total.toString() };
}

/** Đơn huỷ hoặc còn chờ tiền thì không trả hàng được. */
export const cannotReturn = (status: string): boolean => status === 'voided' || status === 'awaiting_payment';
/** Thiếu gì thì báo cái đó, theo đúng thứ tự của OpenPOS. */
export function missing(x: { picked: number; reason: string }): 'return_need_qty' | 'return_need_reason' | null {
  if (x.picked === 0) return 'return_need_qty';
  return x.reason.trim() ? null : 'return_need_reason';
}
