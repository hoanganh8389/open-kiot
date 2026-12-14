// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P1-2 — migration của instance: lõi @bizcity/platform (00xx) rồi open-kiot (02xx), một trình chạy (L-06: app sau lõi theo tên tệp).
//   Chạy như job riêng (pnpm api:migrate / db-migrate trong compose); API chỉ kiểm ở /health/ready, không tự áp.
//   KIOT_APP_ROLE ⇒ tạo vai NOLOGIN không siêu người dùng; API đặt DB_SET_ROLE = vai này để RLS có hiệu lực thật.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeDatabase, installModules, migrate } from '@bizcity/server';
import { CATALOG_SOURCES } from './catalog.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const KIOT_MIGRATIONS_DIR = process.env.KIOT_MIGRATIONS_DIR || path.resolve(here, '../../../db/migrations');
// [2026-12-14 09:32 PM Johnny Chu - Chu Hoàng Anh] P1-10 — chỉ khai nguồn của app: `migrate` / `createServer` của @bizcity/server tự đặt nguồn lõi đứng trước.
export const APP_MIGRATIONS = [
  // [2026-12-02 01:05 AM Johnny Chu - Chu Hoàng Anh] P2-2a — bảng danh mục của @bizcity/catalog (09xx, áp sau 02xx của Kiot theo tên tệp)
  ...CATALOG_SOURCES,
  { name: 'kiot', dir: KIOT_MIGRATIONS_DIR },
];

// [2026-12-14 09:32 PM Johnny Chu - Chu Hoàng Anh] P1-10 — hai thao tác triển khai của runner, chạy nối nhau bằng vai chủ CSDL: (1) migrate + cấp vai chạy (cùng ensureRuntimeRole như CLL-06),
//   (2) ghi module vào sổ module_registry. API lúc khởi động chỉ KIỂM: bản thật chưa cài / mã khác bản đã cài ⇒ không chạy.
/** Áp mọi migration còn thiếu, cấp vai ứng dụng nếu có cấu hình, cài module. Trả danh sách tệp migration vừa áp. */
export async function migrateInstance(log: (m: string) => void = console.log): Promise<string[]> {
  const applied = await migrate({ migrations: APP_MIGRATIONS, log, runtimeRole: process.env.KIOT_APP_ROLE || undefined });
  const { MODULES } = await import('./modules.js');
  const r = await installModules(MODULES, { by: process.env.INSTALLED_BY ?? 'api:migrate', log });
  if (r.errors.length) throw new Error(`Cài module không xong:\n  ${r.errors.join('\n  ')}`);
  for (const k of r.installed) log(`Đã cài module ${k}`);
  for (const u of r.upgraded) log(`Đã nâng module ${u.key} ${u.from} → ${u.to}`);
  return applied;
}

if (process.argv[1] && /migrate\.(ts|js)$/.test(process.argv[1])) {
  const applied = await migrateInstance();
  console.log(applied.length ? `Đã áp ${applied.length} migration.` : 'Cơ sở dữ liệu đã mới nhất.');
  await closeDatabase(); // đóng pool để tiến trình tự thoát
}
