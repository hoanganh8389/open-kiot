// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 11:20 PM Johnny Chu - Chu Hoàng Anh] P1-4 — đăng nhập DEV bằng khoá API cho máy dev (giống open-cake CAKE_DEV_AUTH): MẶC ĐỊNH TẮT, từ chối khi NODE_ENV=production.
//   Bật: KIOT_DEV_AUTH=1 + KIOT_DEV_KEY=kiotdev_<≥24 ký tự> + KIOT_TENANT=<mã đơn vị>. Vai lấy từ KIOT_DEV_ROLE (mặc định kiot_quan_ly).
//   Đăng nhập thật (SSO / người dùng của lõi) thay thế ở P1 sau — không mở rộng tệp này thành cơ chế đăng nhập.
import { registerApiKeyResolver, rolePermissions } from '@bizcity/platform/core/auth';
import { db } from '@bizcity/platform/db/client';

export async function enableDevAuth(env: NodeJS.ProcessEnv = process.env): Promise<boolean> {
  if (env.KIOT_DEV_AUTH !== '1') return false;
  if (env.NODE_ENV === 'production') throw new Error('KIOT_DEV_AUTH=1 bị cấm khi NODE_ENV=production');
  const key = env.KIOT_DEV_KEY ?? '';
  if (!/^kiotdev_[A-Za-z0-9]{24,}$/.test(key)) throw new Error('KIOT_DEV_KEY phải dạng kiotdev_ + ≥ 24 chữ / số');
  const code = env.KIOT_TENANT ?? 'cua-hang-mau';
  const t = await db.selectFrom('tenants').select('id').where('code', '=', code).executeTakeFirst();
  if (!t) throw new Error(`Chưa có đơn vị "${code}" — chạy pnpm api:seed`);
  const role = env.KIOT_DEV_ROLE ?? 'kiot_quan_ly';
  registerApiKeyResolver({
    prefix: 'kiotdev_',
    async resolve(_req, k) {
      if (k !== key) return null;
      return { tenantId: String(t.id), actor: 'user:dev', actorName: 'Người dùng dev', kind: 'user', role, permissions: rolePermissions(role) } as never;
    },
  });
  return true;
}
