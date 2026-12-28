// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-27 12:31 PM Johnny Chu - Chu Hoàng Anh] L2-KM1 — dựng suất quà, hạ tay, chia kho quà chung, kẹp theo tồn (open-pos promo/apply.ts buildGifts)
import { fromScaled, toScaled } from '../decimal.js';
import { baseQty, min, ratioQty } from './calc.js';
import type { Evaluated } from './evaluate.js';
import { allocatePool, type PoolEntry } from './pool.js';
import { giftKey, giftsNeeded } from './select.js';
import type { PromoGift, PromoInput, PromoLookups, PromoProgram } from './types.js';

const ONE = 10_000n; // một ĐVT quà, 4 số lẻ
type Cut = 'stock' | 'pool';
const poolOf = (p: PromoProgram): { shared: boolean; key: string } | undefined => p.giftPool ?? (p.kind === 'order_gift' ? { shared: true, key: 'order_total_gift' } : undefined);

/** Các suất quà của một chương trình đã áp. Chương trình áp bằng mã nhập tay chỉ kèm quà cố định, không kèm quà phải chọn. Nhóm chưa chọn đủ số món thì chưa có quà nào. */
function entriesOf(e: Evaluated, chosen: ReadonlySet<string>, viaCoupon: boolean, lk: PromoLookups): PoolEntry[] {
  const p = e.program, pool = poolOf(p);
  if (e.cheapest) {
    return e.cheapest.map((it, i) => ({ key: `cheapest:${p.id}:${i}`, programId: p.id, sku: it.line.sku, unit: it.line.unit, ratio: it.line.unitRatio, entitled: it.qty, buySku: '',
      source: it.line.key, wholeOrder: false, threshold: '0', unitsPerGift: (toScaled(it.line.qty, 4) * 1_000_000n * ONE) / (it.qty > ONE ? it.qty : ONE), pool: pool?.shared ? pool : undefined }));
  }
  return e.groups.flatMap((g, i) => {
    const need = giftsNeeded(g, lk), full = g.options.filter((_, x) => chosen.has(giftKey(g, x))).length >= need;
    return g.options.flatMap((o, option): PoolEntry[] => {
    const key = giftKey(g, option), fixed = g.options.length === 1;
    if (viaCoupon ? !fixed : !full || !chosen.has(key)) return [];
    // Chỉ nhóm quà đầu của chương trình mang khoá kho quà; nhóm sau theo kho chung duy nhất của giỏ (nếu có).
    const own = i === 0 && (g.buySku === '' || pool?.shared) ? pool : undefined;
    return [{ key, programId: p.id, sku: o.sku, unit: o.unit, ratio: o.ratio, entitled: g.times * o.qty * ONE, buySku: g.buySku, wholeOrder: g.buySku === '',
      threshold: p.conditions?.minOrderTotal ?? '0', unitsPerGift: g.required / o.qty, pool: own, ...(need > 1 && !fixed ? { share: BigInt(need) } : {}) }];
    });
  });
}

/** Tồn quà: hàng cùng mã đang bán trong giỏ dùng trước, rồi cấp lần lượt cho từng suất. "Món rẻ nhất" lấy từ dòng bán nên không trừ tồn. */
function clampByStock(gifts: (PoolEntry & { qty: bigint; cut?: Cut })[], input: PromoInput): void {
  const left = new Map<string, bigint>();
  for (const g of gifts) {
    const stock = g.source === undefined ? input.lookups.stock(g.sku) : undefined;
    if (stock === undefined) continue;
    const sold = input.giftStockSeparate ? 0n : input.lines.filter((l) => l.sku === g.sku).reduce((t, l) => t + baseQty(l.qty, l.unitRatio), 0n);
    const rest = left.get(g.sku) ?? toScaled(stock, 4) * 1_000_000n - sold, have = rest > 0n ? rest : 0n;
    const most = (have / ratioQty(g.ratio)) * ONE;
    if (g.qty > most) { g.qty = most; g.cut = 'stock'; }
    left.set(g.sku, have - (g.qty * ratioQty(g.ratio)) / ONE);
  }
}

export function buildGifts(applied: readonly (Evaluated & { viaCoupon: boolean })[], chosen: ReadonlySet<string>, input: PromoInput): PromoGift[] {
  const entries = applied.flatMap((e) => entriesOf(e, chosen, e.viaCoupon, input.lookups));
  const manual = (key: string) => { const n = input.giftQty?.[key]; return n === undefined ? undefined : BigInt(Math.max(0, Math.floor(n))) * ONE; };
  const wanted = new Map(entries.map((e) => { const m = manual(e.key); return [e.key, m === undefined ? e.entitled : min(m, e.entitled)] as const; }));
  const pooled = allocatePool(entries, input.lines, wanted, (key) => manual(key) !== undefined);
  const gifts = entries.map((e): PoolEntry & { qty: bigint; cut?: Cut } => {
    const want = wanted.get(e.key)!, got = pooled.get(e.key), qty = got === undefined ? want : min(want, got);
    return { ...e, qty, ...(qty < want ? { cut: 'pool' as const } : {}) };
  });
  clampByStock(gifts, input);
  return gifts.map((g) => ({ key: g.key, programId: g.programId, sku: g.sku, unit: g.unit, unitRatio: g.ratio, qty: fromScaled(g.qty, 4), entitled: fromScaled(g.entitled, 4),
    buySku: g.buySku, ...(g.source !== undefined ? { sourceLineKey: g.source } : {}), ...(g.cut ? { cut: g.cut } : {}) }));
}
