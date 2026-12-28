// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:10 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3 — điều phối bán dự phòng: tự bật, lập đơn vào hàng đợi, gửi bù, và lớp trả lời thay máy chủ. Máy chủ ở đây là giả theo BAN-MAT-MANG-v1.
import { describe, expect, it } from 'vitest';
import { offlineEngine, type OfflineRow } from '../src/model/offline/engine';
import { needsServer, offlineApi } from '../src/model/offline/offline-api';
import { saleApi, type QuoteAsk } from '../src/model/sale/api';
import { classify, type ConfirmBody } from '../src/model/sale/attempt';
import { saleKey } from '../src/model/http';
import { memoryOutbox, memoryStore } from './offline-kho';

const T = Date.parse('2026-12-28T10:00:00+07:00'), KEY = saleKey(T), NOI = { tenantId: '1', userId: 'lan', quay: 'Q1' };
const DAU = { counter: { code: 'Q1', name: 'Quầy 1', branch: 'CN1', kho: 'K1' }, shift: { ca_id: '9', opened_at: 'x', opened_by_name: 'Lan' }, require_shift: true, stock_policy: 'block', min_total: '1000', sale_window: { open: '06:30', close: '22:15' }, sources: [{ code: 'GAN', name: 'Gần shop', kind: 'shop', is_default: true }], gift_kho: null, payment_methods: ['TM', 'CK', 'POS'], programs: [], limits: { max_age_hours: 168, future_minutes: 5 } };
const SUA = { item_id: 'id-SUA', sku: 'SUA', name: 'Sữa', barcodes: ['893'], main_unit: null, units: [{ unit: 'Hộp', ratio: '1', decimal: false }], shop_prices: {}, company_prices: { Hộp: '108000' }, is_main: false, tax_code: 'R08', send_tax: true, no_sale: false, internal: false, stock: '10', stock_at: 'x' };
const mang = () => Object.assign(new Error('Failed to fetch'), { status: 0, code: 'NETWORK_ERROR' });

async function quay(o: { dai?: number; ghi?: (n: number) => unknown; chan?: (id: string, input: Record<string, unknown>) => unknown } = {}) {
  const goi: { id: string; input: Record<string, unknown>; key?: string }[] = [], may = { song: true, now: T, bien: 0, tat: false }, outbox = memoryOutbox<OfflineRow>(), kv = memoryStore();
  const call = async (id: string, input: Record<string, unknown>, x?: { key?: string }) => {
    goi.push({ id, input, ...(x?.key ? { key: x.key } : {}) });
    if (!may.song) throw mang();
    await o.chan?.(id, input);
    if (id === 'kiot.offline.bundle' && may.tat) throw { status: 409, code: 'CONFLICT', message: 'Cửa hàng đã tắt', details: { code: 'OFFLINE_OFF' } };
    if (id === 'kiot.offline.bundle') return { unchanged: false, version: 'v1', server_time: new Date(may.now).toISOString(), next_cursor: null, head: DAU, items: [SUA] };
    if (id === 'kiot.offline.range') return { range_id: 'D1', codes: Array.from({ length: o.dai ?? 50 }, (_, i) => `BL${i + 1}`), expires_at: '2027-01-01T00:00:00+07:00', cashier: { id: 'lan' }, ca_id: '9' };
    if (id === 'kiot.offline.submit') { const r = o.ghi?.(++may.bien); if (r) throw r; return { sale_id: `S${may.bien}`, outcome: 'posted', reasons: [] }; }
    if (id === 'kiot.sale.confirm') return { sale_id: 'MANG' };
    if (id === 'kiot.sale.search-items') return { items: [] };
    return {};
  };
  const e = offlineEngine({ call, kv, outbox, now: () => may.now, newId: () => `k${goi.length}`, device: 'm1' }), api = offlineApi(saleApi(call), e, () => may.now);
  e.allow(true);
  await e.open(NOI);
  const dut = async () => { may.song = false; for (let i = 0; i < 3; i++) await api.quote(HOI).catch(() => undefined); };
  const goiLen = (id: string) => goi.filter((g) => g.id === id);
  return { e, api, may, outbox, dut, goiLen, kv, call };
}
const DONG = [{ line_key: 'a', item_id: 'id-SUA', unit: 'Hộp', qty: '2' }];
const HOI: QuoteAsk = { quay: 'Q1', lines: DONG, promo: { selected: [], coupons: [], gift_qty: {} } };
const than = (o: Partial<ConfirmBody> = {}): ConfirmBody => ({ quay: 'Q1', lines: DONG, payments: [{ method: 'TM', amount: '216000' }], expected_total: '216000', ...o });

describe('điều phối bán dự phòng', () => {
  it('có mạng: xin gói và dải số trước; chưa mất mạng thì đơn đi thẳng máy chủ', async () => {
    const q = await quay();
    expect([q.e.view().codes, q.e.view().ready, q.e.view().active, q.goiLen('kiot.offline.range')[0]!.input]).toEqual([50, true, false, { quay: 'Q1', count: 50, device: 'm1', return_codes: [] }]);
    expect(await q.api.confirm(than(), KEY, await q.api.quote(HOI))).toEqual({ sale_id: 'MANG' });
    expect(q.outbox.rows).toEqual([]);
  });
  it('một lần không trả lời thì trả lời bằng gói trên máy; ba lần liền thì tự bật và không hỏi máy chủ nữa', async () => {
    const q = await quay();
    q.may.song = false;
    expect([(await q.api.quote(HOI)).totals.total, q.e.view().active]).toEqual(['216000', false]);
    expect((await q.api.search('Q1', '893', 5)).map((x) => [x.sku, x.exact])).toEqual([['SUA', true]]);
    await q.api.quote(HOI);
    const n = q.goiLen('kiot.sale.quote').length;
    expect([q.e.view().active, (await q.api.quote(HOI)).totals.total, q.goiLen('kiot.sale.quote').length]).toEqual([true, '216000', n]);
  });
  it('đơn dự phòng nằm trong hàng đợi rồi mới có biên nhận; gửi lại đúng khoá thì trả lại tờ cũ, không lấy số mới; tồn trừ phần đã bán', async () => {
    const q = await quay();
    await q.dut();
    const shown = await q.api.quote(HOI), a = await q.api.confirm(than(), KEY, shown), b = await q.api.confirm(than(), KEY, shown);
    expect([a.sale_no, b.sale_no, a.offline, q.outbox.rows.map((r) => [r.key, r.item.no]), q.e.view().codes, q.e.view().left]).toEqual(['BL1', 'BL1', true, [[KEY, 'BL1']], 49, { waiting: 1, refused: 0, total: '216000' }]);
    expect((await q.api.itemsNow('Q1', ['id-SUA']))[0]!.qty_available).toBe('8');
    expect((await q.api.search('Q1', 'SUA', 5))[0]!.qty_available).toBe('8');
  });
  it('bấm hai lần cùng lúc cùng khoá: một đơn, hai lần đều cầm đúng tờ đã lưu', async () => {
    const q = await quay();
    await q.dut();
    const shown = await q.api.quote(HOI), [a, b] = await Promise.all([q.api.confirm(than(), KEY, shown), q.api.confirm(than(), KEY, shown)]);
    expect([q.outbox.rows.length, a.sale_no, b.sale_no]).toEqual([1, q.outbox.rows[0]!.item.no, q.outbox.rows[0]!.item.no]);
  });
  it('không ghi được xuống máy thì không có biên nhận; đơn sai luật thì không tốn số phiếu', async () => {
    const q = await quay();
    await q.dut();
    const shown = await q.api.quote(HOI);
    await expect(q.api.confirm(than({ expected_total: '1' }), KEY, shown)).rejects.toMatchObject({ code: 'OFFLINE_LOCAL', details: { code: 'PRICE_CHANGED' } });
    expect(q.e.view().codes).toBe(50);
    q.outbox.broken = true;
    await expect(q.api.confirm(than(), KEY, shown)).rejects.toMatchObject({ details: { code: 'OFFLINE_NOT_SAVED' } });
    expect(q.e.view().left.waiting).toBe(0);
  });
  it('đơn đã rời máy mà chưa rõ kết quả: máy từ chối lập đơn thì giỏ vẫn khoá, không mở ra để thu tiền lần nữa', async () => {
    const q = await quay();
    await q.dut();
    const loi = await q.api.confirm(than({ expected_total: '1' }), KEY, await q.api.quote(HOI)).catch((e: unknown) => e);
    expect([classify(loi, 1), classify(loi, 2)]).toEqual(['rejected', 'uncertain']);
  });
  it('có mạng lại: gửi đúng khoá, có số thứ tự và giờ gửi; hết đơn chờ thì tự tắt dự phòng và lấy gói mới', async () => {
    const q = await quay();
    await q.dut();
    await q.api.confirm(than(), KEY, await q.api.quote(HOI));
    await q.e.push();
    expect([q.e.view().left.waiting, q.e.view().active]).toEqual([1, true]);
    q.may.song = true; q.may.now = T + 60_000;
    await q.e.push(); await q.e.keep();
    const g = q.goiLen('kiot.offline.submit')[1]!.input;
    expect([g.intent_key, g.seq, g.sent_at, g.created_at, g.range_id, q.e.view().left.waiting, q.e.view().active, q.e.view().news]).toEqual([KEY, 1, '2026-12-28T03:01:00.000Z', '2026-12-28T03:00:00.000Z', 'D1', 0, false, { sent: 1, review: [] }]);
  });
  it('hết phiên khi gửi bù thì báo đăng nhập lại và giữ đơn; máy chủ từ chối thì nêu số phiếu và lý do', async () => {
    const q = await quay({ ghi: (n) => (n === 1 ? { status: 401, code: 'UNAUTHORIZED' } : n === 2 ? { status: 400, code: 'VALIDATION_ERROR', message: 'Quá 7 ngày', details: { queue: 'hold' } } : null) });
    await q.dut();
    await q.api.confirm(than(), KEY, await q.api.quote(HOI));
    q.may.song = true;
    await q.e.push();
    expect([q.e.view().login, q.e.view().left.waiting]).toEqual([true, 1]);
    await q.e.push();
    expect([q.e.view().login, q.e.view().refused, q.e.view().left]).toEqual([false, ['BL1: Quá 7 ngày'], { waiting: 0, refused: 1, total: '216000' }]);
    await q.e.push(true);
    expect(q.e.view().left.refused).toBe(0);
  });
  it('mở lại máy bán mà còn đơn chờ: vào thẳng dự phòng bằng gói đã lưu', async () => {
    const q = await quay();
    await q.dut();
    await q.api.confirm(than(), KEY, await q.api.quote(HOI));
    const e = offlineEngine({ call: q.call, kv: q.kv, outbox: q.outbox, now: () => q.may.now, newId: () => 'z', device: 'm1' });
    e.allow(true); await e.open(NOI);
    expect([e.view().active, e.view().left.waiting, e.view().codes, e.shop()?.items.size]).toEqual([true, 1, 49, 1]);
  });
  it('cửa hàng tắt công tắc: không xin gói, không xin số, mất mạng thì lỗi như cũ; đơn đã lập vẫn được gửi', async () => {
    const q = await quay();
    await q.dut();
    await q.api.confirm(than(), KEY, await q.api.quote(HOI));
    q.e.allow(false);
    await expect(q.api.quote(HOI)).rejects.toMatchObject({ status: 0 });
    q.may.song = true;
    const n = q.goiLen('kiot.offline.bundle').length;
    await q.e.keep(); await q.e.push();
    expect([q.goiLen('kiot.offline.bundle').length, q.e.view().left.waiting, q.e.view().active]).toEqual([n, 0, false]);
  });
  it('máy chủ báo cửa hàng đã tắt thì thôi bán dự phòng ngay; đổi quầy giữa lúc đang tải thì tải tiếp cho quầy mới', async () => {
    const q = await quay();
    void q.e.keep(); await q.e.open({ ...NOI, quay: 'Q2' });
    expect(q.goiLen('kiot.offline.bundle').map((g) => g.input.quay)).toEqual(['Q1', 'Q1', 'Q2']);
    q.e.turnOn();
    q.may.tat = true;
    await q.e.keep();
    expect([q.e.view().allowed, q.e.view().active, q.e.view().stale]).toEqual([false, false, false]);
  });
  it('chưa có gói thì mất mạng cũng không tự bật; có gói mà chưa có dải số thì không lập đơn', async () => {
    const trong = await quay({ chan: (id) => { if (id === 'kiot.offline.bundle') throw mang(); } });
    await trong.dut();
    expect([trong.e.view().active, trong.e.shop()]).toEqual([false, null]);
    const q = await quay({ chan: (id) => { if (id === 'kiot.offline.range') throw { status: 409, code: 'CONFLICT', details: { code: 'SHIFT_REQUIRED' } }; } });
    await q.dut();
    expect([q.e.view().active, q.e.view().ready]).toEqual([true, false]);
    await expect(q.api.confirm(than(), KEY, await q.api.quote(HOI))).rejects.toMatchObject({ details: { code: 'OFFLINE_NO_RANGE' } });
  });
  it('gói của quầy cũ về muộn không lọt sang quầy mới; nhịp giữ gói hỏng ba lần cũng tự bật', async () => {
    let tha = () => {}, cham = false;
    const q = await quay({ chan: (id, i) => { if (id !== 'kiot.offline.bundle') return; if (i.quay === 'Q2') throw mang(); if (cham) return new Promise<void>((r) => { tha = r; }); } });
    cham = true;
    const cu = q.e.keep(); await new Promise((r) => setTimeout(r)); const moi = q.e.open({ ...NOI, quay: 'Q2' }); await new Promise((r) => setTimeout(r)); tha();
    await Promise.all([cu, moi]);
    expect(q.e.shop()).toBeNull();
    const k = await quay();
    k.may.song = false;
    for (let i = 0; i < 3; i++) await k.e.keep();
    expect(k.e.view().active).toBe(true);
  });
  it('nhiều trang cùng mở: cùng quầy thì chung một gói, trang này đóng không làm mất gói của trang kia; trang hiện lại ở quầy khác thì đổi theo; không trả lời thay quầy khác', async () => {
    const q = await quay(), nghi = () => new Promise((r) => setTimeout(r, 5)), dem = () => q.goiLen('kiot.offline.bundle').length, n = dem(), ban = { ...NOI }, ca = { ...NOI };
    const roiBan = q.e.join(ban), roiCa = q.e.join(ca);
    await nghi();
    roiCa();
    expect([dem(), q.e.shop() !== null]).toEqual([n, true]);
    const kho = { ...NOI, quay: 'Q2' }, roiKho = q.e.join(kho);
    await nghi();
    expect([q.e.serves('Q2'), q.e.serves('Q1'), dem()]).toEqual([true, false, n + 1]);
    await q.dut();
    await expect(q.api.quote(HOI)).rejects.toMatchObject({ status: 0 });
    await expect(q.e.sell(than(), KEY, {} as never)).rejects.toMatchObject({ details: { code: 'OFFLINE_NO_DATA' } });
    q.may.song = true;
    q.e.front(ban); await nghi();
    expect(q.e.serves('Q1')).toBe(true);
    roiKho(); roiBan(); await nghi();
    expect([q.e.serves('Q1'), q.e.shop()]).toEqual([false, null]);
  });
  it('máy chủ trả lời là không thì hiện đúng câu của máy chủ, không tính bằng gói trên máy', async () => {
    const loi = { status: 409, code: 'CONFLICT', message: 'Quầy đã tắt' }, q = await quay({ chan: (id) => { if (id === 'kiot.sale.quote') throw loi; } });
    for (let i = 0; i < 4; i++) await expect(q.api.quote(HOI)).rejects.toBe(loi);
    expect(q.e.view().active).toBe(false);
  });
  it('đơn có phần chỉ máy chủ làm được thì chờ mạng, không lập trên máy', async () => {
    const q = await quay();
    await q.dut();
    const shown = await q.api.quote(HOI), qr = than({ payments: [{ method: 'QR', amount: '216000' }], qr_wait: true });
    await expect(q.api.confirm(qr, KEY, shown)).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    expect([needsServer(qr), needsServer(than({ debt: '1' })), needsServer(than({ vouchers: ['v'] })), needsServer(than({ redeem: ['r'] })), needsServer(than({ ship_collect: '1' })), needsServer(than({ online_id: '1' })), needsServer(than({ promo: { selected: [], coupons: ['c'], gift_qty: {} } })), needsServer(than({ debt: '0' }))]).toEqual([true, true, true, true, true, true, true, false]);
    expect(q.outbox.rows).toEqual([]);
  });
  it('khoá đơn do máy bán sinh là UUID v7: xếp theo khoá là xếp theo giờ lập', () => {
    const k = [saleKey(T), saleKey(T + 1), saleKey(T + 70_000)];
    expect([k.every((x) => /^[0-9a-f]{12}7[0-9a-f]{3}[89ab][0-9a-f]{15}$/.test(x)), [...k].reverse().sort(), parseInt(k[0]!.slice(0, 12), 16)]).toEqual([true, k, T]);
  });
});
