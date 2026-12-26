// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-26 11:54 PM Johnny Chu - Chu Hoàng Anh] SR-K1 — đăng nhập thật bằng bộ action chuẩn của lõi (core.auth.* / core.users.* / core.roles.*), HTTP trên PostgreSQL:
//   sai mật khẩu 401; đúng ⇒ vé truy cập; me trả đúng vai; quyền Kiot theo vai (thu ngân 403 ở cấu hình, quản lý 200); không vé ⇒ 401;
//   đổi mật khẩu ⇒ mật khẩu cũ hết hiệu lực; tenant khác không đăng nhập bằng email của tenant này.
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
const RUN = Date.now().toString(36);
const A = 970000 + (Date.now() % 9000) * 2, B = A + 1;
const CODE_A = `dn-a-${RUN}`, CODE_B = `dn-b-${RUN}`;
const PW = 'Mat-khau-thu-123!', PW2 = 'Mat-khau-moi-456!';
const TN = `thu-ngan-${RUN}@vi-du.test`, QL = `quan-ly-${RUN}@vi-du.test`;

const login = (email: string, password: string, tenantCode = CODE_A) =>
  app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password, tenantCode, refreshTransport: 'body' } });
const get = (path: string, token?: string) => app.inject({ method: 'GET', url: path, headers: token ? { authorization: `Bearer ${token}` } : {} });

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  const { hashPassword } = await import('@bizcity/platform/core/security/password');
  const h = await hashPassword(PW);
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    for (const [id, code] of [[A, CODE_A], [B, CODE_B]] as const) await c.query('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, code]);
    for (const [email, role] of [[TN, 'kiot_thu_ngan'], [QL, 'kiot_quan_ly']]) {
      await c.query('INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) VALUES ($1, $2, $3, $4, $5, now())', [A, email, role, h, role]);
    }
  } finally { await c.end(); }
  const { createKiotServer } = await import('../src/server.js');
  server = await createKiotServer();
  app = server.app;
});

afterAll(async () => { await server?.close(); });

describe('SR-K1 đăng nhập bằng bộ action của lõi', () => {
  it('sai mật khẩu ⇒ 401, không lộ tài khoản có hay không', async () => {
    const bad = await login(TN, 'sai-mat-khau');
    const none = await login(`khong-co-${RUN}@vi-du.test`, 'sai-mat-khau');
    expect(bad.statusCode).toBe(401);
    expect(none.statusCode).toBe(401);
    expect(bad.json().error?.message).toBe(none.json().error?.message);
  });

  it('đúng mật khẩu ⇒ vé; me trả đúng vai; quyền Kiot theo vai', async () => {
    const r = await login(TN, PW);
    expect(r.statusCode, r.body).toBe(200);
    const tok = r.json().data.accessToken as string;
    const me = await get('/api/v1/auth/me', tok);
    expect(me.statusCode).toBe(200);
    expect(JSON.stringify(me.json().data)).toContain('kiot_thu_ngan');
    expect((await get('/api/v1/kiot/quay', tok)).statusCode).toBe(403);
    const q = (await login(QL, PW)).json().data.accessToken as string;
    expect((await get('/api/v1/kiot/quay', q)).statusCode).toBe(200);
  });

  it('không vé ⇒ 401 ở đường nghiệp vụ', async () => {
    expect((await get('/api/v1/kiot/quay')).statusCode).toBe(401);
  });

  it('email của cửa hàng A không đăng nhập được vào cửa hàng B', async () => {
    expect((await login(TN, PW, CODE_B)).statusCode).toBe(401);
  });

  it('đổi mật khẩu ⇒ mật khẩu cũ hết hiệu lực, mới dùng được', async () => {
    const tok = (await login(QL, PW)).json().data.accessToken as string;
    const ch = await app.inject({ method: 'POST', url: '/api/v1/auth/change-password', headers: { authorization: `Bearer ${tok}` },
      payload: { currentPassword: PW, newPassword: PW2, refreshTransport: 'body' } });
    expect(ch.statusCode, ch.body).toBe(200);
    expect((await login(QL, PW)).statusCode).toBe(401);
    expect((await login(QL, PW2)).statusCode).toBe(200);
  });
});
