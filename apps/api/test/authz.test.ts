// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:40 PM Johnny Chu - Chu Hoàng Anh] P1-3 — quyền gác ở MÁY CHỦ (G25): không khoá 401, thu ngân 403, quản lý 200; bizcity.authz.json khớp sổ đang chạy.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://kiot:kiot-dev@127.0.0.1:55530/kiot_test';
if (!/test/.test(new URL(url).pathname)) throw new Error(`Từ chối chạy test trên CSDL không phải test: ${url}`);
process.env.DATABASE_URL = url;
process.env.JWT_SECRET ??= 'kiot-test-secret-khong-dung-o-ban-that';

// [2026-12-14 09:33 PM Johnny Chu - Chu Hoàng Anh] P1-10 — API lắp bằng runner của lõi (createKiotServer ⇒ createServer)
type Server = Awaited<ReturnType<typeof import('../src/server.js').createKiotServer>>;
let server: Server;
let app: Server['app'];
const KEYS = { thuNgan: 'kiottest_thu_ngan_0000000000', quanLy: 'kiottest_quan_ly_00000000000' };

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  const { db } = await import('@bizcity/platform/db/client');
  const t = await db.selectFrom('tenants').select('id').where('code', '=', 'kiot-test').executeTakeFirst()
    ?? await db.insertInto('tenants').values({ id: 9001, code: 'kiot-test', name: 'Cửa hàng test' } as never).returning('id').executeTakeFirstOrThrow();
  const { registerApiKeyResolver, rolePermissions } = await import('@bizcity/platform/core/auth');
  const { createKiotServer } = await import('../src/server.js'); // đăng ký quyền / vai của Kiot trước khi tính quyền theo vai
  server = await createKiotServer();
  app = server.app;
  const roleOf: Record<string, string> = { [KEYS.thuNgan]: 'kiot_thu_ngan', [KEYS.quanLy]: 'kiot_quan_ly' };
  registerApiKeyResolver({ prefix: 'kiottest_', async resolve(_req, k) {
    const role = roleOf[k];
    if (!role) return null;
    return { tenantId: String(t.id), actor: `user:${role}`, actorName: role, kind: 'user', role, permissions: rolePermissions(role) } as never;
  } });
});

afterAll(async () => {
  await server?.close(); // đóng HTTP rồi đóng luôn pool CSDL
});

describe('P1-3 quyền kiot:*', () => {
  const get = (key?: string) => app.inject({ method: 'GET', url: '/api/v1/kiot/system/info', headers: key ? { 'x-api-key': key } : {} });

  it('không có khoá ⇒ 401', async () => {
    expect((await get()).statusCode).toBe(401);
  });

  it('thu ngân thiếu kiot:cau-hinh-xem ⇒ 403 (máy chủ chặn, không dựa vào ẩn nút)', async () => {
    expect((await get(KEYS.thuNgan)).statusCode).toBe(403);
  });

  it('quản lý cửa hàng ⇒ 200, thấy đủ 14 quyền kiot:* và phiên bản lõi', async () => {
    const r = await get(KEYS.quanLy);
    expect(r.statusCode).toBe(200);
    const data = r.json().data;
    expect(data.openSilk).toBe('0.9.15'); // [2026-12-07 12:50 AM Johnny Chu - Chu Hoàng Anh] CLL-06 — lõi 0.8.0-beta.8 · [2026-12-07 05:26 PM Johnny Chu - Chu Hoàng Anh] CLL-06 (cll:0002) — lõi 0.8.0-beta.10 · [2026-12-14 08:43 PM Johnny Chu - Chu Hoàng Anh] CLL-06 — lõi 0.8.1 · [2026-12-16 12:41 PM Johnny Chu - Chu Hoàng Anh] UIU-08 — lõi 0.9.0 · [2026-12-26 10:42 PM Johnny Chu - Chu Hoàng Anh] P1-R — lõi 0.9.15
    expect(data.permissions).toHaveLength(14); // [2026-12-15 02:18 PM Johnny Chu - Chu Hoàng Anh] P3-1c — thêm kiot:ton-kho-sua
    expect(data.permissions.every((p: { key: string }) => /^kiot:[a-z][a-z0-9-]*$/.test(p.key))).toBe(true);
  });

  it('thu ngân không có quyền rủi ro cao (sửa giá, huỷ, trả hàng, gửi lại kế toán)', async () => {
    const { rolePermissions } = await import('@bizcity/platform/core/auth');
    const perms = rolePermissions('kiot_thu_ngan');
    for (const p of ['kiot:gia-sua', 'kiot:don-huy', 'kiot:tra-hang-lap', 'kiot:ke-toan-gui']) expect(perms.has(p as never)).toBe(false);
    expect(perms.has('kiot:ban-hang-lap' as never)).toBe(true);
  });

  it('bizcity.authz.json khớp sổ đăng ký (UPDATE_AUTHZ=1 ⇒ ghi lại)', async () => {
    const { manifestText, AUTHZ_FILE } = await import('../src/authz-manifest.js');
    const now = manifestText();
    if (process.env.UPDATE_AUTHZ === '1') writeFileSync(AUTHZ_FILE, now);
    expect(existsSync(AUTHZ_FILE), 'chưa có bizcity.authz.json — chạy pnpm authz:manifest').toBe(true);
    expect(readFileSync(AUTHZ_FILE, 'utf8').replace(/\r\n/g, '\n')).toBe(now);
  });
});
