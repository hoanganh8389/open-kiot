// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P1-2 — khung API theo đường vàng open-silk (examples/app.mjs) trên lõi v0.7.7:
//   zod compiler (L-05) → request context → lỗi chuẩn → authPlugin → mountActions; /health (sống) và /health/ready (cổng lược đồ: thiếu migration ⇒ 503).
//   Không tự dựng auth / lỗi / route riêng (ADR-0003). Action nghiệp vụ thêm từ P1-3.
import Fastify, { type FastifyInstance } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { registerRequestContext } from '@bizcity/platform/core/request-context';
import { registerErrorHandler } from '@bizcity/platform/core/http';
import { authPlugin } from '@bizcity/platform/core/auth';
import { mountActions, unknownActionPermissions, type AnyActionDef } from '@bizcity/platform/core/actions';
import { aboutMetaAction } from '@bizcity/platform/core/about';
import { pendingMigrations } from '@bizcity/platform/db/migrate';
import { pool } from '@bizcity/platform/db/client';
import { MIGRATION_SOURCES } from './migrate.js';
import { registerKiotAuthz } from './authz.js';
import { systemInfoAction } from './actions/system-info.js';

export const APP_ID = 'open-kiot';
export const APP_VERSION = '0.0.0';

// [2026-12-01 10:40 PM Johnny Chu - Chu Hoàng Anh] P1-3 — thêm kiot.system.info (gác kiot:cau-hinh-xem); quyền đăng ký TRƯỚC khi gắn action.
/** Action gắn vào máy chủ: action đọc công khai của lõi + action của Kiot. */
export const ACTIONS: AnyActionDef[] = [aboutMetaAction as AnyActionDef, systemInfoAction as AnyActionDef];

export async function buildApp(opts: { logger?: boolean } = {}): Promise<FastifyInstance> {
  registerKiotAuthz();
  const unknown = unknownActionPermissions();
  if (unknown.length) throw new Error(`Action khai quyền chưa đăng ký: ${unknown.map((u) => `${u.action} → ${u.permission}`).join(', ')}`);
  const app = Fastify({ logger: opts.logger ?? false });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerRequestContext(app);
  registerErrorHandler(app);

  app.get('/api/v1/system/health', { config: { public: true } }, async () => ({ ok: true, data: { app: APP_ID, version: APP_VERSION } }));
  app.get('/api/v1/system/health/ready', { config: { public: true } }, async (_req, reply) => {
    const pending = await pendingMigrations(pool, { sources: MIGRATION_SOURCES });
    if (pending.length) {
      return reply.code(503).send({ ok: false, error: { code: 'SCHEMA_NOT_READY', message: `Cơ sở dữ liệu còn ${pending.length} migration chưa áp — chạy pnpm api:migrate.`, details: { pending } } });
    }
    return { ok: true, data: { app: APP_ID, version: APP_VERSION, schema: 'ready' } };
  });

  await app.register(authPlugin);
  mountActions(app, ACTIONS);
  return app;
}
