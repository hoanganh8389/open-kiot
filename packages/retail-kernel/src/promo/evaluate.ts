// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-27 12:29 PM Johnny Chu - Chu Hoàng Anh] L2-KM1 — tính một chương trình trên giỏ: khoản giảm theo mã hàng hoặc các nhóm quà (open-pos promo/engine.ts:284-1115)
import { divRound, toScaled } from '../decimal.js';
import { AMT_ONE, QTY_ONE, allocate, amt, baseQty, cmp, min, pctOf, ratioQty, roundDong } from './calc.js';
import { evaluateBundles, type BundleHit } from './bundle.js';
import { headerMatches } from './gate.js';
import { memberTier } from './member-tier.js';
import { matchedQty, type LotFilter } from './lots.js';
import type { BundleRule, BuyGetRule, FixedPriceRule, GiftRef, MemberTierRule, PercentRule, PoolComboRule, PromoInput, PromoLine, PromoLookups, PromoProgram, VoucherRule } from './types.js';

export interface GiftOption { sku: string; unit: string; ratio: string; qty: bigint }
/** Một lần đủ điều kiện quà. Một lựa chọn = quà cố định; nhiều lựa chọn = khách chọn `choose` món. */
export interface GiftGroup { id: string; times: bigint; buySku: string; required: bigint; options: GiftOption[]; choose: number }
export interface FreeItem { line: PromoLine; qty: bigint }
export interface Evaluated {
  program: PromoProgram;
  discount: bigint;
  bySku: Map<string, bigint>;
  /** Mã giảm theo lô: phần tiền và số lượng thuộc lô khớp của từng dòng, để tiền giảm vào đúng dòng. */
  lotShares?: Map<string, LotShare[]>;
  groups: GiftGroup[];
  cheapest?: FreeItem[];
  /** Combo theo bộ: tiền giảm đã chia tới từng dòng, không qua bySku. */
  bundles?: BundleHit[];
  /** Chương trình theo hạng không giảm tiền: số điểm. */
  points?: number;
}
export interface LotShare { key: string; weight: bigint; base: bigint; filter: LotFilter }
interface CartSku { base: bigint; saleQty: bigint; total: bigint }

export const lineTotal = (l: Pick<PromoLine, 'unitPrice' | 'qty'>): bigint => toScaled(l.unitPrice, 2) * toScaled(l.qty, 4) * 10n ** 6n;
const times1 = (n: number | undefined): bigint => BigInt(Math.max(1, Math.trunc(n ?? 1)));

function cartBySku(lines: readonly PromoLine[]): Map<string, CartSku> {
  const cart = new Map<string, CartSku>();
  for (const l of lines) {
    const c = cart.get(l.sku) ?? { base: 0n, saleQty: 0n, total: 0n };
    cart.set(l.sku, { base: c.base + baseQty(l.qty, l.unitRatio), saleQty: c.saleQty + toScaled(l.qty, 4), total: c.total + lineTotal(l) });
  }
  return cart;
}

/** Giỏ chỉ gồm phần hàng thuộc lô khớp. */
function lotCart(lines: readonly PromoLine[], f: LotFilter, date: string): { cart: Map<string, CartSku>; shares: Map<string, LotShare[]> } {
  const cart = new Map<string, CartSku>(), shares = new Map<string, LotShare[]>();
  for (const l of lines) {
    const all = baseQty(l.qty, l.unitRatio), base = min(matchedQty(l.lots, f, date) * 1_000_000n, all);
    if (base <= 0n) continue;
    const total = divRound(lineTotal(l) * base, all), c = cart.get(l.sku) ?? { base: 0n, saleQty: 0n, total: 0n };
    cart.set(l.sku, { base: c.base + base, saleQty: c.saleQty + divRound(toScaled(l.qty, 4) * base, all), total: c.total + total });
    shares.set(l.sku, [...(shares.get(l.sku) ?? []), { key: l.key, weight: total, base, filter: f }]);
  }
  return { cart, shares };
}

/** Số ĐVT của luật có trong giỏ (bỏ phần lẻ); ĐVT không giải được ⇒ 0. */
function unitsIn(c: CartSku, r: { sku: string; unit?: string }, lk: PromoLookups): { units: bigint; ratio: bigint } {
  const ratio = lk.unitRatio(r.sku, r.unit);
  const q = ratio === null ? 0n : ratioQty(ratio);
  return { units: q > 0n ? c.base / q : 0n, ratio: q };
}

/** Giá cố định: giảm (giá đang bán − giá mới) × số ĐVT; giá mới không thấp hơn thì ra số ≤ 0 và bị bỏ ở `add`. */
function fixedPrice(r: FixedPriceRule, cart: Map<string, CartSku>, lk: PromoLookups): bigint {
  const c = cart.get(r.sku), price = amt(r.price);
  if (!c || price <= 0n) return 0n;
  const { units, ratio } = unitsIn(c, r, lk);
  if (units <= 0n || units < times1(r.minQty)) return 0n;
  return divRound(c.total * ratio * units, c.base) - price * units;
}

/** Nhiều bậc cùng mã: bậc số lượng cao nhất đủ điều kiện, bằng nhau thì giá trị lớn hơn. */
function bestPercent(rules: readonly PercentRule[], cartOf: (r: PercentRule) => CartSku | undefined, lk: PromoLookups): PercentRule | null {
  let best: PercentRule | null = null;
  const value = (r: PercentRule) => (toScaled(r.amount ?? '0', 4) > 0n ? toScaled(r.amount!, 4) : toScaled(r.pct ?? '0', 4));
  for (const r of rules) {
    const c = cartOf(r);
    if (!c || value(r) <= 0n || unitsIn(c, r, lk).units < times1(r.minQty)) continue;
    if (!best || times1(r.minQty) > times1(best.minQty) || (times1(r.minQty) === times1(best.minQty) && value(r) > value(best))) best = r;
  }
  return best;
}
function percent(r: PercentRule, c: CartSku, lk: PromoLookups): bigint {
  const fixed = amt(r.amount ?? '0');
  if (fixed > 0n) return min(c.total, fixed * unitsIn(c, r, lk).units);
  const raw = pctOf(c.total, r.pct ?? '0'), cap = amt(r.maxDiscount ?? '0');
  if (cap <= 0n) return raw;
  const saleQty = c.saleQty > 10_000n ? c.saleQty : 10_000n;
  return min(raw, r.maxMode === 'unit' ? (cap * saleQty) / 10_000n : cap);
}

function poolCombo(r: PoolComboRule, cart: Map<string, CartSku>, add: (sku: string, v: bigint) => void): void {
  const hit = [...new Set(r.skus)].flatMap((sku) => { const c = cart.get(sku); return c ? [[sku, c] as const] : []; });
  const combo = hit.length >= Math.max(1, r.minDistinct ?? 2) && toScaled(r.comboPct ?? '0', 4) > 0n;
  for (const [sku, c] of hit) {
    const whole = c.base / QTY_ONE > 0n ? c.base / QTY_ONE : 1n;
    const tier = r.tiers.filter((t) => whole >= times1(t.minQty)).map((t) => t.pct).sort((a, b) => (toScaled(b, 4) > toScaled(a, 4) ? 1 : -1))[0];
    add(sku, pctOf(c.total, combo ? r.comboPct! : (tier ?? '0')));
  }
}

const options = (gifts: readonly GiftRef[], lk: PromoLookups): GiftOption[] => gifts.flatMap((g) => {
  const ratio = lk.unitRatio(g.sku, g.unit);
  return ratio === null ? [] : [{ sku: g.sku, unit: g.unit ?? '', ratio, qty: times1(g.qty) }];
});

/** Mỗi mã mua đủ số lượng cho một nhóm quà riêng; mã khai trùng chỉ tính một lần. */
function buyGet(p: PromoProgram, r: BuyGetRule, index: number, cart: Map<string, CartSku>, lk: PromoLookups): GiftGroup[] {
  const opts = options(r.gifts, lk), seen = new Set<string>();
  if (opts.length === 0) return [];
  return r.buy.flatMap((b) => {
    if (seen.has(b.sku)) return [];
    seen.add(b.sku);
    const ratio = lk.unitRatio(b.sku, b.unit), required = ratio === null ? 0n : baseQty(b.qty, ratio);
    const times = required > 0n ? (cart.get(b.sku)?.base ?? 0n) / required : 0n;
    return times > 0n ? [{ id: `${p.id}.${index}.${b.sku}`, times, buySku: b.sku, required, options: opts, choose: r.choose ?? 1 }] : [];
  });
}

/** Mua đủ N món tặng món rẻ nhất: lấy từ các dòng có giá đơn vị nhỏ nhất thấp nhất; không đủ món để tặng thì không áp. */
function cheapestFree(p: PromoProgram, lines: readonly PromoLine[]): Evaluated['cheapest'] {
  for (const r of p.rules) {
    if (r.type !== 'cheapest_free') continue;
    const required = times1(r.required), hit = lines.filter((l) => r.skus.includes(l.sku));
    const times = hit.reduce((t, l) => t + baseQty(l.qty, l.unitRatio), 0n) / (required * QTY_ONE);
    const perBase = (a: PromoLine, b: PromoLine) => toScaled(a.unitPrice, 2) * ratioQty(b.unitRatio) - toScaled(b.unitPrice, 2) * ratioQty(a.unitRatio);
    const sorted = [...hit].sort((a, b) => { const d = perBase(a, b); return d === 0n ? cmp(a.sku, b.sku) : d < 0n ? -1 : 1; });
    let left = times * times1(r.giftQty) * 10_000n;
    const items: FreeItem[] = [];
    for (const line of sorted) {
      if (left <= 0n) break;
      const qty = min(left, toScaled(line.qty, 4));
      items.push({ line, qty });
      left -= qty;
    }
    if (items.length > 0 && left === 0n) return items;
  }
  return undefined;
}

function voucher(rules: readonly VoucherRule[], cartTotal: bigint): bigint {
  for (const r of rules) {
    const value = r.mode === 'percent' ? pctOf(cartTotal, r.value) : amt(r.value), cap = amt(r.maxDiscount ?? '0');
    if (cartTotal < amt(r.minOrder ?? '0') || value <= 0n) continue;
    return r.mode === 'percent' && cap > 0n ? min(value, cap) : value;
  }
  return 0n;
}

const bundlesOf = (p: PromoProgram, input: PromoInput, lines: readonly PromoLine[]) =>
  evaluateBundles(p.rules.filter((r): r is BundleRule => r.type === 'bundle'), lines, input.lookups, p.legalCapPct);
/** Lý do các bộ của chương trình combo chưa thành. */
export const bundleReasons = (p: PromoProgram, input: PromoInput, lines: readonly PromoLine[], cartTotal: bigint): string[] =>
  (p.kind === 'bundle_combo' && headerMatches(p, input, cartTotal) ? bundlesOf(p, input, lines).reasons : []);

/** null = giỏ chưa đủ điều kiện của chương trình. `lines` đã bỏ dòng giảm tay; `cartTotal` là tổng cả giỏ. */
export function evaluateProgram(p: PromoProgram, input: PromoInput, lines: readonly PromoLine[], cartTotal: bigint): Evaluated | null {
  const cart = cartBySku(lines), lk = input.lookups;
  if (!headerMatches(p, input, cartTotal)) return null;
  if (p.scopeSkus?.length && !p.scopeSkus.some((s) => cart.has(s))) return null;
  if (p.kind === 'bundle_combo') {
    const { hits } = bundlesOf(p, input, lines);
    return hits.length ? { program: p, discount: hits.reduce((t, h) => t + h.discount, 0n) * AMT_ONE, bySku: new Map(), groups: [], bundles: hits } : null;
  }
  const bySku = new Map<string, bigint>(), groups: GiftGroup[] = [];
  const add = (sku: string, v: bigint) => { if (v > 0n) bySku.set(sku, (bySku.get(sku) ?? 0n) + v); };
  const lotShares = new Map<string, LotShare[]>(), lots = (r: { lots?: LotFilter }) => (r.lots ? lotCart(lines, r.lots, input.now.date) : null), cartOf = (r: { lots?: LotFilter }) => lots(r)?.cart ?? cart;
  const addLots = (r: FixedPriceRule | PercentRule, v: bigint) => { const s = lots(r)?.shares.get(r.sku); if (s && v > 0n) lotShares.set(r.sku, s); add(r.sku, v); };
  const percents = new Map<string, PercentRule[]>();
  p.rules.forEach((r, i) => {
    if (r.type === 'fixed_price') addLots(r, fixedPrice(r, cartOf(r), lk));
    else if (r.type === 'percent') percents.set(r.sku, [...(percents.get(r.sku) ?? []), r]);
    else if (r.type === 'pool_combo') poolCombo(r, cart, add);
    else if (r.type === 'buy_get') groups.push(...buyGet(p, r, i, cartOf(r), lk));
    else if (r.type === 'order_gift' && groups.length === 0) {
      const opts = options(r.gifts, lk), floor = amt(p.conditions?.minOrderTotal ?? '0');
      const counted = r.lots ? [...cartOf(r).values()].reduce((t, c) => t + c.total, 0n) : cartTotal, times = floor > 0n && counted / floor > 1n ? counted / floor : 1n;
      if (opts.length > 0 && (!r.lots || (counted > 0n && counted >= floor))) groups.push({ id: `${p.id}.${i}`, times, buySku: '', required: 0n, options: opts, choose: r.choose ?? 1 });
    }
  });
  for (const [sku, rules] of percents) {
    const best = bestPercent(rules, (r) => cartOf(r).get(sku), lk);
    if (best) addLots(best, percent(best, cartOf(best).get(sku)!, lk));
  }
  if (p.kind === 'voucher' || p.kind === 'member_tier') {
    const tier = memberTier(p.rules.filter((r): r is MemberTierRule => r.type === 'member_tier'), input.customer?.tier, cartTotal);
    if (tier.points > 0) return { program: p, discount: 0n, bySku: new Map(), groups, points: tier.points };
    const discount = p.kind === 'member_tier' ? tier.discount : voucher(p.rules.filter((r): r is VoucherRule => r.type === 'voucher'), cartTotal);
    const parts = allocate([...cart].map(([key, c]) => ({ key, weight: c.total })), roundDong(discount));
    return discount > 0n ? { program: p, discount, bySku: new Map([...parts].map(([k, v]) => [k, v * AMT_ONE])), groups } : null;
  }
  const discount = [...bySku.values()].reduce((t, v) => t + v, 0n), cheapest = cheapestFree(p, lines);
  return discount > 0n || groups.length > 0 || cheapest ? { program: p, discount, bySku, groups, ...(lotShares.size ? { lotShares } : {}), ...(cheapest ? { cheapest } : {}) } : null;
}
