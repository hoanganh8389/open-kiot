// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-26 11:45 PM Johnny Chu - Chu Hoàng Anh] SR-K3 — quầy gắn chi nhánh + người đứng quầy, HTTP thật trên PostgreSQL (vai kiot_app, RLS bật):
//   người có phạm vi chi nhánh CN1 không bán ở quầy của CN2 (BRANCH_OUT_OF_SCOPE do lõi so qua branchOf);
//   quầy đã gán người ⇒ người khác bị 403 QUAY_NOT_ASSIGNED; thu ngân không tự gán; tenant khác không thấy danh sách gán.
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
const A = 980000 + (Date.now() % 9000) * 2, B = A + 1;
const K = { adA: 'kiotp_ad_a_000000000000', tn1: 'kiotp_tn_1_000000000000', tn2: 'kiotp_tn_2_000000000000', tn3: 'kiotp_tn_3_000000000000', adB: 'kiotp_ad_b_000000000000' };
const KHO = `K${RUN}`.slice(0, 20), Q1 = `Q1${RUN}`.slice(0, 20), Q2 = `Q2${RUN}`.slice(0, 20);
let seq = 0;
let ITEM: string;
const req = (method: 'GET' | 'POST', path: string, key: string, body?: unknown) =>
  app.inject({ method, url: path, headers: { 'x-api-key': key, ...(method === 'GET' ? {} : { 'idempotency-key': `qp-${RUN}-${++seq}` }) }, ...(body ? { payload: body as object } : {}) });
const quote = (key: string, quay: string) => req('POST', '/api/v1/kiot/ban-hang/bao-gia', key, { quay, lines: [{ line_key: '1', item_id: ITEM, qty: '1' }] });
const sell = (key: string, quay: string) => req('POST', '/api/v1/kiot/ban-hang', key, { quay, lines: [{ line_key: '1', item_id: ITEM, qty: '1' }],
  payments: [{ method: 'TM', amount: '10000' }] });
const code = (r: { body: string }) => r.body;

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  for (const id of [A, B]) await c.query('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, `qp-test-${id}`]);
  await c.end();
  const { createKiotServer } = await import('../src/server.js');
  server = await createKiotServer();
  app = server.app;
  const { registerApiKeyResolver, rolePermissions } = await import('@bizcity/platform/core/auth');
  const ql = rolePermissions('kiot_quan_ly'), tn = rolePermissions('kiot_thu_ngan');
  const ad = new Set([...ql, 'kiot:cau-hinh-sua']);
  // branchScope do lớp phân quyền đặt (ở bản thật: lõi điền từ gán vai — C-SR-4); test đặt thẳng trong khoá
  const who: Record<string, [number, string, ReturnType<typeof rolePermissions>, readonly string[] | null]> = {
    [K.adA]: [A, 'kiot_quan_ly', ad, null], [K.adB]: [B, 'kiot_quan_ly', ad, null],
    [K.tn1]: [A, 'kiot_thu_ngan', tn, ['CN1']], [K.tn2]: [A, 'kiot_thu_ngan', tn, ['CN2']], [K.tn3]: [A, 'kiot_thu_ngan', tn, null],
  };
  registerApiKeyResolver({ prefix: 'kiotp_', async resolve(_r, k) {
    const w = who[k];
    return w ? ({ tenantId: String(w[0]), actor: `user:${k}`, actorName: w[1], kind: 'user', role: w[1], permissions: w[2], branchScope: w[3] } as never) : null;
  } });
  const r = await req('POST', '/api/v1/catalog/item', K.adA, { code: `NUOC${RUN}`, name: 'Nước suối', uom: 'Chai' });
  if (r.statusCode >= 300) throw new Error(`tạo mặt hàng ${r.statusCode}: ${r.body}`);
  ITEM = String(r.json().data.item_id ?? r.json().data.id);
  expect((await req('POST', '/api/v1/kiot/hang-ban', K.adA, { item_id: ITEM, tax_code: 'R08' })).statusCode).toBe(200);
  expect((await req('POST', '/api/v1/kiot/gia', K.adA, { item_id: ITEM, unit: 'Chai', kho: '', gia: '10000' })).statusCode).toBe(200);
  expect((await req('POST', '/api/v1/kiot/ton-kho/kiem-ke', K.adA, { kho: KHO, lines: [{ item_id: ITEM, counted: '50' }] })).statusCode).toBe(201);
});

afterAll(async () => { await server?.close(); });

describe('SR-K3 quầy theo chi nhánh và người đứng quầy', () => {
  it('quản trị tạo quầy có chi nhánh (mã viết hoa)', async () => {
    for (const [q, cn] of [[Q1, 'cn1'], [Q2, 'cn2']] as const) {
      const r = await req('POST', '/api/v1/kiot/quay', K.adA, { code: q, name: q, kho: KHO, chi_nhanh: cn });
      expect([200, 201], r.body).toContain(r.statusCode);
      expect(r.json().data.chi_nhanh).toBe(cn.toUpperCase());
    }
  });

  it('phạm vi CN1 bán ở quầy CN1, bị chặn ở quầy CN2 (báo giá và xác nhận)', async () => {
    expect((await quote(K.tn1, Q1)).statusCode).toBe(200);
    const q = await quote(K.tn1, Q2);
    expect(q.statusCode).toBe(403);
    expect(code(q)).toContain('BRANCH_OUT_OF_SCOPE');
    const s = await sell(K.tn1, Q2);
    expect(s.statusCode).toBe(403);
    expect(code(s)).toContain('BRANCH_OUT_OF_SCOPE');
    expect((await sell(K.tn2, Q2)).statusCode).toBe(201);
  });

  it('không có phạm vi chi nhánh (null) thì bán được mọi quầy', async () => {
    expect((await quote(K.tn3, Q1)).statusCode).toBe(200);
    expect((await quote(K.tn3, Q2)).statusCode).toBe(200);
  });

  it('thu ngân không tự gán người đứng quầy (403)', async () => {
    expect((await req('POST', '/api/v1/kiot/quay-nguoi', K.tn1, { quay: Q1, nguoi: `user:${K.tn1}` })).statusCode).toBe(403);
  });

  it('quầy đã gán người ⇒ chỉ người đó bán; người khác 403 QUAY_NOT_ASSIGNED', async () => {
    const g = await req('POST', '/api/v1/kiot/quay-nguoi', K.adA, { quay: Q1, nguoi: `user:${K.tn3}` });
    expect([200, 201], g.body).toContain(g.statusCode);
    expect((await quote(K.tn3, Q1)).statusCode).toBe(200);
    const r = await quote(K.tn1, Q1);
    expect(r.statusCode).toBe(403);
    expect(code(r)).toContain('QUAY_NOT_ASSIGNED');
    expect((await quote(K.tn3, Q2)).statusCode).toBe(200); // Q2 chưa gán ai ⇒ không đổi
  });

  it('tenant khác không thấy danh sách gán', async () => {
    const r = await req('GET', '/api/v1/kiot/quay-nguoi', K.adB);
    expect(r.statusCode).toBe(200);
    expect(JSON.stringify(r.json().data)).not.toContain(Q1);
  });
});
