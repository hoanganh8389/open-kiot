// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — bán qua HTTP thật trên PostgreSQL (vai kiot_app): G01 một dòng VAT 8%, G06 TM + QR + quà,
//   G08 gửi lại cùng khoá ⇒ một đơn, G09 hai thu ngân bán món cuối ⇒ một người được; một giao dịch ghi đủ đơn / dòng / thanh toán / kho / chứng từ / outbox.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://kiot:kiot-dev@127.0.0.1:55530/kiot_test';
if (!/test/.test(new URL(url).pathname)) throw new Error(`Từ chối chạy test trên CSDL không phải test: ${url}`);
process.env.DATABASE_URL = url;
process.env.KIOT_APP_ROLE = 'kiot_app';
process.env.DB_SET_ROLE = 'kiot_app';
process.env.BIZCITY_INSTANCE = 'kiot-test';
process.env.JWT_SECRET ??= 'kiot-test-secret-khong-dung-o-ban-that';

type Server = Awaited<ReturnType<typeof import('../src/server.js').createKiotServer>>;
let server: Server;
let app: Server['app'];
const RUN = Date.now().toString(36).toUpperCase();
const A = 9501, B = 9502;
const K = { qlA: 'kiotb_ql_a_00000000000000', tnA: 'kiotb_tn_a_00000000000000', tn2A: 'kiotb_t2_a_00000000000000', qlB: 'kiotb_ql_b_00000000000000' };
const QUAY = `Q${RUN}`.slice(0, 20), KHO = `K${RUN}`.slice(0, 20);
let seq = 0;
const post = (path: string, key: string, body: unknown, idem = `bh-${RUN}-${++seq}`) =>
  app.inject({ method: 'POST', url: path, headers: { 'x-api-key': key, 'idempotency-key': idem }, payload: body as object });

async function superSql(text: string, v: unknown[] = []) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return (await c.query(text, v)).rows; } finally { await c.end(); }
}
const balance = async (item: string) => (await superSql('SELECT qty_base::text AS q FROM kiot_stock_balance WHERE tenant_id = $1 AND item_id = $2 AND kho = $3', [A, item, KHO]))[0]?.q;

/** Tạo mặt hàng qua API danh mục rồi khai thuế + giá + tồn đầu kỳ (màn giá / nhập tồn là việc sau). */
async function newItem(code: string, tax: string, price: string, stock: string): Promise<string> {
  const r = await post('/api/v1/catalog/item', K.qlA, { code, name: `Hàng ${code}`, uom: 'Lon' });
  expect([200, 201], JSON.stringify(r.json())).toContain(r.statusCode);
  const id = String(r.json().data.item_id ?? r.json().data.id);
  await superSql('INSERT INTO kiot_hang_ban (tenant_id, item_id, tax_code, updated_by) VALUES ($1, $2, $3, $4)', [A, id, tax, 'test']);
  await superSql('INSERT INTO kiot_gia (tenant_id, item_id, unit, kho, gia, updated_by) VALUES ($1, $2, $3, $4, $5, $6)', [A, id, 'Lon', KHO, price, 'test']);
  await superSql('INSERT INTO kiot_stock_balance (tenant_id, item_id, kho, qty_base) VALUES ($1, $2, $3, $4)', [A, id, KHO, stock]);
  return id;
}

let SUA: string, QUA: string, CUOI: string;

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  for (const id of [A, B]) await superSql('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, `bh-test-${id}`]);
  const { createKiotServer } = await import('../src/server.js');
  server = await createKiotServer();
  app = server.app;
  const { registerApiKeyResolver, rolePermissions } = await import('@bizcity/platform/core/auth');
  const who: Record<string, [number, string]> = { [K.qlA]: [A, 'kiot_quan_ly'], [K.tnA]: [A, 'kiot_thu_ngan'], [K.tn2A]: [A, 'kiot_thu_ngan'], [K.qlB]: [B, 'kiot_quan_ly'] };
  registerApiKeyResolver({ prefix: 'kiotb_', async resolve(_r, k) {
    const w = who[k];
    return w ? ({ tenantId: String(w[0]), actor: `user:${k}`, actorName: w[1], kind: 'user', role: w[1], permissions: rolePermissions(w[1]) } as never) : null;
  } });
  await superSql(`INSERT INTO kiot_quay (tenant_id, code, name, kho, created_by) VALUES ($1, $2, 'Quầy bán test', $3, 'test')`, [A, QUAY, KHO]);
  SUA = await newItem(`SUA${RUN}`, 'R08', '430000', '10');
  QUA = await newItem(`QUA${RUN}`, 'R08', '15000', '5');
  CUOI = await newItem(`CUOI${RUN}`, 'R10', '50000', '1');
});

afterAll(async () => { await server?.close(); });

const ONE = (item = SUA) => ({ quay: QUAY, lines: [{ line_key: '1', item_id: item, qty: '1' }] });

describe('P3-1 báo giá (máy chủ tính tiền)', () => {
  it('G01 một dòng VAT 8%: 430.000 = 398.148 + 31.852, không ghi gì', async () => {
    const r = await post('/api/v1/kiot/ban-hang/bao-gia', K.tnA, ONE());
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json().data.totals).toEqual({ before_tax: '398148', tax: '31852', total: '430000' });
    expect(await balance(SUA)).toBe('10.0000');
  });

  it('thu ngân không được giảm giá tay', async () => {
    const r = await post('/api/v1/kiot/ban-hang/bao-gia', K.tnA, { quay: QUAY, lines: [{ line_key: '1', item_id: SUA, qty: '1', discount_gross: '1000' }] });
    expect(r.statusCode).toBe(403);
  });
});

describe('P3-1 xác nhận đơn (một giao dịch)', () => {
  let saleId: string;

  it('G01 ghi đủ: đơn, dòng, thanh toán, kho −1, đầu phiếu, phiên bản chứng từ, sự kiện outbox', async () => {
    const r = await post('/api/v1/kiot/ban-hang', K.tnA, { ...ONE(), payments: [{ method: 'TM', amount: '430000' }], expected_total: '430000' });
    expect(r.statusCode, r.body).toBe(201);
    const d = r.json().data;
    saleId = d.sale_id;
    expect(d).toMatchObject({ totals: { total: '430000' }, payment_status: 'paid', accounting_status: 'not_configured', version: 1 });
    expect(saleId).toMatch(/^kiot\.sale:[0-9A-HJKMNP-TV-Z]{26}$/);
    const [sale] = await superSql('SELECT id, sale_no, total::text, paid_total::text FROM kiot_sale WHERE tenant_id = $1 AND doc_ref = $2', [A, saleId]);
    expect(sale).toMatchObject({ sale_no: d.sale_no, total: '430000.00', paid_total: '430000.00' });
    expect((await superSql('SELECT count(*)::int AS n FROM kiot_sale_line WHERE sale_id = $1', [sale.id]))[0].n).toBe(1);
    expect((await superSql('SELECT count(*)::int AS n FROM kiot_sale_payment WHERE sale_id = $1', [sale.id]))[0].n).toBe(1);
    expect(await balance(SUA)).toBe('9.0000');
    expect((await superSql('SELECT qty_base::text AS q FROM kiot_stock_move WHERE tenant_id = $1 AND source_doc_ref = $2', [A, saleId]))[0].q).toBe('-1.0000');
    expect((await superSql('SELECT status_raw FROM business_documents WHERE tenant_id = $1 AND doc_ref = $2', [A, saleId]))[0]).toMatchObject({ status_raw: 'confirmed' });
    expect((await superSql('SELECT content_hash FROM document_versions WHERE tenant_id = $1 AND doc_ref = $2', [A, saleId])).length).toBe(1);
    expect((await superSql(`SELECT count(*)::int AS n FROM event_outbox WHERE tenant_id = $1 AND subject = $2 AND type = 'kiot.sale.confirmed'`, [A, saleId]))[0].n).toBe(1);
  });

  it('G06 TM 230.000 (đưa 250.000) + QR 200.000 + một dòng quà: thối 20.000, quà 0 đồng vẫn xuất kho', async () => {
    const r = await post('/api/v1/kiot/ban-hang', K.qlA, {
      quay: QUAY, lines: [{ line_key: '1', item_id: SUA, qty: '1' }, { line_key: 'qua', item_id: QUA, qty: '1', is_gift: true }],
      payments: [{ method: 'TM', amount: '230000', tendered: '250000' }, { method: 'QR', amount: '200000', reference: 'FT26282123456' }],
    });
    expect(r.statusCode, r.body).toBe(201);
    expect(r.json().data).toMatchObject({ totals: { before_tax: '398148', tax: '31852', total: '430000' }, paid_total: '430000', change: '20000' });
    expect(await balance(QUA)).toBe('4.0000');
  });

  it('G08 gửi lại cùng khoá (bấm đôi / mạng chập): cùng biên nhận, chỉ một đơn', async () => {
    const body = { ...ONE(), payments: [{ method: 'CK', amount: '430000' }] };
    const idem = `bh-${RUN}-g08`;
    const [a, b] = await Promise.all([post('/api/v1/kiot/ban-hang', K.tnA, body, idem), post('/api/v1/kiot/ban-hang', K.tnA, body, idem)]);
    const c = await post('/api/v1/kiot/ban-hang', K.tnA, body, idem);
    const ok = [a, b, c].filter((x) => x.statusCode === 201);
    expect(ok.length, [a, b, c].map((x) => x.statusCode).join(',')).toBeGreaterThanOrEqual(2);
    const ids = new Set(ok.map((x) => x.json().data.sale_id));
    expect(ids.size).toBe(1);
    expect((await superSql('SELECT count(*)::int AS n FROM kiot_sale WHERE tenant_id = $1 AND doc_ref = $2', [A, [...ids][0]]))[0].n).toBe(1);
  });

  it('G09 hai thu ngân cùng bán món cuối: một đơn thành, một đơn báo thiếu tồn; tồn không âm', async () => {
    const body = { ...ONE(CUOI), payments: [{ method: 'TM', amount: '50000' }] };
    const [a, b] = await Promise.all([post('/api/v1/kiot/ban-hang', K.tnA, body), post('/api/v1/kiot/ban-hang', K.tn2A, body)]);
    expect([a.statusCode, b.statusCode].sort()).toEqual([201, 409]);
    expect(JSON.stringify((a.statusCode === 409 ? a : b).json())).toContain('STOCK_INSUFFICIENT');
    expect(await balance(CUOI)).toBe('0.0000');
  });

  it('thanh toán lệch tổng, giá đổi so với màn hình: từ chối, không ghi', async () => {
    const before = await balance(SUA);
    const bad = await post('/api/v1/kiot/ban-hang', K.tnA, { ...ONE(), payments: [{ method: 'TM', amount: '400000' }] });
    expect(bad.statusCode).toBe(400);
    expect(JSON.stringify(bad.json())).toContain('PAYMENT_MISMATCH');
    const changed = await post('/api/v1/kiot/ban-hang', K.tnA, { ...ONE(), payments: [{ method: 'TM', amount: '430000' }], expected_total: '420000' });
    expect(changed.statusCode).toBe(409);
    expect(JSON.stringify(changed.json())).toContain('PRICE_CHANGED');
    expect(await balance(SUA)).toBe(before);
  });

  it('cửa hàng B không bán được hàng / quầy của cửa hàng A', async () => {
    const r = await post('/api/v1/kiot/ban-hang/bao-gia', K.qlB, ONE());
    expect(r.statusCode).toBe(404);
  });
});

// [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 — G09 ép chen thật: hai giao dịch riêng, A giữ khoá chưa commit trong lúc B trừ cùng món cuối.
//   Bỏ khoá dòng VÀ bỏ điều kiện trong UPDATE thì B trừ thành −1 ⇒ test đỏ (không dựa vào may rủi thứ tự của HTTP).
describe('P3-1 G09 tranh chấp tồn ở tầng CSDL', () => {
  it('A giữ khoá món cuối; B chờ rồi báo thiếu tồn; tồn dừng ở 0', async () => {
    const { Kysely, PostgresDialect } = await import('kysely');
    const { takeStock } = await import('../src/ban-hang/ghi.js');
    const mk = () => new Kysely<never>({ dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString: url, max: 1 }) }) });
    const [dbA, dbB] = [mk(), mk()];
    await superSql('UPDATE kiot_stock_balance SET qty_base = 1 WHERE tenant_id = $1 AND item_id = $2 AND kho = $3', [A, CUOI, KHO]);
    const need = new Map([[CUOI, '1']]);
    let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    try {
      const a = dbA.transaction().execute(async (trx) => { await takeStock(trx as never, String(A), KHO, need, 'block'); await gate; });
      await sleep(300);
      const b = dbB.transaction().execute((trx) => takeStock(trx as never, String(A), KHO, need, 'block')).then(() => 'ok', (e) => JSON.stringify(e.details ?? e.message));
      await sleep(300);
      release();
      await a;
      expect(await b).toContain('STOCK_INSUFFICIENT');
      expect(await balance(CUOI)).toBe('0.0000');
    } finally {
      await dbA.destroy();
      await dbB.destroy();
    }
  });
});
