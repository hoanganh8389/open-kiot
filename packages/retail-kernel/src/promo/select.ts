// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-27 12:31 PM Johnny Chu - Chu Hoàng Anh] L2-KM1 — dòng khuyến mại để chọn, luật trùng, tự chọn, và thu chương trình về phần được chọn (open-pos promo/selection.ts)
import { fromScaled, toScaled } from '../decimal.js';
import { cmp } from './calc.js';
import type { Evaluated, GiftGroup } from './evaluate.js';
import type { PromoLookups, PromoProgram, PromoRow } from './types.js';

/** Dòng chọn kèm phần nội bộ dùng để xét trùng. */
export interface Row extends PromoRow { program: PromoProgram; order: number; index: number; option: number; scope: string[]; wholeOrder: boolean; stock: bigint | null }

export const giftKey = (g: GiftGroup, option: number): string => `gift:${g.id}:${g.options.length > 1 ? option : 'x'}:${g.options[option]!.sku}`;
const stockIn = (o: GiftGroup['options'][number], lk: PromoLookups): bigint | null => { const have = lk.stock(o.sku); return have === undefined ? null : (toScaled(have, 4) * 100n) / toScaled(o.ratio, 6); };
// [2026-12-28 07:05 PM Johnny Chu - Chu Hoàng Anh] L1-CHON-QUA — quà lựa chọn: khách chọn N món (open-pos@104b3075:react/src/features/promotions/PromotionPanel.tsx:67)
/** Phải chọn mấy món thì nhóm mới có quà: số chương trình khai, không quá số món còn tồn. */
export const giftsNeeded = (g: GiftGroup, lk: PromoLookups): number => Math.max(1, Math.min(g.choose, g.options.filter((o) => { const s = stockIn(o, lk); return s === null || s > 0n; }).length));
const PRICE_KINDS = new Set(['fixed_price', 'percent', 'mixed', 'pool_combo']);

function rowsOf(e: Evaluated, order: number, lk: PromoLookups): Row[] {
  const p = e.program;
  const base = { programId: p.id, code: p.code, name: p.name, program: p, order, selected: false, blocked: '' as const, option: Number.MAX_SAFE_INTEGER, stock: null, wholeOrder: false, unit: '', giftQty: '0' };
  if (e.cheapest) {
    return [{ ...base, key: `cheapest:${p.id}`, type: 'cheapest', sku: '', index: 0, scope: e.cheapest.map((i) => i.line.sku), giftQty: fromScaled(e.cheapest.reduce((t, i) => t + i.qty, 0n), 4) }];
  }
  if (e.bundles) return [{ ...base, key: `bundle:${p.id}`, type: 'bundle', sku: '', index: 0, scope: [...new Set(e.bundles.flatMap((b) => b.parts.map((x) => x.sku)))] }];
  const gifts = e.groups.flatMap((g, index) => g.options.map((o, option): Row => {
    const choice = g.options.length > 1, need = giftsNeeded(g, lk);
    return { ...base, key: giftKey(g, option), type: 'gift', sku: o.sku, unit: o.unit, giftQty: (g.times * o.qty).toString(), index, scope: [g.buySku || o.sku],
      wholeOrder: g.buySku === '', option: choice ? option : base.option, ...(choice ? { choiceGroup: g.id, ...(need > 1 ? { choose: need } : {}) } : {}),
      stock: stockIn(o, lk) };
  }));
  if (!PRICE_KINDS.has(p.kind)) return gifts;
  const skus = [...e.bySku.keys()];
  return skus.map((sku, index): Row => ({ ...base, key: `discount:${p.id}:${sku}`, type: 'discount', sku, index, scope: p.kind === 'fixed_price' ? skus : [sku] }));
}

const outOfStock = (r: Row): boolean => r.type === 'gift' && r.stock !== null && r.stock <= 0n;
const bucket = (r: Row): number => (r.type === 'cheapest' ? -1 : r.type === 'discount' || r.type === 'bundle' ? 0 : outOfStock(r) ? 2 : 1);

/** Thứ tự hiển thị cũng là thứ tự được giữ khi hai dòng trùng nhau: món rẻ nhất → giảm giá → quà còn nhiều tồn trước. */
export function buildRows(evaluated: readonly Evaluated[], lk: PromoLookups): Row[] {
  const stock = (r: Row) => (r.stock !== null && r.stock > 0n ? r.stock : 0n);
  return evaluated.flatMap((e, i) => rowsOf(e, i, lk)).sort((a, b) => bucket(a) - bucket(b)
    || (bucket(a) > 0 && stock(a) !== stock(b) ? (stock(b) > stock(a) ? 1 : -1) : 0)
    || a.order - b.order || a.index - b.index || a.option - b.option);
}

/** Vì sao không chọn được: hết quà, hoặc trùng mã hàng với dòng đã chọn của chương trình khác mà không cả hai đều cho cộng dồn. */
export function blockedReason(r: Row, selected: ReadonlySet<string>, rows: readonly Row[]): PromoRow['blocked'] {
  if (outOfStock(r)) return 'out_of_stock';
  if (selected.has(r.key)) return '';
  const clash = rows.some((o) => selected.has(o.key) && o.programId !== r.programId && !(o.program.allowStack && r.program.allowStack)
    && (r.wholeOrder || o.wholeOrder || o.scope.some((s) => r.scope.includes(s))));
  return clash ? 'conflict' : '';
}

/** Giữ các dòng còn hợp lệ theo thứ tự hiển thị; mỗi nhóm quà không quá số món được chọn. */
export function normalize(wanted: ReadonlySet<string>, rows: readonly Row[]): Set<string> {
  const out = new Set<string>(), groups = new Map<string, number>();
  for (const r of rows) {
    if (!wanted.has(r.key) || (r.choiceGroup !== undefined && (groups.get(r.choiceGroup) ?? 0) >= (r.choose ?? 1)) || blockedReason(r, out, rows) !== '') continue;
    out.add(r.key);
    if (r.choiceGroup !== undefined) groups.set(r.choiceGroup, (groups.get(r.choiceGroup) ?? 0) + 1);
  }
  return out;
}

/** Mã hàng chưa có dòng giảm giá nào được chọn thì tự chọn chương trình tạo sau cùng. Quà không bao giờ tự chọn. */
export function autoSelect(wanted: ReadonlySet<string>, rows: readonly Row[]): Set<string> {
  const current = new Set(wanted), discounts = rows.filter((r) => r.type === 'discount' || r.type === 'bundle');
  const covers = (r: Row): string[] => (r.type === 'bundle' ? r.scope : [r.sku]);
  for (const sku of new Set(discounts.flatMap(covers))) {
    const mine = discounts.filter((r) => covers(r).includes(sku));
    if (mine.some((r) => current.has(r.key))) continue;
    const newest = [...mine].sort((a, b) => cmp(b.programId, a.programId))[0]!;
    if (blockedReason(newest, current, rows) === '') current.add(newest.key);
  }
  return normalize(current, rows);
}

/** Chương trình thu về phần được chọn: chỉ giảm cho mã được chọn (quà lọc ở buildGifts). */
export function keepSelected(evaluated: readonly Evaluated[], rows: readonly Row[], selected: ReadonlySet<string>): Evaluated[] {
  const order = [...new Set(rows.filter((r) => selected.has(r.key)).map((r) => r.programId))];
  return order.flatMap((id) => {
    const e = evaluated.find((x) => x.program.id === id);
    if (!e) return [];
    if (e.bundles) return [e];
    const bySku = new Map([...e.bySku].filter(([sku]) => selected.has(`discount:${id}:${sku}`)));
    return [{ ...e, bySku, discount: [...bySku.values()].reduce((t, v) => t + v, 0n) }];
  });
}
