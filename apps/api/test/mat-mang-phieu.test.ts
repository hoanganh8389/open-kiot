// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-30 05:56 PM Johnny Chu - Chu Hoàng Anh] P-OFF-SUA — đơn gửi bù: một dòng nhiều chương trình (MM-2), lập lúc không có ca (MM-3), số trên phiếu khách cầm (MM-5).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { khungMatMang, type Row } from './mat-mang-khung.js';
import { pgq } from './quy-khung.js';

const A = 9866;
let m: Awaited<ReturnType<typeof khungMatMang>>, X = '', G = '', r: Row, c = 0;

beforeAll(async () => {
  m = await khungMatMang('mmps', A);
  X = await m.k.hang('ql', `PX${m.k.RUN}`, 'KM', '100'); G = await m.k.hang('ql', `PG${m.k.RUN}`, 'KM', '100');
  await m.aged(X, G);
  r = await m.range({ count: 50 });
  await pgq(`UPDATE kiot_dai_so SET issued_at = issued_at - interval '100 hours' WHERE tenant_id = $1 AND id = $2`, [A, r.range_id], true);
}, 120_000);
afterAll(async () => { await m?.k.dong(); });

describe('P-OFF — phiếu đã in: khuyến mại, ca và số phiếu', () => {
  it('một dòng nhiều chương trình mà giá lệch: vẫn ghi đúng số đã thu; tiền giảm chia theo chương trình, phần bằng 0 thì bỏ', async () => {
    const mk = (): Promise<Row> => m.k.ok(m.k.goi('ql', 'POST', '/kiot/khuyen-mai', { code: `P${++c}${m.k.RUN}`, name: `CT ${c}`, active: true, kind: 'buy_get', rules: [{ type: 'buy_get', buy: [{ item_id: X, qty: '50' }], gifts: [{ item_id: G, qty: 1 }] }] }));
    const p1 = await mk(), p2 = await mk(), hash = 'b'.repeat(64);
    const giam = async (discount: string, ids: string[]) => {
      const b = await m.bill(r, [{ item_id: X, qty: '1' }]), total = String(100000 - Number(discount));
      Object.assign(b.result.lines[0], { discount_gross: discount, program_ids: ids }); b.result.total = total; b.payments = [{ method: 'TM', amount: total }];
      b.result.programs = [...new Set(ids)].map((program_id) => ({ program_id, version: 1, hash }));
      const o = await m.k.ok(m.send(b));
      expect(o).toMatchObject({ outcome: 'pending_approval', review_status: 'pending', total });
      expect((await pgq(`SELECT l.discount_gross::text AS d FROM kiot_sale_line l JOIN kiot_sale s ON s.id = l.sale_id WHERE s.doc_ref = $1`, [o.sale_id]))[0]!.d).toBe(`${discount}.00`);
      return pgq(`SELECT k.program_id AS id, k.discount::text AS d FROM kiot_sale_khuyen_mai k JOIN kiot_sale s ON s.id = k.sale_id WHERE s.doc_ref = $1 ORDER BY k.id`, [o.sale_id]);
    };
    expect(await giam('5001', [p1.id, p2.id])).toEqual([{ id: p1.id, d: '2501.00' }, { id: p2.id, d: '2500.00' }]);
    expect(await giam('1', [p1.id, p2.id])).toEqual([{ id: p1.id, d: '1.00' }]);
    expect(await giam('0', [p1.id, p2.id])).toEqual([]);
    expect(await giam('700', [p2.id, p2.id])).toEqual([{ id: p2.id, d: '700.00' }]);
  });

  it('bắt buộc mở ca: lập trong ca thì thuộc ca đó, lập lúc không có ca nào thì chờ duyệt; không bắt buộc thì như bán có mạng', async () => {
    const buoc = (on: boolean) => m.k.ok(m.k.goi('ql', 'PUT', '/kiot/ca/bat-buoc', { require_shift: on, reason: 'thử ca' }));
    const luc = async (gio: number) => m.k.ok(m.send(await m.bill(r, [{ item_id: X, qty: '1' }], { at: new Date(Date.now() - gio * 3_600_000) })));
    const mo = (): Promise<Row> => m.k.ok(m.k.goi('tn', 'POST', '/kiot/ca/mo', { quay: m.Q, opening_cash: '0' }));
    const ca = await mo();
    await m.k.ok(m.k.goi('tn', 'POST', '/kiot/ca/chot', { ca_id: ca.ca_id, counted_cash: '0' }));
    await pgq(`UPDATE kiot_ca SET opened_at = opened_at - interval '30 hours', closed_at = closed_at - interval '28 hours' WHERE id = $1`, [ca.ca_id], true);
    await mo(); // ca mở sau giờ lập không nhận đơn
    await buoc(true);
    expect(await luc(29)).toMatchObject({ outcome: 'posted', ca_id: ca.ca_id });
    const o = await luc(27);
    expect([m.reasons(o), o.ca_id, o.review_status]).toEqual([['SHIFT_MISSING'], null, 'pending']);
    expect(await m.events(o.sale_id)).toBe(0);
    await buoc(false);
    expect(await luc(26)).toMatchObject({ outcome: 'posted', ca_id: null });
  });

  it('số trên phiếu khách cầm khác số đơn: tra bằng số nào cũng ra đơn, chỉ lưu lần đầu, số đó không cấp lại', async () => {
    const tim = async (no: string) => (await m.k.ok(m.k.goi('tn', 'GET', `/kiot/ban-hang?quay=${m.Q}&from=2020-01-01&q=${no}`))).items.map((x: Row) => [x.sale_id, x.sale_no, x.printed_no]);
    const tra = async (no: string) => (await m.k.ok(m.k.goi('ql', 'GET', `/kiot/tra-hang/chuan-bi?quay=${m.Q}&sale_no=${no}`))).sale_no;
    const may = await m.range({ count: 3 }), b = await m.bill(may, [{ item_id: X, qty: '1' }], { sale_no: may.codes[1] });
    const mang = await m.k.ok(m.k.goi('tn', 'POST', '/kiot/ban-hang', { quay: m.Q, lines: b.cart.lines, payments: b.payments }, b.intent_key));
    expect(mang.sale_no).not.toBe(b.printed_no);
    expect(await m.k.ok(m.send(b))).toMatchObject({ outcome: 'already_recorded', sale_no: mang.sale_no, printed_no: b.printed_no, review_status: '' });
    expect(await m.k.ok(m.send({ ...b, printed_no: 'DPKHAC' }))).toMatchObject({ outcome: 'already_recorded', printed_no: b.printed_no });
    expect([await tim(b.printed_no), await tra(b.printed_no), await tra(mang.sale_no)]).toEqual([[[mang.sale_id, mang.sale_no, b.printed_no]], mang.sale_no, mang.sale_no]);
    expect(await pgq('SELECT 1 FROM kiot_don_mat_mang d JOIN kiot_sale s ON s.id = d.sale_id WHERE s.doc_ref = $1', [mang.sale_id])).toEqual([]);
    const lai = await m.range({ count: 3, return_codes: may.codes });
    expect([lai.codes.includes(may.codes[0]), lai.codes.includes(b.printed_no)]).toEqual([true, false]);
    expect(m.reasons(await m.k.ok(m.send(await m.bill(may, [{ item_id: X, qty: '1' }], { sale_no: b.printed_no }))))).toEqual(['SALE_NO_INVALID']);
  });

  it('đơn in mã tạm DP: tìm trong danh sách, trả hàng và danh sách phiếu trả đều nhận mã tạm', async () => {
    const no = `DPT${m.k.RUN}`, o = await m.k.ok(m.send({ ...(await m.bill(r, [{ item_id: X, qty: '1' }], { sale_no: null })), printed_no: no }));
    expect(o).toMatchObject({ outcome: 'posted', printed_no: no });
    expect((await m.k.ok(m.k.goi('tn', 'GET', `/kiot/ban-hang?quay=${m.Q}&from=2020-01-01&q=${no}`))).items.map((x: Row) => x.sale_no)).toEqual([o.sale_no]);
    expect((await m.k.ok(m.k.goi('ql', 'GET', `/kiot/tra-hang/chuan-bi?quay=${m.Q}&sale_no=${no}`))).sale_no).toBe(o.sale_no);
    await m.k.ok(m.k.goi('ql', 'POST', '/kiot/tra-hang', { quay: m.Q, sale_no: no, refund_method: 'TM', reason: 'Khách đổi ý', lines: [{ line_key: '1', qty: '1' }] }));
    expect((await m.k.ok(m.k.goi('ql', 'GET', `/kiot/tra-hang?from=2020-01-01&to=2099-01-01&q=${no}`))).items.map((x: Row) => x.sale_no)).toEqual([o.sale_no]);
    const hai = await m.k.ok(m.send({ ...(await m.bill(r, [{ item_id: X, qty: '1' }], { sale_no: null })), printed_no: no })), x = await m.k.goi('ql', 'GET', `/kiot/tra-hang/chuan-bi?quay=${m.Q}&sale_no=${no}`);
    expect([x.statusCode, x.json().error.details]).toEqual([409, expect.objectContaining({ code: 'SALE_NO_AMBIGUOUS', items: [o.sale_no, hai.sale_no] })]);
  });

  // [2027-01-01 11:51 AM Johnny Chu - Chu Hoàng Anh] L2-MA-THU-CHI
  it('chi nhánh dùng mã theo cửa hàng: đơn gửi bù lấy mã phiếu thu lúc máy chủ ghi; gửi lại cùng đơn không tốn thêm mã', async () => {
    const dat = (style: string) => m.k.ok(m.k.goi('ql', 'PUT', '/kiot/cai-dat/ma-phieu', { branch: 'CN01', style, shop_code: '26071' })) as Promise<Row>;
    expect((await dat('bt')).next_receipt).toBe('26071T00A000');
    const b = await m.bill(r, [{ item_id: X, qty: '1' }]), o = await m.k.ok(m.send(b)), lai = await m.k.ok(m.send(b));
    expect(lai.sale_id).toBe(o.sale_id);
    expect(await pgq('SELECT p.receipt_no AS no FROM kiot_sale_payment p JOIN kiot_sale s ON s.id = p.sale_id WHERE s.doc_ref = $1', [o.sale_id])).toEqual([{ no: '26071T00A000' }]);
    expect((await dat('bt')).next_receipt).toBe('26071T00A001');
    await dat('kiot');
  });
});
