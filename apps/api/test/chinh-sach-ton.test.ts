// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:33 PM Johnny Chu - Chu Hoàng Anh] P3-1b — chính sách tồn theo cửa hàng qua cài đặt của lõi (bizcity.kiot.stock_policy), HTTP thật trên PostgreSQL:
//   mặc định block chặn bán quá tồn; quản lý đổi sang allow_negative ⇒ bán âm được, số dư âm = tổng chuyển động; thu ngân không đổi được; cửa hàng khác vẫn block.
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
const A = 9801, B = 9802;
const K = { qlA: 'kiotc_ql_a_00000000000000', tnA: 'kiotc_tn_a_00000000000000', qlB: 'kiotc_ql_b_00000000000000' };
const KHO = `C${RUN}`.slice(0, 20), QUAY = `Q${RUN}`.slice(0, 20);
const KEY = 'bizcity.kiot.stock_policy';
let seq = 0;
const req = (method: 'GET' | 'POST' | 'PUT', path: string, key: string, body?: unknown) =>
  app.inject({ method, url: path, headers: { 'x-api-key': key, ...(method === 'GET' ? {} : { 'idempotency-key': `cs-${RUN}-${++seq}` }) }, ...(body ? { payload: body as object } : {}) });
const sell = (qty: string) => req('POST', '/api/v1/kiot/ban-hang', K.tnA, { quay: QUAY, lines: [{ line_key: '1', item_id: ITEM, qty }],
  payments: [{ method: 'TM', amount: String(10000 * Number(qty)) }] });

let ITEM: string;

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  for (const id of [A, B]) await c.query('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, `cs-test-${id}`]);
  await c.query(`INSERT INTO kiot_quay (tenant_id, code, name, kho, created_by) VALUES ($1, $2, 'Quầy', $3, 'test')`, [A, QUAY, KHO]);
  await c.end();
  const { createKiotServer } = await import('../src/server.js');
  server = await createKiotServer();
  app = server.app;
  const { registerApiKeyResolver, rolePermissions } = await import('@bizcity/platform/core/auth');
  const who: Record<string, [number, string]> = { [K.qlA]: [A, 'kiot_quan_ly'], [K.tnA]: [A, 'kiot_thu_ngan'], [K.qlB]: [B, 'kiot_quan_ly'] };
  registerApiKeyResolver({ prefix: 'kiotc_', async resolve(_r, k) {
    const w = who[k];
    return w ? ({ tenantId: String(w[0]), actor: `user:${k}`, actorName: w[1], kind: 'user', role: w[1], permissions: rolePermissions(w[1]) } as never) : null;
  } });
  const r = await req('POST', '/api/v1/catalog/item', K.qlA, { code: `BANH${RUN}`, name: 'Bánh quy', uom: 'Gói' });
  ITEM = String(r.json().data.item_id ?? r.json().data.id);
  expect((await req('POST', '/api/v1/kiot/hang-ban', K.qlA, { item_id: ITEM, tax_code: 'R08' })).statusCode).toBe(200);
  expect((await req('POST', '/api/v1/kiot/gia', K.qlA, { item_id: ITEM, unit: 'Gói', kho: '', gia: '10000' })).statusCode).toBe(200);
  expect((await req('POST', '/api/v1/kiot/ton-kho/kiem-ke', K.qlA, { kho: KHO, lines: [{ item_id: ITEM, counted: '1' }] })).statusCode).toBe(201);
});

afterAll(async () => { await server?.close(); });

describe('P3-1b chính sách tồn theo cửa hàng', () => {
  it('mặc định block: tồn 1, bán 2 ⇒ STOCK_INSUFFICIENT', async () => {
    expect((await req('GET', `/api/v1/kiot/cai-dat/chinh-sach-ton`, K.qlA)).json().data.value).toBe('block');
    const r = await sell('2');
    expect(r.statusCode, r.body).toBe(409);
    expect(r.body).toContain('STOCK_INSUFFICIENT');
  });

  it('thu ngân không đổi được; giá trị lạ bị từ chối', async () => {
    expect((await req('PUT', `/api/v1/kiot/cai-dat/chinh-sach-ton`, K.tnA, { value: 'allow_negative', reason: 'thử' })).statusCode).toBe(403);
    expect((await req('PUT', `/api/v1/kiot/cai-dat/chinh-sach-ton`, K.qlA, { value: 'tuy_y', reason: 'thử' })).statusCode).toBe(400);
  });

  it('quản lý đổi sang allow_negative ⇒ bán 2 được, số dư -1 = tổng chuyển động; cửa hàng B vẫn block', async () => {
    const set = await req('PUT', `/api/v1/kiot/cai-dat/chinh-sach-ton`, K.qlA, { value: 'allow_negative', reason: 'cho bán trước, nhập sau' });
    expect(set.statusCode, set.body).toBe(200);
    const r = await sell('2');
    expect(r.statusCode, r.body).toBe(201);
    const c = new pg.Client({ connectionString: url });
    await c.connect();
    const bal = await c.query(`SELECT qty_base::text AS q FROM kiot_stock_balance WHERE tenant_id = $1 AND item_id = $2 AND kho = $3`, [A, ITEM, KHO]);
    const mov = await c.query(`SELECT COALESCE(SUM(qty_base), 0)::text AS q FROM kiot_stock_move WHERE tenant_id = $1 AND item_id = $2 AND kho = $3`, [A, ITEM, KHO]);
    await c.end();
    expect(Number(bal.rows[0].q)).toBe(-1);
    expect(Number(mov.rows[0].q)).toBe(-1);
    expect((await req('GET', `/api/v1/kiot/cai-dat/chinh-sach-ton`, K.qlB)).json().data.value).toBe('block');
  });

  it('đổi lại block ⇒ bán tiếp khi tồn âm bị chặn', async () => {
    expect((await req('PUT', `/api/v1/kiot/cai-dat/chinh-sach-ton`, K.qlA, { value: 'block', reason: 'đã nhập hàng' })).statusCode).toBe(200);
    expect((await sell('1')).statusCode).toBe(409);
  });
});
