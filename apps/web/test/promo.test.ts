// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 02:00 PM Johnny Chu - Chu Hoàng Anh] L1-KM — lựa chọn khuyến mại của hoá đơn: tự chọn lại khi giỏ đổi, chọn 1 trong nhóm, mã giảm giá, hạ quà, khi nào phải xem bảng.
import { describe, expect, it } from 'vitest';
import { addItem, emptyCart, putAttempt, setQty, activeTab, type CartState, type FoundItem } from '../src/model/sale/cart';
import { addCoupon, confirmAsk, dropCoupon, filterRows, giftsNoReason, goneGifts, lowerGift, needFix, needsReview, offPct, pendingCount, pickRows, quoteAsk, rowsSig, toggled, type PromoGift, type PromoQuote, type PromoRow } from '../src/model/sale/promo';
import type { Attempt } from '../src/model/sale/attempt';

let n = 0;
const env = { now: 1, id: () => `k${++n}` };
const ITEM: FoundItem = { item_id: '1', sku: 'AO', barcodes: [], name: 'Áo', tax_code: 'R08', qty_available: '9', units: [{ unit: 'Cái', ratio: '1', price_gross: '100000' }] };
const row = (key: string, x: Partial<PromoRow> = {}): PromoRow => ({ key, program_id: 'P', code: 'P', name: 'Mua áo', type: 'gift', sku: key, item_name: key, unit: '', gift_qty: '1', choice_group: null, selected: false, blocked: '', ...x });
const ask = (s: CartState) => quoteAsk(activeTab(s));

describe('L1-KM lựa chọn', () => {
  it('giỏ còn y vậy thì máy không tự chọn lại chương trình vừa bỏ; giỏ đổi thì tự chọn lại', () => {
    let s = addItem(emptyCart(env), ITEM, env);
    expect(ask(s)).toEqual({ selected: [], auto_select: true, coupons: [], gift_qty: {} });
    const id = s.activeId;
    s = pickRows(s, id, []);
    expect(ask(s).auto_select).toBe(false);
    s = addCoupon(s, id, ' giam20 ');
    expect(ask(s)).toMatchObject({ auto_select: false, coupons: ['GIAM20'] });
    expect(addCoupon(addCoupon(s, id, 'GIAM20'), id, '  ')).toEqual(s);
    expect(ask(setQty(s, activeTab(s).lines[0]!.key, '2', env)).auto_select).toBe(true);
    expect(ask(dropCoupon(s, id, 'GIAM20')).coupons).toEqual([]);
  });
  it('nhóm chọn 1 trong: chọn dòng mới thì bỏ dòng cũ của nhóm đó, dòng khác còn nguyên', () => {
    const rows = [row('a', { choice_group: 'g', selected: true }), row('b', { choice_group: 'g' }), row('c', { choice_group: 'h', selected: true }), row('d', { program_id: 'Q', choice_group: 'g', selected: true })];
    expect(toggled(rows, 'b').sort()).toEqual(['b', 'c', 'd']);
    expect(toggled(rows, 'c').sort()).toEqual(['a', 'd']);
  });
  it('nhóm chọn N quà: thêm tới đủ, quá thì bỏ món chọn sớm nhất; chưa đủ món thì chưa xong', () => {
    const g = (...on: string[]) => ['a', 'b', 'c'].map((x) => row(x, { choice_group: 'g', choose: 2, selected: on.includes(x) }));
    expect(toggled(g('b'), 'a', ['b'])).toEqual(['b', 'a']);
    expect(toggled(g('a', 'b'), 'c', ['b', 'a'])).toEqual(['a', 'c']);
    expect(toggled(g('a', 'b'), 'c', ['a', 'b'])).toEqual(['b', 'c']);
    expect(toggled(g('a', 'b'), 'a', ['a', 'b'])).toEqual(['b']);
    expect([g(), g('a'), g('a', 'b')].map(pendingCount)).toEqual([0, 1, 0]);
  });
  it('hạ quà không xuống dưới 0, đủ mức thì bỏ số sửa tay; hoá đơn đang chờ xác nhận thì không đổi gì', () => {
    const s0 = addItem(emptyCart(env), ITEM, env), id = s0.activeId, low = lowerGift(s0, id, 'q', 1, 3);
    expect(ask(low).gift_qty).toEqual({ q: 1 });
    expect(ask(lowerGift(low, id, 'q', -4, 3)).gift_qty).toEqual({ q: 0 });
    expect(ask(lowerGift(low, id, 'q', 3, 3)).gift_qty).toEqual({});
    const locked = putAttempt(low, id, { key: 'x' } as Attempt);
    expect([lowerGift(locked, id, 'q', 0, 3), addCoupon(locked, id, 'A'), pickRows(locked, id, ['z'])]).toEqual([locked, locked, locked]);
  });
  it('hạ quà: lý do đi cùng số hạ và chỉ gửi khi chốt; đủ mức thì bỏ; quà hạ chưa có lý do thì chặn, quà hết hạn mức thì không hỏi', () => {
    const s0 = addItem(emptyCart(env), ITEM, env), id = s0.activeId, q = { rows: [], selected: [], gifts: [], applied: [], fingerprint: 'd', coupon_errors: [] } satisfies PromoQuote;
    const low = lowerGift(lowerGift(s0, id, 'q', 1, 3, '  Quầy   hết '), id, 'k', 0, 2, 'Khách không lấy');
    expect(confirmAsk(activeTab(low), q).gift_reason).toEqual({ q: 'Quầy hết', k: 'Khách không lấy' });
    expect(ask(low)).not.toHaveProperty('gift_reason');
    expect(confirmAsk(activeTab(lowerGift(low, id, 'q', 3, 3)), q)).toMatchObject({ gift_qty: { k: 0 }, gift_reason: { k: 'Khách không lấy' } });
    const gift = (key: string, qty: string, cut: PromoGift['cut'] = ''): PromoGift => ({ key, line_key: null, program_id: 'P', sku: key, item_name: key, unit: '', qty, entitled: '3', cut });
    const old = activeTab(lowerGift(low, id, 'x', 1, 3)); // giỏ lưu từ bản chưa hỏi lý do
    expect(giftsNoReason(old, [gift('q', '1'), gift('x', '1'), gift('y', '1', 'stock')]).map((g) => g.key)).toEqual(['x']);
    expect(giftsNoReason(old, [gift('x', '1', 'limit')])).toEqual([]);
  });
  it('chốt đơn gửi đúng dòng đang hiện và dấu báo giá, không gửi mã hỏng, không cho máy tự chọn thêm', () => {
    const s = addCoupon(addCoupon(addItem(emptyCart(env), ITEM, env), `k${n - 1}`, 'TOT'), `k${n - 1}`, 'HONG');
    const t = { ...activeTab(s), promo: { selected: ['cu'], coupons: ['TOT', 'HONG'], giftQty: { q: 1 } } };
    const q = { rows: [], selected: ['a'], gifts: [], applied: [], fingerprint: 'dau', coupon_errors: [{ coupon: 'HONG', code: 'COUPON_UNKNOWN', message: '' }] } satisfies PromoQuote;
    expect(confirmAsk(t, q)).toEqual({ selected: ['a'], coupons: ['TOT'], gift_qty: { q: 1 }, fingerprint: 'dau' });
  });
});

describe('L1-KM phải xem bảng trước khi trả tiền', () => {
  it('còn nhóm chưa chọn quà của chương trình đang áp; nhóm hết quà hoặc chương trình chưa chọn gì thì không tính', () => {
    const g = (x: Partial<PromoRow>) => [row('a', { choice_group: 'g', selected: true }), row('b', { choice_group: 'h', ...x }), row('c', { choice_group: 'h', blocked: 'out_of_stock' })];
    expect(pendingCount(g({}))).toBe(1);
    expect(pendingCount(g({ selected: true }))).toBe(0);
    expect(pendingCount(g({ blocked: 'out_of_stock' }))).toBe(0);
    expect(pendingCount(g({}).map((r) => ({ ...r, selected: false })))).toBe(0);
  });
  it('có dòng chưa xem thì phải xem; xem rồi thì thôi, có dòng mới thì xem lại', () => {
    const rows = [row('a'), row('b')];
    expect(needsReview([], undefined)).toBe(false);
    expect(needsReview(rows, undefined)).toBe(true);
    expect(needsReview([...rows].reverse(), rowsSig(rows))).toBe(false);
    expect(needsReview([...rows, row('c')], rowsSig(rows))).toBe(true);
  });
  // L1-BANG-KM
  it('quà đang chọn mà vừa hết tồn thì còn việc phải làm; hết tồn mà chưa chọn thì không; phần trăm giảm tròn số', () => {
    const rows = [row('a', { blocked: 'out_of_stock' }), row('b', { blocked: 'out_of_stock' }), row('c', { selected: true })];
    expect(goneGifts(rows, ['a', 'c', 'cu']).map((r) => r.key)).toEqual(['a']);
    expect([['100000', '80000'], ['30000', '20000'], ['100000', '99800'], ['100000', '100000'], ['0', '0'], [null, null]].map(([a, b]) => offPct({ list_price: a!, promo_price: b! }))).toEqual([20, 33, 0, 0, 0, 0]);
  });
  it('lọc theo mã hoặc tên, không dấu', () => {
    const rows = [row('SUA900', { item_name: 'Sữa bột' }), row('GAU', { item_name: 'Đồ chơi gấu' })];
    expect(['sua bot', 'gau', 'do choi', 'mua ao', 'zz'].map((x) => filterRows(rows, x).length)).toEqual([1, 1, 1, 2, 0]);
  });
  it('chương trình đòi thông tin khách: khách lẻ thì chọn khách, khách đã lưu thì sửa, khách vừa gõ thì thêm; thiếu SĐT, tắt sửa khách hoặc đơn đổi hàng thì không mở hộp sửa', () => {
    const c = { chosen: true, locked: false, canEdit: true, isNew: false };
    expect([needFix(['address'], { ...c, chosen: false, canEdit: false }), needFix(['address', 'birthday'], c), needFix(['address'], { ...c, canEdit: false, isNew: true })]).toEqual(['pick', 'edit', 'add']);
    expect([needFix(['phone', 'address'], c), needFix(['address'], { ...c, canEdit: false }), needFix(['address'], { ...c, locked: true })]).toEqual(['other', 'other', 'off']);
  });
});
