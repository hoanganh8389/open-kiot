// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P1-2 — migration của instance: lõi @bizcity/platform (00xx) rồi open-kiot (02xx), một trình chạy (L-06: app sau lõi theo tên tệp).
//   Chạy như job riêng (pnpm api:migrate / db-migrate trong compose); API chỉ kiểm ở /health/ready, không tự áp.
//   KIOT_APP_ROLE ⇒ tạo vai NOLOGIN không siêu người dùng; API đặt DB_SET_ROLE = vai này để RLS có hiệu lực thật.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runMigrations, type MigrationSource } from '@bizcity/platform/db/migrate';
import { PLATFORM_MIGRATIONS_DIR } from '@bizcity/platform/db/paths';
import { ensureRuntimeRole } from '@bizcity/platform/db/runtime-role';
import { CATALOG_SOURCES } from './catalog.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const KIOT_MIGRATIONS_DIR = process.env.KIOT_MIGRATIONS_DIR || path.resolve(here, '../../../db/migrations');
export const MIGRATION_SOURCES: MigrationSource[] = [
  { name: 'platform', dir: PLATFORM_MIGRATIONS_DIR },
  // [2026-12-02 01:05 AM Johnny Chu - Chu Hoàng Anh] P2-2a — bảng danh mục của @bizcity/catalog (09xx, áp sau 02xx của Kiot theo tên tệp)
  ...CATALOG_SOURCES,
  { name: 'kiot', dir: KIOT_MIGRATIONS_DIR },
];

// [2026-12-07 12:50 AM Johnny Chu - Chu Hoàng Anh] CLL-06 (cll:0001, open-silk ADR-0013) — bỏ bản chép ensureAppRole: lõi (0.8.0-beta.8) cấp vai chạy bằng ensureRuntimeRole
//   (@bizcity/platform/db/runtime-role — cùng quyền như cũ, kiểm tên trước khi kết nối, dựng câu bằng format('%I'), từ chối vai superuser / BYPASSRLS có sẵn).

/** Áp mọi migration còn thiếu, rồi cấp vai ứng dụng nếu có cấu hình. Trả danh sách tệp vừa áp. */
export async function migrateInstance(log: (m: string) => void = console.log): Promise<string[]> {
  const applied = await runMigrations(log, { sources: MIGRATION_SOURCES });
  const role = process.env.KIOT_APP_ROLE;
  if (role) await ensureRuntimeRole(process.env.DATABASE_URL!, role);
  return applied;
}

if (process.argv[1] && /migrate\.(ts|js)$/.test(process.argv[1])) {
  const applied = await migrateInstance();
  console.log(applied.length ? `Đã áp ${applied.length} migration.` : 'Cơ sở dữ liệu đã mới nhất.');
  process.exit(0);
}
