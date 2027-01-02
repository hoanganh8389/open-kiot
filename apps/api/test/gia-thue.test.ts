// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:22 PM Johnny Chu - Chu Hoàng Anh] P2-6 — màn thuế / giá qua HTTP thật trên PostgreSQL: quản lý khai, thu ngân chỉ xem, máy chủ kiểm mặt hàng + ĐVT,
//   một giá mỗi (mặt hàng, ĐVT, phạm vi); rồi bán được mà không ghi SQL tay: thứ tự giá DM14 (chi nhánh trước công ty, hàng chính chỉ công ty).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { testDbUrl } from '../../../tests/csdl-test.js';

const url = testDbUrl();
process.env.DATABASE_URL = url;
process.env.KIOT_APP_ROLE = 'kiot_app';
process.env.DB_SET_ROLE = 'kiot_app';
process.env.BIZCITY_INSTANCE = 'kiot-test';
process.env.JWT_SECRET ??= 'kiot-test-secret-khong-dung-o-ban-that';

type Server = Awaited<ReturnType<typeof import('../src/server.js').createKiotServer>>;
let server: Server;
let app: Server['app'];
const RUN = Date.now().toString(36).toUpperCase();
const A = 9701, B = 9702;
const K = { qlA: 'kiotg_ql_a_00000000000000', tnA: 'kiotg_tn_a_00000000000000', qlB: 'kiotg_ql_b_00000000000000' };
const KHO = `G${RUN}`.slice(0, 20), QUAY = `Q${RUN}`.slice(0, 20);
let seq = 0;
const req = (method: 'GET' | 'POST' | 'PATCH', path: string, key: string, body?: unknown) =>
  app.inject({ method, url: path, headers: { 'x-api-key': key, ...(method === 'GET' ? {} : { 'idempotency-key': `gt-${RUN}-${++seq}` }) }, ...(body ? { payload: body as object } : {}) });

let SUA: string;
let giaLon: string;
let hangBan: string;

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  for (const id of [A, B]) await c.query('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, `gt-test-${id}`]);
  await c.end();
  const { createKiotServer } = await import('../src/server.js');
  server = await createKiotServer();
  app = server.app;
  const { registerApiKeyResolver, rolePermissions } = await import('@bizcity/platform/core/auth');
  const who: Record<string, [number, string]> = { [K.qlA]: [A, 'kiot_quan_ly'], [K.tnA]: [A, 'kiot_thu_ngan'], [K.qlB]: [B, 'kiot_quan_ly'] };
  registerApiKeyResolver({ prefix: 'kiotg_', async resolve(_r, k) {
    const w = who[k];
    return w ? ({ tenantId: String(w[0]), actor: `user:${k}`, actorName: w[1], kind: 'user', role: w[1], permissions: rolePermissions(w[1]) } as never) : null;
  } });
  const r = await req('POST', '/api/v1/catalog/item', K.qlA, { code: `SUA${RUN}`, name: 'Sữa bột 400g', uom: 'Lon' });
  SUA = String(r.json().data.item_id ?? r.json().data.id);
  await req('POST', `/api/v1/catalog/item/${SUA}/units`, K.qlA, { item_id: SUA, unit: 'Lốc_6', ratio: 6 });
});

afterAll(async () => { await server?.close(); });

describe('P2-6 màn thuế suất mặt hàng', () => {
  it('quản lý khai R08; khai lần hai cho cùng mặt hàng bị chặn', async () => {
    const r = await req('POST', '/api/v1/kiot/hang-ban', K.qlA, { item_id: SUA, tax_code: 'R08' });
    expect(r.statusCode, r.body).toBe(200);
    hangBan = String(r.json().data.id);
    const again = await req('POST', '/api/v1/kiot/hang-ban', K.qlA, { item_id: SUA, tax_code: 'R10' });
    expect([400, 409], again.body).toContain(again.statusCode);
  });

  it('mặt hàng lạ / mã thuế lạ bị từ chối; cửa hàng khác không gắn được mặt hàng của A', async () => {
    expect((await req('POST', '/api/v1/kiot/hang-ban', K.qlA, { item_id: '01JDZ5K8Q2V3X4Y5Z6A7B8C9D0', tax_code: 'R08' })).statusCode).toBe(400);
    expect((await req('POST', '/api/v1/kiot/hang-ban', K.qlA, { item_id: SUA, tax_code: 'R07' })).statusCode).toBe(400);
    expect((await req('POST', '/api/v1/kiot/hang-ban', K.qlB, { item_id: SUA, tax_code: 'R08' })).statusCode).toBe(400);
  });
});

describe('P2-6 màn giá bán', () => {
  it('giá công ty cho Lon, giá chi nhánh cho Lốc_6; ĐVT không thuộc mặt hàng bị từ chối', async () => {
    const lon = await req('POST', '/api/v1/kiot/gia', K.qlA, { item_id: SUA, unit: 'Lon', kho: '', gia: '430000' });
    expect(lon.statusCode, lon.body).toBe(200);
    giaLon = String(lon.json().data.id);
    expect((await req('POST', '/api/v1/kiot/gia', K.qlA, { item_id: SUA, unit: 'Lốc_6', kho: KHO, gia: '2500000' })).statusCode).toBe(200);
    const thung = await req('POST', '/api/v1/kiot/gia', K.qlA, { item_id: SUA, unit: 'Thùng', kho: '', gia: '1' });
    expect(thung.statusCode).toBe(400);
    expect(thung.body).toContain('Thùng');
  });

  it('một giá cho mỗi (mặt hàng, ĐVT, phạm vi)', async () => {
    const dup = await req('POST', '/api/v1/kiot/gia', K.qlA, { item_id: SUA, unit: 'Lon', kho: '', gia: '1' });
    expect([400, 409], dup.body).toContain(dup.statusCode);
  });

  // [2027-01-02 05:34 PM Johnny Chu - Chu Hoàng Anh] TEN-HANG-GIA — mã 26 ký tự không đọc được: danh sách giá và thuế kèm tên mặt hàng, ô mặt hàng là ô chọn
  it('danh sách giá, thuế kèm tên mặt hàng; form chọn mặt hàng từ danh mục', async () => {
    for (const path of ['gia', 'hang-ban']) {
      const rows = (await req('GET', `/api/v1/kiot/${path}?q=${SUA}`, K.tnA)).json().data.data as { item_id: string; item_id__display?: string }[];
      expect(rows.length, path).toBeGreaterThan(0);
      expect(rows.map((x) => [x.item_id, x.item_id__display]), path).toEqual(rows.map(() => [SUA, 'Sữa bột 400g']));
    }
    const m = (await req('GET', '/api/v1/meta/screens?key=kiot.gia', K.qlA)).json().data.screens[0] as { form: { fields: { name: string; kind: string; ref?: { entity: string } }[] } };
    expect(m.form.fields.find((f) => f.name === 'item_id')).toMatchObject({ kind: 'ref', readOnly: false, ref: { entity: 'catalog.item', display: 'name' } });
  });

  it('thu ngân xem được, không sửa được', async () => {
    expect((await req('GET', '/api/v1/kiot/gia', K.tnA)).statusCode).toBe(200);
    expect((await req('POST', '/api/v1/kiot/gia', K.tnA, { item_id: SUA, unit: 'Lon', kho: KHO, gia: '1' })).statusCode).toBe(403);
  });

  it('sửa sang ĐVT không thuộc mặt hàng ⇒ 400; sửa trùng khoá (mặt hàng, ĐVT, phạm vi) ⇒ 4xx, không 500', async () => {
    const bad = await req('PATCH', `/api/v1/kiot/gia/${giaLon}`, K.qlA, { unit: 'Thùng' });
    expect(bad.statusCode, bad.body).toBe(400);
    const dup = await req('PATCH', `/api/v1/kiot/gia/${giaLon}`, K.qlA, { unit: 'Lốc_6', kho: KHO });
    expect([400, 409], dup.body).toContain(dup.statusCode);
  });
});

describe('P2-6 bán bằng giá / thuế khai trên màn (không SQL tay)', () => {
  it('báo giá theo DM14: hàng thường quy đổi giá chi nhánh; bật hàng chính ⇒ chỉ giá công ty; sửa giá ⇒ báo giá đổi theo', async () => {
    const c = new pg.Client({ connectionString: url });
    await c.connect();
    await c.query(`INSERT INTO kiot_quay (tenant_id, code, name, kho, created_by) VALUES ($1, $2, 'Quầy', $3, 'test')`, [A, QUAY, KHO]);
    await c.end();
    expect((await req('POST', '/api/v1/kiot/ton-kho/kiem-ke', K.qlA, { kho: KHO, lines: [{ item_id: SUA, counted: '20' }] })).statusCode).toBe(201);
    const q = await req('POST', '/api/v1/kiot/ban-hang/bao-gia', K.tnA, { quay: QUAY, lines: [
      { line_key: '1', item_id: SUA, qty: '1' }, { line_key: '2', item_id: SUA, unit: 'Lốc_6', qty: '1' }] });
    expect(q.statusCode, q.body).toBe(200);
    expect(q.json().data.lines.map((l: { unit_price_gross: string }) => l.unit_price_gross)).toEqual(['416666.67', '2500000']);
    expect((await req('PATCH', `/api/v1/kiot/hang-ban/${hangBan}`, K.qlA, { la_hang_chinh: true })).statusCode).toBe(200);
    const qc = await req('POST', '/api/v1/kiot/ban-hang/bao-gia', K.tnA, { quay: QUAY, lines: [{ line_key: '1', item_id: SUA, qty: '1' }] });
    expect(qc.json().data.totals.total).toBe('430000');
    expect((await req('PATCH', `/api/v1/kiot/gia/${giaLon}`, K.qlA, { gia: '440000' })).statusCode).toBe(200);
    const q2 = await req('POST', '/api/v1/kiot/ban-hang/bao-gia', K.tnA, { quay: QUAY, lines: [{ line_key: '1', item_id: SUA, qty: '1' }] });
    expect(q2.json().data.totals.total).toBe('440000');
    const sale = await req('POST', '/api/v1/kiot/ban-hang', K.tnA, { quay: QUAY, lines: [{ line_key: '1', item_id: SUA, qty: '1' }],
      payments: [{ method: 'TM', amount: '440000' }], expected_total: '440000' });
    expect(sale.statusCode, sale.body).toBe(201);
  });

  it('menu của quản lý có hai màn mới', async () => {
    const menu = JSON.stringify((await req('GET', '/api/v1/meta/menu', K.qlA)).json());
    expect(menu).toContain('kiot.gia');
    expect(menu).toContain('kiot.hang-ban');
  });
});
