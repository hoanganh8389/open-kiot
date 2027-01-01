// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 01:53 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — bản lưu để mở lại trang lúc mất mạng: khi nào được dùng, khi nào phải bỏ, và màn bán mở bằng bản lưu.
import { describe, expect, it } from 'vitest';
import type { KeyedCall } from '../src/model/http';
import { bootRoutes, bootSnapshot } from '../src/model/offline/boot-snapshot';
import { offlineEngine, type OfflineRow } from '../src/model/offline/engine';
import type { ConfirmBody } from '../src/model/sale/attempt';
import { saleKey } from '../src/model/http';
import { offlineApi } from '../src/model/offline/offline-api';
import { saleApi } from '../src/model/sale/api';
import { memoryOutbox, memoryStore } from './offline-kho';

const T = Date.parse('2026-12-28T22:00:00+07:00'), GIO = 3600_000, TUYEN = { 'core.auth.me': { method: 'GET', path: '/x' } } as never;
const mang = () => Object.assign(new Error('Failed to fetch'), { status: 0 });
function may() {
  const o = new Map<string, string>(), s = { now: T, song: true, mo: true, nguoi: 'lan' }, hoi: string[] = [];
  const box = { getItem: (k: string) => o.get(k) ?? null, setItem: (k: string, v: string) => { o.set(k, v); }, removeItem: (k: string) => { o.delete(k); } };
  const moTrang = () => bootSnapshot(() => box, () => s.now);
  const call: KeyedCall = async (id) => {
    hoi.push(id);
    if (!s.song) throw mang();
    return id === 'core.auth.me' ? { user: { id: s.nguoi }, tenant: { id: '1' } } : id === 'kiot.counter.mine' ? { items: [{ code: 'Q1' }] } : id === 'kiot.shop-info.get' ? { offline_sale: s.mo } : { ok: id };
  };
  const vao = async (b = moTrang()) => { b.routes(TUYEN); const c = b.watch(call); for (const id of ['core.auth.me', 'kiot.counter.mine', 'kiot.shop-info.get']) await c(id, {}); return { b, c }; };
  return { o, s, hoi, moTrang, call, vao };
}

describe('bản lưu để mở lại trang lúc mất mạng', () => {
  it('đủ người, quầy, thông tin cửa hàng thì lưu; mở lại trang thì trả lời bằng bản lưu, không hỏi máy chủ, tới khi có vé', async () => {
    const m = may();
    await m.vao();
    m.s.song = false;
    const b = m.moTrang(), c = b.watch(m.call), n = m.hoi.length;
    expect([b.unverified(), b.enter(), b.unverified()]).toEqual([false, true, true]);
    expect([await c('kiot.counter.mine', {}), await c('core.auth.me', {})]).toEqual([{ items: [{ code: 'Q1' }] }, { user: { id: 'lan' }, tenant: { id: '1' } }]);
    expect(m.hoi).toHaveLength(n);
    await expect(c('kiot.sale.search-items', {})).rejects.toThrow('Failed to fetch');
    expect([b.verified('lan'), b.unverified()]).toEqual([true, false]);
    await expect(c('core.auth.me', {})).rejects.toThrow('Failed to fetch');
  });
  it('thiếu một phần, khác ngày bán, bản hỏng, cửa hàng tắt công tắc, đã đăng xuất: không dùng bản lưu', async () => {
    const m = may(), b0 = m.moTrang();
    b0.routes(TUYEN); await b0.watch(m.call)('core.auth.me', {});
    expect(m.moTrang().enter()).toBe(false);
    const { b, c } = await m.vao();
    expect(m.moTrang().enter()).toBe(true);
    m.s.now = T + 3 * GIO;
    expect(m.moTrang().enter()).toBe(false);
    m.s.now = T;
    m.s.mo = false; await c('kiot.shop-info.get', {});
    expect([m.o.size, m.moTrang().enter()]).toEqual([0, false]);
    m.s.mo = true; await c('kiot.shop-info.get', {}); // bật lại thì lưu lại, không phải đăng nhập lại
    expect(m.moTrang().enter()).toBe(true);
    b.clear();
    expect([m.o.size, m.moTrang().enter()]).toEqual([0, false]);
    m.o.set('open-kiot:mo-lai', '{hỏng');
    expect(m.moTrang().enter()).toBe(false);
  });
  it('máy để mở qua đêm: gói dữ liệu còn được máy chủ trả thì bản lưu sang ngày mới', async () => {
    const m = may(), { c } = await m.vao();
    m.s.now = T + 3 * GIO;
    await c('kiot.offline.bundle', {});
    expect(m.moTrang().enter()).toBe(true);
  });
  it('có mạng lại mà vé là của người khác thì báo để mở lại trang', async () => {
    const m = may();
    await m.vao();
    const b = m.moTrang();
    b.enter();
    expect([b.verified('minh'), b.unverified()]).toEqual([false, false]);
  });
  it('bảng tuyến: máy chủ không trả lời đúng thì lấy bản lưu; chưa có bản lưu thì báo lỗi như cũ', async () => {
    const m = may();
    await expect(bootRoutes(() => Promise.reject(mang()), m.moTrang())).rejects.toThrow('Failed to fetch');
    await m.vao();
    const b = m.moTrang(), tra = (body: string, status = 200) => () => Promise.resolve(new Response(body, { status }));
    expect(await bootRoutes(() => Promise.reject(mang()), b)).toEqual(TUYEN);
    expect(await bootRoutes(tra('lỗi cổng', 502), b)).toEqual(TUYEN);
    expect(await bootRoutes(tra('<html>wifi</html>'), b)).toEqual(TUYEN);
    expect(await bootRoutes(tra('{"moi":{}}'), b)).toEqual({ moi: {} });
  });
});

const DAU = { counter: { code: 'Q1', name: 'Quầy 1', branch: 'CN1', kho: 'K1' }, shift: { ca_id: '9', opened_at: 'x', opened_by_name: 'Lan' }, require_shift: true, stock_policy: 'block', min_total: '1000', sale_window: { open: '00:00', close: '24:00' }, sources: [], gift_kho: null, payment_methods: ['TM'], programs: [], limits: { max_age_hours: 168, future_minutes: 5 } };
const SUA = { item_id: 's', sku: 'SUA', name: 'Sữa', barcodes: [], main_unit: null, units: [{ unit: 'Hộp', ratio: '1', decimal: false }], shop_prices: {}, company_prices: { Hộp: '108000' }, is_main: false, tax_code: 'R08', send_tax: true, no_sale: false, internal: false, stock: '10', stock_at: 'x' };
describe('màn bán mở bằng bản lưu', () => {
  it('vào thẳng dự phòng dù chưa có lỗi nào; đơn mang dấu chưa kiểm được người bán; máy chủ nhận ra rồi thì đơn sau không mang dấu. Chưa có gói thì không vào', async () => {
    const s = { song: true, luu: false }, kv = memoryStore(), outbox = memoryOutbox<OfflineRow>(), NOI = { tenantId: '1', userId: 'lan', quay: 'Q1' };
    const call: KeyedCall = async (id) => {
      if (!s.song) throw mang();
      if (id === 'kiot.offline.bundle') return { unchanged: false, version: 'v1', server_time: new Date(T).toISOString(), next_cursor: null, head: DAU, items: [SUA] };
      return { range_id: 'D1', codes: ['BL1', 'BL2'], expires_at: '2027-01-01T00:00:00+07:00', cashier: { id: 'user:lan' }, ca_id: '9' };
    };
    const mo = async () => { const e = offlineEngine({ call, kv, outbox, now: () => T, newId: () => 'k', device: 'm', unverified: () => s.luu }); await e.open(NOI); e.allow(true); return e; };
    s.luu = true; s.song = false;
    expect((await mo()).view().active).toBe(false);
    s.luu = false; s.song = true;
    const truoc = await mo();
    await truoc.keep();
    expect(truoc.view().active).toBe(false);
    s.luu = true; s.song = false;
    const e = await mo(), body: ConfirmBody = { quay: 'Q1', lines: [{ line_key: 'a', item_id: 's', unit: 'Hộp', qty: '1' }], payments: [{ method: 'TM', amount: '108000' }], expected_total: '108000' }, api = offlineApi(saleApi(call), e, () => T);
    expect(e.view().active).toBe(true);
    await api.confirm(body, saleKey(T), await api.quote({ quay: 'Q1', lines: body.lines, promo: { selected: [], coupons: [], gift_qty: {} } }));
    s.luu = false;
    await api.confirm(body, saleKey(T + 1), await api.quote({ quay: 'Q1', lines: body.lines, promo: { selected: [], coupons: [], gift_qty: {} } }));
    expect(outbox.rows.map((r) => r.item.body.seller_unverified)).toEqual([true, undefined]);
  });
});
