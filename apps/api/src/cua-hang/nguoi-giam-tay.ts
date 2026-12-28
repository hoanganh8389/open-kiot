// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-28 07:45 PM Johnny Chu - Chu Hoàng Anh] L2-GIAM-TAY — chọn đích danh nhân viên được giảm tay, tặng quà ngoài chương trình; máy chủ kiểm lại ở mỗi đơn (assertManualRight). ADAPT open-ketoan modules/pos/api/manual-promo.ts: cấp, thu từng người thay vì lưu cả danh sách, chọn từ tài khoản của cửa hàng.
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction, type ActionContext } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { MANUAL_PROMO_ALL_KEY, switchOn } from '../ban-hang/cai-dat.js';
import type { Tx } from '../ban-hang/nap.js';

const PATH = '/api/v1/kiot/cai-dat/nguoi-giam-tay';
const txOf = (ctx: ActionContext) => ctx.data.tx as unknown as Tx;
const user = z.object({ id: z.string(), name: z.string(), email: z.string(), active: z.boolean(), allowed: z.boolean(), granted_by: z.string(), granted_at: z.string().nullable() });
const count = async (ctx: ActionContext): Promise<number> => (await sql<{ n: number }>`SELECT count(*)::int AS n FROM kiot_giam_tay_nguoi WHERE tenant_id = ${ctx.tenant.id}::bigint`.execute(txOf(ctx))).rows[0]!.n;

/** Người đang gọi có tên trong danh sách. */
export async function manualListed(tx: Tx, tenantId: string, actor: string): Promise<boolean> {
  return (await sql`SELECT 1 FROM kiot_giam_tay_nguoi WHERE tenant_id = ${tenantId}::bigint AND nguoi = ${actor}`.execute(tx)).rows.length > 0;
}
/** Được giảm tay, tặng quà ngoài chương trình: vai trò có quyền, có tên trong danh sách, hoặc cửa hàng mở cho mọi nhân viên. */
export const mayManual = async (ctx: ActionContext): Promise<boolean> =>
  ctx.can('kiot:chiet-khau-sua') || (await manualListed(txOf(ctx), ctx.tenant.id, ctx.actor.id)) || switchOn(ctx.data.tx as never, ctx.tenant.id, MANUAL_PROMO_ALL_KEY);

export const manualStaffListAction = defineAction({
  id: 'kiot.manual-staff.list', title: 'Xem ai được giảm tay, tặng quà ngoài chương trình', permission: 'kiot:cau-hinh-xem', effect: 'read', idempotency: 'natural',
  input: z.object({ q: z.string().max(100).default(''), page: z.coerce.number().int().min(1).default(1), size: z.coerce.number().int().min(1).max(200).default(50) }),
  output: z.object({ allowed: z.number().int(), users: z.array(user), total: z.number().int(), page: z.number().int(), size: z.number().int() }),
  expose: { http: { method: 'GET', path: PATH }, mcp: false, ai: 'deny' },
  async handler(ctx, i) {
    const like = `%${i.q.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const { rows } = await sql<Omit<z.infer<typeof user>, 'granted_at'> & { granted_at: Date | null; total: number }>`
      SELECT u.id::text AS id, coalesce(u.full_name, '') AS name, u.email, u.is_active AS active, g.nguoi IS NOT NULL AS allowed, coalesce(nullif(g.granted_by_name, ''), g.granted_by, '') AS granted_by, g.granted_at, count(*) OVER ()::int AS total
      FROM users u LEFT JOIN kiot_giam_tay_nguoi g ON g.tenant_id = u.tenant_id AND g.nguoi = 'user:' || u.id
      WHERE u.tenant_id = ${ctx.tenant.id}::bigint AND (u.full_name ILIKE ${like} OR u.email ILIKE ${like})
      ORDER BY (g.nguoi IS NULL), lower(coalesce(u.full_name, u.email)), u.id LIMIT ${i.size} OFFSET ${(i.page - 1) * i.size}`.execute(txOf(ctx));
    return { allowed: await count(ctx), users: rows.map(({ total: _t, granted_at, ...u }) => ({ ...u, granted_at: granted_at?.toISOString() ?? null })), total: rows[0]?.total ?? 0, page: i.page, size: i.size };
  },
});

export const manualStaffSetAction = defineAction({
  id: 'kiot.manual-staff.set', title: 'Cấp hoặc thu quyền giảm tay, tặng quà ngoài chương trình', permission: 'kiot:cau-hinh-sua', effect: 'write', idempotency: 'required', sideEffects: ['settings'],
  input: z.object({ user_id: z.string().regex(/^\d{1,18}$/), allow: z.boolean() }), output: z.object({ allowed: z.number().int() }),
  expose: { http: { method: 'PUT', path: PATH }, mcp: false, ai: 'deny' }, branchOf: async () => null, evidence: { objectType: 'kiot.manual-staff', objectId: (i) => i.user_id },
  async handler(ctx, i) {
    const t = ctx.tenant.id, tx = txOf(ctx), who = `user:${i.user_id}`;
    if (i.allow) {
      const u = (await sql<{ active: boolean }>`SELECT is_active AS active FROM users WHERE tenant_id = ${t}::bigint AND id = ${i.user_id}::bigint`.execute(tx)).rows[0];
      if (!u) throw Errors.notFound(`người dùng ${i.user_id}`);
      if (!u.active) throw Errors.validation('Tài khoản này đã khoá', { code: 'USER_INACTIVE' });
      await sql`INSERT INTO kiot_giam_tay_nguoi (tenant_id, nguoi, granted_by, granted_by_name) VALUES (${t}::bigint, ${who}, ${ctx.actor.id}, ${ctx.actor.name.slice(0, 200)}) ON CONFLICT (tenant_id, nguoi) DO NOTHING`.execute(tx);
    } else await sql`DELETE FROM kiot_giam_tay_nguoi WHERE tenant_id = ${t}::bigint AND nguoi = ${who}`.execute(tx);
    return { allowed: await count(ctx) };
  },
});
