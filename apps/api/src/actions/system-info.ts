// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:40 PM Johnny Chu - Chu Hoàng Anh] P1-3 — action đọc đầu tiên có gác quyền (kiot:cau-hinh-xem): phiên bản app + lõi + sổ quyền của Kiot.
//   Dùng để kiểm đường quyền đầu-cuối (401 không khoá, 403 thiếu quyền, 200 đủ quyền) và cho màn cấu hình ở P1-4.
import { z } from 'zod';
import { defineAction } from '@bizcity/platform/core/actions';
import { listModulePermissions } from '@bizcity/platform/core/auth';
import { readAbout } from '@bizcity/platform/core/about';
import { KIOT_MODULE } from '../authz.js';

export const systemInfoAction = defineAction({
  id: 'kiot.system.info',
  title: 'Thông tin hệ thống Kiot',
  permission: 'kiot:cau-hinh-xem',
  effect: 'read',
  idempotency: 'none',
  input: z.object({}),
  output: z.object({
    app: z.string(),
    openSilk: z.string(),
    permissions: z.array(z.object({ key: z.string(), label: z.string(), risk: z.enum(['low', 'high']) })),
  }),
  expose: { http: { method: 'GET', path: '/api/v1/kiot/system/info' }, mcp: true, ai: 'read' },
  async handler() {
    const about = readAbout();
    const permissions = listModulePermissions()
      .filter((p) => p.module === KIOT_MODULE)
      .map((p) => ({ key: p.key, label: p.label, risk: p.risk ?? 'low' }));
    return { app: 'open-kiot', openSilk: about.openSilk.version, permissions };
  },
});
