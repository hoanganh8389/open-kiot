// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 11:50 AM Johnny Chu - Chu Hoàng Anh] L2-MA-THU-CHI — dãy mã phiếu thu, phiếu chi của cửa hàng trên API và PostgreSQL thật; phiếu trả của bill Z chung dãy phiếu trả.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openShops, q, type Shop } from './gia-lap/cua-hang.js';

let env: Awaited<ReturnType<typeof openShops>>, A: Shop, B: Shop, C: Shop;
type Row = Record<string, any>;
const PATH = '/api/v1/kiot/cai-dat/ma-phieu', BR = 'CN01', PHONE = '0900000321';
const set = async (body: object, s = A, status = 200): Promise<Row> => { const r = await env.req('PUT', PATH, s.key, { branch: BR, shop_code: '26001', style: 'bt', ...body }); expect(r.statusCode, r.body).toBe(status); return r.json(); };
const cai = async (s = A) => (await env.req('GET', PATH, s.key)).json().data.items[0] as Row;
const thuCua = async (ref: string) => (await q<{ m: string; no: string | null }>('SELECT p.method_code AS m, p.receipt_no AS no FROM kiot_sale_payment p JOIN kiot_sale s ON s.id = p.sale_id WHERE s.doc_ref = $1 ORDER BY p.id', [ref])).map((x) => [x.m, x.no]);
const chiCua = async (ref: string) => (await q<{ no: string | null }>('SELECT payment_no AS no FROM kiot_return WHERE doc_ref = $1', [ref]))[0]!.no;
const thuNo = (s: Shop, payments: object[]) => env.req('POST', '/api/v1/kiot/thu-no', s.key, { quay: s.quay, partner_code: PHONE, payments });
const banNo = (s: Shop) => s.sell('1', { payments: [{ method: 'TM', amount: '8000' }], debt: '100000', partner_name: 'Cô Ba', partner_phone: PHONE });

beforeAll(async () => { const base = 1_560_000 + (Date.now() % 9000) * 3; env = await openShops('kiottc', [base, base + 1, base + 2], BR); [A, B, C] = env.shops as [Shop, Shop, Shop];
  for (const s of [A, B]) { const r = await env.req('PUT', '/api/v1/kiot/cai-dat/ban-hang', s.key, { sell_on_credit: true, reason: 'thử thu nợ' }); expect(r.statusCode, r.body).toBeLessThan(300); }
});
afterAll(async () => { await env?.server.close(); });

describe('L2-MA-THU-CHI', () => {
  it('chi nhánh đánh số theo năm: khoản thu và phiếu trả không có mã riêng, thu nợ vẫn là TN', async () => {
    const s = await B.sell(), t = await B.giveBack(s.no, '1');
    expect([await thuCua(s.ref), await chiCua(t)]).toEqual([[['TM', null]], null]);
    await banNo(B);
    expect((await thuNo(B, [{ method: 'TM', amount: '100000' }])).json().data.receipts[0].receipt_no).toMatch(/^TN-/);
  });

  it('mỗi khoản thu lúc bán, thu nợ và chuyển khoản về sau lấy số kế tiếp của một dãy; mỗi lần trả tiền khách một mã phiếu chi; báo cáo thu tiền và chi tiết phiếu trả hiện mã đó', async () => {
    expect((await set({})).data).toMatchObject({ next_receipt: '26001T00A000', next_payment: '26001C00A000' });
    const s = await A.sell('1', { payments: [{ method: 'TM', amount: '100000' }, { method: 'CK', amount: '8000' }] });
    expect(await thuCua(s.ref)).toEqual([['TM', '26001T00A000'], ['CK', '26001T00A001']]);
    const cho = await A.sellQr('8000');
    expect(await thuCua(cho.ref)).toEqual([['TM', '26001T00A002']]); // phần chuyển khoản chưa về thì chưa có mã
    const no = await banNo(A);
    expect(await thuCua(no.ref)).toEqual([['TM', '26001T00A003']]);
    const thu = await thuNo(A, [{ method: 'TM', amount: '60000' }, { method: 'CK', amount: '40000' }]);
    expect(thu.json().data.receipts.map((x: Row) => x.receipt_no)).toEqual(['26001T00A004', '26001T00A005']);
    await A.qrPaid(cho.ref, cho.waiting);
    expect(await thuCua(cho.ref)).toEqual([['TM', '26001T00A002'], ['QR', '26001T00A006']]);

    const t = await A.giveBack(s.no, '1');
    expect(await chiCua(t)).toBe('26001C00A000');
    const [so] = await q<{ n: string; d: string }>("SELECT return_no AS n, to_char(business_date, 'YYYY-MM-DD') AS d FROM kiot_return WHERE doc_ref = $1", [t]);
    expect((await env.req('GET', `/api/v1/kiot/tra-hang/phieu/${so!.n}`, A.key)).json().data.refund).toMatchObject({ paid: '108000', payment_no: '26001C00A000' });
    const bc = (await env.req('GET', `/api/v1/kiot/bao-cao/thu-tien?quay=${A.quay}&from=${so!.d}&to=${so!.d}`, A.key)).json().data.items as Row[];
    expect(bc.map((x) => x.receipt_no).sort()).toEqual([0, 1, 2, 3, 4, 5, 6].map((n) => `26001T00A00${n}`));
    expect(await cai()).toMatchObject({ next_receipt: '26001T00A007', next_payment: '26001C00A001' });
  });

  it('đổi hàng: đối trừ thì không có phiếu chi, phần khách bù có phiếu thu; đơn hỏng không tốn mã', async () => {
    const truoc = await cai(), goc = await A.sell();
    const x = await A.exchange(goc.no, '1', '2');
    expect([await chiCua(x.ret), (await thuCua(x.sale)).length]).toEqual([null, 1]);
    expect((await A.sell('999999')).status).toBeGreaterThanOrEqual(400);
    const sau = await cai();
    expect([truoc.next_receipt, sau.next_receipt, sau.next_payment]).toEqual(['26001T00A007', '26001T00A009', truoc.next_payment]);
  });

  it('hai mươi đơn cùng lúc: mã phiếu thu không trùng, không thủng', async () => {
    const r = await Promise.all(Array.from({ length: 20 }, () => A.sell()));
    const nos = (await Promise.all(r.map((x) => thuCua(x.ref)))).map((x) => String(x[0]![1])).sort();
    expect(nos).toEqual(Array.from({ length: 20 }, (_, i) => `26001T00A${String(9 + i).padStart(3, '0')}`));
  });

  it('nối tiếp phần mềm cũ: gõ mã phiếu thu, phiếu chi cuối cùng thì chạy tiếp; mã sai cửa hàng, mã thấp hơn sổ thì báo; mất cài đặt thì lấy lại theo sổ', async () => {
    expect((await set({ style: 'htsoft', last_receipt: '26001t0k1234', last_payment: '26001C99A999' })).data).toMatchObject({ next_receipt: '26001T01K235', next_payment: '26001C00D000' });
    const s = await A.sell();
    expect([await thuCua(s.ref), await chiCua(await A.giveBack(s.no, '1'))]).toEqual([[['TM', '26001T01K235']], '26001C00D000']);
    expect((await set({ style: 'htsoft', last_receipt: '26002T01K234' }, A, 400)).error.details.code).toBe('CASH_CODE_FORMAT');
    expect((await set({ style: 'htsoft', last_receipt: '26001T00A001' }, A, 400)).error.details).toMatchObject({ code: 'START_TOO_LOW', min: '26001T01K235' });
    expect((await set({ style: 'htsoft', last_payment: '26001C00A001' }, A, 400)).error.details).toMatchObject({ code: 'START_TOO_LOW', min: '26001C00D000' });
    await q('DELETE FROM kiot_ma_phieu WHERE tenant_id = $1', [A.tenant]);
    expect((await set({ style: 'htsoft' })).data).toMatchObject({ next_receipt: '26001T01K236', next_payment: '26001C00D001' });
  });

  it('trả quà của bill Z: số phiếu trả chạy chung một dãy với phiếu trả thường, không có đuôi Z, không có phiếu chi', async () => {
    await set({ shop_code: '26003', last_return: 40 }, C);
    const s = await C.sell('1', { lines: [{ line_key: '1', item_id: C.item, qty: '1' }, { line_key: '2', item_id: C.item, qty: '1', is_gift: true, manual_reason: 'Khách quen' }] });
    const z = await env.req('POST', `/api/v1/kiot/ban-hang/${s.ref}/dong/2/bill-z`, C.key, {});
    expect(z.statusCode, z.body).toBeLessThan(300);
    const tra = async (line_key: string) => { const r = await env.req('POST', '/api/v1/kiot/tra-hang', C.key, { quay: C.quay, refund_method: 'TM', reason: 'Khách đổi ý', sale_no: s.no, lines: [{ line_key, qty: '1' }] }); expect(r.statusCode, r.body).toBe(201); return r.json().data as Row; };
    const qua = await tra('2'), hang = await tra('1');
    expect([qua.return_no, hang.return_no]).toEqual(['26003.B00041', '26003.B00042']);
    expect([await chiCua(qua.return_id), await chiCua(hang.return_id)]).toEqual([null, '26003C00A000']);
    expect(await cai(C)).toMatchObject({ next_return: '26003.B00043' });
  });
});
