// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 08:35 PM Johnny Chu - Chu Hoàng Anh] L4-BCB-3 — MODEL thuần của màn Chính sách bán hàng: nội dung theo từng loại, hạn, điều kiện, tìm, bảng Excel.
import { describe, expect, it } from 'vitest';
import { saleT } from '../src/i18n/sale';
import { channelsOf, datesOf, expiryOf, kindLabel, minOrder, namesOf, policySheet, scopeOf, searchPolicies, textOf, viewOf, whenOf, whoOf, type Policy, type Rule } from '../src/model/report/policy';
import { num } from '../src/model/stock/sheet';

const w = { t: saleT('vi'), f: { locale: 'vi-VN' } }, names = namesOf({ products: [{ item_id: 'a', sku: 'A1', name: 'Áo len' }, { item_id: 'b', sku: 'B1', name: 'Bút bi' }, { item_id: 'c', sku: 'C1', name: 'Cốc sứ' }] });
const p = (kind: string, rules: Rule[], o: Partial<Policy> = {}): Policy => ({ id: kind, code: 'KM1', name: 'Tháng vàng', kind, from: null, to: null, branches: [], auto_apply: true, allow_stack: false, version: 2, problem: '', rules, options: {}, ...o });
const chu = (x: Policy) => textOf(x, names, w), dau = (x: Policy) => viewOf(x, names, w).headline;

describe('L4-BCB nội dung chính sách bán hàng', () => {
  it('giá đặc biệt và giảm giá: mỗi sản phẩm một dòng, ghép các bậc, có ĐVT, từ mấy cái và mức tối đa', () => {
    const x = p('mixed', [{ type: 'fixed_price', item_id: 'a', price: '90000' }, { type: 'fixed_price', item_id: 'a', unit: 'Hộp', price: '800000', min_qty: 2 }, { type: 'percent', item_id: 'b', pct: '12.5', max_discount: '20000', min_qty: 1 }, { type: 'percent', item_id: 'c', amount: '5000' }]);
    expect([dau(x), chu(x)]).toEqual(['Giá đặc biệt và giảm giá · 3 sản phẩm', 'A1: Giá 90.000 · Từ 2: Giá 800.000 (Hộp); B1: −12,5% (tối đa 20.000); C1: −5.000 / sản phẩm']);
    const tien: Rule = { type: 'percent', item_id: 'c', amount: '5000' }, pt: Rule = { type: 'percent', item_id: 'c', pct: '5' };
    expect([[tien], [tien, pt], []].map((r) => kindLabel({ kind: 'percent', rules: r }, w.t))).toEqual(['Giảm tiền', 'Giảm %', 'Giảm %']);
  });
  it('mua tặng: một trong các món mua; nhiều quà thì chọn một, một quà thì tặng thẳng; tặng theo đơn ghi mức đơn', () => {
    const mua = (q: number): Rule => ({ type: 'buy_get', buy: [{ item_id: 'a', qty: '2' }, { item_id: 'c', qty: '3', unit: 'Hộp' }], gifts: [{ item_id: 'b', qty: 1 }, { item_id: 'c', qty: 1 }].slice(0, q) });
    expect([chu(p('buy_get', [mua(1)])), chu(p('buy_get', [mua(2)]))]).toEqual(['Mua 2 A1 / 3 Hộp C1 → Tặng 1 B1', 'Mua 2 A1 / 3 Hộp C1 → Tặng chọn 1 trong: 1 B1 / 1 C1']);
    expect(chu(p('buy_get', [{ type: 'buy_get', buy: [{ item_id: 'a', qty: '1' }], gifts: ['a', 'b', 'c'].map((item_id) => ({ item_id, qty: 1 })), choose: 2 }]))).toBe('Mua 1 A1 → Tặng chọn 2 trong: 1 A1 / 1 B1 / 1 C1');
    expect(chu(p('order_gift', [{ type: 'order_gift', gifts: [{ item_id: 'b', qty: 1 }] }], { options: { min_order_total: '500000', scope_items: ['a', 'x'] } }))).toBe('Đơn phải có một trong: Áo len (A1), (mặt hàng không còn trong danh mục); Đơn từ 500.000 → Tặng 1 B1');
  });
  it('combo và mã giảm giá: bậc theo mã, đủ mã khác nhau, giá trọn bộ, món rẻ nhất, mã theo đơn', () => {
    expect(chu(p('cheapest_free', [{ type: 'cheapest_free', items: ['a', 'b'], required: 3, gift_qty: 1 }]))).toBe('Mua đủ 3 món trong các sản phẩm dưới, tặng 1 món rẻ nhất.; A1; B1');
    expect(chu(p('pool_combo', [{ type: 'pool_combo', items: ['a'], tiers: [{ min_qty: 2, pct: '5' }], combo_pct: '8' }]))).toBe('A1; Mua đủ 2 mã khác nhau trong bộ → giảm 8%; Mỗi mã từ 2 → giảm 5%');
    expect(viewOf(p('pool_combo', [{ type: 'pool_combo', items: ['a'], tiers: [], combo_pct: '0' }]), names, w).lines).toEqual([]);
    const bo = p('bundle_combo', [{ type: 'bundle', code: 'B', name: 'Bộ quà', items: [{ item_id: 'a', qty: '1' }, { item_id: 'b', qty: '2' }], price: '99000', max_times: 3 }]);
    expect([dau(bo), chu(bo)]).toEqual(['Combo giá cố định · 1 mức', 'Mua 1 A1 + 2 B1 → Bộ quà: Giá combo 99.000 (tối đa 3 bộ / đơn)']);
    const ma = (o: object) => chu(p('voucher', [{ type: 'voucher', mode: 'percent', value: '10', ...o } as Rule]));
    expect([ma({ min_order: '200000', max_discount: '50000' }), ma({ mode: 'amount', value: '30000' })]).toEqual(['Khách cần đưa mã giảm giá; Đơn từ 200.000 → giảm 10% (tối đa 50.000)', 'Khách cần đưa mã giảm giá; Đơn từ 0 → giảm 30.000']);
  });
  // [2026-12-28 01:43 AM Johnny Chu - Chu Hoàng Anh] L3-VIP-HANG
  it('ưu đãi theo hạng: mỗi hạng một mức, giảm có trần hoặc số điểm; ghi rõ cần mã; điều kiện hạng của chương trình khác nằm ở cột khách', () => {
    const x = p('member_tier', [{ type: 'member_tier', tier: 'vang', pct: '10', max_discount: '25000' }, { type: 'member_tier', tier: 'moi', points_multiplier: '1.5' }]);
    expect([dau(x), chu(x), whoOf(x, w.t)]).toEqual(['Ưu đãi theo hạng thành viên · 2 mức', 'Khách cần đưa mã giảm giá; Khách hạng vang → giảm 10% (tối đa 25.000); Khách hạng moi → mỗi 1.000 được 1,5 điểm', 'Khách cần đưa mã giảm giá']);
    expect(whoOf(p('percent', [], { options: { member_tiers: ['vang', 'bac'] } }), w.t)).toBe('Khách hạng vang, bac');
  });
  it('hạn: còn từ 3 ngày trở xuống là sắp hết; ngày cuối ghi hết hôm nay; không có ngày cuối là không thời hạn', () => {
    const e = (to: string | null) => expiryOf(to, '2026-12-28', w.t);
    expect(e('2026-12-29').text).toBe('đến 29/12 · còn 1 ngày');
    expect([e('2027-01-01'), e('2026-12-31'), e('2026-12-28'), e(null)]).toEqual([{ text: 'đến 01/01 · còn 4 ngày', soon: false }, { text: 'đến 31/12 · còn 3 ngày', soon: true }, { text: 'đến 28/12 · hết hôm nay', soon: true }, { text: 'Không thời hạn', soon: false }]);
    const d = (from: string | null, to: string | null) => datesOf(p('percent', [], { from, to }), w.t);
    expect([d('2026-12-01', '2026-12-31'), d(null, '2026-12-31'), d('2026-12-01', null), d(null, null)]).toEqual(['01/12/2026 – 31/12/2026', '… – 31/12/2026', '01/12/2026 – không hạn', 'Không thời hạn']);
  });
  it('điều kiện: khung giờ và thứ, sinh nhật, mã giảm giá, chi nhánh; đơn từ 0 coi như không có', () => {
    const x = p('voucher', [], { branches: ['CN1', 'CN2'], options: { weekdays: [1, 7], time_start: '08:00', time_end: '12:00', birthday: 'month', min_order_total: '0.00' } });
    expect([whenOf(x, w.t), whoOf(x, w.t), scopeOf(x, w.t), minOrder(x)]).toEqual(['08:00–12:00 · T2, CN', 'Khách trong tháng sinh nhật · Khách cần đưa mã giảm giá', 'Chi nhánh CN1, CN2', '0']);
    const y = p('percent', []); expect([whenOf(y, w.t), whoOf(y, w.t), scopeOf(y, w.t)]).toEqual(['', '', 'Mọi chi nhánh']);
  });
  it('điều kiện lô, kênh bán, thông tin khách bắt buộc đều hiện; khai nhiều điều kiện lô thì ghi đủ; kênh lạ ghi mã', () => {
    const x = p('percent', [{ type: 'percent', item_id: 'a', pct: '10', lots: { exp_within_days: 30, lot_nos: ['L1', 'L2'] } }, { type: 'percent', item_id: 'b', pct: '5' }], { options: { channels: ['ZALO', 'RIENG'], channel_kinds: ['online'], require_customer: ['phone', 'birthday'] } });
    expect(chu(x)).toBe('A1: −10% · lô còn hạn tối đa 30 ngày, lô số L1, L2; B1: −5%');
    expect([whoOf(x, w.t), scopeOf(x, w.t), channelsOf(x, w.t)]).toEqual(['Đơn phải có SĐT, ngày sinh của khách', 'Mọi chi nhánh · Kênh Zalo, RIENG · Bán online', 'Kênh Zalo, RIENG · Bán online']);
    const mua = (lots: object): Rule => ({ type: 'buy_get', buy: [{ item_id: 'a', qty: '2' }], gifts: [{ item_id: 'b', qty: 1 }], lots });
    expect(chu(p('buy_get', [mua({ exp_month: '2027-02' }), mua({ exp_month: '2027-02' })]))).toBe('Chỉ tính hàng thuộc lô hạn dùng 02/2027; Mua 2 A1 → Tặng 1 B1; Mua 2 A1 → Tặng 1 B1');
    expect(chu(p('order_gift', [{ type: 'order_gift', gifts: [{ item_id: 'b', qty: 1 }], lots: { exp_year: '2027', exp_within_days: 0 } }]))).toBe('Chỉ tính hàng thuộc lô còn hạn tối đa 0 ngày, lô hạn dùng 2027; Đơn từ 0 → Tặng 1 B1');
  });
  it('tìm bỏ dấu theo mã, tên, loại, nội dung, tên và mã sản phẩm kể cả quà, chi nhánh', () => {
    const x = p('buy_get', [{ type: 'buy_get', buy: [{ item_id: 'a', qty: '2' }], gifts: [{ item_id: 'b', qty: 1 }] }], { branches: ['CN9'] }), y = p('percent', [{ type: 'percent', item_id: 'c', pct: '5' }], { code: 'KM2', name: 'Cuối năm' });
    const tim = (q: string) => searchPolicies([x, y], q, names, w).map((r) => r.code);
    expect(['km1', 'cuoi nam', 'mua x tang y', 'but bi', 'C1', 'cn9', '', 'khong co'].map(tim)).toEqual([['KM1'], ['KM2'], ['KM1'], ['KM1'], ['KM2'], ['KM1'], ['KM1', 'KM2'], []]);
  });
  it('Excel giữ đủ cột tham số và số bản; chương trình lỗi ghi câu báo lỗi thay nội dung', () => {
    const s = policySheet([p('percent', [{ type: 'percent', item_id: 'a', pct: '5' }], { allow_stack: true, to: '2026-12-31', options: { time_start: '08:00', time_end: '09:00', weekdays: [6], min_order_total: '100000' } }), p('percent', [], { problem: 'RULES' })], names, w);
    expect(s[0]).toEqual(['STT', 'Mã chính sách', 'Tên chương trình', 'Loại', 'Nội dung', 'Điều kiện', 'Áp dụng đồng thời', 'Theo ngày', 'Theo giờ', 'Theo thứ', 'Hoá đơn từ', 'Phạm vi', 'Hiệu lực', 'Bản']);
    expect(s[1]).toEqual([num('1'), 'KM1', 'Tháng vàng', 'Giảm %', 'A1: −5%', '', 'x', 'x', 'x', 'x', num('100000'), 'Mọi chi nhánh', '… – 31/12/2026', num('2')]);
    expect(s[2]!.slice(4, 11)).toEqual(['Không đọc được nội dung chương trình. Báo quản lý xem lại.', '', '', '', '', '', num('0')]);
  });
});
