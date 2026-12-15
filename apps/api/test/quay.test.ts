// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 11:20 PM Johnny Chu - Chu Hoàng Anh] P1-4 — mẫu màn quản trị đầu-cuối qua HTTP trên PostgreSQL thật, API chạy VAI kiot_app (superuser bỏ qua RLS ⇒ test RLS phải chạy vai này):
//   tạo / chống gửi lặp / 403 thu ngân / 400 sai mẫu mã / cách ly hai cửa hàng (G24) / menu theo quyền.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://kiot:kiot-dev@127.0.0.1:55530/kiot_test';
if (!/test/.test(new URL(url).pathname)) throw new Error(`Từ chối chạy test trên CSDL không phải test: ${url}`);
process.env.DATABASE_URL = url;
process.env.KIOT_APP_ROLE = 'kiot_app';
process.env.DB_SET_ROLE = 'kiot_app'; // mọi truy vấn của API chạy vai ứng dụng ⇒ RLS có hiệu lực thật
process.env.JWT_SECRET ??= 'kiot-test-secret-khong-dung-o-ban-that';

// [2026-12-14 09:33 PM Johnny Chu - Chu Hoàng Anh] P1-10 — API lắp bằng runner của lõi (createKiotServer ⇒ createServer)
type Server = Awaited<ReturnType<typeof import('../src/server.js').createKiotServer>>;
let server: Server;
let app: Server['app'];
const RUN = Date.now().toString(36); // khoá chống trùng riêng mỗi lần chạy (action_requests giữ khoá cũ trong CSDL test)
const K = { chuA: 'kiotq_chu_a_000000000000', chuB: 'kiotq_chu_b_000000000000', tnA: 'kiotq_tn_a_000000000000' };

async function superSql(text: string, values: unknown[] = []) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return (await c.query(text, values)).rows; } finally { await c.end(); }
}

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  // [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 — chỉ xoá quầy của hai cửa hàng test này: quầy đã có đơn bán (test khác) không xoá được (khoá ngoài kiot_sale)
  await superSql('DELETE FROM kiot_quay WHERE tenant_id IN (9201, 9202)');
  for (const [id, code] of [[9201, 'quay-test-a'], [9202, 'quay-test-b']] as const) {
    await superSql('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, code]);
  }
  const { createKiotServer } = await import('../src/server.js');
  server = await createKiotServer();
  app = server.app;
  const { registerApiKeyResolver, rolePermissions } = await import('@bizcity/platform/core/auth');
  const who: Record<string, [string, string]> = { [K.chuA]: ['9201', 'owner'], [K.chuB]: ['9202', 'owner'], [K.tnA]: ['9201', 'kiot_thu_ngan'] };
  registerApiKeyResolver({ prefix: 'kiotq_', async resolve(_r, k) {
    const w = who[k];
    return w ? ({ tenantId: w[0], actor: `user:${k}`, actorName: w[1], kind: 'user', role: w[1], permissions: rolePermissions(w[1]) } as never) : null;
  } });
});

afterAll(async () => {
  await server?.close(); // đóng HTTP rồi đóng luôn pool CSDL
});

const req = (method: 'GET' | 'POST', path: string, key: string, body?: unknown, idem?: string) =>
  app.inject({ method, url: path, headers: { 'x-api-key': key, ...(idem ? { 'idempotency-key': idem } : {}) }, ...(body ? { payload: body } : {}) });

describe('P1-4 màn quản trị mẫu: kiot.quay', () => {
  let createdId: string;

  it('chủ cửa hàng (owner) tạo quầy: mã tự viết hoa, ghi người tạo', async () => {
    const r = await req('POST', '/api/v1/kiot/quay', K.chuA, { code: 'q01', name: 'Quầy 1', kho: 'KHO1' }, `idem-quay-1-${RUN}`);
    expect([200, 201]).toContain(r.statusCode);
    const d = r.json().data;
    expect(d).toMatchObject({ code: 'Q01', name: 'Quầy 1', kho: 'KHO1', cho_phep_ban: true });
    createdId = String(d.id);
  });

  it('gửi lại cùng Idempotency-Key ⇒ cùng bản ghi, không tạo thêm', async () => {
    const r = await req('POST', '/api/v1/kiot/quay', K.chuA, { code: 'q01', name: 'Quầy 1', kho: 'KHO1' }, `idem-quay-1-${RUN}`);
    expect([200, 201]).toContain(r.statusCode);
    expect(String(r.json().data.id)).toBe(createdId);
    expect((await superSql("SELECT count(*)::int AS n FROM kiot_quay WHERE code = 'Q01'"))[0].n).toBe(1);
  });

  it('thiếu Idempotency-Key khi ghi ⇒ bị từ chối', async () => {
    const r = await req('POST', '/api/v1/kiot/quay', K.chuA, { code: 'Q02', name: 'Quầy 2' });
    expect(r.statusCode).toBe(400);
  });

  it('thu ngân không có kiot:cau-hinh-sua ⇒ 403', async () => {
    expect((await req('POST', '/api/v1/kiot/quay', K.tnA, { code: 'Q09', name: 'Lén' }, `idem-quay-tn-${RUN}`)).statusCode).toBe(403);
  });

  it('mã quầy sai mẫu ⇒ 400 có thông báo tiếng Việt', async () => {
    const r = await req('POST', '/api/v1/kiot/quay', K.chuA, { code: 'quầy 1!', name: 'Sai' }, `idem-quay-sai-${RUN}`);
    expect(r.statusCode).toBe(400);
    expect(JSON.stringify(r.json())).toContain('Mã quầy');
  });

  it('cửa hàng B không thấy quầy của cửa hàng A (RLS, G24)', async () => {
    const rb = await req('GET', '/api/v1/kiot/quay', K.chuB);
    expect(rb.statusCode).toBe(200);
    expect(rb.json().data.data).toHaveLength(0); // bizcity_list@1: { data: { data, meta: { nextCursor } } }
    expect((await req('GET', `/api/v1/kiot/quay/${createdId}`, K.chuB)).statusCode).toBe(404);
    const ra = await req('GET', '/api/v1/kiot/quay', K.chuA);
    expect(ra.json().data.data.map((x: { code: string }) => x.code)).toEqual(['Q01']);
  });

  it('menu theo quyền: chủ cửa hàng thấy "Quầy bán", thu ngân không', async () => {
    const menu = async (k: string) => JSON.stringify((await req('GET', '/api/v1/meta/menu', k)).json());
    expect(await menu(K.chuA)).toContain('Quầy bán');
    expect(await menu(K.tnA)).not.toContain('Quầy bán');
  });

  it('bảng tuyến cho web-shell công khai, có đủ action của kiot.quay', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/v1/system/core-routes' });
    expect(r.statusCode).toBe(200);
    expect(Object.keys(r.json())).toEqual(expect.arrayContaining(['kiot.quay.list', 'kiot.quay.create', 'core.meta.screens']));
  });
});

// [2026-12-01 11:20 PM Johnny Chu - Chu Hoàng Anh] P1-4 — phát hiện ở lõi 0.7.7: id không phải số trên tuyến /:id trả 500 thay vì 4xx. Ghi nhận để báo open-silk (BACKLOG LOI-1);
//   khi lõi sửa, đổi kỳ vọng thành 400 / 404.
describe('ghi nhận hành vi lõi', () => {
  it('LOI-1: GET /api/v1/kiot/quay/abc (id không phải số) — lõi 0.7.7 trả 500', async () => {
    const r = await req('GET', '/api/v1/kiot/quay/abc', K.chuA);
    expect(r.statusCode).toBe(500);
  });
});
