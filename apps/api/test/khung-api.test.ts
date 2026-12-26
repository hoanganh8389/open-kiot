// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P1-2 — khung API trên PostgreSQL thật (kiot_test): cổng lược đồ 503 → migrate → 200, vai ứng dụng không vượt RLS, action lõi qua HTTP.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://kiot:kiot-dev@127.0.0.1:55530/kiot_test';
if (!/test/.test(new URL(url).pathname)) throw new Error(`Từ chối chạy test trên CSDL không phải test: ${url}`);
process.env.DATABASE_URL = url; // lõi đọc DATABASE_URL lúc nạp ⇒ đặt TRƯỚC khi import
process.env.KIOT_APP_ROLE ??= 'kiot_app';
process.env.JWT_SECRET ??= 'kiot-test-secret-khong-dung-o-ban-that';

// [2026-12-14 09:33 PM Johnny Chu - Chu Hoàng Anh] P1-10 — API lắp bằng runner của lõi (createKiotServer ⇒ createServer)
type Server = Awaited<ReturnType<typeof import('../src/server.js').createKiotServer>>;
let server: Server;
let app: Server['app'];
let migrateInstance: typeof import('../src/migrate.js').migrateInstance;

async function sql<T extends pg.QueryResultRow>(text: string): Promise<T[]> {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return (await c.query<T>(text)).rows; } finally { await c.end(); }
}

beforeAll(async () => {
  // CSDL test trắng mỗi lần chạy (chỉ trên kiot_test — đã chặn ở trên)
  await sql('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  ({ migrateInstance } = await import('../src/migrate.js'));
  const { createKiotServer } = await import('../src/server.js');
  server = await createKiotServer();
  app = server.app;
  await server.start({ port: 0 });
});

afterAll(async () => {
  await server?.close(); // đóng HTTP rồi đóng luôn pool CSDL
});

describe('P1-2 khung API', () => {
  it('health sống ngay cả khi chưa migrate', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/v1/system/health' });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ ok: true, data: { app: 'open-kiot' } });
  });

  it('CSDL chưa migrate ⇒ ready trả 503 NOT_READY, nêu kiểm schema không đạt', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/v1/system/health/ready' });
    expect(r.statusCode).toBe(503);
    const body = r.json();
    expect(body.error.code).toBe('NOT_READY'); // [2026-12-14 09:33 PM Johnny Chu - Chu Hoàng Anh] P1-10 — mã của lõi (trước: SCHEMA_NOT_READY)
    expect(body.error.details.checks).toMatchObject({ database: 'pass', schema: 'fail' });
    expect((await server.readiness()).checks.schema).toContain('UAR_SCHEMA_PENDING');
  });

  it('migrate lõi rồi app ⇒ ready 200; chạy lại không áp thêm', async () => {
    const first = await migrateInstance(() => {});
    expect(first.length).toBeGreaterThan(0);
    expect(first.every((f, i, a) => i === 0 || a[i - 1]! <= f)).toBe(true); // theo thứ tự tên tệp
    const r = await app.inject({ method: 'GET', url: '/api/v1/system/health/ready' });
    expect(r.statusCode).toBe(200);
    expect(await migrateInstance(() => {})).toEqual([]);
  });

  it('vai ứng dụng kiot_app: không đăng nhập, không siêu người dùng, không vượt RLS', async () => {
    const rows = await sql<{ rolcanlogin: boolean; rolsuper: boolean; rolbypassrls: boolean }>(
      "SELECT rolcanlogin, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = 'kiot_app'");
    expect(rows).toEqual([{ rolcanlogin: false, rolsuper: false, rolbypassrls: false }]);
  });

  it('bảng ánh xạ entity_links của lõi có sẵn và bật RLS (ADR-0004: không tự tạo bảng ánh xạ)', async () => {
    const rows = await sql<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      "SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = 'entity_links'");
    expect(rows).toHaveLength(1);
    expect(rows[0]!.relrowsecurity).toBe(true);
  });

  it('action lõi core.meta.about qua HTTP trả phiên bản Open Silk 0.9.15', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/v1/meta/about' });
    expect(r.statusCode).toBe(200);
    expect(JSON.stringify(r.json())).toContain('"version":"0.9.15"'); // [2026-12-07 12:50 AM Johnny Chu - Chu Hoàng Anh] CLL-06 — lõi 0.8.0-beta.8 · [2026-12-07 05:26 PM Johnny Chu - Chu Hoàng Anh] CLL-06 (cll:0002) — lõi 0.8.0-beta.10 · [2026-12-14 08:43 PM Johnny Chu - Chu Hoàng Anh] CLL-06 — lõi 0.8.1 · [2026-12-16 12:41 PM Johnny Chu - Chu Hoàng Anh] UIU-08 — lõi 0.9.0 · [2026-12-26 10:42 PM Johnny Chu - Chu Hoàng Anh] P1-R — lõi 0.9.15 (kèm khoá "version" để 0.9.15 không khớp nhầm 0.9.1)
  });
});
