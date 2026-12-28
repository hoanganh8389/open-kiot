// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 01:09 PM Johnny Chu - Chu Hoàng Anh] L2-KM2 — khuôn chương trình khuyến mại nhận qua API: tên trường snake_case, mặt hàng là item_id; đổi sang khuôn của retail-kernel (camelCase, mã hàng) khi tính.
import { z } from 'zod';
import { CUSTOMER_FIELDS, type PromoKind, type PromoRule } from '@open-kiot/retail-kernel';

export const ITEM = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/, 'Mã định danh mặt hàng không hợp lệ');
const MONEY = z.string().regex(/^\d{1,12}(\.\d{1,2})?$/, 'Số tiền dạng chuỗi, tối đa 2 số lẻ');
const some = (re: RegExp, msg: string) => z.string().regex(re, msg).refine((v) => Number(v) > 0, 'Phải lớn hơn 0');
const POS_MONEY = some(/^\d{1,12}(\.\d{1,2})?$/, 'Số tiền dạng chuỗi, tối đa 2 số lẻ');
const PCT = some(/^\d{1,3}(\.\d{1,4})?$/, 'Phần trăm dạng chuỗi').refine((v) => Number(v) <= 100, 'Không quá 100%');
const QTY = some(/^\d{1,9}(\.\d{1,4})?$/, 'Số lượng dạng chuỗi, tối đa 4 số lẻ');
const N = z.number().int().min(1).max(100000);
const unit = z.string().min(1).max(20).optional();
const items = z.array(ITEM).min(1).max(500), gifts = z.array(z.object({ item_id: ITEM, unit, qty: N })).min(1).max(50);

// [2026-12-28 07:05 PM Johnny Chu - Chu Hoàng Anh] L1-CHON-QUA — quà lựa chọn: khách chọn mấy món trong các quà; không khai = 1
const choose = z.number().int().min(1).max(49).optional();

// [2026-12-27 06:22 PM Johnny Chu - Chu Hoàng Anh] L2-KM5 — chỉ phần hàng thuộc lô khớp được đếm và được giảm: hạn còn tối đa N ngày, tháng / năm hạn dùng, số lô; khai nhiều thì phải khớp cả
const lots = z.object({ exp_within_days: z.number().int().min(0).max(3650).optional(), exp_month: z.string().regex(/^(19\d{2}|20\d{2}|2100)-(0[1-9]|1[0-2])$/, 'Tháng hạn dùng dạng YYYY-MM').optional(), exp_year: z.string().regex(/^(19\d{2}|20\d{2}|2100)$/, 'Năm hạn dùng dạng YYYY').optional(),
  lot_nos: z.array(z.string().trim().min(1).max(64)).min(1).max(50).optional() }).refine((f) => Object.values(f).some((v) => v !== undefined), 'Lọc lô phải có ít nhất một tiêu chí').optional();

const fixedPrice = z.object({ type: z.literal('fixed_price'), item_id: ITEM, unit, price: POS_MONEY, min_qty: N.optional(), lots });
const percent = z.object({ type: z.literal('percent'), item_id: ITEM, unit, pct: PCT.optional(), amount: POS_MONEY.optional(), min_qty: N.optional(), max_discount: MONEY.optional(), max_mode: z.enum(['line', 'unit']).optional(), lots })
  .refine((r) => (r.pct === undefined) !== (r.amount === undefined), 'Khai đúng một trong hai: pct hoặc amount');
const buyGet = z.object({ type: z.literal('buy_get'), buy: z.array(z.object({ item_id: ITEM, unit, qty: QTY })).min(1).max(100), gifts, choose, lots });
const orderGift = z.object({ type: z.literal('order_gift'), gifts, choose, lots });
const cheapest = z.object({ type: z.literal('cheapest_free'), items, required: N, gift_qty: N });
const pool = z.object({ type: z.literal('pool_combo'), items, tiers: z.array(z.object({ min_qty: N, pct: PCT })).max(20), combo_pct: PCT.optional(), min_distinct: N.optional() })
  .refine((r) => r.tiers.length > 0 || r.combo_pct !== undefined, 'Khai bậc giảm hoặc combo_pct');
const voucher = z.object({ type: z.literal('voucher'), mode: z.enum(['percent', 'amount']), value: POS_MONEY, max_discount: MONEY.optional(), min_order: MONEY.optional(), total_qty: z.number().int().min(0).max(10_000_000).optional(), per_customer: z.number().int().min(0).max(100000).optional() })
  .refine((r) => r.mode === 'amount' || Number(r.value) <= 100, 'Không quá 100%');
// [2026-12-27 02:28 PM Johnny Chu - Chu Hoàng Anh] L2-KM3 — một bộ combo: mỗi mã một lần, giá trọn bộ gồm VAT
const bundle = z.object({ type: z.literal('bundle'), code: z.string().trim().min(1).max(32), name: z.string().trim().min(1).max(120), items: z.array(z.object({ item_id: ITEM, unit, qty: QTY })).min(1).max(20), price: POS_MONEY, max_times: N.optional() })
  .refine((r) => new Set(r.items.map((i) => i.item_id)).size === r.items.length, 'Mỗi mặt hàng chỉ khai một lần trong bộ');
// [2026-12-28 01:41 AM Johnny Chu - Chu Hoàng Anh] L3-VIP-HANG — ưu đãi theo hạng: phần trăm trên tổng đơn, có trần; không khai phần trăm thì chỉ ghi nhận điểm = phần nghìn của tổng đơn × hệ số
const TIER = z.string().regex(/^[a-z0-9_-]{1,50}$/, 'Mã hạng: chữ thường, số, dấu _ -');
const memberTier = z.object({ type: z.literal('member_tier'), tier: TIER, pct: PCT.optional(), max_discount: MONEY.optional(), points_multiplier: QTY.optional() });
export const ruleIn = z.union([fixedPrice, percent, buyGet, orderGift, cheapest, pool, bundle, memberTier, voucher]);
export type RuleIn = z.infer<typeof ruleIn>;

// [2026-12-27 02:49 PM Johnny Chu - Chu Hoàng Anh] L2-KM4 — hạn mức số lượng theo ĐVT gốc (tổng cả chương trình, mỗi cửa hàng, riêng từng cửa hàng) và ngân sách; ngân sách chỉ cảnh báo
const MAX_QTY = z.string().regex(/^\d{1,9}(\.\d{1,4})?$/, 'Hạn mức dạng chuỗi, không âm, tối đa 4 số lẻ');
const limitPart = z.object({ total: MAX_QTY.optional(), per_shop: MAX_QTY.optional(), shops: z.record(z.string().regex(/^[A-Z0-9_.-]{1,20}$/), MAX_QTY).optional() });
// [2026-12-28 09:05 AM Johnny Chu - Chu Hoàng Anh] L1-LUOT-KM — hạn mức lượt: mỗi cửa hàng tối đa bao nhiêu đơn được áp (hoặc riêng từng cửa hàng), mỗi khách tối đa bao nhiêu đơn ở mọi cửa hàng
const USES = z.number().int().min(0).max(10_000_000);
const usesPart = z.object({ per_shop: USES.optional(), shops: z.record(z.string().regex(/^[A-Z0-9_.-]{1,20}$/), USES).optional(), per_customer: USES.optional() }).strict();
const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Giờ dạng HH:MM');
export const optionsIn = z.object({
  weekdays: z.array(z.number().int().min(1).max(7)).max(7).optional(), time_start: HHMM.optional(), time_end: HHMM.optional(),
  // [2026-12-27 03:02 PM Johnny Chu - Chu Hoàng Anh] L2-KSN — chương trình sinh nhật và loại đơn; quầy Kiot luôn bán lẻ (open-pos corePromotions.ts:109)
  birthday: z.enum(['day', 'week', 'month']).optional(), order_types: z.array(z.enum(['retail', 'wholesale', 'so'])).max(3).optional(),
  // [2026-12-27 06:22 PM Johnny Chu - Chu Hoàng Anh] L2-KM5 — kênh bán (mã, loại) và thông tin khách bắt buộc phải có mới chốt được đơn
  channels: z.array(z.string().min(1).max(100)).max(100).optional(), channel_kinds: z.array(z.enum(['online', 'offline'])).max(2).optional(), require_customer: z.array(z.enum(CUSTOMER_FIELDS)).max(6).optional(),
  member_tiers: z.array(TIER).max(50).optional(), min_order_total: MONEY.optional(), scope_items: z.array(ITEM).max(500).optional(),
  /** Kho quà dùng chung giữa các chương trình cùng khoá. */
  gift_pool: z.object({ shared: z.boolean(), key: z.string().min(1).max(64) }).optional(),
  /** Trần giảm của cả bộ combo; không khai = 50%, null = miễn trần. */
  legal_cap_pct: PCT.nullable().optional(),
  limits: z.object({ gift: limitPart.optional(), discount_qty: limitPart.optional(), uses: usesPart.optional(), budget: MONEY.optional() }).optional(),
}).refine((o) => (o.time_start === undefined) === (o.time_end === undefined), 'Khung giờ phải có đủ giờ đầu và giờ cuối');
export type OptionsIn = z.infer<typeof optionsIn>;

export const KINDS = ['fixed_price', 'percent', 'mixed', 'buy_get', 'order_gift', 'cheapest_free', 'pool_combo', 'bundle_combo', 'member_tier', 'voucher'] as const satisfies readonly PromoKind[];
const RULES_OF: Record<PromoKind, readonly RuleIn['type'][]> = {
  fixed_price: ['fixed_price'], percent: ['percent'], mixed: ['fixed_price', 'percent'], buy_get: ['buy_get'], order_gift: ['order_gift'], cheapest_free: ['cheapest_free'], pool_combo: ['pool_combo'], bundle_combo: ['bundle'], member_tier: ['member_tier'], voucher: ['voucher'],
};
/** Loại luật không thuộc loại chương trình ⇒ câu lỗi; mỗi mã giảm giá đúng một luật. */
export function ruleMismatch(kind: PromoKind, rules: readonly RuleIn[]): string | null {
  const odd = rules.find((r) => !RULES_OF[kind].includes(r.type));
  if (odd) return `Chương trình loại ${kind} không nhận luật ${odd.type}`;
  if (rules.some((r) => 'gifts' in r && r.choose !== undefined && r.choose > 1 && r.choose >= r.gifts.length)) return 'Số món khách chọn phải ít hơn số quà đã khai';
  const codes = rules.flatMap((r) => (r.type === 'bundle' ? [r.code] : []));
  if (new Set(codes).size !== codes.length) return 'Mã bộ bị trùng trong chương trình';
  const byItem = new Map<string, Set<string>>();
  for (const r of rules) if ('item_id' in r) byItem.set(r.item_id, (byItem.get(r.item_id) ?? new Set()).add(JSON.stringify(r.lots ?? null)));
  if ([...byItem.values()].some((s) => s.size > 1)) return 'Một mặt hàng trong chương trình chỉ dùng một điều kiện lô: tách điều kiện khác sang chương trình riêng';
  if (kind === 'member_tier' && new Set(rules.map((r) => (r.type === 'member_tier' ? r.tier : ''))).size !== rules.length) return 'Mỗi hạng chỉ khai một lần trong chương trình';
  return ['voucher', 'order_gift'].includes(kind) && rules.length !== 1 ? `Chương trình loại ${kind} chỉ có một luật` : null;
}

/** Mặt hàng cần biết lô: của luật có điều kiện lô; quà theo tổng đơn có điều kiện lô thì là mọi hàng trong giỏ (all). */
export function lotItems(rules: readonly RuleIn[]): { items: string[]; all: boolean } {
  const mine = rules.filter((r) => 'lots' in r && r.lots !== undefined);
  return { items: [...new Set(mine.flatMap((r) => ('item_id' in r ? [r.item_id] : r.type === 'buy_get' ? r.buy.map((b) => b.item_id) : [])))], all: mine.some((r) => r.type === 'order_gift') };
}

/** Mọi item_id nêu trong luật. */
export function itemsOf(rules: readonly RuleIn[]): { all: string[]; gifts: string[]; bundles: string[] } {
  const b = rules.flatMap((r) => (r.type === 'bundle' ? r.items.map((x) => x.item_id) : []));
  const g = rules.flatMap((r) => ('gifts' in r ? r.gifts.map((x) => x.item_id) : []));
  const rest = rules.flatMap((r) => ('item_id' in r ? [r.item_id] : r.type === 'bundle' ? [] : 'items' in r ? r.items : 'buy' in r ? r.buy.map((x) => x.item_id) : []));
  return { all: [...new Set([...rest, ...g, ...b])], gifts: [...new Set(g)], bundles: [...new Set(b)] };
}

const camel = (k: string) => k.replace(/_([a-z])/g, (_m, c: string) => c.toUpperCase());
/** Luật API ⇒ luật kernel: item_id / items thành sku / skus theo `skuOf`. */
export function toKernelRule(r: RuleIn, skuOf: (itemId: string) => string): PromoRule {
  const walk = (v: unknown): unknown => (Array.isArray(v) ? v.map(walk) : v === null || typeof v !== 'object' ? v
    : Object.fromEntries(Object.entries(v).map(([k, x]) => (k === 'item_id' ? ['sku', skuOf(x as string)] : k === 'items' && typeof (x as unknown[])[0] === 'string' ? ['skus', (x as string[]).map(skuOf)] : [camel(k), walk(x)]))));
  return walk(r) as PromoRule;
}
