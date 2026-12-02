// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 11:20 PM Johnny Chu - Chu Hoàng Anh] P1-4 — gieo dữ liệu GIẢ LẬP cho máy dev: một đơn vị (cửa hàng) "cua-hang-mau". Chạy lại an toàn. Không dùng cho bản thật.
import { db, closeDb } from '@bizcity/platform/db/client';

export async function seedDev(code = process.env.KIOT_TENANT ?? 'cua-hang-mau'): Promise<string> {
  const found = await db.selectFrom('tenants').select('id').where('code', '=', code).executeTakeFirst();
  if (found) return String(found.id);
  const max = await db.selectFrom('tenants').select(db.fn.max('id').as('m')).executeTakeFirst();
  const id = Number(max?.m ?? 0) + 1;
  await db.insertInto('tenants').values({ id, code, name: 'Cửa hàng mẫu (dữ liệu giả lập)' } as never).execute();
  return String(id);
}

if (process.argv[1] && /seed-dev\.(ts|js)$/.test(process.argv[1])) {
  console.log(`Đơn vị dev: ${await seedDev()}`);
  await closeDb();
}
