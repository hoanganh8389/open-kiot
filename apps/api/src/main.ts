// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P1-2 — điểm chạy API; cổng mặc định 8130 (8110/8120 open-cake, 8088 ketoan trên máy dev).
// [2026-12-14 09:32 PM Johnny Chu - Chu Hoàng Anh] P1-10 — khởi động / đóng theo runner của lõi: SIGTERM / SIGINT ⇒ thôi nhận yêu cầu, chờ yêu cầu dở, đóng pool rồi mới thoát.
import { createKiotServer } from './server.js';
import { enableDevAuth } from './dev-auth.js';

try {
  const server = await createKiotServer({ logger: true });
  if (await enableDevAuth()) server.app.log.warn('KIOT_DEV_AUTH=1 — đăng nhập dev bằng khoá API đang BẬT (chỉ máy dev)');
  for (const sig of ['SIGTERM', 'SIGINT'] as const) process.once(sig, () => { void server.close().then(() => process.exit(0), () => process.exit(1)); });
  await server.start({ port: Number(process.env.PORT ?? 8130), host: process.env.HOST ?? '127.0.0.1' });
  server.app.log.info({ state: server.status().state, checks: server.status().checks }, 'open-kiot đã chạy');
} catch (e) {
  const u = e as { name?: string; message: string; remedy?: string };
  if (u.name !== 'UarError') throw e;
  console.error(u.message + (u.remedy ? `\n  ${u.remedy}` : '')); // lỗi của runner có mã + cách sửa, không cần vết gọi
  process.exit(1);
}
