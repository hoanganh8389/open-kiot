// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-28 07:47 PM Johnny Chu - Chu Hoàng Anh] L2-CA-DON-ONLINE — các phần của đơn online chưa có ca: lập tay không giữ tồn, không ghi sổ; cửa hàng huỷ; khiếu nại đang xử lý; quầy không có chi nhánh. API thật trên PostgreSQL thử, bot giả lập.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { khung, pgq } from './quy-khung.js';

const A = 1_460_000 + (Date.now() % 9000);
type Row = Record<string, any>;
let k: Awaited<ReturnType<typeof khung>>, Q = '', AO = '', SKU = '', n = 0;
const goi = (ten: string, path: string, body?: object) => k.goi(ten, body ? 'POST' : 'GET', `/kiot/don-online${path}`, body), xong = (ten: string, path: string, body?: object): Promise<Row> => k.ok(goi(ten, path, body));
const ma = async (r: Promise<any>) => { const x = await r; return [x.statusCode, x.json().error?.details?.code ?? x.json().error?.code ?? '']; };
const sdt = () => `09${String(20_000_000 + (Date.now() % 1_000_000) * 10 + (++n % 10)).slice(0, 8)}`;
const don = (o: Row = {}) => ({ customer_name: 'Lan', phone: sdt(), address: '12 Lê Lợi', lines: [{ sku: SKU, qty: '3' }], ...o });
const bot = async (o: Row = {}): Promise<Row> => (await xong('bot', '/bot/don', don({ external_ref: `C-${k.RUN}-${++n}`, source: 'fb', branch: 'CN1', ...o }))).order;
const buoc = (o: Row, to: string) => goi('tn', `/${o.id}/buoc`, { to }), xem = (o: Row) => xong('tn', `/${o.id}`);
const thu = (o: Row, quay = Q) => k.goi('tn', 'POST', '/kiot/ban-hang', { quay, lines: [{ line_key: '1', item_id: AO, qty: '3' }], payments: [{ method: 'TM', amount: '300000' }], online_id: o.id });
const ds = async (status: string, q: string, quay = Q): Promise<number> => (await xong('tn', `?${new URLSearchParams({ quay, status, q })}`)).rows.length;

beforeAll(async () => {
  k = await khung('kiotoc', { ql: { tenant: A, role: 'kiot_quan_ly' }, tn: { tenant: A, role: 'kiot_thu_ngan' }, bot: { tenant: A, role: 'kiot_thu_ngan', them: ['kiot:don-online-bot'] } });
  Q = `OC${k.RUN}`; SKU = `OK${k.RUN}`;
  await k.quay(A, Q, `KC${k.RUN}`, 'CN1');
  AO = await k.hang('ql', SKU, `KC${k.RUN}`, '100');
});
afterAll(() => k?.dong());

/** Tồn từng mặt hàng và số dòng của thẻ kho, phiếu bán, khoản thu, sổ quỹ, việc gửi Kế toán. */
const so = async () => {
  const dem = async (bang: string): Promise<number> => (await pgq(`SELECT count(*)::int AS n FROM ${bang} WHERE tenant_id = $1`, [A]))[0]!.n;
  return { ton: await pgq('SELECT item_id::text AS item, kho, qty_base::float AS ton FROM kiot_stock_balance WHERE tenant_id = $1 ORDER BY 1, 2', [A]), the: await dem('kiot_stock_move'), phieu: await dem('kiot_sale'), thu: await dem('kiot_sale_payment'), quy: await dem('kiot_quy_khoan'), gui: await dem('kiot_accounting_delivery') };
};

describe('L2-CA-DON-ONLINE', () => {
  it('lập tay rồi xác nhận, giao đi, huỷ: tồn, thẻ kho, phiếu bán, khoản thu, sổ quỹ, việc gửi Kế toán y nguyên; chỉ thu tiền mới trừ kho và có phiếu', async () => {
    const truoc = await so();
    expect(truoc.ton).toEqual([{ item: AO, kho: `KC${k.RUN}`, ton: 100 }]);
    const o = await xong('tn', '', { ...don(), quay: Q }), h = await xong('tn', '', { ...don(), quay: Q });
    expect([o.source, o.status]).toEqual(['tay', 'new']);
    expect(await so()).toEqual(truoc);
    await k.ok(buoc(o, 'confirmed')); await k.ok(buoc(o, 'shipping'));
    await xong('tn', `/${h.id}/huy`, { kind: 'shop', reason: 'hết hàng' });
    expect(await so()).toEqual(truoc);
    await k.ok(thu(o));
    const sau = await so();
    expect([sau.ton[0]!.ton, sau.the - truoc.the, sau.phieu - truoc.phieu, sau.thu - truoc.thu]).toEqual([97, 1, 1, 1]);
  });

  it('cửa hàng huỷ được ở cả ba bước, không tính bom; lý do dưới 3 ký tự thì từ chối và đơn giữ nguyên', async () => {
    const phone = sdt();
    for (const toi of [[], ['confirmed'], ['confirmed', 'shipping']]) {
      const o = await bot({ phone }); for (const b of toi) await k.ok(buoc(o, b));
      for (const reason of ['', '  ab  ']) expect((await goi('tn', `/${o.id}/huy`, { kind: 'shop', reason })).statusCode, reason).toBe(400);
      expect((await xem(o)).status).toBe(toi.at(-1) ?? 'new');
      expect(await xong('tn', `/${o.id}/huy`, { kind: 'shop', reason: 'hết hàng' })).toMatchObject({ status: 'cancelled', cancel_kind: 'shop', cancel_reason: 'hết hàng', bom_count: 0 });
    }
  });

  it('khiếu nại chuyển Đang xử lý thì vẫn còn việc và nhật ký ghi ai làm; Xong mới hết việc', async () => {
    const o = await bot(); await k.ok(buoc(o, 'shipping'));
    const r = await xong('bot', `/bot/don/${o.code}/khieu-nai`, { event_id: `ec-${k.RUN}`, kind: 'late', content: 'giao trễ' }), c = `/${o.id}/khieu-nai/${r.complaint_id}`;
    const x = await xong('tn', c, { status: 'processing' });
    expect([x.complaints[0].status, x.open_complaints, x.events.at(-1).kind, x.events.at(-1).actor_name, await ds('attention', o.code)]).toEqual(['processing', 1, 'complaint_updated', 'tn', 1]);
    expect([(await xong('tn', c, { status: 'resolved', result: 'đã xin lỗi' })).open_complaints, await ds('attention', o.code)]).toEqual([0, 0]);
  });

  it('lập tay phải có quầy: thiếu hay quầy lạ thì từ chối; quầy không chia chi nhánh vẫn lập, chỉ quầy đó thấy và thu tiền được', async () => {
    expect([(await goi('tn', '', don())).statusCode, (await goi('tn', '', { ...don(), quay: 'KHONG-CO' })).statusCode]).toEqual([400, 404]);
    const Q0 = `OD${k.RUN}`; await k.quay(A, Q0, `KC${k.RUN}`, '');
    const o = await xong('tn', '', { ...don(), quay: Q0 });
    expect([o.branch, await ds('any', o.code, Q0), await ds('any', o.code)]).toEqual(['', 1, 0]);
    expect([await ma(thu(o)), (await thu(o, Q0)).statusCode]).toEqual([[409, 'ONLINE_BRANCH'], 201]);
  });
});
