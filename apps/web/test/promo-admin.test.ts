// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 03:28 AM Johnny Chu - Chu Hoàng Anh] L2-KM-MAN — phiếu khai khuyến mại: mở ra lưu lại không đổi gì ở cả tám loại luật; ô thiếu thì nêu đúng dòng; trường màn chưa cho sửa không mất.
import { describe, expect, it } from 'vitest';
import { newPromo, promoBody, promoForm, withKind, type Promo, type PromoForm } from '../src/model/promo-admin/program';
import { dec4, newRule, newTier, ruleBody, ruleForm, type Rule, type RuleForm, type RuleType } from '../src/model/promo-admin/rules';

const F = { locale: 'vi' }, A = 'A'.repeat(26), B = 'B'.repeat(26);
const EVERY: Rule[] = [
  { type: 'fixed_price', item_id: A, unit: 'Thùng', price: '1250000.5', min_qty: 2, lots: { exp_within_days: 0, exp_month: '2027-01', exp_year: '2027', lot_nos: ['L 1', 'L2'] } },
  { type: 'percent', item_id: A, pct: '12.125', min_qty: 1000, max_discount: '50000', max_mode: 'unit' }, { type: 'percent', item_id: B, unit: 'Lon', amount: '5000' },
  { type: 'buy_get', buy: [{ item_id: A, unit: 'Kg', qty: '1.125' }, { item_id: B, qty: '2' }], gifts: [{ item_id: B, unit: 'Lon', qty: 1200 }], lots: { exp_within_days: 30 } }, { type: 'order_gift', gifts: [{ item_id: A, qty: 1 }] }, { type: 'order_gift', gifts: [{ item_id: A, qty: 1 }, { item_id: B, qty: 1 }, { item_id: A, unit: 'Kg', qty: 1 }], choose: 2 },
  { type: 'cheapest_free', items: [A, B], required: 3, gift_qty: 1 }, { type: 'pool_combo', items: [A, B], tiers: [{ min_qty: 2, pct: '5' }, { min_qty: 5, pct: '7.5' }], combo_pct: '10', min_distinct: 2 }, { type: 'pool_combo', items: [A], tiers: [{ min_qty: 2, pct: '5' }] },
  { type: 'bundle', code: 'BO1', name: 'Bộ sữa', items: [{ item_id: A, qty: '0.5' }, { item_id: B, unit: 'Lon', qty: '1' }], price: '199000', max_times: 3 },
  { type: 'voucher', mode: 'percent', value: '15', max_discount: '50000', min_order: '200000', total_qty: 0, per_customer: 0 }, { type: 'voucher', mode: 'amount', value: '20000' },
];
const bad = (type: RuleType, p: Partial<RuleForm>) => { const r = ruleBody({ ...newRule(type), ...p }, F); return 'bad' in r ? r.bad : 'được'; };

describe('L2-KM-MAN một luật khuyến mại', () => {
  it('mở ra lưu lại không đổi gì ở mọi loại luật, kể cả ba số lẻ và lượt bằng 0', () => {
    for (const r of EVERY) expect(ruleBody(ruleForm(r, F), F)).toStrictEqual({ rule: r });
  });
  it('phần trăm và số lượng đọc tới bốn số lẻ, không qua số thực dài', () => {
    expect([dec4('12,125', F), dec4('1.250', F), dec4('100', F), dec4('0', F), dec4('', F), dec4('x', F), dec4('0,00005', F)]).toEqual(['12.125', '1250', '100', '0', null, null, '0.0001']);
  });
  it('ô thiếu hoặc hỏng thì nêu đúng ô', () => {
    const mot = { item: [A] }, hang = [{ item_id: A, unit: '', qty: '1' }];
    expect([bad('percent', { value: '5' }), bad('percent', mot), bad('percent', { ...mot, value: '101' }), bad('percent', { ...mot, by: 'amount', value: '101' }), bad('percent', { ...mot, value: '5', min_qty: '0' }), bad('percent', { ...mot, value: '5', max_discount: 'x' }), bad('fixed_price', { ...mot, value: '0' })])
      .toEqual(['item', 'value', 'value', 'được', 'min_qty', 'max', 'price']);
    expect([bad('fixed_price', { ...mot, value: '1', days: '1,5' }), bad('fixed_price', { ...mot, value: '1', year: '27' }), bad('buy_get', { gifts: hang }), bad('buy_get', { buy: hang }), bad('buy_get', { buy: [{ ...hang[0]!, qty: '0' }], gifts: hang }), bad('buy_get', { buy: hang, gifts: [{ ...hang[0]!, qty: '1,5' }] }), bad('order_gift', {})])
      .toEqual(['days', 'year', 'buy', 'gifts', 'qty', 'gift_qty', 'gifts']);
    expect(['', '1', '2', '0', 'x'].map((choose) => bad('order_gift', { gifts: [hang[0]!, hang[0]!], choose }))).toEqual(['được', 'được', 'choose', 'choose', 'choose']);
    expect([bad('cheapest_free', {}), bad('cheapest_free', { items: [A], required: '' }), bad('pool_combo', { items: [A] }), bad('pool_combo', { items: [A], tiers: [newTier()] }), bad('pool_combo', { items: [A], combo_pct: '0' }), bad('bundle', { buy: hang, value: '1' }), bad('bundle', { code: 'B', name: 'B', value: '1' })])
      .toEqual(['items', 'required', 'tier', 'tier', 'combo', 'bundle', 'items']);
    expect([bad('voucher', { value: '150' }), bad('voucher', { by: 'amount', value: '150' }), bad('voucher', { value: '5', per_customer: '-1' }), bad('voucher', { value: '5', min_order: 'x' })]).toEqual(['value', 'được', 'times', 'min_order']);
  });
});

const p: Promo = {
  id: A, version: 4, archived: false, used_total: 2, used_gift_qty: '0', used_discount_qty: '0', used_discount: '0', budget_level: '', code: 'KM1', name: 'Tết', kind: 'mixed', active: false, auto_apply: false, priority: 7, start_at: '2027-01-01T01:30:00.000Z', end_at: null, branches: ['CN1'], allow_stack: true,
  options: { weekdays: [1, 7], time_start: '22:00', time_end: '02:00', birthday: 'week', order_types: ['retail', 'so'], channels: ['FB'], channel_kinds: ['online'], require_customer: ['phone'], min_order_total: '300000', scope_items: [B], gift_pool: { shared: false, key: 'qua' }, legal_cap_pct: null,
    limits: { gift: { total: '0', shops: { CN1: '5' } }, discount_qty: { per_shop: '12.5' }, budget: '1000000' } },
  rules: EVERY.slice(0, 3),
};
const { id: _i, version: _v, archived: _a, used_total: _u, used_gift_qty: _g, used_discount_qty: _q, used_discount: _d, budget_level: _b, ...goc } = p;
const loi = (x: Partial<PromoForm>) => { const r = promoBody({ ...promoForm(p, F), ...x }, F, p); return 'bad' in r ? [r.bad, r.n] : 'được'; };

describe('L2-KM-MAN cả chương trình', () => {
  it('mở ra lưu lại không đổi gì; loại đơn và mức riêng từng cửa hàng màn chưa cho sửa vẫn còn', () => {
    expect(promoBody(promoForm(p, F), F, p)).toStrictEqual({ body: goc });
    expect(promoBody(promoForm({ ...p, options: {} }, F), F, { ...p, options: {} })).toStrictEqual({ body: { ...goc, options: {} } });
  });
  it('trần giảm của bộ: mặc định, mức khác và miễn trần là ba thứ khác nhau', () => {
    const cap = (x: Partial<PromoForm>) => { const r = promoBody({ ...promoForm(p, F), ...x }, F, p); return 'body' in r ? r.body.options.legal_cap_pct : r.bad; };
    expect([cap({ cap: '' }), cap({ cap: 'none' }), cap({ cap: 'pct', cap_pct: '70' }), cap({ cap: 'pct', cap_pct: '' }), cap({ cap: 'pct', cap_pct: '101' })]).toEqual([undefined, null, '70', 'cap', 'cap']);
  });
  it('nêu đúng ô, đúng dòng; đổi loại thì bỏ luật loại cũ', () => {
    expect([loi({ code: 'Tết' }), loi({ name: '' }), loi({ priority: 'x' }), loi({ time_end: '' }), loi({ min_order_total: 'x' }), loi({ pool_key: '' }), loi({ budget: 'x' }), loi({ gift_shop: 'x' }), loi({ rules: [] }), loi({ rules: [ruleForm(EVERY[1]!, F), newRule('percent')] })])
      .toEqual([['code', undefined], ['name', undefined], ['priority', undefined], ['time', undefined], ['min_order', undefined], ['pool', undefined], ['limit', undefined], ['limit', undefined], ['rules', undefined], ['r_item', 2]]);
    const x = promoForm(p, F);
    expect([withKind(x, 'percent').rules.map((r) => r.type), withKind(x, 'bundle_combo').rules.map((r) => r.type), newPromo().rules.map((r) => r.type)]).toEqual([['percent', 'percent'], ['bundle'], ['percent']]);
  });
});
