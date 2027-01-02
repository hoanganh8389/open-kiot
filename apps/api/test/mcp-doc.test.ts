// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-02 07:10 PM Johnny Chu - Chu Hoàng Anh] MCP-1 — POST /mcp chỉ đọc, HTTP thật trên PostgreSQL: không khoá ⇒ 401; công cụ lọc theo quyền; không lệnh ghi nào của Kiot;
//   ca và tồn bằng đúng REST; cửa hàng khác không thấy; gọi lệnh bán / chốt ca qua trợ lý ⇒ NOT_FOUND và ca không đổi.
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
const A = 970000 + (Date.now() % 9000) * 2, B = A + 1;
const K = { qlA: 'kiotmcp_ql_a_00000000000', xemA: 'kiotmcp_xem_a_0000000000', qlB: 'kiotmcp_ql_b_00000000000' };
const KHO = `K${RUN}`.slice(0, 20), QUAY = `MC${RUN}`.slice(0, 20);
let seq = 0;
const req = (method: 'GET' | 'POST', path: string, key: string, body?: object) =>
  app.inject({ method, url: path, headers: { 'x-api-key': key, ...(method === 'GET' ? {} : { 'idempotency-key': `mcp-${RUN}-${++seq}` }) }, ...(body ? { payload: body } : {}) });
const rpc = async (key: string, method: string, params: object = {}) =>
  (await app.inject({ method: 'POST', url: '/mcp', headers: { 'x-api-key': key }, payload: { jsonrpc: '2.0', id: ++seq, method, params } })).json().result;
const call = async (key: string, name: string, args: object = {}) => (await rpc(key, 'tools/call', { name, arguments: args })).structuredContent;
const names = async (key: string) => ((await rpc(key, 'tools/list')).tools as { name: string; annotations: { readOnlyHint: boolean } }[]).filter((t) => t.name.startsWith('kiot.'));

beforeAll(async () => {
  await (await import('../src/migrate.js')).migrateInstance(() => {});
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    for (const id of [A, B]) {
      await c.query('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, `mcp-test-${id}`]);
    }
    await c.query(`INSERT INTO kiot_quay (tenant_id, code, name, kho, created_by) VALUES ($1, $2, 'Quầy', $3, 'test')`, [A, QUAY, KHO]);
  } finally { await c.end(); }
  server = await (await import('../src/server.js')).createKiotServer();
  app = server.app;
  const { registerApiKeyResolver, rolePermissions } = await import('@bizcity/platform/core/auth');
  const ql = rolePermissions('kiot_quan_ly');
  const who: Record<string, [number, ReadonlySet<string>]> = { [K.qlA]: [A, ql], [K.xemA]: [A, new Set(['kiot:ban-hang-xem'])], [K.qlB]: [B, ql] };
  registerApiKeyResolver({ prefix: 'kiotmcp_', async resolve(_r, k) {
    const w = who[k];
    return w ? ({ tenantId: String(w[0]), actor: `user:${k}`, actorName: 'test', kind: 'user', role: 'kiot_quan_ly', permissions: w[1] } as never) : null;
  } });
  const r = await req('POST', '/api/v1/kiot/ca/mo', K.qlA, { quay: QUAY, opening_cash: '500000' });
  expect(r.statusCode, r.body).toBe(201);
});

afterAll(async () => { await server?.close(); });

describe('MCP-1 trợ lý AI chỉ đọc', () => {
  it('không khoá ⇒ 401', async () => {
    expect((await app.inject({ method: 'POST', url: '/mcp', payload: { jsonrpc: '2.0', id: 1, method: 'tools/list' } })).statusCode).toBe(401);
  });

  it('quản lý thấy đủ công cụ của khóa học; mọi công cụ Kiot đều chỉ đọc', async () => {
    const t = await names(K.qlA);
    expect(t.map((x) => x.name)).toEqual(expect.arrayContaining(['kiot.sale.search_items', 'kiot.sale.list', 'kiot.sale.get', 'kiot.ca.current', 'kiot.ke_toan.get', 'kiot.ke_toan.hang_doi']));
    expect(t.filter((x) => !x.annotations.readOnlyHint)).toEqual([]);
  });

  it('người chỉ xem bán hàng không thấy và không gọi được hàng đợi kế toán', async () => {
    const t = (await names(K.xemA)).map((x) => x.name);
    expect(t).toContain('kiot.ca.current');
    expect(t).not.toContain('kiot.ke_toan.hang_doi');
    expect((await call(K.xemA, 'kiot.ke_toan.hang_doi')).code).toBe('NOT_FOUND');
  });

  it('ca đang mở bằng đúng REST, có thời điểm số liệu; cửa hàng khác không thấy', async () => {
    const r = await call(K.qlA, 'kiot.ca.current', { quay: QUAY });
    expect(r.success, JSON.stringify(r)).toBe(true);
    const { as_of, ...data } = r.data;
    expect(as_of).toMatch(/Z$/);
    expect(data).toEqual((await req('GET', `/api/v1/kiot/ca?quay=${QUAY}`, K.qlA)).json().data);
    expect((await call(K.qlB, 'kiot.ca.current', { quay: QUAY })).success).toBe(false);
  });

  it('mọi lệnh ghi của Kiot (bán, trả, mở / chốt ca…) gọi qua trợ lý ⇒ NOT_FOUND, ca vẫn mở và không có đơn', async () => {
    const { listActions } = await import('@bizcity/platform/core/actions');
    const writes = listActions().filter((a) => a.effect === 'write' && a.id.startsWith('kiot.')).map((a) => a.id.replace(/-/g, '_'));
    expect(writes).toEqual(expect.arrayContaining(['kiot.sale.confirm', 'kiot.return.create', 'kiot.ca.open']));
    for (const n of writes) expect((await call(K.qlA, n, { quay: QUAY })).code, n).toBe('NOT_FOUND');
    expect((await call(K.qlA, 'kiot.ca.current', { quay: QUAY })).data).toMatchObject({ status: 'open', order_count: 0 });
  });
});
