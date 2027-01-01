// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 02:19 PM Johnny Chu - Chu Hoàng Anh] L2-HAN-MUC-GUI-BU — hết hạn mức chỉ là lý do chờ duyệt khi phiếu đã in khác số máy chủ tính; máy đã kẹp đúng hạn mức thì đơn khớp (POS-RULE-107).
// [2026-12-28 10:51 PM Johnny Chu - Chu Hoàng Anh] P-OFF-MAY-CHU — tính lại đơn lập lúc mất mạng theo dữ liệu của giờ lập đơn rồi so với kết quả máy bán đã in. PORT open-ketoan@e387cf7f4:modules/pos/api/domain/offline-review.ts; Kiot tính theo giờ lập đơn thay vì giờ nhận.
import type { ActionContext } from '@bizcity/platform/core/actions';
import { AppError } from '@bizcity/platform/core/errors';
import { DecimalError, quoteSale, SaleRuleError, toScaled, type Quote, type QuoteLineInput } from '@open-kiot/retail-kernel';
import { splitYoungGifts } from '../ban-hang/bill-z.js';
import { customerCode, promote, type PromoResult } from '../ban-hang/khuyen-mai.js';
import { loadItems, type QuayBan, type Tx } from '../ban-hang/nap.js';
import { assertQtyDecimals } from '../ban-hang/so-le.js';
import type { ResultLine, SubmitIn } from './khuon.js';
import type { Reason, Reasons } from './ly-do.js';
import { historyGaps, programGaps } from './lich-su.js';

export interface Recomputed { quote: Quote; promo: PromoResult | null; young: ReadonlySet<string> }
const OF_CODE: Record<string, Reason> = { ITEM_NOT_SELLABLE: 'ITEM_NOT_SELLABLE', ITEM_NOT_FOR_SALE: 'ITEM_NOT_SELLABLE', UNIT_INVALID: 'UNIT_MISMATCH', PRICE_MISSING: 'PRICE_MISMATCH', TAX_CODE_INVALID: 'TAX_MISMATCH' };

/** Báo giá lại từ giỏ. Không tính được thì ghi lý do và trả null: đơn vẫn ghi theo số đã thu. */
export async function recompute(ctx: ActionContext, quay: QuayBan, i: SubmitIn, at: Date, channel: { code: string; kind: string }, why: Reasons, skuOf: (id: string) => string): Promise<Recomputed | null> {
  const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, c = i.cart, ids = c.lines.map((l) => l.item_id);
  for (const id of await historyGaps(tx, t, ids, quay.kho, at)) why.add('HISTORY_MISSING', 'Máy chủ không có giá, thuế ở giờ lập đơn', skuOf(id));
  if (c.promo && (await programGaps(tx, t, at)).length) why.add('HISTORY_MISSING', 'Máy chủ không có nội dung khuyến mại ở giờ lập đơn');
  const items = await loadItems(tx, t, ids, quay.kho, at);
  try { await assertQtyDecimals(tx, t, c.lines, items); } catch (e) { if (!(e instanceof AppError)) throw e; why.add('QTY_DECIMAL', e.message); }
  const lines: QuoteLineInput[] = c.lines.map((l) => ({ lineKey: l.line_key, itemId: l.item_id, unit: l.unit, qty: l.qty, discountGross: l.discount_gross, isGift: l.is_gift, zBill: l.bill_z }));
  try {
    const base = quoteSale(lines, items);
    if (!c.promo) return { quote: base, promo: null, young: new Set() };
    const promo = await promote(ctx, quay, { ...c.promo, auto_select: false }, lines, base, items, { code: customerCode(c), name: c.partner_name ?? '', phone: c.partner_phone ?? '' }, channel, false, at);
    if (promo.needCustomer.length) why.add('PROMO_MISMATCH', promo.needCustomer[0]!.text);
    if (promo.spent.length) why.add('PROMO_QUOTA', promo.spent[0]!.text);
    if (c.promo.selected.some((k) => !promo.outcome.selected.includes(k))) why.add('PROMO_MISMATCH', 'Có chương trình máy đã áp mà giỏ này không đủ điều kiện ở giờ lập đơn');
    return { ...(await splitYoungGifts(tx, t, quoteSale(promo.lines, promo.items), promo)), promo };
  } catch (e) {
    if (!(e instanceof SaleRuleError || e instanceof DecimalError)) throw e;
    const code = e instanceof SaleRuleError ? e.code : '', id = e instanceof SaleRuleError && c.lines.find((l) => l.line_key === e.lineKey)?.item_id;
    why.add(OF_CODE[code] ?? 'PRICE_MISMATCH', e.message, id ? skuOf(id) : undefined);
    return null;
  }
}

const same = (a: string, b: string, scale: number) => toScaled(a, scale) === toScaled(b, scale);
/** So từng dòng, từng chương trình và tổng. Khác bill Z không phải lý do: máy bán không biết tuổi sản phẩm. */
export function compare(now: Recomputed, r: SubmitIn['result'], why: Reasons, skuOf: (id: string) => string): void {
  const mine = new Map(now.quote.lines.map((l) => [l.lineKey, l])), promoLines = new Set((now.promo?.uses ?? []).map((u) => u.lineKey));
  for (const l of r.lines) {
    const s = mine.get(l.line_key), sku = skuOf(l.item_id), byPromo = promoLines.has(l.line_key) || l.program_ids.length > 0;
    if (!s || s.itemId !== l.item_id || s.isGift !== l.is_gift || !same(s.unitQty, l.qty, 4)) { why.add('PROMO_MISMATCH', 'Dòng hàng hoặc quà khác với kết quả máy chủ tính lại', sku); continue; }
    if (s.unit !== l.unit || !same(s.unitRatio, l.unit_ratio, 6)) why.add('UNIT_MISMATCH', 'Đơn vị tính hoặc tỉ lệ quy đổi khác', sku);
    if (!same(s.unitPriceGross, l.unit_price_gross, 2)) why.add('PRICE_MISMATCH', 'Đơn giá khác giá máy chủ ở giờ lập đơn', sku);
    if (!same(s.discountGross, l.discount_gross, 2)) byPromo ? why.add('PROMO_MISMATCH', 'Tiền giảm của chương trình khác', sku) : why.add('PRICE_MISMATCH', 'Tiền giảm của dòng khác', sku);
    if (s.taxCode !== l.tax_code) why.add('TAX_MISMATCH', 'Mã thuế khác mã thuế máy chủ ở giờ lập đơn', sku);
  }
  const keys = new Set(r.lines.map((l: ResultLine) => l.line_key));
  for (const l of now.quote.lines) if (!keys.has(l.lineKey)) why.add('PROMO_MISMATCH', 'Phiếu đã in thiếu dòng máy chủ tính ra', l.sku);
  const used = new Set((now.promo?.uses ?? []).map((u) => u.programId)), sent = new Map(r.programs.map((p) => [p.program_id, p]));
  for (const id of used) {
    const p = sent.get(id), v = now.promo!.loaded.versionOf(id);
    if (!p) why.add('PROMO_MISMATCH', 'Phiếu đã in thiếu chương trình máy chủ áp');
    else if (p.version !== v.version || p.hash !== v.hash) why.add('PROMO_VERSION_STALE', 'Máy bán dùng bản chương trình không phải bản hiệu lực lúc lập đơn');
  }
  const applied = new Set([...used, ...(now.promo?.outcome.applied ?? []).map((a) => a.programId)]);
  if (r.programs.some((p) => !applied.has(p.program_id))) why.add('PROMO_MISMATCH', 'Phiếu đã in có chương trình máy chủ không áp');
  if (!same(now.quote.totals.total, r.total, 2)) why.add('TOTAL_MISMATCH', `Máy chủ tính ${now.quote.totals.total}, máy bán đã thu ${r.total}`);
  if (now.promo?.limits.length && why.has('PROMO_MISMATCH', 'TOTAL_MISMATCH')) why.add('PROMO_QUOTA', now.promo.limits[0]!.text);
}
