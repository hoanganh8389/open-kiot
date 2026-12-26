// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — xem / đổi trạng thái cắt chuyển Open POS → Kiot của cửa hàng (ADR-0010, Bổ sung 26/12).
//   Lưu bằng cài đặt lõi bizcity.kiot.cutover (phiên bản, lý do, nhật ký trước / sau); luật chuyển ở retail-kernel (checkTransition).
//   Điều kiện vào kiot (ca POS đóng, hàng chờ = 0, lượt đối soát) do người chuyển KHAI — Kiot chưa tự kiểm được ở Kế toán; khai ghi vào lý do của phiên bản.
//   Hai người đổi cùng lúc: setSetting trả `before`; lệch trạng thái vừa kiểm ⇒ CUTOVER_RACE, giao dịch quay lui.
import { z } from 'zod';
import { defineAction } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { getSetting, setSetting } from '@bizcity/platform/core/settings';
import { CUTOVER_STATES, allowedNext, capabilitiesOf, checkTransition } from '@open-kiot/retail-kernel';
import { asCutoverState, cutoverAt, CUTOVER_KEY, QUAY_SCOPE } from '../ban-hang/cai-dat.js';
import { sql } from 'kysely';

const PATH = '/api/v1/kiot/cai-dat/cat-chuyen';
const State = z.enum(CUTOVER_STATES);
// [2026-12-26 11:48 PM Johnny Chu - Chu Hoàng Anh] SR-K4B — quay: mã quầy (vắng = cả cửa hàng); scope cho biết giá trị đang lấy từ quầy, cửa hàng hay mặc định
const Quay = z.string().regex(/^[A-Z0-9_.-]{1,20}$/).optional();
const out = z.object({
  quay: z.string().nullable(), scope: z.enum(['tenant', 'kiot_quay', 'default']),
  state: State, version: z.number(), sell: z.boolean(), post: z.boolean(), allowed_next: z.array(State),
});
type Db = Parameters<typeof getSetting>[0];

const view = (quay: string | null, scope: 'tenant' | 'kiot_quay' | 'default', state: z.infer<typeof State>, version: number) =>
  ({ quay, scope, state, version, ...capabilitiesOf(state), allowed_next: [...allowedNext(state)] });

// [2026-12-26 11:48 PM Johnny Chu - Chu Hoàng Anh] SR-K4B — mã quầy ⇒ id (định danh cho bậc cài đặt). Quầy không có / đã lưu trữ ⇒ 404.
async function quayId(db: Db, tenantId: string, code: string | undefined): Promise<string | null> {
  if (!code) return null;
  const r = await sql<{ id: string }>`SELECT id::text AS id FROM kiot_quay WHERE tenant_id = ${tenantId}::bigint AND code = ${code} AND archived_at IS NULL`.execute(db as never);
  if (!r.rows[0]) throw Errors.notFound(`quầy ${code}`);
  return r.rows[0].id;
}

export const cutoverGetAction = defineAction({
  id: 'kiot.cutover.get',
  title: 'Xem trạng thái chuyển từ Open POS sang Kiot',
  permission: 'kiot:cau-hinh-xem',
  effect: 'read',
  idempotency: 'natural',
  input: z.object({ quay: Quay }),
  output: out,
  expose: { http: { method: 'GET', path: PATH }, mcp: false, ai: 'read' },
  async handler(ctx, input) {
    const db = ctx.data.tx as unknown as Db;
    const r = await cutoverAt(db, ctx.tenant.id, await quayId(db, ctx.tenant.id, input.quay));
    return view(input.quay ?? null, r.scope, r.state, r.configVersion);
  },
});

export const cutoverSetAction = defineAction({
  id: 'kiot.cutover.set',
  title: 'Đổi trạng thái chuyển từ Open POS sang Kiot',
  permission: 'kiot:cau-hinh-sua',
  effect: 'write',
  idempotency: 'required',
  sideEffects: ['settings'],
  input: z.object({
    quay: Quay,
    /** Trạng thái màn hình đang thấy; khác trạng thái thật ⇒ CUTOVER_STALE. */
    from: State,
    to: State,
    reason: z.string().trim().min(1).max(300),
    facts: z.object({
      pos_shifts_closed: z.boolean().optional(),
      pos_pending_posting: z.number().int().min(0).optional(),
      reconciliation_run_id: z.string().trim().min(1).max(120).optional(),
    }).default({}),
  }),
  output: out,
  expose: { http: { method: 'PUT', path: PATH }, mcp: false, ai: 'deny' },
  async handler(ctx, input) {
    const db = ctx.data.tx as unknown as Db;
    const qid = await quayId(db, ctx.tenant.id, input.quay);
    const current = (await cutoverAt(db, ctx.tenant.id, qid)).state;
    if (current !== input.from) {
      throw Errors.conflict(`Trạng thái đã đổi thành ${current} — tải lại rồi làm lại`, { code: 'CUTOVER_STALE', state: current });
    }
    const f = input.facts;
    const d = checkTransition(current, input.to, { posShiftsClosed: f.pos_shifts_closed, posPendingPosting: f.pos_pending_posting, reconciliationRunId: f.reconciliation_run_id });
    if (!d.ok) throw Errors.conflict(d.message, { code: d.code, state: current, allowed_next: [...allowedNext(current)] });
    const facts = Object.keys(f).length ? ` · khai: ${JSON.stringify(f)}` : '';
    const r = await setSetting(db, { tenantId: ctx.tenant.id, actor: ctx.actor.id, can: (p) => ctx.can(p as `${string}:${string}`) },
      CUTOVER_KEY, { value: input.to, reason: `${input.quay ? `quầy ${input.quay}: ` : ''}${current} → ${input.to}: ${input.reason}${facts}`, ...(qid ? { scope: QUAY_SCOPE, scopeId: qid } : {}) });
    const before = r.before === undefined || r.before === null ? 'native' : asCutoverState(r.before); // chưa có phiên bản nào = mặc định
    if (before !== current) {
      throw Errors.conflict('Có người vừa đổi trạng thái cùng lúc — tải lại rồi làm lại', { code: 'CUTOVER_RACE' });
    }
    return view(input.quay ?? null, qid ? 'kiot_quay' : 'tenant', asCutoverState(r.value), r.configVersion);
  },
});
