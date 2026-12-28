// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 08:33 PM Johnny Chu - Chu Hoàng Anh] L4-BCB-3 — MODEL thuần của màn Chính sách bán hàng: nhãn loại, nội dung theo loại, hạn, điều kiện, tìm, bảng Excel. ADAPT open-pos@104b3075:react/src/features/backoffice/policyRows.ts trên khuôn chương trình của Kiot.
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { SEED_SALE_SOURCES } from '@open-kiot/retail-kernel';
import { showMoney, showQty, sign, type Fmt } from '../sale/money';
import { matches } from '../stock/rows';
import { num, type Cell } from '../stock/sheet';
import { vnDay } from './columns';
import type { Words } from './grid';

export interface Ref { item_id: string; unit?: string }
export interface Lots { exp_within_days?: number; exp_month?: string; exp_year?: string; lot_nos?: string[] }
export type Rule =
  | Ref & { type: 'fixed_price'; price: string; min_qty?: number; lots?: Lots }
  | Ref & { type: 'percent'; pct?: string; amount?: string; min_qty?: number; max_discount?: string; lots?: Lots }
  | { type: 'buy_get'; buy: (Ref & { qty: string })[]; gifts: (Ref & { qty: number })[]; choose?: number; lots?: Lots }
  | { type: 'order_gift'; gifts: (Ref & { qty: number })[]; choose?: number; lots?: Lots }
  | { type: 'cheapest_free'; items: string[]; required: number; gift_qty: number }
  | { type: 'pool_combo'; items: string[]; tiers: { min_qty: number; pct: string }[]; combo_pct?: string; min_distinct?: number }
  | { type: 'bundle'; code: string; name: string; items: (Ref & { qty: string })[]; price: string; max_times?: number }
  | { type: 'member_tier'; tier: string; pct?: string; max_discount?: string; points_multiplier?: string }
  | { type: 'voucher'; mode: 'percent' | 'amount'; value: string; max_discount?: string; min_order?: string };
export interface Policy { id: string; code: string; name: string; kind: string; from: string | null; to: string | null; branches: string[]; auto_apply: boolean; allow_stack: boolean; version: number; problem: '' | 'RULES' | 'ITEMS'; rules: Rule[];
  options: { weekdays?: number[]; time_start?: string; time_end?: string; birthday?: 'day' | 'week' | 'month'; member_tiers?: string[]; min_order_total?: string; scope_items?: string[]; channels?: string[]; channel_kinds?: string[]; require_customer?: string[] } }
export interface Product { item_id: string; sku: string; name: string }
export interface Running { at: string; chi_nhanh: string; items: Policy[]; products: Product[] }

export interface Item extends Product { qty: string; unit: string }
/** Mỗi loại một kiểu: bảng Sản phẩm | Mức giảm; dòng "Mua … → …"; mức theo đơn. `any`: một trong các món. */
const picks = (r: { gifts: readonly unknown[]; choose?: number }): number => (r.gifts.length > 1 ? r.choose ?? 1 : 0);
export interface View { headline: string; summary: string[]; products: { item: Product; value: string }[]; lines: { when: string; buy: Item[]; then: string; get: Item[]; /** Khách chọn mấy món trong các quà; 0 = tặng thẳng. */ choose: number }[] }
export type Names = ReadonlyMap<string, Product>;
export const namesOf = (r: Pick<Running, 'products'>): Names => new Map(r.products.map((p) => [p.item_id, p]));

export function kindLabel(p: Pick<Policy, 'kind' | 'rules'>, t: ShellT): string {
  return t(p.kind === 'percent' && p.rules.length > 0 && p.rules.every((r) => r.type === 'percent' && r.amount) ? 'cs_kind_amount' : `cs_kind_${p.kind}`);
}
/** Chỉ hàng thuộc lô khớp mới được tính; khai nhiều điều kiện thì lô phải khớp cả. */
export const lotsText = (l: Lots | undefined, t: ShellT): string => (l ? [l.exp_within_days !== undefined && t('cs_lot_days', { n: l.exp_within_days }), l.exp_month && t('cs_lot_exp', { when: `${l.exp_month.slice(5)}/${l.exp_month.slice(0, 4)}` }), l.exp_year && t('cs_lot_exp', { when: l.exp_year }), l.lot_nos?.length && t('cs_lot_nos', { list: l.lot_nos.join(', ') })].filter(Boolean).join(', ') : '');
const pct = (v: string, f: Fmt) => `${showQty(v, f)}%`;
export function viewOf(p: Pick<Policy, 'kind' | 'rules' | 'options'>, names: Names, { t, f }: Words): View {
  const v: View = { headline: '', summary: [], products: [], lines: [] }, at = (id: string): Product => names.get(id) ?? { item_id: id, sku: t('cs_unknown'), name: '' };
  const item = (r: Ref & { qty: string | number }): Item => ({ ...at(r.item_id), qty: showQty(String(r.qty), f), unit: r.unit ?? '' }), off = (o: string) => t('cs_off', { off: o });
  const list = (ids: readonly string[]) => { v.products = ids.map((x) => ({ item: at(x), value: '' })); };
  const byItem = new Map<string, string[]>();
  for (const r of p.rules) {
    const lot = lotsText('lots' in r ? r.lots : undefined, t);
    if (r.type === 'fixed_price' || r.type === 'percent') {
      const how = r.type === 'fixed_price' ? t('cs_price', { price: showMoney(r.price, f) }) : `−${r.pct ? pct(r.pct, f) : t('cs_each', { amount: showMoney(r.amount, f) })}${r.max_discount ? ` ${t('cs_max', { max: showMoney(r.max_discount, f) })}` : ''}`;
      byItem.set(r.item_id, [...(byItem.get(r.item_id) ?? []), `${(r.min_qty ?? 1) > 1 ? `${t('cs_from', { n: r.min_qty! })}: ` : ''}${how}${r.unit ? ` (${r.unit})` : ''}${lot ? ` · ${lot}` : ''}`]);
    } else if (r.type === 'buy_get') v.lines.push({ when: '', buy: r.buy.map(item), then: '', get: r.gifts.map(item), choose: picks(r) });
    else if (r.type === 'order_gift') v.lines.push({ when: t('cs_order_from', { min: showMoney(p.options.min_order_total ?? '0', f) }), buy: [], then: '', get: r.gifts.map(item), choose: picks(r) });
    else if (r.type === 'cheapest_free') { v.summary.push(t('cs_cheapest', { n: r.required, gift: r.gift_qty })); list(r.items); }
    else if (r.type === 'pool_combo') {
      if (r.combo_pct && sign(r.combo_pct) > 0) v.lines.push({ when: t('cs_distinct', { n: Math.max(1, r.min_distinct ?? 2) }), buy: [], then: off(pct(r.combo_pct, f)), get: [], choose: 0 });
      for (const x of r.tiers) v.lines.push({ when: t('cs_each_from', { n: x.min_qty }), buy: [], then: off(pct(x.pct, f)), get: [], choose: 0 });
      list(r.items);
    } else if (r.type === 'bundle') v.lines.push({ when: '', buy: r.items.map(item), then: `${r.name}: ${t('cs_bundle', { price: showMoney(r.price, f) })}${r.max_times ? ` ${t('cs_times', { n: r.max_times })}` : ''}`, get: [], choose: 0 });
    else if (r.type === 'member_tier') v.lines.push({ when: t('cs_tier', { list: r.tier }), buy: [], then: r.pct ? `${off(pct(r.pct, f))}${r.max_discount ? ` ${t('cs_max', { max: showMoney(r.max_discount, f) })}` : ''}` : t('cs_tier_points', { n: showQty(r.points_multiplier ?? '1', f) }), get: [], choose: 0 });
    else { v.lines.push({ when: t('cs_order_from', { min: showMoney(r.min_order ?? '0', f) }), buy: [], then: `${off(r.mode === 'percent' ? pct(r.value, f) : showMoney(r.value, f))}${r.max_discount ? ` ${t('cs_max', { max: showMoney(r.max_discount, f) })}` : ''}`, get: [], choose: 0 }); v.summary.push(t('cs_need_coupon')); }
  }
  if (p.kind === 'member_tier') v.summary.push(t('cs_need_coupon'));
  for (const x of new Set(p.rules.map((r) => (r.type === 'buy_get' || r.type === 'order_gift' ? lotsText(r.lots, t) : '')))) if (x) v.summary.push(t('cs_lot_only', { lot: x }));
  if (p.options.scope_items?.length) v.summary.push(t('cs_need_one', { list: p.options.scope_items.map((x) => at(x)).map((x) => (x.name ? `${x.name} (${x.sku})` : x.sku)).join(', ') }));
  if (byItem.size) v.products = [...byItem].map(([id, x]) => ({ item: at(id), value: x.join(' · ') }));
  v.headline = `${kindLabel(p, t)} · ${v.products.length ? t('cs_n_items', { n: v.products.length }) : t('cs_n_lines', { n: v.lines.length })}`;
  return v;
}

/** Còn từ 3 ngày trở xuống là sắp hết hạn. */
export const SOON_DAYS = 3;
export function expiryOf(to: string | null, at: string, t: ShellT): { text: string; soon: boolean } {
  if (!to) return { text: t('cs_no_end'), soon: false };
  const left = Math.round((Date.parse(to) - Date.parse(at)) / 86_400_000);
  return { text: t(left <= 0 ? 'cs_ends_today' : 'cs_ends', { day: vnDay(to).slice(0, 5), n: left }), soon: left <= SOON_DAYS };
}
export const whenOf = (p: Policy, t: ShellT): string => [p.options.time_start && `${p.options.time_start}–${p.options.time_end}`, p.options.weekdays?.length && p.options.weekdays.map((d) => t(`cs_day_${d}`)).join(', ')].filter(Boolean).join(' · ');
export const minOrder = (p: Policy): string => { const x = p.options.min_order_total ?? '0'; return sign(x) > 0 ? x : '0'; };
export const whoOf = (p: Policy, t: ShellT): string => [p.options.birthday && t(`cs_birthday_${p.options.birthday}`), p.options.member_tiers?.length && t('cs_tier', { list: p.options.member_tiers.join(', ') }), p.options.require_customer?.length && t('cs_need_info', { list: p.options.require_customer.map((x) => t(`cs_info_${x}`)).join(', ') }), ['voucher', 'member_tier'].includes(p.kind) && t('cs_need_coupon')].filter(Boolean).join(' · ');
const channelName = (code: string): string => SEED_SALE_SOURCES.find((x) => x.code === code)?.name ?? code;
export const channelsOf = (p: Policy, t: ShellT): string => [p.options.channels?.length && t('cs_channels', { list: p.options.channels.map(channelName).join(', ') }), p.options.channel_kinds?.length && p.options.channel_kinds.map((x) => t(`cs_channel_${x}`)).join(', ')].filter(Boolean).join(' · ');
export const scopeOf = (p: Policy, t: ShellT): string => [p.branches.length ? t('cs_scope', { list: p.branches.join(', ') }) : t('cs_scope_all'), channelsOf(p, t)].filter(Boolean).join(' · ');
export const datesOf = (p: Policy, t: ShellT): string => (p.from || p.to ? `${vnDay(p.from) || '…'} – ${vnDay(p.to) || t('cs_open_end')}` : t('cs_no_end'));

/** Nội dung một dòng cho tìm và Excel. */
export function textOf(p: Policy, names: Names, w: Words): string {
  if (p.problem) return w.t(`cs_problem_${p.problem}`);
  const v = viewOf(p, names, w), many = (xs: Item[], sep: string) => xs.map((i) => `${i.qty}${i.unit ? ` ${i.unit}` : ''} ${i.sku}`).join(sep);
  return [...v.summary, ...v.products.map((x) => (x.value ? `${x.item.sku}: ${x.value}` : x.item.sku)), ...v.lines.map((x) => `${x.when || w.t('cs_buy', { what: many(x.buy, x.get.length ? ' / ' : ' + ') })} → ${x.then || w.t(x.choose ? 'cs_give_one' : 'cs_give', { n: x.choose, what: many(x.get, x.choose ? ' / ' : ' + ') })}`)].join('; ');
}
/** Tìm theo mã, tên, loại, nội dung, điều kiện, mã và tên sản phẩm, chi nhánh; bỏ dấu. */
export const searchPolicies = (all: readonly Policy[], q: string, names: Names, w: Words): Policy[] => all.filter((p) => {
  const v = viewOf(p, names, w), items = [...v.products.map((x) => x.item), ...v.lines.flatMap((x) => [...x.buy, ...x.get])];
  return matches([p.code, p.name, kindLabel(p, w.t), textOf(p, names, w), whenOf(p, w.t), whoOf(p, w.t), scopeOf(p, w.t), ...items.map((i) => `${i.sku} ${i.name}`)].join(' '), q);
});
export const policySheet = (rows: readonly Policy[], names: Names, w: Words): Cell[][] => {
  const x = (on: unknown) => (on ? 'x' : '');
  return [
    ['st_no', 'cs_code', 'cs_name', 'cs_kind', 'cs_content', 'cs_who', 'cs_stack', 'cs_by_date', 'cs_by_time', 'cs_by_day', 'cs_min_order', 'cs_scope_col', 'cs_dates', 'cs_version'].map((k) => w.t(k)),
    ...rows.map((p, i): Cell[] => [num(String(i + 1)), p.code, p.name, kindLabel(p, w.t), textOf(p, names, w), whoOf(p, w.t), x(p.allow_stack), x(p.from ?? p.to), x(p.options.time_start), x(p.options.weekdays?.length), num(minOrder(p)), scopeOf(p, w.t), datesOf(p, w.t), num(String(p.version))]),
  ];
};
