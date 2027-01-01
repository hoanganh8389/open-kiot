// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 06:14 PM Johnny Chu - Chu Hoàng Anh] P5-MP — mã phiếu theo chi nhánh trên API và PostgreSQL thật; đầu Kế toán là GIẢ LẬP.
import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FakeKetoan } from './gia-lap/ke-toan-gia.js';
import { connect, deliveryOf, openShops, pump, q, skipWait, type Shop } from './gia-lap/cua-hang.js';

let env: Awaited<ReturnType<typeof openShops>>, fake: FakeKetoan, A: Shop, B: Shop;
const PATH = '/api/v1/kiot/cai-dat/ma-phieu', BR = 'CN01';
type Row = Record<string, any>;
const set = async (body: object, s = A, status = 200) => { const r = await env.req('PUT', PATH, s.key, { branch: BR, shop_code: '26001', ...body }); expect(r.statusCode, r.body).toBe(status); return r.json(); };
const list = async (s = A) => (await env.req('GET', PATH, s.key)).json().data.items as Row[];
const returnNo = async (ref: string) => (await q<{ n: string }>('SELECT return_no AS n FROM kiot_return WHERE doc_ref = $1', [ref]))[0]!.n;
const deliver = async () => { const m = await import('../src/ke-toan/gui.js'); for (let i = 0; i < 2; i++) { await pump(A.tenant); await skipWait(A.tenant); await m.deliverShop(A.tenant); } };

beforeAll(async () => {
  (await import('@bizcity/platform/core/secrets')).useSecretsMasterKey(randomBytes(32).toString('hex'));
  const base = 1_520_000 + (Date.now() % 9000) * 2;
  env = await openShops('kiotmp', [base, base + 1], BR);
  [A, B] = env.shops as [Shop, Shop];
  fake = await new FakeKetoan().start();
  await connect(A.tenant, fake.url, 'kt_ma_phieu_0000');
});
afterAll(async () => { await env?.server.close(); await fake?.stop(); });

describe('P5-MP mã phiếu theo chi nhánh', () => {
  it('chưa chọn gì thì giữ số thường; chọn mã riêng thì bán từ 10000, trả từ 00001; tắt đi bật lại chạy tiếp', async () => {
    const nam = new Date().getFullYear();
    expect([(await A.sell()).no, await list()]).toEqual([`HD-${nam}-0001`, [{ branch: BR, style: 'kiot', shop_code: 'CN01', next_sale: '', next_return: '', last_sale: 0, last_return: 0, next_receipt: '', next_payment: '' }]]);
    expect((await set({ style: 'bt' })).data).toMatchObject({ next_sale: '26001BT10000', next_return: '26001.B00001' });
    const s = await A.sell('2');
    expect([s.no, await returnNo(await A.giveBack(s.no, '1')), (await A.sell()).no]).toEqual(['26001BT10000', '26001.B00001', '26001BT10001']);
    await set({ style: 'kiot' });
    expect((await A.sell()).no).toBe(`HD-${nam}-0002`);
    await set({ style: 'bt' });
    expect((await A.sell()).no).toBe('26001BT10002');
    expect((await B.sell()).no).toBe(`HD-${nam}-0001`); // cửa hàng khác không đổi
  });

  it('hai mươi đơn cùng lúc, có đơn hỏng xen giữa: không trùng, không thủng; đơn hỏng không tốn số', async () => {
    const [truoc] = await list();
    const r = await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 5 === 4 ? A.sell('1', { payments: [{ method: 'TM', amount: '1' }] }) : A.sell())));
    expect(r.filter((x) => x.status >= 400)).toHaveLength(4);
    const so = r.filter((x) => x.no).map((x) => Number(x.no.slice(-5))).sort((a, b) => a - b);
    expect(so).toEqual(Array.from({ length: 16 }, (_, i) => truoc!.last_sale + 1 + i));
    expect((await list())[0]!.last_sale).toBe(truoc!.last_sale + 16);
    // hết tồn: hỏng SAU khi đã qua kiểm tiền, giao dịch lùi thì số lùi theo
    expect((await A.sell('999999')).status).toBeGreaterThanOrEqual(400);
    expect((await list())[0]!.last_sale).toBe(truoc!.last_sale + 16);
  });

  it('gửi lại cùng khoá: đúng một đơn, không tốn số mới', async () => {
    const [truoc] = await list(), gui = () => env.server.app.inject({ method: 'POST', url: '/api/v1/kiot/ban-hang', headers: { 'x-api-key': A.key, 'idempotency-key': `mp-lai-${A.tenant}` },
      payload: { quay: A.quay, lines: [{ line_key: '1', item_id: A.item, qty: '1' }], payments: [{ method: 'TM', amount: '108000' }] } });
    const mot = (await gui()).json().data.sale_no, hai = (await gui()).json().data.sale_no;
    expect([hai, (await list())[0]!.last_sale]).toEqual([mot, truoc!.last_sale + 1]);
  });

  it('nối tiếp phần mềm cũ: chạy từ số đã đặt, tràn dải thì sang chữ kế; không cho đặt thấp hơn số đã có; đổi hàng cũng theo dãy', async () => {
    expect((await set({ style: 'htsoft', last_sale: 99998, last_return: 268 })).data).toMatchObject({ next_sale: '26001AA99999', next_return: '26001.A00269' });
    const a = await A.sell('2'), b = await A.sell();
    expect([a.no, b.no]).toEqual(['26001AA99999', '26001AB00001']);
    expect((await set({ style: 'htsoft', last_sale: 5 }, A, 400)).error.details).toMatchObject({ code: 'START_TOO_LOW', min: 100000 });
    const x = await A.exchange(a.no, '1', '2');
    expect([await returnNo(x.ret), (await q<{ n: string }>('SELECT sale_no AS n FROM kiot_sale WHERE doc_ref = $1', [x.sale]))[0]!.n]).toEqual(['26001.A00269', '26001AB00002']);
    // mất dòng bộ đếm (khôi phục cài đặt): lấy lại theo số lớn nhất trong sổ
    await q('DELETE FROM kiot_ma_phieu WHERE tenant_id = $1', [A.tenant]);
    expect((await set({ style: 'htsoft' })).data).toMatchObject({ next_sale: '26001AB00003', next_return: '26001.A00270' });
    expect((await set({ style: 'bt' })).data.last_sale).toBeGreaterThan(10000);
  });

  it('bill Z là mã phiếu thêm Z; Kế toán nhận đúng mã phiếu bán và phiếu trả; tìm đơn theo mã mới', async () => {
    const s = await A.sell('1', { lines: [{ line_key: '1', item_id: A.item, qty: '1' }, { line_key: '2', item_id: A.item, qty: '1', is_gift: true, manual_reason: 'Khách quen' }] });
    const r = await env.req('POST', `/api/v1/kiot/ban-hang/${s.ref}/dong/2/bill-z`, A.key, {});
    expect(r.statusCode, r.body).toBeLessThan(300);
    expect((await env.req('GET', `/api/v1/kiot/ban-hang/${s.ref}`, A.key)).json().data).toMatchObject({ sale_no: s.no, z_code: `${s.no}Z` });
    const ret = await A.giveBack((await A.sell()).no, '1');
    await deliver();
    expect(s.no).toMatch(/^26001BT\d{5}$/);
    expect((await deliveryOf(A.tenant, s.ref))).toMatchObject({ status: 'posted', payload: { docNo: s.no, sourceRef: { label: s.no } } });
    expect((await deliveryOf(A.tenant, ret))).toMatchObject({ status: 'posted', payload: { docNo: await returnNo(ret) } });
    const tim = (await env.req('GET', `/api/v1/kiot/ban-hang?quay=${A.quay}&q=${s.no.toLowerCase()}`, A.key)).json().data.items as Row[];
    expect(tim.map((x) => x.sale_no)).toEqual([s.no]);
  });

  it('mã cửa hàng không dùng chung giữa hai chi nhánh; thu ngân không đổi được; chi nhánh lạ thì báo', async () => {
    await q(`INSERT INTO kiot_quay (tenant_id, code, name, kho, chi_nhanh, created_by) VALUES ($1, 'Q2', 'Quầy 2', 'K2', 'CN02', 'test')`, [A.tenant]);
    expect((await set({ branch: 'CN02', style: 'bt' }, A, 409)).error.details.code).toBe('SHOP_CODE_USED');
    await set({ branch: 'CN99', style: 'bt', shop_code: 'X' }, A, 404);
    expect((await env.req('PUT', PATH, A.cashier, { branch: BR, style: 'kiot' })).statusCode).toBe(403);
    expect((await list()).map((x) => [x.branch, x.style])).toEqual([[BR, 'bt'], ['CN02', 'kiot']]);
  });

  // [2026-12-28 01:28 AM Johnny Chu - Chu Hoàng Anh] L3-QUET-MAY-CHU
  it('mã riêng nối tiếp số của phần mềm cũ: đặt số cuối cho phiếu bán và phiếu trả, phiếu sau là số kế tiếp', async () => {
    expect((await set({ style: 'bt', last_sale: 25_000, last_return: 700 })).data).toMatchObject({ next_sale: '26001BT25001', next_return: '26001.B00701' });
    const x = await A.sell('2');
    expect([x.no, await returnNo(await A.giveBack(x.no, '1'))]).toEqual(['26001BT25001', '26001.B00701']);
  });
});
