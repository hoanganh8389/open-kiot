// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P1-2 — migration của instance: lõi @bizcity/platform (00xx) rồi open-kiot (02xx), một trình chạy (L-06: app sau lõi theo tên tệp).
//   Chạy như job riêng (pnpm api:migrate / db-migrate trong compose); API chỉ kiểm ở /health/ready, không tự áp.
//   KIOT_APP_ROLE ⇒ tạo vai NOLOGIN không siêu người dùng; API đặt DB_SET_ROLE = vai này để RLS có hiệu lực thật.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { runMigrations, type MigrationSource } from '@bizcity/platform/db/migrate';
import { PLATFORM_MIGRATIONS_DIR } from '@bizcity/platform/db/paths';
import { CATALOG_SOURCES } from './catalog.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const KIOT_MIGRATIONS_DIR = process.env.KIOT_MIGRATIONS_DIR || path.resolve(here, '../../../db/migrations');
export const MIGRATION_SOURCES: MigrationSource[] = [
  { name: 'platform', dir: PLATFORM_MIGRATIONS_DIR },
  // [2026-12-02 01:05 AM Johnny Chu - Chu Hoàng Anh] P2-2a — bảng danh mục của @bizcity/catalog (09xx, áp sau 02xx của Kiot theo tên tệp)
  ...CATALOG_SOURCES,
  { name: 'kiot', dir: KIOT_MIGRATIONS_DIR },
];

/** Tạo / cấp lại vai ứng dụng (chạy lại an toàn). Vai không đăng nhập; tài khoản kết nối SET ROLE sang (DB_SET_ROLE). */
export async function ensureAppRole(connectionString: string, role: string): Promise<void> {
  if (!/^[a-z_][a-z0-9_]{1,62}$/.test(role)) throw new Error(`Tên vai CSDL không hợp lệ: ${role}`);
  const c = new pg.Client({ connectionString });
  await c.connect();
  try {
    await c.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${role}') THEN CREATE ROLE ${role} NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF; END $$`);
    await c.query(`GRANT ${role} TO CURRENT_USER`);
    await c.query(`GRANT USAGE ON SCHEMA public TO ${role}`);
    await c.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${role}`);
    await c.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${role}`);
    await c.query(`GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO ${role}`);
  } finally {
    await c.end();
  }
}

/** Áp mọi migration còn thiếu, rồi cấp vai ứng dụng nếu có cấu hình. Trả danh sách tệp vừa áp. */
export async function migrateInstance(log: (m: string) => void = console.log): Promise<string[]> {
  const applied = await runMigrations(log, { sources: MIGRATION_SOURCES });
  const role = process.env.KIOT_APP_ROLE;
  if (role) await ensureAppRole(process.env.DATABASE_URL!, role);
  return applied;
}

if (process.argv[1] && /migrate\.(ts|js)$/.test(process.argv[1])) {
  const applied = await migrateInstance();
  console.log(applied.length ? `Đã áp ${applied.length} migration.` : 'Cơ sở dữ liệu đã mới nhất.');
  process.exit(0);
}
