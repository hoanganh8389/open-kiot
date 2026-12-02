// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P1-2 — điểm chạy API; cổng mặc định 8130 (8110/8120 open-cake, 8088 ketoan trên máy dev).
import { buildApp } from './server.js';
import { enableDevAuth } from './dev-auth.js';

const port = Number(process.env.PORT ?? 8130);
const host = process.env.HOST ?? '127.0.0.1';
const app = await buildApp({ logger: true });
if (await enableDevAuth()) app.log.warn('KIOT_DEV_AUTH=1 — đăng nhập dev bằng khoá API đang BẬT (chỉ máy dev)');
await app.listen({ port, host });
