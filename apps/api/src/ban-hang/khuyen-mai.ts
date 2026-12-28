// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 01:09 PM Johnny Chu - Chu Hoàng Anh] L2-KM2 — khuyến mại trong báo giá và chốt đơn: nạp chương trình, tính bằng retail-kernel, ghi phần đã dùng. Máy khách chỉ gửi lựa chọn (dòng chọn, mã nhập, số quà hạ tay); tiền giảm và số quà luôn do máy chủ tính lại.
import { createHash } from 'node:crypto';
import { sql } from 'kysely';
import { z } from 'zod';
import type { ActionContext } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { applyPromoLimits, bundleGroups, computePromotions, findUnit, limitNote, fromScaled, normalizePhone, promoOrderLines, toScaled, WALK_IN, GIFT_REASON_MAX, type GiftShortfall, type LineLot, type PromoOutcome, type PromoUse, type Quote, type QuoteLineInput, type SaleItem } from '@open-kiot/retail-kernel';
import { memberTierOf } from '../diem/so-diem.js';
import { loadPrograms, type LoadedPrograms } from '../khuyen-mai/nap.js';
import { assertQuota, spentOf, type Spent } from '../khuyen-mai/luot.js';
import { assertCustomer, lineLots, needCustomer, soldLots, type BuyerInput, type NeedCustomer } from '../khuyen-mai/dieu-kien.js';
import { checkShortfalls } from './tang-thieu.js';
import { buyerByCode } from './ho-so-khach.js';
import { loadItems, type QuayBan, type Tx } from './nap.js';

const KEY = z.string().min(1).max(200);
export const promoIn = z.object({
  /** Khoá các dòng khuyến mại đang chọn (`promo.rows[].key` của lần báo giá trước). */
  selected: z.array(KEY).max(200).default([]),
  /** Báo giá: cho máy tự chọn chương trình giảm giá. Tắt khi thu ngân vừa bỏ chọn. Chốt đơn không tự chọn. */
  auto_select: z.boolean().default(true),
  coupons: z.array(z.string().trim().max(40)).max(10).default([]),
  gift_qty: z.record(KEY, z.number().int().min(0).max(1_000_000)).default({}),
  /** Lý do hạ quà, theo khoá suất quà (L1-LY-DO-QUA). */
  gift_reason: z.record(KEY, z.string().trim().max(GIFT_REASON_MAX)).default({}),
  /** Dấu của lần báo giá đang hiện; khuyến mại tính lại khác đi ⇒ PROMO_CHANGED. */
  fingerprint: z.string().max(64).optional(),
});
export type PromoIn = z.infer<typeof promoIn>;
const use = z.object({ line_key: z.string(), program_id: z.string(), code: z.string(), name: z.string(), via_coupon: z.boolean(), discount: z.string(), gift: z.boolean() });
export const promoUses = z.array(use);
// [2026-12-27 02:28 PM Johnny Chu - Chu Hoàng Anh] L2-KM3 — đơn gom theo bộ combo để in: phần của từng dòng trong bộ, và phần dư ngoài bộ (dòng không góp bộ nào thì không có ở đây)
const part = z.object({ line_key: z.string(), qty: z.string(), gross: z.string(), total: z.string() });
export const bundlesOut = z.object({ groups: z.array(z.object({ program_id: z.string(), code: z.string(), name: z.string(), times: z.number(), parts: z.array(part) })), rest: z.array(part) });
export const promoOut = z.object({
  rows: z.array(z.object({ key: z.string(), program_id: z.string(), code: z.string(), name: z.string(), type: z.enum(['discount', 'gift', 'cheapest', 'bundle']), sku: z.string(), item_name: z.string(), unit: z.string(), gift_qty: z.string(),
    choice_group: z.string().nullable(), /** Nhóm phải chọn đủ mấy món; không có = 1. */ choose: z.number().optional(), selected: z.boolean(), blocked: z.enum(['', 'out_of_stock', 'conflict']),
    /** Tồn của quà theo ĐVT quà; giá đang bán và giá sau khuyến mại của dòng giảm giá (L1-BANG-KM). */ gift_stock: z.string().nullable(), list_price: z.string().nullable(), promo_price: z.string().nullable(),
    /** Mặt hàng của dòng và ĐVT quà bằng mấy ĐVT nhỏ nhất, để chuyển hàng sang kho quà (L2-KHO-QUA-BAN). */ item_id: z.string(), gift_ratio: z.string() })),
  selected: z.array(z.string()),
  applied: z.array(z.object({ program_id: z.string(), code: z.string(), name: z.string(), via_coupon: z.boolean(), discount: z.string(), /** Ưu đãi theo hạng không giảm tiền: số điểm để hiện. */ points: z.number().optional() })),
  coupon_errors: z.array(z.object({ coupon: z.string(), code: z.string(), message: z.string() })),
  gifts: z.array(z.object({ key: z.string(), line_key: z.string().nullable(), program_id: z.string(), sku: z.string(), item_name: z.string(), unit: z.string(), qty: z.string(), entitled: z.string(), cut: z.enum(['', 'stock', 'pool', 'limit']) })),
  /** Chương trình bị kẹp vì hết hạn mức số lượng; `dropped` = không còn áp cho đơn này. */
  limits: z.array(z.object({ program_id: z.string(), code: z.string(), dropped: z.boolean(), text: z.string() })),
  hints: z.array(z.object({ program_id: z.string(), code: z.string(), text: z.string() })),
  /** Chương trình đang chạy mà giỏ này không áp được, kèm lý do (L1-BANG-KM). */
  skipped: z.array(z.object({ program_id: z.string(), code: z.string(), name: z.string(), reason: z.string() })),
  /** Chương trình đang áp cần thêm thông tin khách; còn dòng nào thì chưa chốt được đơn. */
  need_customer: z.array(z.object({ program_id: z.string(), code: z.string(), fields: z.array(z.string()), text: z.string() })),
  /** Chương trình đang áp mà đã hết lượt ở cửa hàng hoặc của khách; còn dòng nào thì chưa chốt được đơn (L1-LUOT-KM). */
  spent: z.array(z.object({ program_id: z.string(), code: z.string(), scope: z.enum(['shop', 'customer']), quota: z.number(), used: z.number(), text: z.string() })),
  fingerprint: z.string(),
});

const vn = (o: Intl.DateTimeFormatOptions, d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', ...o }).format(d);
/** Giờ của cửa hàng cho lịch chương trình. */
export function shopNow(d = new Date()): { ms: number; weekday: number; time: string; date: string } {
  const date = vn({}, d);
  return { ms: d.getTime(), date, weekday: new Date(`${date}T00:00:00Z`).getUTCDay() || 7, time: vn({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, d) };
}

/** Khách để đếm lượt mã giảm giá: mã khách, hoặc SĐT sẽ thành mã khách. */
export function customerCode(i: { partner_code?: string; partner_phone?: string }): string | undefined {
  if (i.partner_code !== undefined && i.partner_code !== WALK_IN) return i.partner_code;
  const phone = normalizePhone(i.partner_phone ?? '');
  return /^0\d{9}$/.test(phone) ? phone : undefined;
}

export interface PromoResult { lines: QuoteLineInput[]; uses: PromoUse[]; outcome: PromoOutcome; items: Map<string, SaleItem>; loaded: LoadedPrograms; fingerprint: string; limits: z.infer<typeof promoOut>['limits']; needCustomer: NeedCustomer[]; spent: Spent[]; /** Quà tặng thiếu so với chương trình; chỉ có khi chốt đơn. */ shortfalls: GiftShortfall[]; /** Lô đã tính khuyến mại của từng dòng trên đơn sau khuyến mại: kho xuất đúng lô này, chốt đơn thì kiểm lại. */ lots: Map<string, LineLot[]>; /** Mã nhập là voucher đổi điểm nhưng không dùng được (L2-DOI-DIEM). */ voucherErrors?: Record<string, { code: string; message: string }> }

// [2026-12-27 02:49 PM Johnny Chu - Chu Hoàng Anh] L2-KM4 — kết quả hiện cho thu ngân sau khi kẹp hạn mức: tiền giảm, số quà còn thật; chương trình không còn dòng nào thì coi như không áp
function afterLimits(o: PromoOutcome, r: ReturnType<typeof applyPromoLimits>): { outcome: PromoOutcome; limits: PromoResult['limits'] } {
  if (!r.cuts.length) return { outcome: o, limits: [] };
  const cut = new Set(r.cuts.map((c) => c.programId)), alive = new Set(r.uses.map((u) => u.programId)), line = new Map(r.lines.map((l) => [l.lineKey, l])), kept = new Map(r.uses.filter((u) => u.giftKey !== '').map((u) => [u.giftKey, line.get(u.lineKey)!.qty]));
  const sum = (id: string) => r.uses.reduce((t, u) => (u.programId === id ? t + toScaled(u.discount, 2) : t), 0n);
  const limits = [...cut].flatMap((id) => { const code = o.applied.find((a) => a.programId === id)!.code, dropped = !alive.has(id);
    return (dropped ? r.cuts.filter((c) => c.programId === id).slice(0, 1) : r.cuts.filter((c) => c.programId === id)).map((c) => ({ program_id: id, code, dropped, text: limitNote(code, c, dropped) })); });
  return { limits, outcome: { ...o, applied: o.applied.filter((a) => alive.has(a.programId) || !cut.has(a.programId)).map((a) => (cut.has(a.programId) ? { ...a, discount: fromScaled(sum(a.programId), 2) } : a)),
    gifts: o.gifts.map((g) => { const qty = cut.has(g.programId) ? kept.get(g.key) ?? '0' : g.qty; return qty === g.qty ? g : { ...g, qty, cut: 'limit' as const }; }) } };
}

/** Tên ĐVT trong luật so không phân biệt hoa thường, khoảng trắng đầu cuối (POS resolveUnit); tên lạ ⇒ luật không áp. */
const unitKey = (u: string) => u.trim().toLowerCase();
/** `base` = báo giá chưa khuyến mại của chính các dòng này. `confirm` = khoá mã giảm giá, không tự chọn, lựa chọn không còn đúng thì từ chối. */
export async function promote(ctx: ActionContext, quay: QuayBan, input: PromoIn, lines: readonly QuoteLineInput[], base: Quote, cartItems: ReadonlyMap<string, SaleItem>, buyer: BuyerInput, channel: { code: string; kind: string }, confirm: boolean): Promise<PromoResult> {
  const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, now = shopNow(), customer = buyer.code;
  const loaded = await loadPrograms(tx, t, new Date(now.ms), quay.chiNhanh, input.coupons, input.selected, customer, confirm);
  const extra = await loadItems(tx, t, loaded.extraItems.filter((i) => !cartItems.has(i)), quay.kho);
  const items = new Map<string, SaleItem>([...cartItems, ...extra]), bySku = new Map([...items.values()].map((i) => [i.sku, i]));
  const khoTang = quay.qua?.kho ?? quay.kho; // L4-KHO-QUA — quà xét tồn ở kho quà
  const stock = new Map((await sql<{ item_id: string; q: string }>`SELECT item_id, qty_base::text AS q FROM kiot_stock_balance WHERE tenant_id = ${t}::bigint AND kho = ${khoTang} AND item_id = ANY(${[...items.keys()]}::text[])`.execute(tx)).rows.map((r) => [r.item_id, r.q]));
  const priced = new Map(base.lines.map((l) => [l.lineKey, l]));
  const lots = await lineLots(tx, t, quay.kho, now.date, loaded.lotItems([...cartItems.keys()]), base);
  const full = computePromotions({
    programs: loaded.programs((id) => items.get(id)?.sku ?? id), now, branch: quay.chiNhanh, orderType: 'retail', channel,
    ...(customer === undefined ? {} : { customer: { code: customer, birthday: loaded.needsBirthday ? (await buyerByCode(tx, t, customer))?.birthday ?? null : null, ...(loaded.needsTier ? { tier: await memberTierOf(tx, t, customer) } : {}) } }),
    lines: base.lines.map((l) => ({ key: l.lineKey, sku: l.sku, unit: l.unit, unitRatio: l.unitRatio, unitPrice: l.unitPriceGross, qty: l.unitQty, excluded: l.isGift || /[1-9]/.test(l.discountGross), ...(lots.has(l.lineKey) ? { lots: lots.get(l.lineKey)! } : {}) })),
    selected: input.selected, autoSelect: !confirm && input.auto_select, coupons: input.coupons, giftQty: input.gift_qty,
    giftStockSeparate: quay.qua?.rieng === true,
    lookups: {
      unitRatio: (sku, unit) => (unit === undefined ? bySku.get(sku)?.units[0]?.ratio : bySku.get(sku)?.units.find((u) => unitKey(u.unit) === unitKey(unit))?.ratio) ?? null,
      stock: (sku) => { const i = bySku.get(sku); return i && (stock.get(i.itemId) ?? '0'); },
      describe: (sku) => { const i = bySku.get(sku); return i && { name: i.name, unit: i.units[0]?.unit ?? '' }; },
      used: (id) => loaded.used.get(id) ?? { total: 0, byCustomer: 0 },
    },
  });
  const r = applyPromoLimits(promoOrderLines(lines, priced, full, (sku) => bySku.get(sku)!.itemId), (l) => { const u = items.get(l.itemId)!.units; return findUnit(u, l.unit)!.ratio; }, loaded.remaining);
  const { outcome, limits } = afterLimits(full, r);
  const fingerprint = createHash('sha256').update(JSON.stringify([r.lines.map((l) => [l.lineKey, l.itemId, l.unit ?? '', l.qty, l.discountGross ?? '0', l.isGift ?? false]), r.uses])).digest('hex').slice(0, 32);
  const need = await needCustomer(tx, t, outcome.applied, loaded.required, buyer), spent = spentOf(outcome.applied, loaded.quotas);
  if (confirm) {
    const lost = input.selected.filter((k) => !outcome.selected.includes(k)), errors = Object.values(outcome.couponErrors);
    if (lost.length || errors.length || (input.fingerprint !== undefined && input.fingerprint !== fingerprint)) {
      throw Errors.conflict(errors[0]?.message ?? 'Khuyến mại đã đổi so với màn hình: báo giá lại', { code: 'PROMO_CHANGED', lost, coupon_errors: outcome.couponErrors });
    }
    assertQuota(spent);
    assertCustomer(need);
  }
  return { lines: r.lines, uses: r.uses, outcome, items, loaded, fingerprint, limits, needCustomer: need, spent, shortfalls: confirm ? checkShortfalls(outcome.gifts, input.gift_qty, input.gift_reason) : [], lots: soldLots(lots, base, full, r.uses, now.date) };
}

export const viewUses = (uses: readonly PromoUse[]) => uses.map((u) => ({ line_key: u.lineKey, program_id: u.programId, code: u.code, name: u.name, via_coupon: u.viaCoupon, discount: u.discount, gift: u.giftKey !== '' }));
type BillRow = Parameters<typeof bundleGroups>[0][number];
export function viewBundles(lines: readonly BillRow[], uses: Parameters<typeof bundleGroups>[1]): z.infer<typeof bundlesOut> {
  const g = bundleGroups(lines, uses), one = (p: { lineKey: string; qty: string; gross: string; total: string }) => ({ line_key: p.lineKey, qty: p.qty, gross: p.gross, total: p.total });
  return { groups: g.groups.map((x) => ({ program_id: x.programId, code: x.code, name: x.name, times: x.times, parts: x.parts.map(one) })), rest: g.rest.map(one) };
}
export const quoteBundles = (q: Quote, p: PromoResult | null) => viewBundles(q.lines.map((l) => ({ ...l, total: l.gross })), p?.uses ?? []);
export function viewPromo(p: PromoResult): z.infer<typeof promoOut> {
  const name = new Map([...p.items.values()].map((i) => [i.sku, i.name])), goc = new Map([...p.items.values()].map((i) => [i.sku, i.units[0]?.unit ?? ''])), o = p.outcome, bySku = new Map([...p.items.values()].map((i) => [i.sku, i])), lineOf = new Map(p.uses.filter((u) => u.giftKey !== '').map((u) => [u.giftKey, u.lineKey]));
  return {
    rows: o.rows.map((r) => ({ key: r.key, program_id: r.programId, code: r.code, name: r.name, type: r.type, sku: r.sku, item_name: name.get(r.sku) ?? '', unit: r.unit || (goc.get(r.sku) ?? ''), gift_qty: r.giftQty, choice_group: r.choiceGroup ?? null, ...(r.choose ? { choose: r.choose } : {}), selected: r.selected, blocked: r.blocked, gift_stock: r.giftStock ?? null, list_price: r.listPrice ?? null, promo_price: r.promoPrice ?? null,
      item_id: bySku.get(r.sku)?.itemId ?? '', gift_ratio: bySku.get(r.sku)?.units.find((u) => u.unit === r.unit)?.ratio ?? '1' })),
    selected: o.selected, applied: o.applied.map((a) => ({ program_id: a.programId, code: a.code, name: a.name, via_coupon: a.viaCoupon, discount: a.discount, ...(a.points === undefined ? {} : { points: a.points }) })),
    coupon_errors: Object.entries({ ...o.couponErrors, ...p.voucherErrors }).map(([coupon, e]) => ({ coupon, code: e.code, message: e.message })),
    gifts: o.gifts.map((g) => ({ key: g.key, line_key: lineOf.get(g.key) ?? null, program_id: g.programId, sku: g.sku, item_name: name.get(g.sku) ?? '', unit: g.unit || (goc.get(g.sku) ?? ''), qty: g.qty, entitled: g.entitled, cut: g.cut ?? '' })),
    limits: p.limits, hints: o.hints.map((h) => ({ program_id: h.programId, code: h.code, text: h.text })), need_customer: p.needCustomer, spent: p.spent,
    skipped: o.skipped.map((x) => ({ program_id: x.programId, code: x.code, name: x.name, reason: x.reason })),
    fingerprint: p.fingerprint,
  };
}

/** Ghi phần khuyến mại của đơn; hàng mua làm phát sinh quà chụp theo item_id để trả hàng tính quà phải trả kèm. */
export async function insertPromoUses(tx: Tx, tenantId: string, docRef: string, p: PromoResult): Promise<void> {
  for (const u of p.uses) {
    const ban = p.loaded.versionOf(u.programId);
    await sql`INSERT INTO kiot_sale_khuyen_mai (tenant_id, sale_id, line_key, program_id, program_code, program_name, via_coupon, discount, gift_key, main_items, qty_base, bundles, program_version, program_hash)
      SELECT tenant_id, id, ${u.lineKey}, ${u.programId}, ${u.code}, ${u.name}, ${u.viaCoupon}, ${u.discount}::numeric, ${u.giftKey}, ${u.giftKey === '' ? [] : p.loaded.mainItems(u.programId)}::text[], ${u.qtyBase}::numeric, ${JSON.stringify(u.bundles)}::jsonb, ${ban.version}, ${ban.hash}
        FROM kiot_sale WHERE tenant_id = ${tenantId}::bigint AND doc_ref = ${docRef}`.execute(tx);
  }
}
