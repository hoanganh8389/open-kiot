// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:13 PM Johnny Chu - Chu Hoàng Anh] P3-1c — nhập tồn đầu kỳ / kiểm kê qua HTTP thật trên PostgreSQL: lần đầu ⇒ opening, sau ⇒ adjust,
//   số dư luôn = tổng chuyển động (dựng lại được), gửi lại cùng khoá không ghi thêm, chỉ quản lý được nhập; nhập xong thì bán được.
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
const A = 9601, B = 9602;
const K = { qlA: 'kiotk_ql_a_00000000000000', tnA: 'kiotk_tn_a_00000000000000', qlB: 'kiotk_ql_b_00000000000000' };
const KHO = `T${RUN}`.slice(0, 20), QUAY = `Q${RUN}`.slice(0, 20);
let seq = 0;
const post = (path: string, key: string, body: unknown, idem = `tk-${RUN}-${++seq}`) =>
  app.inject({ method: 'POST', url: path, headers: { 'x-api-key': key, 'idempotency-key': idem }, payload: body as object });
const count = (key: string, lines: { item_id: string; counted: string }[], idem?: string) => post('/api/v1/kiot/ton-kho/kiem-ke', key, { kho: KHO, lines }, idem);

async function superSql(text: string, v: unknown[] = []) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return (await c.query(text, v)).rows; } finally { await c.end(); }
}
/** Số dư và tổng chuyển động của một mặt hàng ở kho test (hai số phải bằng nhau). */
async function ledger(item: string) {
  const [r] = await superSql(`SELECT (SELECT qty_base::text FROM kiot_stock_balance WHERE tenant_id = $1 AND item_id = $2 AND kho = $3) AS balance,
    (SELECT COALESCE(sum(qty_base), 0)::numeric(18,4)::text FROM kiot_stock_move WHERE tenant_id = $1 AND item_id = $2 AND kho = $3) AS moves,
    (SELECT count(*)::int FROM kiot_stock_move WHERE tenant_id = $1 AND item_id = $2 AND kho = $3) AS n`, [A, item, KHO]);
  return r as { balance: string; moves: string; n: number };
}

let SUA: string;

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  for (const id of [A, B]) await superSql('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, `tk-test-${id}`]);
  const { createKiotServer } = await import('../src/server.js');
  server = await createKiotServer();
  app = server.app;
  const { registerApiKeyResolver, rolePermissions } = await import('@bizcity/platform/core/auth');
  const who: Record<string, [number, string]> = { [K.qlA]: [A, 'kiot_quan_ly'], [K.tnA]: [A, 'kiot_thu_ngan'], [K.qlB]: [B, 'kiot_quan_ly'] };
  registerApiKeyResolver({ prefix: 'kiotk_', async resolve(_r, k) {
    const w = who[k];
    return w ? ({ tenantId: String(w[0]), actor: `user:${k}`, actorName: w[1], kind: 'user', role: w[1], permissions: rolePermissions(w[1]) } as never) : null;
  } });
  const r = await post('/api/v1/catalog/item', K.qlA, { code: `SUA${RUN}`, name: 'Sữa bột 400g', uom: 'Lon' });
  SUA = String(r.json().data.item_id ?? r.json().data.id);
});

afterAll(async () => { await server?.close(); });

describe('P3-1c nhập tồn đầu kỳ / kiểm kê', () => {
  it('lần đầu ở kho ⇒ opening +10; số dư = tổng chuyển động', async () => {
    const r = await count(K.qlA, [{ item_id: SUA, counted: '10' }]);
    expect(r.statusCode, r.body).toBe(201);
    expect(r.json().data.lines[0]).toMatchObject({ before: '0', counted: '10', delta: '10', reason: 'opening' });
    expect(await ledger(SUA)).toEqual({ balance: '10.0000', moves: '10.0000', n: 1 });
  });

  it('đếm lại được 7 ⇒ adjust −3; đếm lại đúng 7 ⇒ không ghi chuyển động', async () => {
    expect((await count(K.qlA, [{ item_id: SUA, counted: '7' }])).json().data.lines[0]).toMatchObject({ delta: '-3', reason: 'adjust' });
    expect((await count(K.qlA, [{ item_id: SUA, counted: '7' }])).json().data.lines[0]).toMatchObject({ delta: '0', reason: 'none' });
    expect(await ledger(SUA)).toEqual({ balance: '7.0000', moves: '7.0000', n: 2 });
  });

  it('gửi lại cùng khoá: cùng phiếu, không ghi thêm', async () => {
    const idem = `tk-${RUN}-lap`;
    const a = await count(K.qlA, [{ item_id: SUA, counted: '9' }], idem);
    const b = await count(K.qlA, [{ item_id: SUA, counted: '9' }], idem);
    expect(b.json().data.count_id).toBe(a.json().data.count_id);
    expect(await ledger(SUA)).toEqual({ balance: '9.0000', moves: '9.0000', n: 3 });
  });

  it('thu ngân không nhập được tồn; mặt hàng lạ / trùng dòng / cửa hàng khác bị từ chối', async () => {
    expect((await count(K.tnA, [{ item_id: SUA, counted: '100' }])).statusCode).toBe(403);
    const lạ = await count(K.qlA, [{ item_id: '01JDZ5K8Q2V3X4Y5Z6A7B8C9D0', counted: '1' }]);
    expect(lạ.statusCode).toBe(400);
    expect(lạ.body).toContain('ITEM_UNKNOWN');
    expect((await count(K.qlA, [{ item_id: SUA, counted: '1' }, { item_id: SUA, counted: '2' }])).body).toContain('ITEM_DUPLICATE');
    expect((await count(K.qlB, [{ item_id: SUA, counted: '1' }])).body).toContain('ITEM_UNKNOWN');
    expect(await ledger(SUA)).toEqual({ balance: '9.0000', moves: '9.0000', n: 3 });
  });

  it('nhập tồn xong thì thu ngân bán được; số dư vẫn = tổng chuyển động', async () => {
    await superSql(`INSERT INTO kiot_quay (tenant_id, code, name, kho, created_by) VALUES ($1, $2, 'Quầy', $3, 'test')`, [A, QUAY, KHO]);
    await superSql('INSERT INTO kiot_hang_ban (tenant_id, item_id, tax_code, updated_by) VALUES ($1, $2, $3, $4)', [A, SUA, 'R08', 'test']);
    await superSql(`INSERT INTO kiot_gia (tenant_id, item_id, unit, kho, gia, updated_by) VALUES ($1, $2, 'Lon', '', 430000, 'test')`, [A, SUA]);
    const r = await post('/api/v1/kiot/ban-hang', K.tnA, { quay: QUAY, lines: [{ line_key: '1', item_id: SUA, qty: '2' }], payments: [{ method: 'TM', amount: '860000' }] });
    expect(r.statusCode, r.body).toBe(201);
    expect(await ledger(SUA)).toEqual({ balance: '7.0000', moves: '7.0000', n: 4 });
  });
});
