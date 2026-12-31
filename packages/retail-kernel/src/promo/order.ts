// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-28 10:50 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-2 — khuyến mại của cả đơn, từ dòng hàng đã báo giá tới dòng đơn đã giảm, có quà và đã kẹp hạn mức. Thuần: máy bán lúc mất mạng và máy chủ dùng cùng một chuỗi bước (theo apps/api/src/ban-hang/khuyen-mai.ts promote).
import { fromScaled, toScaled } from '../decimal.js';
import { findUnit } from '../price-list.js';
import type { Quote, QuoteLineInput, SaleItem } from '../quote.js';
import { computePromotions } from './compute.js';
import { applyPromoLimits, limitNote, type Remaining } from './limits.js';
import { promoOrderLines, type PromoUse } from './lines.js';
import type { LineLot } from './lots.js';
import type { PromoInput, PromoOutcome } from './types.js';

export interface LimitHit { programId: string; code: string; dropped: boolean; text: string }
/** Kết quả hiện cho thu ngân sau khi kẹp hạn mức: tiền giảm, số quà còn thật; chương trình không còn dòng nào thì coi như không áp. */
export function limitedOutcome(o: PromoOutcome, r: ReturnType<typeof applyPromoLimits>): { outcome: PromoOutcome; limits: LimitHit[] } {
  if (!r.cuts.length) return { outcome: o, limits: [] };
  const cut = new Set(r.cuts.map((c) => c.programId)), alive = new Set(r.uses.map((u) => u.programId)), line = new Map(r.lines.map((l) => [l.lineKey, l]));
  const kept = new Map(r.uses.filter((u) => u.giftKey !== '').map((u) => [u.giftKey, line.get(u.lineKey)!.qty]));
  const sum = (id: string) => r.uses.reduce((t, u) => (u.programId === id ? t + toScaled(u.discount, 2) : t), 0n);
  const limits = [...cut].flatMap((id) => {
    const code = o.applied.find((a) => a.programId === id)!.code, dropped = !alive.has(id), mine = r.cuts.filter((c) => c.programId === id);
    return (dropped ? mine.slice(0, 1) : mine).map((c) => ({ programId: id, code, dropped, text: limitNote(code, c, dropped) }));
  });
  return { limits, outcome: { ...o,
    applied: o.applied.filter((a) => alive.has(a.programId) || !cut.has(a.programId)).map((a) => (cut.has(a.programId) ? { ...a, discount: fromScaled(sum(a.programId), 2) } : a)),
    gifts: o.gifts.map((g) => { const qty = cut.has(g.programId) ? kept.get(g.key) ?? '0' : g.qty; return qty === g.qty ? g : { ...g, qty, cut: 'limit' as const }; }) } };
}

export interface PromoOrderInput extends Omit<PromoInput, 'lines' | 'lookups'> {
  lines: readonly QuoteLineInput[];
  /** Báo giá chưa khuyến mại của chính các dòng này. */
  base: Quote;
  /** Hàng trong giỏ, hàng làm quà, thành phần của bộ. */
  items: Iterable<SaleItem>;
  /** Tồn của nơi xuất quà theo ĐVT nhỏ nhất; undefined = không biết, không kẹp. */
  stockOf: (item: SaleItem) => string | undefined;
  used?: (programId: string) => { total: number; byCustomer: number };
  lots?: ReadonlyMap<string, readonly LineLot[]>;
  remaining: ReadonlyMap<string, Remaining>;
}
export interface PromoOrder { lines: QuoteLineInput[]; uses: PromoUse[]; outcome: PromoOutcome; limits: LimitHit[] }

/** Tên ĐVT trong luật so không phân biệt hoa thường, khoảng trắng đầu cuối; tên lạ ⇒ luật không áp. */
const unitKey = (u: string) => u.trim().toLowerCase();

/** Dòng giảm tay hoặc quà tay vẫn tính vào tổng đơn nhưng không nhận khuyến mại. */
export function promoteOrder({ lines, base, items, stockOf, used, lots, remaining, ...ask }: PromoOrderInput): PromoOrder {
  const list = [...items], bySku = new Map(list.map((i) => [i.sku, i])), byId = new Map(list.map((i) => [i.itemId, i]));
  const full = computePromotions({ ...ask,
    lines: base.lines.map((l) => ({ key: l.lineKey, sku: l.sku, unit: l.unit, unitRatio: l.unitRatio, unitPrice: l.unitPriceGross, qty: l.unitQty, excluded: l.isGift || /[1-9]/.test(l.discountGross),
      ...(lots?.has(l.lineKey) ? { lots: lots.get(l.lineKey)! } : {}) })),
    lookups: {
      unitRatio: (sku, unit) => (unit === undefined ? bySku.get(sku)?.units[0]?.ratio : bySku.get(sku)?.units.find((u) => unitKey(u.unit) === unitKey(unit))?.ratio) ?? null,
      stock: (sku) => { const i = bySku.get(sku); return i && stockOf(i); },
      describe: (sku) => { const i = bySku.get(sku); return i && { name: i.name, unit: i.units[0]?.unit ?? '' }; },
      ...(used ? { used } : {}),
    },
  });
  const placed = promoOrderLines(lines, new Map(base.lines.map((l) => [l.lineKey, l])), full, (sku) => bySku.get(sku)!.itemId);
  const r = applyPromoLimits(placed, (l) => findUnit(byId.get(l.itemId)!.units, l.unit)!.ratio, remaining);
  return { lines: r.lines, uses: r.uses, ...limitedOutcome(full, r) };
}
