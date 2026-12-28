// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:59 PM Johnny Chu - Chu Hoàng Anh] L1-KM — CONTROLLER khuyến mại của hoá đơn đang mở: khung nhanh, bảng chọn, mã giảm giá, và lúc nào phải xem bảng trước khi trả tiền.
import { useEffect, useState } from 'react';
import type { CartTab } from '../../model/sale/cart';
import { addCoupon, dropCoupon, giftsNoReason, goneGifts, lowerGift, needsReview, pendingCount, pickOf, pickRows, rowsSig, toggled, type PromoGift, type PromoRow } from '../../model/sale/promo';
import type { PayChoice } from '../../model/sale/split';
import type { CartHandle } from './useCart';
import type { QuoteState } from './useQuote';

export function usePromo(cart: CartHandle, tab: CartTab, quote: QuoteState) {
  const [panel, setPanel] = useState(false);
  /** Bảng đang mở thuộc về một hoá đơn; `next` = hình thức trả tiền đang chờ xem xong. */
  const [sheet, setSheet] = useState<{ tabId: string; next: PayChoice | null } | null>(null);
  const [seen, setSeen] = useState<Record<string, string>>({});
  /** Số quà vừa gõ, chờ lý do; thuộc về hoá đơn đang mở. */
  const [lowering, setLowering] = useState<{ tabId: string; gift: PromoGift; qty: number } | null>(null);
  const got = quote.status === 'ok' ? quote.quote.promo : quote.status === 'loading' ? quote.last?.promo : null;
  const rows: PromoRow[] = got?.rows ?? [];
  const ready = quote.status === 'ok';
  const open = sheet?.tabId === tab.id;
  const sig = rowsSig(rows);
  useEffect(() => { if (open && ready) setSeen((x) => (x[tab.id] === sig ? x : { ...x, [tab.id]: sig })); }, [open, ready, sig, tab.id]);
  const { apply } = cart, picked = pickOf(tab), asked = lowering?.tabId === tab.id ? lowering : null, gone = goneGifts(rows, picked.selected).map((r) => r.key);
  return {
    got, rows, ready, panel, open, next: open ? sheet!.next : null, coupons: picked.coupons,
    count: got?.applied.length ?? 0, pending: pendingCount(rows) + gone.length, skipped: got?.skipped ?? [],
    /** Quà đang chọn mà vừa hết tồn: còn dòng nào thì chưa thu tiền được. */
    isGone: (key: string) => gone.includes(key),
    /** Báo giá đúng giỏ này đang đòi thông tin khách: không mở hộp trả tiền, không lập đơn chờ chuyển khoản. */
    lacks: ready && (got?.need_customer?.length ?? 0) > 0,
    /** Còn chương trình hết lượt: báo, không mở hộp trả tiền (SaleScreen.tsx:233 của OpenPOS). */
    spent: ready && (got?.spent?.length ?? 0) > 0,
    /** Có báo giá đúng giỏ này và khuyến mại chưa được xem xong. */
    due: ready && (gone.length > 0 || needsReview(rows, seen[tab.id])),
    togglePanel: () => setPanel((x) => !x),
    openSheet: (next: PayChoice | null = null) => setSheet({ tabId: tab.id, next }),
    closeSheet: () => setSheet(null),
    toggle: (key: string) => apply((s) => pickRows(s, tab.id, gone.includes(key) ? rows.filter((r) => r.selected).map((r) => r.key) : toggled(rows, key, picked.selected))),
    addCoupon: (text: string) => apply((s) => addCoupon(s, tab.id, text)),
    dropCoupon: (code: string) => apply((s) => dropCoupon(s, tab.id, code)),
    /** Nâng đủ mức thì đổi ngay; hạ dưới mức thì hỏi lý do trước rồi mới đổi số (LegacyCartTable.tsx:315 của OpenPOS). */
    askGift: (gift: PromoGift, qty: number) => { if (qty >= Number(gift.entitled)) apply((s) => lowerGift(s, tab.id, gift.key, qty, Number(gift.entitled))); else setLowering({ tabId: tab.id, gift, qty }); },
    lowering: asked,
    saveLower: (reason: string) => { if (asked) apply((s) => lowerGift(s, tab.id, asked.gift.key, asked.qty, Number(asked.gift.entitled), reason)); setLowering(null); },
    closeLower: () => setLowering(null),
    reasonOf: (key: string) => picked.giftReason?.[key],
    noReason: giftsNoReason(tab, got?.gifts ?? []),
  };
}
export type Promo = ReturnType<typeof usePromo>;
