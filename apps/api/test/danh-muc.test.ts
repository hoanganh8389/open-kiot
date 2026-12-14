// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-02 01:05 AM Johnny Chu - Chu Hoàng Anh] P2-2a — danh mục cục bộ qua @bizcity/catalog, HTTP thật dưới vai kiot_app:
//   quản lý tạo hàng (item_id ULID) + ĐVT quy đổi; lần ghi đầu ⇒ data_authority = local (S-2); thu ngân chỉ xem; hai cửa hàng tách biệt.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://kiot:kiot-dev@127.0.0.1:55530/kiot_test';
if (!/test/.test(new URL(url).pathname)) throw new Error(`Từ chối chạy test trên CSDL không phải test: ${url}`);
process.env.DATABASE_URL = url;
process.env.KIOT_APP_ROLE = 'kiot_app';
process.env.DB_SET_ROLE = 'kiot_app';
process.env.BIZCITY_INSTANCE = 'kiot-test';
process.env.JWT_SECRET ??= 'kiot-test-secret-khong-dung-o-ban-that';

// [2026-12-14 09:33 PM Johnny Chu - Chu Hoàng Anh] P1-10 — API lắp bằng runner của lõi (createKiotServer ⇒ createServer)
type Server = Awaited<ReturnType<typeof import('../src/server.js').createKiotServer>>;
let server: Server;
let app: Server['app'];
const RUN = Date.now().toString(36).toUpperCase();
const A = 9401, B = 9402;
const K = { qlA: 'kiotc_ql_a_00000000000000', tnA: 'kiotc_tn_a_00000000000000', qlB: 'kiotc_ql_b_00000000000000' };
let seq = 0;
const req = (method: 'GET' | 'POST', path: string, key: string, body?: unknown) =>
  app.inject({ method, url: path, headers: { 'x-api-key': key, ...(method === 'POST' ? { 'idempotency-key': `dm-${RUN}-${++seq}` } : {}) }, ...(body ? { payload: body } : {}) });

async function superSql(text: string, v: unknown[] = []) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return (await c.query(text, v)).rows; } finally { await c.end(); }
}

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  for (const id of [A, B]) await superSql('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, `dm-test-${id}`]);
  const { createKiotServer } = await import('../src/server.js');
  server = await createKiotServer();
  app = server.app;
  const { registerApiKeyResolver, rolePermissions } = await import('@bizcity/platform/core/auth');
  const who: Record<string, [number, string]> = { [K.qlA]: [A, 'kiot_quan_ly'], [K.tnA]: [A, 'kiot_thu_ngan'], [K.qlB]: [B, 'kiot_quan_ly'] };
  registerApiKeyResolver({ prefix: 'kiotc_', async resolve(_r, k) {
    const w = who[k];
    return w ? ({ tenantId: String(w[0]), actor: `user:${k}`, actorName: w[1], kind: 'user', role: w[1], permissions: rolePermissions(w[1]) } as never) : null;
  } });
});

afterAll(async () => {
  await server?.close(); // đóng HTTP rồi đóng luôn pool CSDL
});

describe('P2-2a danh mục cục bộ (@bizcity/catalog)', () => {
  let itemId: string;

  it('quản lý tạo mặt hàng: item_id là ULID bất biến (SPINE), ĐVT gốc Lon', async () => {
    const r = await req('POST', '/api/v1/catalog/item', K.qlA, { code: `SUA${RUN}`, name: 'Sữa bột 400g', uom: 'Lon' });
    expect([200, 201], JSON.stringify(r.json())).toContain(r.statusCode);
    const d = r.json().data;
    itemId = String(d.item_id ?? d.id);
    expect(itemId).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
  });

  it('thêm ĐVT quy đổi Lốc_6 = 6 Lon', async () => {
    const r = await req('POST', `/api/v1/catalog/item/${itemId}/units`, K.qlA, { item_id: itemId, unit: 'Lốc_6', ratio: 6 });
    expect([200, 201], JSON.stringify(r.json())).toContain(r.statusCode);
  });

  it('lần ghi đầu ⇒ đơn vị là chủ dữ liệu LOCAL của trục hàng (bất biến S-2)', async () => {
    const rows = await superSql('SELECT axis, owner_instance, state, epoch FROM data_authority WHERE tenant_id = $1 ORDER BY axis', [A]);
    const item = rows.find((r) => r.axis === 'item');
    expect(item, JSON.stringify(rows)).toMatchObject({ owner_instance: 'kiot-test', state: 'local', epoch: 1 });
  });

  it('thu ngân xem được danh mục (tìm hàng khi bán) nhưng không sửa', async () => {
    expect((await req('GET', '/api/v1/catalog/item', K.tnA)).statusCode).toBe(200);
    expect((await req('POST', '/api/v1/catalog/item', K.tnA, { code: `LEN${RUN}`, name: 'Lén', uom: 'Cái' })).statusCode).toBe(403);
  });

  it('cửa hàng B không thấy hàng của cửa hàng A', async () => {
    const r = await req('GET', '/api/v1/catalog/item', K.qlB);
    expect(r.statusCode).toBe(200);
    expect(JSON.stringify(r.json())).not.toContain(`SUA${RUN}`);
  });

  it('menu của quản lý có các màn danh mục (web tự hiện, không sửa web)', async () => {
    const menu = JSON.stringify((await req('GET', '/api/v1/meta/menu', K.qlA)).json());
    expect(menu).toContain('catalog.item');
  });
});
