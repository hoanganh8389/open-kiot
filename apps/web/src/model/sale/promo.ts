// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:59 PM Johnny Chu - Chu Hoàng Anh] L1-KM — MODEL thuần: lựa chọn khuyến mại của một hoá đơn. Máy bán chỉ giữ dòng chọn, mã nhập, số quà hạ tay; tiền giảm và số quà do kiot.sale.quote tính (retail.promotion).
//   Theo open-pos@104b3075:react/src/features/promotions/{promoTable,usePromotions,coupons}.ts: giỏ đổi thì máy tự chọn lại, thu ngân vừa bỏ chọn thì không.
import { divRound, SCALE, toScaled } from '@open-kiot/retail-kernel';
import type { CustomerField } from '../customers/form';
import { cleanReason } from './manual';
import { isLocked, tabById, type CartState, type CartTab } from './cart';

export interface PromoRow { key: string; program_id: string; code: string; name: string; type: 'discount' | 'gift' | 'cheapest' | 'bundle'; sku: string; item_name: string; unit: string; gift_qty: string; choice_group: string | null; /** Nhóm phải chọn đủ mấy món; không có = 1. */ choose?: number; selected: boolean; blocked: '' | 'out_of_stock' | 'conflict'; gift_stock?: string | null; list_price?: string | null; promo_price?: string | null; /** Mặt hàng và ĐVT quà bằng mấy ĐVT nhỏ nhất (L2-KHO-QUA-BAN). */ item_id?: string; gift_ratio?: string }
export interface PromoSkip { program_id: string; code: string; name: string; reason: string }
export interface PromoGift { key: string; line_key: string | null; program_id: string; sku: string; item_name: string; unit: string; qty: string; entitled: string; cut: '' | 'stock' | 'pool' | 'limit' }
export interface NeedCustomer { program_id: string; code: string; fields: CustomerField[] }
/** Phần khuyến mại của một lần báo giá. */
export interface PromoQuote {
  rows: PromoRow[]; selected: string[]; gifts: PromoGift[]; fingerprint: string;
  applied: { program_id: string; code: string; name: string; via_coupon: boolean; discount: string; /** Bản chương trình đã áp. */ version?: number; hash?: string }[];
  coupon_errors: { coupon: string; code: string; message: string }[];
  /** Chương trình bị kẹp vì hết hạn mức số lượng; câu do máy chủ viết. */
  limits?: { program_id: string; code: string; dropped: boolean; text: string }[];
  /** Chương trình đang chạy mà giỏ này không áp được; lý do do máy chủ viết. */
  skipped?: PromoSkip[];
  /** Chương trình đang áp mà khách của hoá đơn còn thiếu thông tin bắt buộc. */
  need_customer?: NeedCustomer[];
  /** Chương trình đang áp mà đã hết lượt; câu do máy chủ viết. */
  spent?: { program_id: string; code: string; text: string }[];
}
/** `cart` = giỏ lúc thu ngân tự chọn; giỏ còn y vậy thì máy không tự chọn thêm. */
export interface PromoPick { selected: string[]; cart?: string; coupons: string[]; giftQty: Record<string, number>; /** Lý do hạ quà, theo khoá suất quà. */ giftReason?: Record<string, string> }
export interface PromoAsk { selected: string[]; auto_select?: boolean; coupons: string[]; gift_qty: Record<string, number>; gift_reason?: Record<string, string>; fingerprint?: string }

const NONE: PromoPick = { selected: [], coupons: [], giftQty: {} };
export const pickOf = (t: Pick<CartTab, 'promo'>): PromoPick => t.promo ?? NONE;
const cartSig = (t: CartTab): string => JSON.stringify([t.lines.map((l) => [l.itemId, l.unit, l.qty, l.discount ?? 0, l.gift ?? false]), t.customer?.code ?? t.customer?.phone ?? '']);

export function quoteAsk(t: CartTab): PromoAsk {
  const p = pickOf(t);
  return { selected: p.selected, auto_select: p.cart !== cartSig(t), coupons: p.coupons, gift_qty: p.giftQty };
}
/** Lúc chốt gửi đúng những gì đang hiện; mã hỏng không gửi, dấu báo giá để máy chủ từ chối khi kết quả khác. */
export function confirmAsk(t: CartTab, q: PromoQuote): PromoAsk {
  const p = pickOf(t), bad = new Set(q.coupon_errors.map((e) => e.coupon));
  return { selected: q.selected, coupons: p.coupons.filter((c) => !bad.has(c)), gift_qty: p.giftQty, ...(p.giftReason ? { gift_reason: p.giftReason } : {}), fingerprint: q.fingerprint };
}

function change(s: CartState, tabId: string, f: (p: PromoPick, t: CartTab) => PromoPick): CartState {
  const t = tabById(s, tabId);
  return !t || isLocked(t) ? s : { ...s, tabs: s.tabs.map((x) => (x.id === tabId ? { ...x, promo: f(pickOf(x), x) } : x)) };
}

/** Chọn / bỏ một dòng. Nhóm quà đã đủ món thì món mới thay món chọn sớm nhất (PromotionPanel.tsx:70 của OpenPOS); `order` = thứ tự thu ngân đã chọn. */
export function toggled(rows: readonly PromoRow[], key: string, order: readonly string[] = []): string[] {
  const at = (r: PromoRow) => order.indexOf(r.key), row = rows.find((r) => r.key === key), on = rows.filter((r) => r.selected).sort((a, b) => at(a) - at(b));
  if (!row) return on.map((r) => r.key);
  if (row.selected) return on.filter((r) => r.key !== key).map((r) => r.key);
  const mine = row.choice_group === null ? [] : on.filter((r) => r.choice_group === row.choice_group && r.program_id === row.program_id), drop = mine.slice(0, Math.max(0, mine.length + 1 - (row.choose ?? 1)));
  return [...on.filter((r) => !drop.includes(r)).map((r) => r.key), key];
}
export const pickRows = (s: CartState, tabId: string, selected: string[]): CartState => change(s, tabId, (p, t) => ({ ...p, selected, cart: cartSig(t) }));

export const couponOf = (text: string): string => text.trim().toUpperCase();
export const addCoupon = (s: CartState, tabId: string, text: string): CartState => change(s, tabId, (p) => { const c = couponOf(text); return !c || p.coupons.includes(c) ? p : { ...p, coupons: [...p.coupons, c] }; });
export const dropCoupon = (s: CartState, tabId: string, code: string): CartState => change(s, tabId, (p) => ({ ...p, coupons: p.coupons.filter((c) => c !== code) }));
/** Hạ số quà kèm lý do; đủ mức chương trình cho thì bỏ cả số sửa tay lẫn lý do. */
export const lowerGift = (s: CartState, tabId: string, key: string, qty: number, entitled: number, reason?: string): CartState => change(s, tabId, ({ giftReason, ...p }) => {
  const { [key]: _old, ...rest } = p.giftQty, { [key]: before, ...why } = giftReason ?? {}, own = cleanReason(reason) ?? before, low = qty < entitled;
  const reasons = low && own ? { ...why, [key]: own } : why;
  return { ...p, giftQty: low ? { ...rest, [key]: Math.max(0, Math.trunc(qty)) } : rest, ...(Object.keys(reasons).length ? { giftReason: reasons } : {}) };
});
// [2026-12-28 03:38 AM Johnny Chu - Chu Hoàng Anh] L1-LY-DO-QUA — ADAPT open-pos@104b3075:react/src/features/checkout/checkout.ts:59 (isLoweredGift, missingReason)
/** Quà thu ngân đã hạ mà chưa có lý do (giỏ lưu từ bản cũ). Quà bị cắt vì hết hạn mức thì máy tự ghi lý do. */
export const giftsNoReason = (t: Pick<CartTab, 'promo'>, gifts: readonly PromoGift[]): PromoGift[] => {
  const p = pickOf(t);
  return gifts.filter((g) => g.cut !== 'limit' && Number(g.qty) < Number(g.entitled) && (p.giftQty[g.key] ?? Infinity) < Number(g.entitled) && !cleanReason(p.giftReason?.[g.key]));
};

/** Nhóm quà của chương trình đang áp mà chưa chọn đủ món (nhóm còn quà có tồn). */
export function pendingCount(rows: readonly PromoRow[]): number {
  const groups = new Map<string, PromoRow[]>();
  for (const r of rows) if (r.choice_group) { const k = `${r.program_id}|${r.choice_group}`; groups.set(k, [...(groups.get(k) ?? []), r]); }
  return [...groups.values()].filter((g) => g.filter((r) => r.selected).length < (g[0]!.choose ?? 1) && g.some((r) => r.blocked !== 'out_of_stock')
    && rows.some((r) => r.program_id === g[0]!.program_id && r.selected)).length;
}
// [2026-12-28 04:16 AM Johnny Chu - Chu Hoàng Anh] L1-BANG-KM — ADAPT open-pos@104b3075:react/src/features/promotions/promoTable.ts:161,185 (typeLabel, pendingCount)
/** Quà thu ngân đã chọn mà vừa hết tồn: máy chủ không tặng nữa, thu ngân phải tự bỏ rồi mới thu tiền. */
export const goneGifts = (rows: readonly PromoRow[], picked: readonly string[]): PromoRow[] => rows.filter((r) => !r.selected && r.blocked === 'out_of_stock' && picked.includes(r.key));
/** Phần trăm giảm của dòng giá, tròn số; không giảm hoặc chưa tới nửa phần trăm ⇒ 0. */
export function offPct(r: Pick<PromoRow, 'list_price' | 'promo_price'>): number {
  const list = toScaled(r.list_price ?? '0', SCALE.money), now = toScaled(r.promo_price ?? '0', SCALE.money);
  return r.promo_price == null || list <= 0n || now >= list ? 0 : Number(divRound((list - now) * 100n, list));
}
export const filterSkips = (rows: readonly PromoSkip[], text: string): PromoSkip[] => { const k = fold(text.trim()); return rows.filter((r) => [r.name, r.code].some((x) => fold(x).includes(k))); };
export const rowsSig = (rows: readonly PromoRow[]): string => rows.map((r) => r.key).sort().join('|');
/** Bấm Thanh toán có phải xem bảng khuyến mại trước không: còn nhóm chưa chọn, hoặc có dòng thu ngân chưa mở xem. */
export const needsReview = (rows: readonly PromoRow[], seen: string | undefined): boolean => pendingCount(rows) > 0 || (rows.length > 0 && rowsSig(rows) !== seen);

/** Bỏ dấu, chữ thường: gõ "sua" vẫn khớp "Sữa". */
const fold = (x: string): string => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
export const filterRows = (rows: readonly PromoRow[], text: string): PromoRow[] => {
  const k = fold(text.trim());
  return rows.filter((r) => [r.sku, r.item_name, r.name, r.code].some((x) => fold(x).includes(k)));
};

/** Cách bổ sung: khách lẻ thì chọn khách; khách đã lưu thì mở hộp Sửa khách; khách vừa gõ, chưa lưu thì mở hộp Thêm khách. Hộp Sửa khách không đổi SĐT, và cửa hàng có thể tắt sửa khách: khi đó chỉ còn cách chọn khách khác. */
export type NeedFix = 'pick' | 'edit' | 'add' | 'other' | 'off';
export function needFix(fields: readonly CustomerField[], c: { chosen: boolean; locked: boolean; canEdit: boolean; isNew: boolean }): NeedFix {
  if (c.locked) return 'off';
  if (!c.chosen) return 'pick';
  if (c.isNew) return 'add';
  return c.canEdit && !fields.includes('phone') ? 'edit' : 'other';
}
