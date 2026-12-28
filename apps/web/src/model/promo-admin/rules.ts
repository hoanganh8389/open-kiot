// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 03:25 AM Johnny Chu - Chu Hoàng Anh] L2-KM-MAN — MODEL luật khuyến mại: khuôn API, phiếu khai từng luật. Luật tính nằm ở retail-kernel (retail.promotion); ở đây chỉ đọc số và nêu ô còn thiếu.
import { parseNum } from '@bizcity/web-shell/format';
import { newId } from '../http';
import { whole } from '../loyalty/program';
import { readMoney, showMoney, showQty, type Fmt } from '../sale/money';

export const PROMO_KINDS = ['percent', 'fixed_price', 'mixed', 'buy_get', 'order_gift', 'cheapest_free', 'pool_combo', 'bundle_combo', 'voucher'] as const;
export type PromoKind = (typeof PROMO_KINDS)[number];
export interface Lots { exp_within_days?: number; exp_month?: string; exp_year?: string; lot_nos?: string[] }
export interface Part { item_id: string; unit?: string; qty: string }
export interface Gift { item_id: string; unit?: string; qty: number }
export type Rule =
  | { type: 'fixed_price'; item_id: string; unit?: string; price: string; min_qty?: number; lots?: Lots }
  | { type: 'percent'; item_id: string; unit?: string; pct?: string; amount?: string; min_qty?: number; max_discount?: string; max_mode?: 'line' | 'unit'; lots?: Lots }
  | { type: 'buy_get'; buy: Part[]; gifts: Gift[]; choose?: number; lots?: Lots } | { type: 'order_gift'; gifts: Gift[]; choose?: number; lots?: Lots }
  | { type: 'cheapest_free'; items: string[]; required: number; gift_qty: number }
  | { type: 'pool_combo'; items: string[]; tiers: { min_qty: number; pct: string }[]; combo_pct?: string; min_distinct?: number }
  | { type: 'bundle'; code: string; name: string; items: Part[]; price: string; max_times?: number }
  | { type: 'voucher'; mode: 'percent' | 'amount'; value: string; max_discount?: string; min_order?: string; total_qty?: number; per_customer?: number };
export type RuleType = Rule['type'];
/** Loại chương trình nhận luật nào; luật đầu là luật mặc định khi thêm. Nhiều luật thì thêm được dòng. */
export const RULES_OF: Record<PromoKind, readonly RuleType[]> = { percent: ['percent'], fixed_price: ['fixed_price'], mixed: ['percent', 'fixed_price'], buy_get: ['buy_get'], order_gift: ['order_gift'], cheapest_free: ['cheapest_free'], pool_combo: ['pool_combo'], bundle_combo: ['bundle'], voucher: ['voucher'] };
export const single = (k: PromoKind): boolean => k === 'voucher' || k === 'order_gift';
export const hasLots = (t: RuleType): boolean => t === 'percent' || t === 'fixed_price' || t === 'buy_get' || t === 'order_gift';

export interface RowForm { item_id: string; unit: string; qty: string }
/** Một khuôn cho mọi loại luật: ô nào loại đó không dùng thì để trống. Số để nguyên chữ người dùng gõ. */
export interface RuleForm {
  id: string; type: RuleType; item: string[]; unit: string; by: 'pct' | 'amount'; value: string; min_qty: string; max_discount: string; max_mode: '' | 'line' | 'unit';
  buy: RowForm[]; gifts: RowForm[]; choose: string; items: string[]; required: string; gift_qty: string; tiers: { id: string; min_qty: string; pct: string }[]; combo_pct: string; min_distinct: string;
  code: string; name: string; max_times: string; min_order: string; total_qty: string; per_customer: string; days: string; month: string; year: string; nos: string;
}
export const newRule = (type: RuleType): RuleForm => ({ id: newId(), type, item: [], unit: '', by: 'pct', value: '', min_qty: '', max_discount: '', max_mode: '', buy: [], gifts: [], choose: '', items: [], required: type === 'cheapest_free' ? '3' : '', gift_qty: type === 'cheapest_free' ? '1' : '',
  tiers: [], combo_pct: '', min_distinct: '', code: '', name: '', max_times: '', min_order: '', total_qty: '', per_customer: '', days: '', month: '', year: '', nos: '' });
export const newTier = () => ({ id: newId(), min_qty: '', pct: '' });

/** Số tối đa 4 số lẻ (phần trăm, số lượng); trống hoặc không đọc được ⇒ null. */
export function dec4(text: string, f: Fmt): string | null {
  const n = parseNum(text, 4, f);
  return n === null || n < 0 || n >= 1e9 ? null : n.toFixed(4).replace(/\.?0+$/, '');
}
const S = (v: string | undefined, f: Fmt) => (v === undefined ? '' : showMoney(v, f)), Q = (v: string | undefined, f: Fmt) => (v === undefined ? '' : showQty(v, f)), I = (v: number | undefined, f: Fmt) => (v === undefined ? '' : showMoney(String(v), f));
const rows = (xs: readonly (Part | Gift)[], f: Fmt): RowForm[] => xs.map((x) => ({ item_id: x.item_id, unit: x.unit ?? '', qty: showQty(String(x.qty), f) }));

export function ruleForm(r: Rule, f: Fmt): RuleForm {
  const x = newRule(r.type), lot = 'lots' in r && r.lots ? { days: I(r.lots.exp_within_days, f), month: r.lots.exp_month ?? '', year: r.lots.exp_year ?? '', nos: (r.lots.lot_nos ?? []).join('\n') } : {};
  switch (r.type) {
    case 'fixed_price': return { ...x, ...lot, item: [r.item_id], unit: r.unit ?? '', value: S(r.price, f), min_qty: I(r.min_qty, f) };
    case 'percent': return { ...x, ...lot, item: [r.item_id], unit: r.unit ?? '', by: r.pct === undefined ? 'amount' : 'pct', value: r.pct === undefined ? S(r.amount, f) : Q(r.pct, f), min_qty: I(r.min_qty, f), max_discount: S(r.max_discount, f), max_mode: r.max_mode ?? '' };
    case 'buy_get': return { ...x, ...lot, buy: rows(r.buy, f), gifts: rows(r.gifts, f), choose: I(r.choose, f) };
    case 'order_gift': return { ...x, ...lot, gifts: rows(r.gifts, f), choose: I(r.choose, f) };
    case 'cheapest_free': return { ...x, items: r.items, required: I(r.required, f), gift_qty: I(r.gift_qty, f) };
    case 'pool_combo': return { ...x, items: r.items, tiers: r.tiers.map((t) => ({ id: newId(), min_qty: I(t.min_qty, f), pct: Q(t.pct, f) })), combo_pct: Q(r.combo_pct, f), min_distinct: I(r.min_distinct, f) };
    case 'bundle': return { ...x, code: r.code, name: r.name, buy: rows(r.items, f), value: S(r.price, f), max_times: I(r.max_times, f) };
    case 'voucher': return { ...x, by: r.mode === 'percent' ? 'pct' : 'amount', value: S(r.value, f), max_discount: S(r.max_discount, f), min_order: S(r.min_order, f), total_qty: I(r.total_qty, f), per_customer: I(r.per_customer, f) };
  }
}

/** Ném tên ô hỏng; `ruleBody` bắt lại. Trống ⇒ undefined để không gửi trường đó. */
class Field { constructor(readonly name: string) {} }
const need = <T>(v: T | null | undefined, name: string): T => { if (v === null || v === undefined) throw new Field(name); return v; };
export function ruleBody(x: RuleForm, f: Fmt): { bad: string } | { rule: Rule } {
  const blank = (v: string) => v.trim() === '';
  const int = (v: string, name: string, min = 1, max = 100_000) => { if (blank(v)) return undefined; const n = need(whole(v, f, max), name); if (n < min) throw new Field(name); return n; };
  const money = (v: string, name: string) => (blank(v) ? undefined : need(readMoney(v, f), name));
  const plus = (v: string | null | undefined, name: string, max = Infinity) => { const n = need(v, name); if (!(Number(n) > 0) || Number(n) > max) throw new Field(name); return n; };
  const pct = (v: string, name: string) => plus(dec4(v, f), name, 100), unit = (u: string) => (u ? { unit: u } : {}), item = () => need(x.item[0], 'item');
  const parts = (xs: RowForm[], name: string): Part[] => { if (!xs.length) throw new Field(name); return xs.map((r) => ({ item_id: r.item_id, ...unit(r.unit), qty: plus(dec4(r.qty, f), 'qty') })); };
  const gifts = (): Gift[] => { if (!x.gifts.length) throw new Field('gifts'); return x.gifts.map((r) => ({ item_id: r.item_id, ...unit(r.unit), qty: need(int(r.qty, 'gift_qty'), 'gift_qty') })); };
  const choose = () => { const n = int(x.choose, 'choose'); if (n !== undefined && n > 1 && n >= x.gifts.length) throw new Field('choose'); return n; };
  const set = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
  const lots = (): { lots?: Lots } => {
    const nos = [...new Set(x.nos.split(/[\n\r,;]+/).map((v) => v.trim()).filter(Boolean))], year = x.year.trim();
    if (year && !/^(19\d{2}|20\d{2}|2100)$/.test(year)) throw new Field('year');
    const l = set<Lots>({ exp_within_days: int(x.days, 'days', 0, 3650), exp_month: x.month || undefined, exp_year: year || undefined, lot_nos: nos.length ? nos : undefined });
    return Object.keys(l).length ? { lots: l } : {};
  };
  const make = (): Rule => {
    switch (x.type) {
      case 'fixed_price': return { type: x.type, item_id: item(), ...unit(x.unit), price: plus(money(x.value, 'price'), 'price'), min_qty: int(x.min_qty, 'min_qty'), ...lots() };
      case 'percent': return { type: x.type, item_id: item(), ...unit(x.unit), ...(x.by === 'pct' ? { pct: pct(x.value, 'value') } : { amount: plus(money(x.value, 'value'), 'value') }), min_qty: int(x.min_qty, 'min_qty'), max_discount: money(x.max_discount, 'max'), max_mode: x.max_mode || undefined, ...lots() };
      case 'buy_get': return { type: x.type, buy: parts(x.buy, 'buy'), gifts: gifts(), choose: choose(), ...lots() };
      case 'order_gift': return { type: x.type, gifts: gifts(), choose: choose(), ...lots() };
      case 'cheapest_free': if (!x.items.length) throw new Field('items'); return { type: x.type, items: x.items, required: need(int(x.required, 'required'), 'required'), gift_qty: need(int(x.gift_qty, 'gift_qty'), 'gift_qty') };
      case 'pool_combo': {
        if (!x.items.length) throw new Field('items');
        const tiers = x.tiers.map((t) => ({ min_qty: need(int(t.min_qty, 'tier'), 'tier'), pct: pct(t.pct, 'tier') })), combo_pct = blank(x.combo_pct) ? undefined : pct(x.combo_pct, 'combo');
        if (!tiers.length && !combo_pct) throw new Field('tier');
        return { type: x.type, items: x.items, tiers, combo_pct, min_distinct: int(x.min_distinct, 'distinct') };
      }
      case 'bundle': if (blank(x.code) || blank(x.name)) throw new Field('bundle'); return { type: x.type, code: x.code.trim(), name: x.name.trim(), items: parts(x.buy, 'items'), price: plus(money(x.value, 'price'), 'price'), max_times: int(x.max_times, 'times') };
      case 'voucher': return { type: x.type, mode: x.by === 'pct' ? 'percent' : 'amount', value: plus(money(x.value, 'value'), 'value', x.by === 'pct' ? 100 : Infinity), max_discount: money(x.max_discount, 'max'), min_order: money(x.min_order, 'min_order'), total_qty: int(x.total_qty, 'times', 0, 10_000_000), per_customer: int(x.per_customer, 'times', 0) };
    }
  };
  try { return { rule: set(make()) }; } catch (e) { if (e instanceof Field) return { bad: e.name }; throw e; }
}
