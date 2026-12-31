// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 10:50 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-2 — gói lưu trên máy, báo giá và lập đơn lúc mất mạng.
import { describe, expect, it } from 'vitest';
import type { PromoProgram } from '@open-kiot/retail-kernel';
import type { LocalStore } from '../src/core-candidate/local-store';
import { bundleStore, STOCK_MAX_MS, type Bundle, type BundleAsk, type BundleHead, type BundleItem, type BundleProgram, type BundleReply } from '../src/model/offline/bundle';
import { sellOffline, takenBy, usesOf, type SellInput } from '../src/model/offline/local-order';
import { localQuote, promoFresh, type LocalAsk } from '../src/model/offline/local-quote';
import { openShop, vnNow, withStock } from '../src/model/offline/local-shop';
import { searchLocal } from '../src/model/offline/catalog';
import type { ConfirmBody } from '../src/model/sale/attempt';
import { confirmAsk, type PromoAsk } from '../src/model/sale/promo';

const LUC = '2026-12-28T10:00:00+07:00', T = Date.parse(LUC), PHUT = 60_000;
const mon = (sku: string, gia: string, o: Partial<BundleItem> = {}): BundleItem => ({ item_id: `id-${sku}`, sku, name: `Hàng ${sku}`, barcodes: [], main_unit: null, units: [{ unit: 'Hộp', ratio: '1', decimal: false }], shop_prices: {}, company_prices: { Hộp: gia }, is_main: false, tax_code: 'R08', send_tax: true, no_sale: false, internal: false, stock: '10', stock_at: LUC, ...o });
const ct = (id: string, o: Partial<PromoProgram>, x: Partial<BundleProgram> = {}): BundleProgram => ({ version: 3, hash: `h${id}`, remaining: null, offline: true, offline_reason: '', ...x, program: { id, code: `KM${id}`, name: `CT ${id}`, kind: 'percent', active: true, autoApply: true, priority: 1, startAt: null, endAt: null, branches: [], allowStack: true, rules: [], ...o } });
const GIAM = ct('1', { rules: [{ type: 'percent', sku: 'SUA', pct: '10' }] }), TANG = ct('2', { kind: 'buy_get', rules: [{ type: 'buy_get', buy: [{ sku: 'SUA', qty: '2' }], gifts: [{ sku: 'QUAZ', qty: 1 }] }] });
const dau = (o: Partial<BundleHead> = {}): BundleHead => ({ counter: { code: 'Q1', name: 'Quầy 1', branch: 'CN1', kho: 'K1' }, shift: null, require_shift: false, stock_policy: 'block', min_total: '1000', sale_window: { open: '06:30', close: '22:15' }, sources: [{ code: 'GAN', name: 'Gần shop', kind: 'shop', is_default: true }], gift_kho: null, payment_methods: ['TM', 'CK', 'POS'], programs: [GIAM, TANG], limits: { max_age_hours: 168, future_minutes: 5 }, ...o });
const HANG = [mon('SUA', '108000', { barcodes: ['893'], main_unit: 'Thùng', units: [{ unit: 'Hộp', ratio: '1', decimal: false }, { unit: 'Thùng', ratio: '12', decimal: false }] }), mon('QUAZ', '20000', { send_tax: false, stock: '3' }), mon('THUE', '5000', { tax_code: null })];
const goi = (h: Partial<BundleHead> = {}, items = HANG): Bundle => ({ v: 1, version: 'v1', loadedAt: LUC, confirmedAt: LUC, head: dau(h), items });
const chon: PromoAsk = { selected: [], coupons: [], gift_qty: {} };
const gio = (qty: string, promo: Partial<PromoAsk> = {}, unit = 'Hộp', x: Partial<LocalAsk['lines'][number]> = {}): LocalAsk => ({ quay: 'Q1', lines: [{ line_key: 'a', item_id: 'id-SUA', unit, qty, ...x }], promo: { ...chon, ...promo } });
const dong = (q: ReturnType<typeof localQuote>) => q.quote.lines.map((l) => [l.sku, l.qty, l.discount_gross, l.gross, l.tax, l.is_gift, l.bill_z]);
const maLoi = (f: () => unknown) => { try { f(); return null; } catch (e) { const x = e as { status?: number; details?: { code?: string; line_key?: string } }; return [x.status, x.details?.code, x.details?.line_key]; } };

describe('gói lưu trên máy', () => {
  const kho = () => { const m = new Map<string, unknown>(), ghi: string[] = []; const s: LocalStore = { get: async (k) => structuredClone(m.get(k)), set: async (k, v) => { ghi.push(k); m.set(k, structuredClone(v)); }, delete: async (k) => { m.delete(k); }, update: async (k, f) => { const x = f(m.get(k)); m.set(k, x.value); return x.result; } }; return { s, m, ghi }; };
  const may = (tra: (a: BundleAsk) => BundleReply | Error) => { const hoi: BundleAsk[] = []; return { hoi, f: async (a: BundleAsk) => { hoi.push(a); const r = tra(a); if (r instanceof Error) throw r; return r; } }; };
  const trang = (o: Partial<BundleReply>): BundleReply => ({ unchanged: false, version: 'v1', server_time: LUC, next_cursor: null, ...o });
  const doi = () => Object.assign(new Error('đổi'), { status: 409, code: 'CONFLICT', details: { code: 'BUNDLE_CHANGED' } });

  it('nhận đủ các trang mới thay bản đang dùng; mất mạng giữa chừng thì bản cũ còn nguyên', async () => {
    const { s } = kho(), hai = may((a) => (a.cursor ? trang({ items: [HANG[1]!] }) : trang({ head: dau(), items: [HANG[0]!], next_cursor: 'c1' })));
    const b = await bundleStore(s, '1:Q1').sync(hai.f, 'Q1', T);
    expect([b.items.map((i) => i.sku), hai.hoi]).toEqual([['SUA', 'QUAZ'], [{ quay: 'Q1' }, { quay: 'Q1', version: 'v1', cursor: 'c1' }]]);
    const dut = may((a) => (a.cursor ? new TypeError('Failed to fetch') : trang({ version: 'v2', head: dau(), items: [HANG[2]!], next_cursor: 'c1' })));
    await expect(bundleStore(s, '1:Q1').sync(dut.f, 'Q1', T)).rejects.toThrow('Failed to fetch');
    expect((await bundleStore(s, '1:Q1').load())?.items.map((i) => i.sku)).toEqual(['SUA', 'QUAZ']);
  });
  it('dữ liệu đổi giữa chừng thì bỏ các trang đã lấy, tải lại từ đầu; đổi mãi thì báo lỗi', async () => {
    let lan = 0;
    const m = may((a) => (a.cursor ? (++lan === 1 ? doi() : trang({ version: 'v2', items: [HANG[1]!] })) : trang({ version: lan ? 'v2' : 'v1', head: dau(), items: [HANG[0]!], next_cursor: 'c1' })));
    const b = await bundleStore(kho().s, '1:Q1').sync(m.f, 'Q1', T);
    expect([b.version, b.items.length, m.hoi.length]).toEqual(['v2', 2, 4]);
    await expect(bundleStore(kho().s, '1:Q1').sync(async () => { throw doi(); }, 'Q1', T)).rejects.toMatchObject({ details: { code: 'BUNDLE_CHANGED' } });
  });
  it('phiên bản còn đúng thì chỉ ghi giờ xác nhận, ca và hạn mức mới, không ghi lại danh mục', async () => {
    const { s, ghi } = kho(), luc2 = '2026-12-28T10:03:00+07:00', ca = { ca_id: '9', opened_at: LUC, opened_by_name: 'Lan' };
    await bundleStore(s, '1:Q1').sync(may(() => trang({ head: dau(), items: HANG })).f, 'Q1', T);
    const m = may(() => ({ unchanged: true, version: 'v1', server_time: luc2, live: { shift: ca, remaining: { 1: { gift: null, discountQty: '4' } } } }));
    await bundleStore(s, '1:Q1').sync(m.f, 'Q1', T + 3 * PHUT);
    const b = await bundleStore(s, '1:Q1').load();
    expect([m.hoi, ghi, b?.confirmedAt, b?.head.shift, b?.head.programs.map((p) => p.remaining)]).toEqual([[{ quay: 'Q1', have: 'v1' }], ['1:Q1:goi', '1:Q1:dau'], luc2, ca, [{ gift: null, discountQty: '4' }, null]]);
  });
  it('gói quá 30 phút thì tải lại cả gói để lấy tồn mới; bản lưu của phiên bản cũ thì coi như chưa có', async () => {
    const { s, m } = kho(), ca = () => may(() => trang({ head: dau(), items: HANG }));
    await bundleStore(s, '1:Q1').sync(ca().f, 'Q1', T);
    const x = ca(); await bundleStore(s, '1:Q1').sync(x.f, 'Q1', T + STOCK_MAX_MS);
    m.set('1:Q1:goi', { ...goi(), v: 0 });
    const y = ca(); await bundleStore(s, '1:Q1').sync(y.f, 'Q1', T);
    expect([x.hoi, y.hoi]).toEqual([[{ quay: 'Q1' }], [{ quay: 'Q1' }]]);
  });
});

describe('báo giá trên máy', () => {
  it('giá, thuế, khuyến mại ra như máy chủ; hàng tìm được có ĐVT bán chính đứng đầu và tồn đã trừ đơn chưa gửi', () => {
    const s = openShop(goi()), q = localQuote(s, gio('2'), T, new Map());
    expect([dong(q), q.quote.totals, q.promoOn]).toEqual([[['SUA', '2', '21600', '194400', '14400', false, false]], { before_tax: '180000', tax: '14400', total: '194400' }, true]);
    expect(withStock(s, searchLocal(s.index, '893', 5), new Map([['id-SUA', '4']])).map((i) => [i.sku, i.qty_available, i.units.map((u) => [u.unit, u.price_gross])])).toEqual([['SUA', '6', [['Thùng', '1296000'], ['Hộp', '108000']]]]);
  });
  it('chọn quà: dòng quà 0đ không gửi thuế nằm ở bill Z; tồn quà tính cả đơn chưa gửi, kho quà riêng thì theo tồn kho quà', () => {
    const s = openShop(goi()), key = localQuote(s, gio('2'), T, new Map()).quote.promo!.rows.find((r) => r.type === 'gift')!.key, xem = (x: typeof s, taken = new Map<string, string>()) => localQuote(x, gio('2', { selected: [key] }), T, taken).quote;
    expect(xem(s).lines.map((l) => [l.sku, l.is_gift, l.bill_z])).toEqual([['SUA', false, false], ['QUAZ', true, true]]);
    expect(xem(s).promo!.gifts.map((g) => [g.line_key, g.item_name, g.qty])).toEqual([['KM-1', 'Hàng QUAZ', '1']]);
    expect(xem(s, new Map([['id-QUAZ', '3']])).lines.length).toBe(1);
    const rieng = (gift_stock: string) => openShop(goi({ gift_kho: { kho: 'KQ', separate: true } }, HANG.map((i) => (i.sku === 'QUAZ' ? { ...i, stock: '0', gift_stock } : i))));
    expect([xem(rieng('1')).lines.length, xem(rieng('0')).lines.length]).toEqual([2, 1]);
  });
  it('chương trình lưu quá 60 phút hoặc sang ngày khác thì bán giá thường, không quà', () => {
    const cu = localQuote(openShop(goi()), gio('2'), T + 61 * PHUT, new Map());
    expect([dong(cu)[0]![3], cu.promoOn, cu.quote.promo!.selected]).toEqual(['216000', false, []]);
    const khuya = '2026-12-28T23:50:00+07:00';
    expect([promoFresh(LUC, T + 60 * PHUT), promoFresh(khuya, Date.parse(khuya) + 9 * PHUT), promoFresh(khuya, Date.parse(khuya) + 11 * PHUT)]).toEqual([true, true, false]);
  });
  it('chương trình cần máy chủ thì không áp và nêu lý do; mã giảm giá báo chưa dùng được; thiếu thông tin khách thì báo', () => {
    const s = openShop(goi({ programs: [{ ...GIAM, require_customer: ['phone'] }, ct('9', { rules: [{ type: 'percent', sku: 'SUA', pct: '50' }] }, { offline: false, offline_reason: 'Cần tra khách' })] }));
    const p = localQuote(s, gio('1', { coupons: ['GIAM50'] }), T, new Map()).quote.promo!;
    expect([p.applied.map((a) => a.code), p.skipped, p.coupon_errors.map((c) => c.coupon), p.need_customer]).toEqual([['KM1'], [{ program_id: '9', code: 'KM9', name: 'CT 9', reason: 'Cần tra khách' }], ['GIAM50'], [{ program_id: '1', code: 'KM1', fields: ['phone'] }]]);
    expect(localQuote(s, { ...gio('1'), partner_phone: '0900000001' }, T, new Map()).quote.promo!.need_customer).toEqual([]);
  });
  it('lỗi luật bán mang cùng hình với lỗi máy chủ: hàng chưa khai thuế, ĐVT lạ, giảm quá tiền', () => {
    const s = openShop(goi()), hoi = (x: Partial<LocalAsk['lines'][number]>) => maLoi(() => localQuote(s, gio('1', {}, 'Hộp', x), T, new Map()));
    expect([hoi({ item_id: 'id-THUE' }), hoi({ unit: 'Lốc' }), hoi({ discount_gross: '999999' })]).toEqual([[400, 'ITEM_NOT_SELLABLE', 'a'], [400, 'UNIT_INVALID', 'a'], [400, 'LINE_AMOUNT_INVALID', 'a']]);
  });
  it('giờ Việt Nam không theo múi giờ của máy', () => {
    expect([vnNow(Date.parse('2026-12-27T17:30:00Z')), vnNow(Date.parse('2026-12-27T16:59:00Z')).weekday]).toEqual([{ ms: Date.parse('2026-12-27T17:30:00Z'), date: '2026-12-28', time: '00:30', weekday: 1 }, 7]);
  });
});

describe('lập đơn trên máy', () => {
  const s = openShop(goi()), KEY = '0190aaaa-bbbb-7ccc-8ddd-0123456789ab';
  const ban = (qty = '2', o: Partial<ConfirmBody> = {}, x: Partial<SellInput> = {}): SellInput => {
    const nhap = localQuote(s, gio(qty), T, new Map()), key = nhap.quote.promo!.rows.find((r) => r.type === 'gift')?.key, q = key ? localQuote(s, gio(qty, { selected: [...nhap.quote.promo!.selected, key] }), T, new Map()) : nhap, total = q.quote.totals.total;
    const body: ConfirmBody = { quay: 'Q1', lines: gio(qty).lines, payments: [{ method: 'TM', amount: total, tendered: '200000' }], promo: confirmAsk({ id: 't', no: 1, lines: [], touchedAt: 0 }, q.quote.promo!), expected_total: total, ...o };
    return { key: KEY, body, shown: q.quote, uses: q.uses, range: { rangeId: 'D1', code: 'BL0007' }, bundleVersion: 'v1', now: T, ...x };
  };
  it('bill, đơn gửi bù và tiền thu là một số; lựa chọn khuyến mại gửi kèm để máy chủ tính lại', () => {
    const { body, receipt } = sellOffline(s, ban());
    expect([body.intent_key, body.sale_no, body.printed_no, body.created_at, body.result.total, body.payments]).toEqual([KEY, 'BL0007', 'BL0007', '2026-12-28T03:00:00.000Z', '194400', [{ method: 'TM', amount: '194400', tendered: '200000' }]]);
    expect(body.result.lines.map((l) => [l.item_id, l.unit_ratio, l.discount_gross, l.is_gift, l.bill_z, l.program_ids])).toEqual([['id-SUA', '1', '21600', false, false, ['1']], ['id-QUAZ', '1', '0', true, true, ['2']]]);
    expect(body.result.programs).toEqual([{ program_id: '1', version: 3, hash: 'h1' }, { program_id: '2', version: 3, hash: 'h2' }]);
    expect(body.cart.promo).toEqual({ selected: ban().shown.promo!.selected, auto_select: false, coupons: [], gift_qty: {} });
    expect([receipt.sale_no, receipt.z_code, receipt.totals.total, receipt.paid_total, receipt.change, receipt.business_date, receipt.payment_status]).toEqual(['BL0007', 'BL0007Z', '194400', '194400', '5600', '2026-12-28', 'paid']);
  });
  it('hết số giữ sẵn thì in mã tạm theo khoá và gửi sale_no trống', () => {
    const { body, receipt } = sellOffline(s, ban('2', {}, { range: { rangeId: 'D1', code: null }, unverified: true }));
    expect([body.sale_no, body.printed_no, receipt.sale_no, body.range_id, body.seller_unverified]).toEqual([null, 'DP456789AB', 'DP456789AB', 'D1', true]);
  });
  it('đơn sai luật thì không lập: ngoài khung giờ, dưới mức tối thiểu, thu thiếu, sai hình thức, giá đã đổi, có phần chỉ làm được khi có mạng', () => {
    const thu = (o: Partial<ConfirmBody>, x: Partial<SellInput> = {}, shop = s) => maLoi(() => sellOffline(shop, ban('2', o, x)))?.[1];
    expect([thu({}, { now: Date.parse('2026-12-28T23:00:00+07:00') }), thu({}, {}, openShop(goi({ min_total: '500000' }))), thu({ payments: [{ method: 'TM', amount: '1000' }] }), thu({ payments: [{ method: 'QR', amount: '194400' }] }), thu({ expected_total: '1' })])
      .toEqual(['SALE_WINDOW_CLOSED', 'BELOW_MIN_TOTAL', 'PAYMENT_MISMATCH', 'OFFLINE_PAYMENT_METHOD', 'PRICE_CHANGED']);
    const ma = ban(), coMa = { ...ma.shown, promo: { ...ma.shown.promo!, applied: ma.shown.promo!.applied.map((a) => ({ ...a, via_coupon: true })) } };
    expect([thu({ debt: '1000' }), thu({ redeem: ['x'] }), thu({ vouchers: ['x'] }), thu({ ship_collect: '1000' }), thu({ online_id: '5' }), thu({}, { shown: coMa })]).toEqual(Array(6).fill('OFFLINE_NOT_ALLOWED'));
  });
  it('đơn gửi mạng chưa rõ kết quả: giữ đúng số khách đã thấy dù giá trên máy khác; không dựng lại được thì vẫn nêu chương trình', () => {
    const a = ban(), khac = openShop(goi({ programs: [] }, HANG.map((i) => (i.sku === 'SUA' ? { ...i, company_prices: { Hộp: '999000' } } : i))));
    expect(usesOf(s, a.body, a.shown, T + 90 * PHUT)).toEqual(a.uses);
    const uses = usesOf(khac, a.body, a.shown, T), { body } = sellOffline(khac, { ...a, uses });
    expect([body.result.total, body.result.lines.map((l) => [l.unit_price_gross, l.program_ids])]).toEqual(['194400', [['108000', ['1']], ['0', ['2']]]]);
  });
  it('hàng đã bán ở đơn chưa gửi: cộng theo ĐVT nhỏ nhất; quà ở kho quà riêng không trừ kho quầy', () => {
    const { body } = sellOffline(s, ban()), thung = { ...body, result: { ...body.result, lines: body.result.lines.map((l) => ({ ...l, unit_ratio: '12' })) } };
    expect([[...takenBy([body, thung], false)], [...takenBy([body], true)]]).toEqual([[['id-SUA', '26'], ['id-QUAZ', '13']], [['id-SUA', '2']]]);
  });
});
