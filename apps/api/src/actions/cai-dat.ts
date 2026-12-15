// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:33 PM Johnny Chu - Chu Hoàng Anh] P3-1b — xem / đổi chính sách tồn của cửa hàng (bizcity.kiot.stock_policy).
//   Đi qua đường đọc / ghi chuẩn của lõi (getSetting / setSetting: phiên bản, lý do, nhật ký trước / sau) nhưng chỉ đòi quyền của Kiot,
//   không cấp settings:write (quyền đó sửa được mọi khoá của lõi) cho quản lý cửa hàng.
import { z } from 'zod';
import { defineAction } from '@bizcity/platform/core/actions';
import { getSetting, setSetting } from '@bizcity/platform/core/settings';
import { asStockPolicy, STOCK_POLICY_KEY } from '../ban-hang/cai-dat.js';

const PATH = '/api/v1/kiot/cai-dat/chinh-sach-ton';
const Policy = z.enum(['block', 'allow_negative']);
const out = z.object({ value: Policy, version: z.number() });
type Db = Parameters<typeof getSetting>[0];

export const stockPolicyGetAction = defineAction({
  id: 'kiot.stock-policy.get',
  title: 'Xem chính sách tồn khi bán',
  permission: 'kiot:ban-hang-xem',
  effect: 'read',
  idempotency: 'natural',
  input: z.object({}),
  output: out,
  expose: { http: { method: 'GET', path: PATH }, mcp: false, ai: 'read' },
  async handler(ctx) {
    const r = await getSetting(ctx.data.tx as unknown as Db, ctx.tenant.id, STOCK_POLICY_KEY);
    return { value: asStockPolicy(r.value), version: r.configVersion };
  },
});

export const stockPolicySetAction = defineAction({
  id: 'kiot.stock-policy.set',
  title: 'Đổi chính sách tồn khi bán',
  permission: 'kiot:ton-kho-sua',
  effect: 'write',
  idempotency: 'required',
  sideEffects: ['settings'],
  input: z.object({ value: Policy, reason: z.string().trim().min(1).max(500) }),
  output: out,
  expose: { http: { method: 'PUT', path: PATH }, mcp: false, ai: 'deny' },
  async handler(ctx, input) {
    const r = await setSetting(ctx.data.tx as unknown as Db, { tenantId: ctx.tenant.id, actor: ctx.actor.id, can: (p) => ctx.can(p as `${string}:${string}`) },
      STOCK_POLICY_KEY, { value: input.value, reason: input.reason });
    return { value: asStockPolicy(r.value), version: r.configVersion };
  },
});
