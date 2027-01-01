// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 10:35 AM Johnny Chu - Chu Hoàng Anh] L1-CACH-BAY — đưa lên main cùng màn chạm: "Đơn giản" trên máy bàn là màn chạm.
// [2026-12-28 08:07 PM Johnny Chu - Chu Hoàng Anh] L2-KIEU-BAY — hỏi một lần cửa hàng thích bày màn bán kiểu nào (open-pos@104b3075:includes/class-tgs-pos-pc-ux-choice.php:41-225). Đơn giản = bật màn có hình trên máy bàn, Nhiều thông tin = bảng.
//   Hệ cũ tắt hỏi từ 28/09/2026 vì nhân viên dễ bấm nhầm cho cả cửa hàng; ở đây cũng mặc định không hỏi, người có quyền cấu hình bật.
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction, type ActionContext } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { setSetting } from '@bizcity/platform/core/settings';
import { ASK_LAYOUT_KEY, switchOn, TOUCH_ON_PC_KEY } from '../ban-hang/cai-dat.js';
import type { Tx } from '../ban-hang/nap.js';

const PATH = '/api/v1/kiot/cai-dat/kieu-bay', CHOICES = ['simple', 'detail'] as const;
type Choice = (typeof CHOICES)[number];
type Db = Parameters<typeof switchOn>[0];
const out = z.object({ ask: z.boolean().describe('Máy bàn có hỏi khi cửa hàng chưa trả lời'), touch_on_pc: z.boolean().describe('Kiểu đang dùng trên máy bàn: true = màn có hình'), choice: z.enum(CHOICES).nullable().describe('Câu trả lời lúc đầu; null = chưa trả lời'), by_name: z.string(), at: z.string().nullable() });
const txOf = (ctx: ActionContext) => ctx.data.tx as unknown as Tx;
const first = async (tx: Tx, t: string) => (await sql<{ choice: Choice; by_name: string; at: string }>`SELECT choice, coalesce(nullif(chosen_by_name, ''), chosen_by) AS by_name, to_char(chosen_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS at FROM kiot_kieu_bay WHERE tenant_id = ${t}::bigint`.execute(tx)).rows[0];
async function read(ctx: ActionContext): Promise<z.infer<typeof out>> {
  const tx = txOf(ctx), t = ctx.tenant.id, a = await first(tx, t);
  return { ask: await switchOn(tx, t, ASK_LAYOUT_KEY), touch_on_pc: await switchOn(tx, t, TOUCH_ON_PC_KEY), choice: a?.choice ?? null, by_name: a?.by_name ?? '', at: a?.at ?? null };
}
/** Có hỏi người này không: đang bật hỏi, chưa ai trả lời, cửa hàng chưa tự bật màn có hình. Khổ màn thì máy bán tự xét. */
export async function layoutAsk(ctx: ActionContext, touchOnPc: boolean): Promise<boolean> {
  const tx = txOf(ctx), t = ctx.tenant.id;
  return !touchOnPc && ctx.can('kiot:ban-hang-lap') && (await switchOn(tx, t, ASK_LAYOUT_KEY)) && !(await first(tx, t));
}

export const layoutGetAction = defineAction({
  id: 'kiot.sale-layout.get', title: 'Xem kiểu bày màn bán cửa hàng đã chọn', permission: 'kiot:cau-hinh-xem', effect: 'read', idempotency: 'natural',
  input: z.object({}), output: out, expose: { http: { method: 'GET', path: PATH }, mcp: false, ai: 'read' }, handler: read,
});

export const layoutChooseAction = defineAction({
  id: 'kiot.sale-layout.choose', title: 'Trả lời kiểu bày màn bán', permission: 'kiot:ban-hang-lap', effect: 'write', idempotency: 'required', sideEffects: ['settings'],
  input: z.object({ choice: z.enum(CHOICES) }), output: out, expose: { http: { method: 'POST', path: PATH }, mcp: false, ai: 'deny' }, evidence: { objectType: 'kiot.sale-layout', objectId: () => 'cua-hang' },
  async handler(ctx, { choice }) {
    const tx = txOf(ctx), t = ctx.tenant.id;
    if (!(await switchOn(tx, t, ASK_LAYOUT_KEY))) throw Errors.conflict('Cửa hàng không hỏi kiểu bày màn bán', { code: 'LAYOUT_ASK_OFF' });
    const { rows } = await sql`INSERT INTO kiot_kieu_bay (tenant_id, choice, chosen_by, chosen_by_name) VALUES (${t}::bigint, ${choice}, ${ctx.actor.id}, ${ctx.actor.name ?? ''}) ON CONFLICT (tenant_id) DO NOTHING RETURNING 1`.execute(tx);
    if (!rows.length) throw Errors.conflict('Cửa hàng đã chọn kiểu bày màn bán rồi. Muốn đổi thì vào Thiết lập.', { code: 'LAYOUT_ANSWERED' });
    // Người có quyền cấu hình đã bật hỏi tức là giao câu này cho người đứng quầy, nên không đòi thêm quyền sửa cấu hình
    await setSetting(tx as unknown as Db, { tenantId: t, actor: ctx.actor.id, can: () => true }, TOUCH_ON_PC_KEY, { value: choice === 'simple' ? 'on' : 'off', reason: 'Trả lời câu hỏi kiểu bày màn bán' });
    return read(ctx);
  },
});

export const layoutAskSetAction = defineAction({
  id: 'kiot.sale-layout.ask', title: 'Bật tắt hỏi kiểu bày màn bán', permission: 'kiot:cau-hinh-sua', effect: 'write', idempotency: 'required', sideEffects: ['settings'],
  input: z.object({ ask: z.boolean(), reason: z.string().trim().min(3).max(500) }), output: out, expose: { http: { method: 'PUT', path: PATH }, mcp: false, ai: 'deny' }, evidence: { objectType: 'kiot.sale-layout', objectId: () => 'cua-hang' },
  async handler(ctx, { ask, reason }) {
    await setSetting(ctx.data.tx as unknown as Db, { tenantId: ctx.tenant.id, actor: ctx.actor.id, can: (p) => ctx.can(p as `${string}:${string}`) }, ASK_LAYOUT_KEY, { value: ask ? 'on' : 'off', reason });
    return read(ctx);
  },
});
