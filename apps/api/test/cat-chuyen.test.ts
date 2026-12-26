// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — một người ghi theo cửa hàng, HTTP thật trên PostgreSQL:
//   native bán được; legacy / frozen / rollback chặn bán (CUTOVER_NO_SELL); shadow bán nhưng sự kiện outbox mang ledger = hold;
//   vào kiot phải khai đủ điều kiện; chuyển sai bảng / trạng thái cũ bị từ chối; quản lý cửa hàng và thu ngân không đổi được; cửa hàng khác không bị ảnh hưởng.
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
// mã tenant mới mỗi lượt: trạng thái cắt chuyển là cài đặt chỉ thêm phiên bản, không xoá được giữa các lượt
const A = 990000 + (Date.now() % 9000) * 2, B = A + 1;
const K = { adA: 'kiotk_ad_a_00000000000000', qlA: 'kiotk_ql_a_00000000000000', tnA: 'kiotk_tn_a_00000000000000', tnB: 'kiotk_tn_b_00000000000000', adB: 'kiotk_ad_b_00000000000000' };
const KHO = `K${RUN}`.slice(0, 20), QUAY = `Q${RUN}`.slice(0, 20), QUAY2 = `Q2${RUN}`.slice(0, 20);
const PATH = '/api/v1/kiot/cai-dat/cat-chuyen';
let seq = 0;
let ITEM: string, ITEM_B: string;
const req = (method: 'GET' | 'POST' | 'PUT', path: string, key: string, body?: unknown) =>
  app.inject({ method, url: path, headers: { 'x-api-key': key, ...(method === 'GET' ? {} : { 'idempotency-key': `cc-${RUN}-${++seq}` }) }, ...(body ? { payload: body as object } : {}) });
const sell = (key: string, item: string, quay = QUAY) => req('POST', '/api/v1/kiot/ban-hang', key, { quay, lines: [{ line_key: '1', item_id: item, qty: '1' }],
  payments: [{ method: 'TM', amount: '10000' }] });
const move = (from: string, to: string, facts?: object) => req('PUT', PATH, K.adA, { from, to, reason: 'thử SR-K4', ...(facts ? { facts } : {}) });
const FACTS = { pos_shifts_closed: true, pos_pending_posting: 0, reconciliation_run_id: 'run-sr-k4-test' };

async function seedShop(key: string): Promise<string> {
  const r = await req('POST', '/api/v1/catalog/item', key, { code: `NUOC${RUN}`, name: 'Nước suối', uom: 'Chai' });
  if (r.statusCode >= 300) throw new Error(`tạo mặt hàng ${r.statusCode}: ${r.body}`);
  const id = String(r.json().data.item_id ?? r.json().data.id);
  expect((await req('POST', '/api/v1/kiot/hang-ban', key, { item_id: id, tax_code: 'R08' })).statusCode).toBe(200);
  expect((await req('POST', '/api/v1/kiot/gia', key, { item_id: id, unit: 'Chai', kho: '', gia: '10000' })).statusCode).toBe(200);
  expect((await req('POST', '/api/v1/kiot/ton-kho/kiem-ke', key, { kho: KHO, lines: [{ item_id: id, counted: '50' }] })).statusCode).toBe(201);
  return id;
}

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  for (const id of [A, B]) {
    await c.query('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, `cc-test-${id}`]);
    await c.query(`INSERT INTO kiot_quay (tenant_id, code, name, kho, created_by) VALUES ($1, $2, 'Quầy', $3, 'test')`, [id, QUAY, KHO]);
    await c.query(`INSERT INTO kiot_quay (tenant_id, code, name, kho, created_by) VALUES ($1, $2, 'Quầy 2', $3, 'test')`, [id, QUAY2, KHO]);
  }
  await c.end();
  const { createKiotServer } = await import('../src/server.js');
  server = await createKiotServer();
  app = server.app;
  const { registerApiKeyResolver, rolePermissions } = await import('@bizcity/platform/core/auth');
  const ql = rolePermissions('kiot_quan_ly');
  const who: Record<string, [number, string, ReturnType<typeof rolePermissions>]> = {
    [K.adA]: [A, 'kiot_quan_ly', new Set([...ql, 'kiot:cau-hinh-sua'])], // quản trị chuyển đổi: quản lý + quyền rủi ro cao riêng
    [K.qlA]: [A, 'kiot_quan_ly', ql], [K.tnA]: [A, 'kiot_thu_ngan', rolePermissions('kiot_thu_ngan')],
    [K.tnB]: [B, 'kiot_quan_ly', ql], [K.adB]: [B, 'kiot_quan_ly', new Set([...ql, 'kiot:cau-hinh-sua'])],
  };
  registerApiKeyResolver({ prefix: 'kiotk_', async resolve(_r, k) {
    const w = who[k];
    return w ? ({ tenantId: String(w[0]), actor: `user:${k}`, actorName: w[1], kind: 'user', role: w[1], permissions: w[2] } as never) : null;
  } });
  ITEM = await seedShop(K.adA);
  ITEM_B = await seedShop(K.tnB);
});

afterAll(async () => { await server?.close(); });

async function lastLedger(tenant: number): Promise<{ ledger: string; cutover: string }> {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    const r = await c.query(`SELECT data FROM event_outbox WHERE tenant_id = $1 AND type = 'kiot.sale.confirmed' ORDER BY seq DESC LIMIT 1`, [tenant]);
    return r.rows[0]?.data ?? {};
  } finally { await c.end(); }
}

describe('SR-K4 một người ghi theo cửa hàng', () => {
  it('mặc định native: bán được, gửi sổ (ledger post)', async () => {
    const g = (await req('GET', PATH, K.qlA)).json().data;
    expect(g).toMatchObject({ state: 'native', sell: true, post: true, allowed_next: ['legacy'] });
    expect((await sell(K.tnA, ITEM)).statusCode).toBe(201);
    expect(await lastLedger(A)).toMatchObject({ ledger: 'post', cutover: 'native' });
  });

  it('quản lý cửa hàng và thu ngân không đổi được trạng thái (403)', async () => {
    expect((await req('PUT', PATH, K.qlA, { from: 'native', to: 'legacy', reason: 'x' })).statusCode).toBe(403);
    expect((await req('PUT', PATH, K.tnA, { from: 'native', to: 'legacy', reason: 'x' })).statusCode).toBe(403);
  });

  it('legacy: Kiot không bán (CUTOVER_NO_SELL), cửa hàng B vẫn bán', async () => {
    expect((await move('native', 'legacy')).statusCode).toBe(200);
    const r = await sell(K.tnA, ITEM);
    expect(r.statusCode).toBe(409);
    expect(JSON.stringify(r.json())).toContain('CUTOVER_NO_SELL');
    expect((await sell(K.tnB, ITEM_B)).statusCode).toBe(201);
  });

  it('chuyển sai bảng và trạng thái cũ bị từ chối', async () => {
    const skip = await move('legacy', 'kiot', FACTS);
    expect(skip.statusCode).toBe(409);
    expect(JSON.stringify(skip.json())).toContain('CUTOVER_NOT_ALLOWED');
    const stale = await move('native', 'legacy');
    expect(stale.statusCode).toBe(409);
    expect(JSON.stringify(stale.json())).toContain('CUTOVER_STALE');
  });

  it('shadow: bán được nhưng sự kiện mang ledger hold', async () => {
    expect((await move('legacy', 'shadow')).statusCode).toBe(200);
    expect((await sell(K.tnA, ITEM)).statusCode).toBe(201);
    expect(await lastLedger(A)).toMatchObject({ ledger: 'hold', cutover: 'shadow' });
  });

  it('frozen chặn bán; vào kiot thiếu điều kiện bị từ chối, đủ thì được', async () => {
    expect((await move('shadow', 'frozen')).statusCode).toBe(200);
    expect((await sell(K.tnA, ITEM)).statusCode).toBe(409);
    const missing = await move('frozen', 'kiot', { pos_shifts_closed: true, pos_pending_posting: 2, reconciliation_run_id: 'r' });
    expect(missing.statusCode).toBe(409);
    expect(JSON.stringify(missing.json())).toContain('CUTOVER_POS_PENDING');
    const ok = await move('frozen', 'kiot', FACTS);
    expect(ok.statusCode).toBe(200);
    expect(ok.json().data).toMatchObject({ state: 'kiot', sell: true, post: true });
    expect((await sell(K.tnA, ITEM)).statusCode).toBe(201);
    expect(await lastLedger(A)).toMatchObject({ ledger: 'post', cutover: 'kiot' });
  });

  it('rollback: dừng bán ngay; lần đổi có lý do + điều kiện khai trong nhật ký cài đặt', async () => {
    expect((await move('kiot', 'rollback')).statusCode).toBe(200);
    expect((await sell(K.tnA, ITEM)).statusCode).toBe(409);
    const c = new pg.Client({ connectionString: url });
    await c.connect();
    try {
      const r = await c.query(`SELECT reason FROM setting_values WHERE tenant_id = $1 AND key = 'bizcity.kiot.cutover' ORDER BY version`, [A]);
      const reasons = r.rows.map((x) => String(x.reason));
      expect(reasons[0]).toContain('native → legacy');
      expect(reasons.find((x) => x.includes('frozen → kiot'))).toContain('run-sr-k4-test');
      expect(reasons.at(-1)).toContain('kiot → rollback');
    } finally { await c.end(); }
  });
});

// [2026-12-26 11:48 PM Johnny Chu - Chu Hoàng Anh] SR-K4B — trạng thái đặt riêng từng quầy (bậc cài đặt kiot_quay của lõi); quầy không đặt theo cửa hàng. Cửa hàng B chưa đổi ở khối trên.
describe('SR-K4B cắt chuyển theo quầy', () => {
  const moveB = (from: string, to: string, quay?: string) => req('PUT', PATH, K.adB, { from, to, reason: 'thử SR-K4B', ...(quay ? { quay } : {}) });
  const getB = (quay?: string) => req('GET', quay ? `${PATH}?quay=${quay}` : PATH, K.adB);

  it('một quầy sang legacy: quầy đó không bán, quầy kia của cùng cửa hàng vẫn bán', async () => {
    const r = await moveB('native', 'legacy', QUAY);
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json().data).toMatchObject({ quay: QUAY, scope: 'kiot_quay', state: 'legacy' });
    const s = await sell(K.tnB, ITEM_B, QUAY);
    expect(s.statusCode).toBe(409);
    expect(s.body).toContain('CUTOVER_NO_SELL');
    expect((await sell(K.tnB, ITEM_B, QUAY2)).statusCode).toBe(201);
  });

  it('xem theo quầy và theo cửa hàng cho biết giá trị lấy từ đâu', async () => {
    expect((await getB(QUAY)).json().data).toMatchObject({ scope: 'kiot_quay', state: 'legacy' });
    expect((await getB(QUAY2)).json().data).toMatchObject({ scope: 'default', state: 'native' });
    expect((await getB()).json().data).toMatchObject({ quay: null, state: 'native' });
    expect((await getB('KHONGCO')).statusCode).toBe(404);
  });

  it('cửa hàng sang legacy: quầy không đặt riêng theo cửa hàng; quầy đặt riêng chạy shadow độc lập', async () => {
    expect((await moveB('native', 'legacy')).statusCode).toBe(200);
    expect((await sell(K.tnB, ITEM_B, QUAY2)).statusCode).toBe(409);
    expect((await moveB('legacy', 'shadow', QUAY)).statusCode).toBe(200);
    expect((await sell(K.tnB, ITEM_B, QUAY)).statusCode).toBe(201);
    expect(await lastLedger(B)).toMatchObject({ ledger: 'hold', cutover: 'shadow' });
    expect((await sell(K.tnB, ITEM_B, QUAY2)).statusCode).toBe(409);
  });

  it('trạng thái cũ ở bậc quầy bị từ chối; nhật ký ghi tên quầy', async () => {
    const stale = await moveB('native', 'legacy', QUAY);
    expect(stale.statusCode).toBe(409);
    expect(stale.body).toContain('CUTOVER_STALE');
    const c = new pg.Client({ connectionString: url });
    await c.connect();
    try {
      const r = await c.query(`SELECT scope_type, reason FROM setting_values WHERE tenant_id = $1 AND key = 'bizcity.kiot.cutover' ORDER BY version`, [B]);
      expect(r.rows.filter((x) => x.scope_type === 'kiot_quay').map((x) => String(x.reason))).toEqual([
        expect.stringContaining(`quầy ${QUAY}: native → legacy`), expect.stringContaining(`quầy ${QUAY}: legacy → shadow`)]);
    } finally { await c.end(); }
  });
});
