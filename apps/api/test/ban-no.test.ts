// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 11:19 AM Johnny Chu - Chu Hoàng Anh] L2-NO — bán ghi nợ và quyền thu ngân (G25, P3-4) qua HTTP thật trên PostgreSQL: công tắc cửa hàng, người nợ, số đã thu / còn nợ của đơn,
//   phần nợ không vào két, giảm tay / quà tay cần quyền + lý do, và bảng các việc thu ngân bị máy chủ từ chối.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { testDbUrl } from '../../../tests/csdl-test.js';

const url = testDbUrl();
Object.assign(process.env, { DATABASE_URL: url, KIOT_APP_ROLE: 'kiot_app', DB_SET_ROLE: 'kiot_app', BIZCITY_INSTANCE: 'kiot-test' });
process.env.JWT_SECRET ??= 'kiot-test-secret-khong-dung-o-ban-that';

type Server = Awaited<ReturnType<typeof import('../src/server.js').createKiotServer>>;
let server: Server;
let app: Server['app'];
const RUN = Date.now().toString(36).toUpperCase();
const A = 910000 + (Date.now() % 9000) * 2, B = A + 1;
const K = { ad: 'kiotn_ad_a_000000000000', ql: 'kiotn_ql_a_000000000000', tn: 'kiotn_tn_a_000000000000', adB: 'kiotn_ad_b_000000000000' };
const KHO = `N${RUN}`, Q = `NQ${RUN}`, BAN = '/api/v1/kiot/ban-hang', RULE = '/api/v1/kiot/cai-dat/ban-hang';
let seq = 0, ITEM = '';
const req = (method: 'GET' | 'POST' | 'PUT', path: string, key: string, body?: unknown) =>
  app.inject({ method, url: path, headers: { 'x-api-key': key, ...(method === 'GET' ? {} : { 'idempotency-key': `no-${RUN}-${++seq}` }) }, ...(body ? { payload: body as object } : {}) });
const sell = (key: string, extra: object, line: object = {}) => req('POST', BAN, key, { quay: Q, lines: [{ line_key: '1', item_id: ITEM, qty: '1', ...line }], payments: [], ...extra });
const rule = (v: object) => req('PUT', RULE, K.ad, { reason: 'thử công tắc', ...v });
async function superSql(text: string, v: unknown[] = []) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return (await c.query(text, v)).rows; } finally { await c.end(); }
}
const expectErr = (r: { statusCode: number; body: string }, status: number, code: string) => { expect(r.statusCode, r.body).toBe(status); expect(r.body).toContain(code); };

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  for (const id of [A, B]) await superSql('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, `no-test-${id}`]);
  const { createKiotServer } = await import('../src/server.js');
  server = await createKiotServer();
  app = server.app;
  const { registerApiKeyResolver, rolePermissions } = await import('@bizcity/platform/core/auth');
  const ql = rolePermissions('kiot_quan_ly'), ad = new Set([...ql, 'kiot:cau-hinh-sua']);
  const who: Record<string, [number, unknown]> = { [K.ad]: [A, ad], [K.ql]: [A, ql], [K.tn]: [A, rolePermissions('kiot_thu_ngan')], [K.adB]: [B, ad] };
  registerApiKeyResolver({ prefix: 'kiotn_', async resolve(_r, k) {
    const w = who[k];
    return w ? ({ tenantId: String(w[0]), actor: `user:${k}`, actorName: k, kind: 'user', role: 'test', permissions: w[1] } as never) : null;
  } });
  await superSql(`INSERT INTO kiot_quay (tenant_id, code, name, kho, created_by) VALUES ($1, $2, 'Quầy nợ', $3, 'test')`, [A, Q, KHO]);
  const id = (p: string) => `01ARZ3NDEKTSV4RRFF${p}0${A}`;
  await superSql(`INSERT INTO cc_partners (id, tenant_id, code, name, kind, phone, created_by) VALUES ($2, $1, 'KH01', 'Chị Lan', 'customer', '0909 000 001', 'test'),
    ($3, $1, 'NCC1', 'Nhà cung cấp', 'supplier', '0909000002', 'test')`, [A, id('Q'), id('R')]);
  const r = await req('POST', '/api/v1/catalog/item', K.ad, { code: `NO${RUN}`, name: 'Sữa', uom: 'Lon' });
  ITEM = String(r.json().data.item_id ?? r.json().data.id);
  expect((await req('POST', '/api/v1/kiot/hang-ban', K.ad, { item_id: ITEM, tax_code: 'R08' })).statusCode).toBe(200);
  expect((await req('POST', '/api/v1/kiot/gia', K.ad, { item_id: ITEM, unit: 'Lon', kho: '', gia: '660000' })).statusCode).toBe(200);
  expect((await req('POST', '/api/v1/kiot/ton-kho/kiem-ke', K.ad, { kho: KHO, lines: [{ item_id: ITEM, counted: '50' }] })).statusCode).toBe(201);
  expect((await req('POST', '/api/v1/kiot/ca/mo', K.tn, { quay: Q, opening_cash: '1000000' })).statusCode).toBe(201);
});

afterAll(async () => { await server?.close(); });

const LAN = { partner_name: 'Chị Lan', partner_phone: '+84 909 000 001' };
describe('L2-NO bán ghi nợ', () => {
  it('mặc định tắt: trả thiếu ⇒ 400 DEBT_OFF dù có khách đủ thông tin, không ghi đơn', async () => {
    expect((await req('GET', RULE, K.tn)).json().data).toEqual({ manual_promo_me: false, sell_on_credit: false, manual_promo_all: false, gift_tax_block: false, customer_edit: false, ship_collect: false, online_orders: true, require_shift: false, touch_sale: true, touch_on_pc: false });
    expectErr(await sell(K.tn, { payments: [{ method: 'TM', amount: '200000' }], debt: '460000', ...LAN }), 400, 'DEBT_OFF');
    expect((await superSql('SELECT count(*)::int AS n FROM kiot_sale WHERE tenant_id = $1', [A]))[0].n).toBe(0);
  });

  it('bật rồi: thu ngân bán nợ được cho khách nhập tên + SĐT; đơn ghi đã thu 200.000, còn nợ 460.000', async () => {
    expect((await rule({ sell_on_credit: true })).json().data).toEqual({ manual_promo_me: true, sell_on_credit: true, manual_promo_all: false, gift_tax_block: false, customer_edit: false, ship_collect: false, online_orders: true, require_shift: false, touch_sale: true, touch_on_pc: false });
    const r = await sell(K.tn, { payments: [{ method: 'TM', amount: '200000' }], debt: '460000', ...LAN });
    expect(r.statusCode, r.body).toBe(201);
    expect(r.json().data).toMatchObject({ paid_total: '200000', debt: '460000', change: '0', payment_status: 'partially_paid', totals: { total: '660000' } });
    const g = (await req('GET', `${BAN}/${r.json().data.sale_id}`, K.tn)).json().data;
    expect(g).toMatchObject({ paid_total: '200000', debt: '460000', partner_code: '0909000001', partner_name: 'Chị Lan', partner_phone: '0909000001' });
    const [v] = await superSql('SELECT to_jsonb(d)::text AS t FROM document_versions d WHERE tenant_id = $1 AND doc_ref = $2', [A, r.json().data.sale_id]);
    expect(v.t).toContain('460000'); // bản chứng từ gửi Kế toán mang phần nợ
  });

  it('nợ hết cho khách danh mục: không khoản thu, unpaid, lấy tên + SĐT từ danh mục', async () => {
    const r = await sell(K.tn, { debt: '660000', partner_code: 'KH01' });
    expect(r.statusCode, r.body).toBe(201);
    expect(r.json().data).toMatchObject({ paid_total: '0', debt: '660000', payment_status: 'unpaid', payments: [] });
    expect((await superSql('SELECT partner_name, partner_phone FROM kiot_sale WHERE tenant_id = $1 AND doc_ref = $2', [A, r.json().data.sale_id]))[0]).toEqual({ partner_name: 'Chị Lan', partner_phone: '0909000001' });
  });

  it('không biết ai nợ ⇒ từ chối: khách lẻ, thiếu tên, mã lạ, mã nhà cung cấp', async () => {
    expectErr(await sell(K.tn, { debt: '660000' }), 400, 'DEBT_NEED_CUSTOMER');
    expectErr(await sell(K.tn, { debt: '660000', partner_code: 'KHACH-LE', partner_name: 'Ai đó' }), 400, 'DEBT_NEED_CUSTOMER');
    expectErr(await sell(K.tn, { debt: '660000', partner_phone: '0909000001' }), 400, 'MISSING_NAME');
    for (const partner_code of ['LA', 'NCC1']) expectErr(await sell(K.tn, { debt: '660000', partner_code, ...LAN }), 400, 'UNKNOWN_CUSTOMER');
  });

  it('không nêu nợ mà trả thiếu vẫn bị chặn; số lẻ sai ⇒ 400, không phải 500', async () => {
    expectErr(await sell(K.tn, { payments: [{ method: 'TM', amount: '200000' }], ...LAN }), 400, 'PAYMENT_MISMATCH');
    expectErr(await sell(K.tn, { payments: [{ method: 'TM', amount: '659999.999' }] }), 400, 'PAYMENT_AMOUNT_INVALID');
    expectErr(await sell(K.tn, { payments: [{ method: 'TM', amount: '360000.50' }, { method: 'CK', amount: '299999.50' }] }), 400, 'PAYMENT_AMOUNT_INVALID');
  });

  it('ca: phần nợ không vào két phải có, hiện riêng số tiền và số đơn ghi nợ', async () => {
    expect((await sell(K.tn, { payments: [{ method: 'TM', amount: '660000' }] })).statusCode).toBe(201);
    expect((await req('GET', `/api/v1/kiot/ca?quay=${Q}`, K.tn)).json().data).toMatchObject({ order_count: 3, total: '1980000', cash_sales: '860000', expected_cash: '1860000', debt_sales: '1120000', debt_order_count: 2 });
  });

  it('công tắc của cửa hàng này không mở cho cửa hàng khác', async () => {
    expect((await req('GET', RULE, K.adB)).json().data).toEqual({ manual_promo_me: true, sell_on_credit: false, manual_promo_all: false, gift_tax_block: false, customer_edit: false, ship_collect: false, online_orders: true, require_shift: false, touch_sale: true, touch_on_pc: false });
  });
});

describe('G25 quyền thu ngân kiểm ở máy chủ (P3-4)', () => {
  const PAY = { payments: [{ method: 'TM', amount: '659000' }] };
  it('giảm tay / quà tay: thu ngân 403; quản lý phải ghi lý do, lý do lưu ở dòng', async () => {
    expectErr(await sell(K.tn, PAY, { discount_gross: '1000', manual_reason: 'bớt' }), 403, 'MANUAL_DENIED');
    expect((await sell(K.tn, {}, { is_gift: true, manual_reason: 'quà' })).statusCode).toBe(403);
    expectErr(await sell(K.ql, PAY, { discount_gross: '1000', manual_reason: '  ' }), 400, 'MANUAL_REASON_REQUIRED');
    expect((await sell(K.ql, PAY, { discount_gross: '1000', manual_reason: 'x'.repeat(201) })).statusCode).toBe(400);
    expect((await sell(K.ql, PAY, { discount_gross: '1000', manual_reason: ` ${'x'.repeat(200)} ` })).statusCode).toBe(201);
    const r = await sell(K.ql, PAY, { discount_gross: '1000', manual_reason: 'Hộp móp' });
    expect(r.statusCode, r.body).toBe(201);
    expect((await superSql('SELECT l.manual_reason FROM kiot_sale_line l JOIN kiot_sale s ON s.id = l.sale_id WHERE s.tenant_id = $1 AND s.doc_ref = $2', [A, r.json().data.sale_id]))[0].manual_reason).toBe('Hộp móp');
  });

  it('cửa hàng bật cho mọi nhân viên: thu ngân giảm được, vẫn phải ghi lý do', async () => {
    await rule({ manual_promo_all: true });
    try {
      expectErr(await sell(K.tn, PAY, { discount_gross: '1000' }), 400, 'MANUAL_REASON_REQUIRED');
      expect((await sell(K.tn, PAY, { discount_gross: '1000', manual_reason: 'Khách quen' })).statusCode).toBe(201);
    } finally { await rule({ manual_promo_all: false }); }
  });

  it('thu ngân gửi kèm giá tự đặt: máy chủ bỏ qua, vẫn tính giá của cửa hàng', async () => {
    const r = await sell(K.tn, { payments: [{ method: 'TM', amount: '1' }] }, { unit_price_gross: '1', gross: '1' });
    expectErr(r, 400, 'PAYMENT_MISMATCH');
  });

  it('các việc của quản lý: thu ngân bị 403', async () => {
    const calls: ['POST' | 'PUT', string, object][] = [
      ['POST', '/api/v1/kiot/gia', { item_id: ITEM, unit: 'Lon', kho: '', gia: '1' }],
      ['POST', '/api/v1/kiot/hang-ban', { item_id: ITEM, tax_code: 'KCT' }],
      ['POST', '/api/v1/kiot/ton-kho/kiem-ke', { kho: KHO, lines: [{ item_id: ITEM, counted: '1' }] }],
      ['POST', '/api/v1/kiot/tra-hang', { quay: Q, sale_no: 'HD1', lines: [{ line_key: '1', qty: '1' }], reason: 'x' }],
      ['PUT', RULE, { sell_on_credit: true, reason: 'tự bật' }],
      ['PUT', '/api/v1/kiot/cai-dat/chinh-sach-ton', { value: 'allow_negative', reason: 'tự bật' }],
      ['PUT', '/api/v1/kiot/ca/bat-buoc', { require_shift: false, reason: 'tự tắt' }],
    ];
    for (const [m, p, body] of calls) expect((await req(m, p, K.tn, body)).statusCode, `${m} ${p}`).toBe(403);
  });
});
