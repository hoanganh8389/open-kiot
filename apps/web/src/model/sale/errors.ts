// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 11:06 AM Johnny Chu - Chu Hoàng Anh] P3-2 — MODEL thuần: lỗi máy chủ ⇒ câu cho thu ngân theo MÃ (không so câu chữ), kèm dòng hàng liên quan để tô đỏ. Mã lạ ⇒ giữ câu của máy chủ + mã.
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import type { CartLine } from './cart';
import { errorCode, type ServerError } from './attempt';
import { showMoney, showQty, type Fmt } from './money';

export interface CashierError { code: string; title: string; hint?: string; lineKeys: string[] }

/** Mã có câu riêng trong bộ chữ kiot-sale (err.<MÃ> và err.<MÃ>.hint). */
export const KNOWN = [
  'PRICE_CHANGED', 'PROMO_CHANGED', 'PROMO_NEED_CUSTOMER', 'STOCK_INSUFFICIENT', 'INVOICED_STOCK_SHORT', 'SHIFT_REQUIRED', 'CUTOVER_NO_SELL', 'QUAY_NOT_ASSIGNED', 'QUAY_OFF', 'QUAY_NO_KHO', 'BRANCH_OUT_OF_SCOPE',
  'PRICE_MISSING', 'ITEM_NOT_SELLABLE', 'ITEM_NOT_FOR_SALE', 'UNIT_INVALID', 'QTY_INVALID', 'QTY_WHOLE', 'QTY_DECIMALS', 'PAYMENT_MISMATCH', 'TENDERED_TOO_LOW', 'NETWORK_ERROR', 'INTERNAL_ERROR',
  'BAD_PHONE', 'PARTNER_UNUSABLE', 'MISSING_NAME', 'UNKNOWN_CUSTOMER', 'DEBT_OFF', 'DEBT_NEED_CUSTOMER', 'MANUAL_REASON_REQUIRED', 'MANUAL_DENIED', 'LINE_AMOUNT_INVALID', 'QR_EXPIRED', 'SALE_VOIDED', 'CANCEL_COMPLETED',
  'UNAUTHORIZED', 'FORBIDDEN', 'IDEMPOTENCY_CONFLICT', 'SHIFT_ALREADY_OPEN', 'SHIFT_CLOSED', 'SHIFT_BLOCKED', 'CASH_COUNT_INVALID', 'CASH_COUNT_MISMATCH', 'RATE_LIMITED',
  'SALE_NOT_RETURNABLE', 'RETURN_EXPIRED', 'RETURN_APPROVAL_NOTE', 'RETURN_REASON', 'RETURN_EMPTY', 'RETURN_QTY', 'RETURN_GIFT_REQUIRED', 'EXCHANGE_LOWER', 'EXCHANGE_NO_QR', 'EXCHANGE_NO_QR_WAIT', 'EXCHANGE_CUSTOMER', 'SALE_WINDOW_CLOSED', 'BELOW_MIN_TOTAL', 'POINTS_SHORT', 'VOUCHER_USED', 'SALE_PENDING_REVIEW',
] as const;

export function cashierError(err: unknown, lines: readonly CartLine[], t: ShellT, f: Fmt = {}): CashierError {
  const e = (err ?? {}) as ServerError;
  const code = errorCode(err);
  const d = e.details ?? {};
  // voucher: câu máy chủ nêu đúng mã, đơn đã dùng, ngày; ở đây chỉ nối hướng xử lý (shopVoucher.ts:122 của OpenPOS)
  if (code.startsWith('VOUCHER_') && e.message) { const own = t(`err.${code}.hint`); return { code, title: e.message, hint: own === `err.${code}.hint` ? t('err.VOUCHER.hint') : own, lineKeys: [] }; }
  if (!(KNOWN as readonly string[]).includes(code)) return { code, title: e.message || t('err.OTHER'), lineKeys: [] };
  const items = Array.isArray(d.items) ? (d.items as { item_id: string; available?: string; need?: string }[]) : [];
  const ids = new Set(items.map((i) => i.item_id));
  const lineKeys = Array.isArray(d.line_keys) ? d.line_keys.map(String) : typeof d.line_key === 'string' ? [d.line_key] : lines.filter((l) => ids.has(l.itemId)).map((l) => l.key);
  const named = items.map((i) => {
    const name = lines.find((l) => l.itemId === i.item_id)?.name ?? i.item_id;
    return i.available === undefined ? name : t('err.stock_item', { name, available: showQty(i.available, f), need: showQty(i.need ?? '0', f) });
  });
  const params = {
    min: showMoney(typeof d.min === 'string' ? d.min : null, f), sale_no: String(d.sale_no ?? ''), open: String(d.open ?? ''), close: String(d.close ?? ''), quay: String(d.quay ?? ''), state: String(d.state ?? ''), total: showMoney(typeof d.total === 'string' ? d.total : null, f), items: named.join('; '),
    line: lines.find((l) => l.key === d.line_key)?.name ?? '', unit: lines.find((l) => l.key === d.line_key)?.unit ?? '',
  };
  const hintKey = `err.${code}.hint`;
  const hint = t(hintKey, params);
  return { code, title: t(`err.${code}`, params), ...(hint === hintKey ? {} : { hint }), lineKeys };
}
