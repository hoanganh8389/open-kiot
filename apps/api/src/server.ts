// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P1-2 — khung API theo đường vàng open-silk.
// [2026-12-14 09:32 PM Johnny Chu - Chu Hoàng Anh] P1-10 — bỏ bản tự dựng Fastify: API chạy trên Universal App Runner của lõi (`createServer`, @bizcity/server).
//   Lõi lo: zod compiler, ngữ cảnh yêu cầu, lỗi chuẩn, log + mã yêu cầu, xác thực, health / readiness, sổ module, core.meta.* / core.module.* / core.repair.*, thứ tự đóng.
//   App chỉ khai: module Kiot, action danh mục, nguồn migration, bảng tuyến cho web-shell. Không tự dựng auth / lỗi / route riêng (ADR-0003).
import { createServer, type ServerHandle } from '@bizcity/server';
import { listActions, unknownActionPermissions } from '@bizcity/platform/core/actions';
import { registerKiotAuthz } from './authz.js'; // đứng TRƯỚC module: tự đăng ký quyền khi nạp
import { APP_MIGRATIONS } from './migrate.js';
import { MODULES } from './modules.js';
import { setupCatalog } from './catalog.js';
// [2026-12-26 11:53 PM Johnny Chu - Chu Hoàng Anh] SR-K1 — đăng nhập / người dùng / vai là bộ action chuẩn của lõi (bizcity_users@1): Kiot chỉ gắn, không tự làm bảng / route đăng nhập.
//   KIOT_DEV_AUTH (khoá dev) vẫn chỉ cho máy dev và bị cấm khi NODE_ENV=production (dev-auth.ts).
import { AUTH_ACTIONS, USER_ACTIONS } from '@bizcity/platform/core/auth-actions';
import { ROLE_ACTIONS } from '@bizcity/platform/core/role-actions';

/** Bộ action danh tính của lõi mà Kiot gắn. */
export const IDENTITY_ACTIONS = [...AUTH_ACTIONS, ...USER_ACTIONS, ...ROLE_ACTIONS];

export const APP_ID = 'open-kiot';
export const APP_VERSION = '0.0.0';

/** Bảng tuyến cho action-client của web-shell: mã action ⇒ method + đường dẫn (chỉ action có HTTP). */
export const routeTable = () => Object.fromEntries(listActions().filter((a) => a.expose?.http)
  .map((a) => [a.id, { method: a.expose.http!.method, path: a.expose.http!.path, write: a.effect === 'write' }]));

/** Lắp API trên runner của lõi. Không migrate, không cài module (job riêng: pnpm api:migrate). */
export async function createKiotServer(opts: { logger?: boolean } = {}): Promise<ServerHandle> {
  registerKiotAuthz();
  const server = await createServer({
    service: APP_ID, version: APP_VERSION, logger: opts.logger ?? false,
    modules: MODULES, actions: [...setupCatalog().module.actions, ...IDENTITY_ACTIONS], migrations: APP_MIGRATIONS,
    healthInfo: () => ({ app: APP_ID, version: APP_VERSION }),
    observability: { metricsRoute: Boolean(process.env.METRICS_TOKEN) }, // /metrics chỉ mở khi có khoá — trước đây Kiot không có đường này
    extend: (app) => { app.get('/api/v1/system/core-routes', { config: { public: true } }, async () => routeTable()); },
  });
  const unknown = unknownActionPermissions();
  if (unknown.length) {
    await server.close();
    throw new Error(`Action khai quyền chưa đăng ký: ${unknown.map((u) => `${u.action} → ${u.permission}`).join(', ')}`);
  }
  return server;
}
