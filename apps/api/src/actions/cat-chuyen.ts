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
import { asCutoverState, CUTOVER_KEY } from '../ban-hang/cai-dat.js';

const PATH = '/api/v1/kiot/cai-dat/cat-chuyen';
const State = z.enum(CUTOVER_STATES);
const out = z.object({
  state: State, version: z.number(), sell: z.boolean(), post: z.boolean(), allowed_next: z.array(State),
});
type Db = Parameters<typeof getSetting>[0];

const view = (state: z.infer<typeof State>, version: number) =>
  ({ state, version, ...capabilitiesOf(state), allowed_next: [...allowedNext(state)] });

export const cutoverGetAction = defineAction({
  id: 'kiot.cutover.get',
  title: 'Xem trạng thái chuyển từ Open POS sang Kiot',
  permission: 'kiot:cau-hinh-xem',
  effect: 'read',
  idempotency: 'natural',
  input: z.object({}),
  output: out,
  expose: { http: { method: 'GET', path: PATH }, mcp: false, ai: 'read' },
  async handler(ctx) {
    const r = await getSetting(ctx.data.tx as unknown as Db, ctx.tenant.id, CUTOVER_KEY);
    return view(asCutoverState(r.value), r.configVersion);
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
    const current = asCutoverState((await getSetting(db, ctx.tenant.id, CUTOVER_KEY)).value);
    if (current !== input.from) {
      throw Errors.conflict(`Trạng thái đã đổi thành ${current} — tải lại rồi làm lại`, { code: 'CUTOVER_STALE', state: current });
    }
    const f = input.facts;
    const d = checkTransition(current, input.to, { posShiftsClosed: f.pos_shifts_closed, posPendingPosting: f.pos_pending_posting, reconciliationRunId: f.reconciliation_run_id });
    if (!d.ok) throw Errors.conflict(d.message, { code: d.code, state: current, allowed_next: [...allowedNext(current)] });
    const facts = Object.keys(f).length ? ` · khai: ${JSON.stringify(f)}` : '';
    const r = await setSetting(db, { tenantId: ctx.tenant.id, actor: ctx.actor.id, can: (p) => ctx.can(p as `${string}:${string}`) },
      CUTOVER_KEY, { value: input.to, reason: `${current} → ${input.to}: ${input.reason}${facts}` });
    const before = r.before === undefined || r.before === null ? 'native' : asCutoverState(r.before); // chưa có phiên bản nào = mặc định
    if (before !== current) {
      throw Errors.conflict('Có người vừa đổi trạng thái cùng lúc — tải lại rồi làm lại', { code: 'CUTOVER_RACE' });
    }
    return view(asCutoverState(r.value), r.configVersion);
  },
});
