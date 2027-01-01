// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-28 10:56 PM Johnny Chu - Chu Hoàng Anh] P-OFF-MAY-CHU — gửi bù đơn lập lúc mất mạng: khớp thì ghi như thường, lệch thì giữ đúng số đã thu và chờ duyệt, một khoá chỉ một đơn.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { khungMatMang, P, type Row } from './mat-mang-khung.js';
import { pgq } from './quy-khung.js';

const A = 9865, HOUR = 3_600_000;
let m: Awaited<ReturnType<typeof khungMatMang>>;
let X = '', Y = '', G = '', r: Row, c = 0;
const patchPrice = async (item: string, gia: string) => { const id = (await pgq(`SELECT id::text FROM kiot_gia WHERE tenant_id = $1 AND item_id = $2`, [A, item]))[0]!.id; await m.k.ok(m.k.goi('ql', 'PATCH' as 'PUT', `/kiot/gia/${id}`, { gia })); };
const program = (them: Row): Promise<Row> => m.k.ok(m.k.goi('ql', 'POST', '/kiot/khuyen-mai', { code: `M${++c}${m.k.RUN}`, name: `CT ${c}`, active: true, ...them }));
const line = (id: string) => pgq(`SELECT l.line_key, l.unit_price_gross::text AS price, l.discount_gross::text AS discount, l.is_gift FROM kiot_sale_line l JOIN kiot_sale s ON s.id = l.sale_id WHERE s.doc_ref = $1 ORDER BY l.id`, [id]);

beforeAll(async () => {
  m = await khungMatMang('mmdn', A);
  X = await m.k.hang('ql', `MX${m.k.RUN}`, 'KM', '100'); Y = await m.k.hang('ql', `MY${m.k.RUN}`, 'KM', '100'); G = await m.k.hang('ql', `MG${m.k.RUN}`, 'KM', '100');
  await m.aged(X, Y, G);
  r = await m.range({ count: 50 });
  await pgq(`UPDATE kiot_dai_so SET issued_at = issued_at - interval '200 hours' WHERE tenant_id = $1 AND id = $2`, [A, r.range_id], true);
}, 120_000);
afterAll(async () => { await m?.k.dong(); });

describe('P-OFF — nhận đơn gửi bù', () => {
  it('khớp: ghi như đơn thường với giờ lập, người lập và số phiếu đã in; Kế toán nhận sự kiện một lần', async () => {
    const at = new Date(Date.now() - HOUR), before = await m.stock(X), b = await m.bill(r, [{ item_id: X, qty: '2' }], { at });
    const o = await m.k.ok(m.send({ ...b, seller_unverified: true }, 'tn2'));
    expect(o).toMatchObject({ outcome: 'posted', replayed: false, reasons: [], review_status: '', sale_no: b.sale_no, printed_no: b.sale_no, total: '200000', cashier: { id: 'user:tn' }, sent_by: { id: 'user:tn2' }, seller_unverified: true });
    expect(await m.stock(X)).toBe(before - 2);
    expect(await m.events(o.sale_id)).toBe(1);
    const s = (await pgq(`SELECT s.created_at, s.created_by, s.intent_key, p.created_at AS paid_at FROM kiot_sale s JOIN kiot_sale_payment p ON p.sale_id = s.id WHERE s.doc_ref = $1`, [o.sale_id]))[0]!;
    expect(s).toEqual({ created_at: at, created_by: 'user:tn', intent_key: b.intent_key, paid_at: at });
  });

  it('gửi lại cùng khoá: trả đúng đơn cũ, không trừ tồn lần hai; khác nội dung thì giữ lại', async () => {
    const b = await m.bill(r, [{ item_id: X, qty: '1' }]), one = await m.k.ok(m.send(b)), left = await m.stock(X);
    const again = await m.k.ok(m.send({ ...b, sent_at: new Date(Date.now() + 1000).toISOString() }));
    expect(again).toEqual({ ...one, replayed: true });
    expect(await m.stock(X)).toBe(left);
    expect(await m.fail(m.send({ ...b, printed_no: 'KHAC' }))).toEqual([409, 'OFFLINE_KEY_REUSED', 'hold']);
    expect(await m.k.ok(m.k.goi('tn', 'GET', `${P}/don/theo-khoa?quay=${m.Q}&intent_key=${b.intent_key}`))).toEqual({ ...one, replayed: true });
    expect((await m.k.goi('tn', 'GET', `${P}/don/theo-khoa?quay=${m.Q}&intent_key=khong-co-khoa`)).statusCode).toBe(404);
  });

  it('hai yêu cầu cùng khoá tới cùng lúc chỉ ra một đơn', async () => {
    const b = await m.bill(r, [{ item_id: X, qty: '1' }]), left = await m.stock(X), all = await Promise.all([1, 2, 3].map(() => m.k.ok(m.send(b))));
    expect(new Set(all.map((o) => o.sale_id)).size).toBe(1);
    expect(all.filter((o) => !o.replayed)).toHaveLength(1);
    expect(await m.stock(X)).toBe(left - 1);
  });

  it('đơn có mạng đã ghi: gửi bù cùng khoá trả đơn đó. Gửi bù đã ghi: chốt có mạng cùng khoá bị từ chối', async () => {
    const confirm = (key: string) => m.k.goi('tn', 'POST', '/kiot/ban-hang', { quay: m.Q, lines: [{ line_key: '1', item_id: X, qty: '1' }], payments: [{ method: 'TM', amount: '100000' }] }, key);
    const b = await m.bill(r, [{ item_id: X, qty: '1' }]), online = await m.k.ok(confirm(b.intent_key)), left = await m.stock(X);
    expect(await m.k.ok(m.send(b))).toMatchObject({ outcome: 'already_recorded', sale_id: online.sale_id, sale_no: online.sale_no, replayed: true });
    expect(await m.stock(X)).toBe(left);
    const d = await m.bill(r, [{ item_id: X, qty: '1' }]), off = await m.k.ok(m.send(d)), x = await confirm(d.intent_key);
    expect([x.statusCode, x.json().error.details]).toEqual([409, expect.objectContaining({ code: 'SALE_ALREADY_RECORDED', sale_id: off.sale_id, sale_no: off.sale_no })]);
    expect(await m.stock(X)).toBe(left - 1);
  });

  it('giá đổi sau khi lập đơn: tính theo giờ lập nên vẫn khớp', async () => {
    const b = await m.bill(r, [{ item_id: Y, qty: '1' }], { at: new Date() });
    await patchPrice(Y, '130000');
    expect(await m.k.ok(m.send(b))).toMatchObject({ outcome: 'posted', total: '100000' });
  });

  it('giá lệch: ghi đúng số đã thu, trừ tồn, chờ duyệt và chưa phát gì cho Kế toán', async () => {
    const b = await m.bill(r, [{ item_id: X, qty: '1' }]), left = await m.stock(X);
    b.result.lines[0].unit_price_gross = '90000'; b.result.total = '90000'; b.payments = [{ method: 'CK', amount: '90000' }];
    const o = await m.k.ok(m.send(b));
    expect(o).toMatchObject({ outcome: 'pending_approval', review_status: 'pending', total: '90000' });
    expect(m.reasons(o)).toEqual(['PRICE_MISMATCH', 'TOTAL_MISMATCH']);
    expect(o.reasons[0].items).toEqual([`MX${m.k.RUN}`]);
    expect(await m.events(o.sale_id)).toBe(0);
    expect(await m.stock(X)).toBe(left - 1);
    expect(await line(o.sale_id)).toEqual([{ line_key: '1', price: '90000.00', discount: '0.00', is_gift: false }]);
    expect((await pgq('SELECT recomputed_total::text AS t FROM kiot_don_mat_mang d JOIN kiot_sale s ON s.id = d.sale_id WHERE s.doc_ref = $1', [o.sale_id]))[0]!.t).toBe('100000.00');
  });

  it('bán quá tồn thì vẫn ghi, tồn âm, chờ duyệt', async () => {
    const z = await m.k.hang('ql', `MZ${m.k.RUN}`, 'KM', '1'), o = await m.k.ok(m.send(await m.bill(r, [{ item_id: z, qty: '3' }])));
    expect(m.reasons(o)).toEqual(['STOCK_SHORT']);
    expect(await m.stock(z)).toBe(-2);
    expect(await m.events(o.sale_id)).toBe(0);
  });

  it('chương trình: khớp thì ghi quà và tiền giảm; bản cũ hoặc bỏ quà thì chờ duyệt, ghi theo phiếu đã in', async () => {
    const gift = await program({ kind: 'buy_get', rules: [{ type: 'buy_get', buy: [{ item_id: X, qty: '1' }], gifts: [{ item_id: G, qty: 1 }] }] });
    const q = await m.k.ok(m.k.goi('tn', 'POST', '/kiot/ban-hang/bao-gia', { quay: m.Q, lines: [{ line_key: '1', item_id: X, qty: '1' }], promo: {} }));
    const selected = [...q.promo.selected, ...q.promo.rows.map((x: Row) => x.key)].filter((v: string, i: number, a: string[]) => a.indexOf(v) === i), promo = { selected };
    const b = await m.bill(r, [{ item_id: X, qty: '1' }], { promo });
    expect(b.result.lines.some((l: Row) => l.is_gift)).toBe(true);
    const ok = await m.k.ok(m.send(b));
    expect(ok).toMatchObject({ outcome: 'posted', reasons: [] });
    const uses = (id: string) => pgq(`SELECT k.program_id, k.gift_key <> '' AS gift, k.main_items, k.program_version AS v FROM kiot_sale_khuyen_mai k JOIN kiot_sale s ON s.id = k.sale_id WHERE s.doc_ref = $1`, [id]);
    expect(await uses(ok.sale_id)).toEqual([{ program_id: gift.id, gift: true, main_items: [X], v: 1 }]);
    const old = await m.bill(r, [{ item_id: X, qty: '1' }], { promo }), hash = 'a'.repeat(64);
    old.result.programs = [{ program_id: gift.id, version: 7, hash }];
    const o = await m.k.ok(m.send(old));
    expect(m.reasons(o)).toEqual(['PROMO_VERSION_STALE']);
    expect(await uses(o.sale_id)).toEqual([{ program_id: gift.id, gift: true, main_items: [X], v: 7 }]);
    const none = await m.bill(r, [{ item_id: X, qty: '1' }], { promo });
    none.result.lines = none.result.lines.filter((l: Row) => !l.is_gift); none.result.programs = [];
    const p = await m.k.ok(m.send(none));
    expect(m.reasons(p)).toEqual(['PROMO_MISMATCH']);
    expect(await line(p.sale_id)).toHaveLength(1);
  });

  // [2027-01-01 02:19 PM Johnny Chu - Chu Hoàng Anh] L2-HAN-MUC-GUI-BU — POS-RULE-107
  it('hạn mức số lượng: máy đã kẹp đúng phần còn lại thì đơn khớp, hết suất thì không áp và vẫn khớp; giảm quá phần còn lại thì chờ duyệt', async () => {
    const p = await program({ kind: 'percent', rules: [{ type: 'percent', item_id: G, pct: '10' }], options: { limits: { discount_qty: { total: '2' } } } });
    const ba = [{ item_id: G, qty: '3' }], q = await m.k.ok(m.k.goi('tn', 'POST', '/kiot/ban-hang/bao-gia', { quay: m.Q, lines: [{ line_key: '1', ...ba[0] }], promo: {} })), promo = { selected: q.promo.selected };
    const dung = await m.bill(r, ba, { promo }), qua = await m.bill(r, ba, { promo }); // hai đơn cùng lập theo số còn lại đã lưu: 2 suất
    expect([dung.result.total, dung.result.programs.length]).toEqual(['280000', 1]);
    expect(await m.k.ok(m.send(dung))).toMatchObject({ outcome: 'posted', reasons: [], total: '280000' });
    const o = await m.k.ok(m.send(qua));
    expect(m.reasons(o)).toEqual(['TOTAL_MISMATCH', 'PROMO_MISMATCH', 'PROMO_QUOTA']);
    expect(o).toMatchObject({ review_status: 'pending', total: '280000' });
    const het = await m.bill(r, ba, { promo });
    expect([het.result.total, het.result.programs]).toEqual(['300000', []]);
    expect(await m.k.ok(m.send(het))).toMatchObject({ outcome: 'posted', reasons: [], total: '300000' });
    await m.k.ok(m.k.goi('ql', 'POST', `/kiot/khuyen-mai/${p.id}/luu-tru`, {}));
  });

  it('giờ lập ở tương lai, quá 7 ngày, trước lúc cấp dải: từ chối, không ghi gì', async () => {
    const left = await m.stock(X), at = (h: number) => m.bill(r, [{ item_id: X, qty: '1' }], { at: new Date(Date.now() + h * HOUR) });
    expect(await m.fail(m.send(await at(0.2)))).toEqual([409, 'OFFLINE_TIME_FUTURE', 'retry']);
    expect(await m.fail(m.send(await at(-169)))).toEqual([400, 'OFFLINE_TIME_TOO_OLD', 'hold']);
    const fresh = await m.range(), early = await m.bill(fresh, [{ item_id: X, qty: '1' }], { at: new Date(Date.now() - 0.2 * HOUR) });
    expect(await m.fail(m.send(early))).toEqual([400, 'OFFLINE_TIME_BEFORE_RANGE', 'hold']);
    expect(await m.fail(m.send({ ...early, range_id: '0'.repeat(26) }))).toEqual([404, 'OFFLINE_RANGE_UNKNOWN', 'hold']);
    expect(await m.stock(X)).toBe(left);
  });

  it('chỉ nhận trả ngay; tiền không khớp, dòng cộng sai, mã lạ, voucher và ghi nợ: giữ lại', async () => {
    const b = await m.bill(r, [{ item_id: X, qty: '1' }]), bad = (o: Row) => m.fail(m.send({ ...b, ...o }));
    expect(await bad({ payments: [{ method: 'QR', amount: '100000' }] })).toEqual([400, 'OFFLINE_PAYMENT_METHOD', 'hold']);
    expect(await bad({ payments: [{ method: 'TM', amount: '90000' }] })).toEqual([400, 'OFFLINE_PAYMENT_MISMATCH', 'hold']);
    expect(await bad({ payments: [{ method: 'TM', amount: '100000', tendered: '50000' }] })).toEqual([400, 'OFFLINE_PAYMENT_MISMATCH', 'hold']);
    expect(await bad({ result: { ...b.result, total: '120000' }, payments: [{ method: 'TM', amount: '120000' }] })).toEqual([400, 'OFFLINE_RESULT_BROKEN', 'hold']);
    expect(await bad({ cart: { ...b.cart, lines: [{ ...b.cart.lines[0], item_id: '7'.repeat(26) }] } })).toEqual([400, 'OFFLINE_ITEM_UNKNOWN', 'hold']);
    for (const x of [{ vouchers: ['GIAM10'] }, { debt: '1000' }, { redeem: ['qua:1'] }, { promo: { coupons: ['MA'] } }]) expect(await bad({ cart: { ...b.cart, ...x } })).toEqual([400, 'OFFLINE_NOT_ALLOWED', 'hold']);
    expect(await m.k.ok(m.send(b))).toMatchObject({ outcome: 'posted' });
  });

  it('số phiếu: in mã tạm thì cấp số thật; số của dải khác thì cấp số mới và chờ duyệt', async () => {
    const tmp = await m.k.ok(m.send(await m.bill(r, [{ item_id: X, qty: '1' }], { sale_no: null })));
    expect(tmp).toMatchObject({ outcome: 'posted', printed_no: expect.stringMatching(/^DP/) });
    expect(tmp.sale_no).not.toBe(tmp.printed_no);
    const other = await m.range(), b = await m.bill(r, [{ item_id: X, qty: '1' }], { sale_no: other.codes[0] }), o = await m.k.ok(m.send(b));
    expect(m.reasons(o)).toEqual(['SALE_NO_INVALID']);
    expect(o).toMatchObject({ printed_no: other.codes[0] });
    expect(o.sale_no).not.toBe(other.codes[0]);
  });

  it('người gửi phải đứng được quầy; người lập mất quyền, giảm tay không quyền, quầy tắt, đồng hồ lệch thì chờ duyệt', async () => {
    const plain = await m.bill(r, [{ item_id: X, qty: '1' }]);
    expect((await m.send(plain, 'xa')).statusCode).toBe(403);
    const hand = await m.bill(r, [{ item_id: X, qty: '1', discount_gross: '5000', manual_reason: 'khách quen' }]);
    expect(m.reasons(await m.k.ok(m.send(hand)))).toEqual(['MANUAL_NO_RIGHT']);
    expect(m.reasons(await m.k.ok(m.send({ ...(await m.bill(r, [{ item_id: X, qty: '1' }])), sent_at: new Date(Date.now() - HOUR).toISOString() })))).toEqual(['CLOCK_SKEW']);
    await pgq(`INSERT INTO kiot_quay_nguoi (tenant_id, quay, nguoi, created_by) VALUES ($1, $2, 'user:tn2', 'test'), ($1, $2, 'user:ql', 'test')`, [A, m.Q]);
    expect((await m.send(plain)).statusCode).toBe(403);
    expect(m.reasons(await m.k.ok(m.send(plain, 'tn2')))).toEqual(['CASHIER_NO_RIGHT']);
    const shut = await m.bill(r, [{ item_id: X, qty: '1' }]);
    await pgq('UPDATE kiot_quay SET cho_phep_ban = false WHERE tenant_id = $1 AND code = $2', [A, m.Q]);
    expect(m.reasons(await m.k.ok(m.send(shut, 'tn2')))).toEqual(['CASHIER_NO_RIGHT', 'COUNTER_CLOSED']);
    await pgq('UPDATE kiot_quay SET cho_phep_ban = true WHERE tenant_id = $1 AND code = $2', [A, m.Q]);
    await pgq('DELETE FROM kiot_quay_nguoi WHERE tenant_id = $1 AND quay = $2', [A, m.Q]);
  });

  it('khách mới chỉ có SĐT: đặt tên theo SĐT; SĐT đã có thì gắn đúng khách. Tắt công tắc vẫn nhận gửi bù', async () => {
    const phone = `09${String(Date.now()).slice(-8)}`, who = async (cart: Row) => { const o = await m.k.ok(m.send(await m.bill(r, [{ item_id: X, qty: '1' }], { cart }))); return (await pgq('SELECT partner_code AS code, partner_name AS name FROM kiot_sale WHERE doc_ref = $1', [o.sale_id]))[0]; };
    expect(await who({ partner_phone: phone })).toEqual({ code: phone, name: `Khách ${phone}` });
    await m.k.ok(m.k.goi('ql', 'PUT', `${P}/cong-tac`, { on: false, reason: 'tắt thử' }));
    expect(await who({ partner_phone: phone, partner_name: 'Tên khác' })).toEqual({ code: phone, name: `Khách ${phone}` });
    await m.k.ok(m.k.goi('ql', 'PUT', `${P}/cong-tac`, { on: true, reason: 'bật lại' }));
  });
});
