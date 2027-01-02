// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 12:23 PM Johnny Chu - Chu Hoàng Anh] P4-3, P4-4 — API gửi Kế toán: nối, tổng quan, hàng đợi, gửi lại, tạm dừng / tiếp tục, tự kiểm, đối soát ngày.
//   Hai action đầu và hai action cuối gọi Kế toán trong lúc người dùng chờ: hạn 10 giây mỗi lần gọi. Khoá API chỉ đi vào, không action nào trả ra.
// [2027-01-02 07:10 PM Johnny Chu - Chu Hoàng Anh] MCP-1 — mở lệnh ĐỌC cho trợ lý AI; lệnh ghi giữ nguyên deny.
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction, type ActionContext } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { setSetting } from '@bizcity/platform/core/settings';
import { CASH_DIFF_KEY, switchOn } from '../ban-hang/cai-dat.js';
import type { Tx } from '../ban-hang/nap.js';
import { KetoanApiAdapter, KetoanApiError } from '../ke-toan/http.js';
import { normalizeBaseUrl, pauseShop, readApiKey, resumeShop, saveConnection, shopConnection, type ShopConnection } from '../ke-toan/ket-noi.js';
import { listQueue, queueSummary, resend } from '../ke-toan/gui-lai.js';
import { DAY_RESULTS, reconcileDay } from '../ke-toan/doi-soat.js';
import { selfCheck } from '../ke-toan/tu-kiem.js';
import { DELIVERY_STATUSES } from '../ke-toan/trang-thai.js';

const BASE = '/api/v1/kiot/ke-toan';
const CALL_MS = 10_000;
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const txOf = (ctx: ActionContext) => ctx.data.tx as unknown as Tx;
const iso = (d: Date | null) => d?.toISOString() ?? null;
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

async function connected(ctx: ActionContext): Promise<{ shop: ShopConnection; port: KetoanApiAdapter }> {
  const shop = await shopConnection(txOf(ctx), ctx.tenant.id);
  const apiKey = shop && await readApiKey(txOf(ctx), ctx.tenant.id);
  if (!shop || !apiKey) throw Errors.conflict('Cửa hàng chưa nối Open Kế toán', { code: 'NOT_CONNECTED' });
  return { shop, port: new KetoanApiAdapter({ baseUrl: shop.base_url, apiKey, timeoutMs: CALL_MS }) };
}
const remoteError = (e: unknown): never => { if (e instanceof KetoanApiError) throw Errors.conflict(`Open Kế toán: ${e.message}`, { code: 'LEDGER_UNREACHABLE', cause_code: e.code }); throw e; };

const stateOut = z.object({ connected: z.boolean(), base_url: z.string().nullable(), remote_tenant: z.string().nullable(), connected_at: z.string().nullable(),
  sending: z.boolean(), paused_at: z.string().nullable(), pause_reason: z.string(), retry_at: z.string().nullable(), last_ok_at: z.string().nullable(), cash_diff_journal: z.boolean().describe('chốt ca lệch két thì gửi phiếu kế toán'),
  queue: z.object({ by_status: z.record(z.string(), z.number()), waiting: z.number(), attention: z.number(), held: z.number(), pending_over_24h: z.number(), oldest_waiting_seconds: z.number() }) });
async function state(ctx: ActionContext): Promise<z.infer<typeof stateOut>> {
  const s = await shopConnection(txOf(ctx), ctx.tenant.id);
  return { connected: Boolean(s), base_url: s?.base_url ?? null, remote_tenant: s?.remote_tenant ?? null, connected_at: iso(s?.connected_at ?? null), sending: s?.ready ?? false, paused_at: iso(s?.paused_at ?? null),
    pause_reason: s?.pause_reason ?? '', retry_at: s && !s.paused_at ? iso(s.open_until) : null, last_ok_at: iso(s?.last_ok_at ?? null), cash_diff_journal: await switchOn(txOf(ctx) as never, ctx.tenant.id, CASH_DIFF_KEY), queue: await queueSummary(txOf(ctx), ctx.tenant.id) };
}

export const ledgerStateAction = defineAction({
  id: 'kiot.ke-toan.get', title: 'Xem kết nối và hàng đợi gửi Open Kế toán',
  permission: 'kiot:ke-toan-xem', effect: 'read', idempotency: 'natural', input: z.object({}), output: stateOut,
  expose: { http: { method: 'GET', path: BASE }, mcp: true, ai: 'read' }, handler: (ctx) => state(ctx),
});

// Nhật ký chỉ che ô api_key: khoá dán nhầm vào ô khác phải bị từ chối ngay ở khuôn vào, trước khi lõi ghi nhật ký. Dạng khoá: open-silk@v0.9.15:packages/platform/src/core/security/password.ts:43
const noKey = (s: z.ZodString) => s.refine((v) => !/kt_[\w-]{20}/.test(v), 'Khoá API phải nhập ở ô Khoá API');
export const ledgerConnectAction = defineAction({
  id: 'kiot.ke-toan.noi', title: 'Nối cửa hàng với Open Kế toán',
  permission: 'kiot:cau-hinh-sua', effect: 'write', idempotency: 'required', sideEffects: ['settings'], secretInput: true,
  input: z.object({ base_url: noKey(z.string().trim().min(8).max(200)), remote_tenant: noKey(z.string().trim().min(1).max(64)), api_key: z.string().trim().max(500).regex(/^kt_[\w-]{20,}$/, 'Khoá API của Open Kế toán bắt đầu bằng kt_').optional() }), output: stateOut,
  expose: { http: { method: 'PUT', path: `${BASE}/ket-noi` }, mcp: false, ai: 'deny' },
  async handler(ctx, input) {
    const tx = txOf(ctx), old = await shopConnection(tx, ctx.tenant.id), baseUrl = normalizeBaseUrl(input.base_url);
    // khoá đang lưu chỉ được dùng lại với đúng địa chỉ cũ: không gửi khoá cũ tới máy chủ khác
    const apiKey = input.api_key ?? (old?.base_url === baseUrl ? await readApiKey(tx, ctx.tenant.id) : null);
    if (!apiKey) throw Errors.validation('Cần nhập khoá API của Open Kế toán', { code: 'API_KEY_REQUIRED' });
    if (old && old.remote_tenant !== input.remote_tenant) {
      const sent = await sql`SELECT 1 FROM kiot_accounting_delivery WHERE tenant_id = ${ctx.tenant.id}::bigint AND sent_count > 0 LIMIT 1`.execute(tx);
      if (sent.rows.length) throw Errors.conflict('Đã gửi chứng từ sang đơn vị cũ, không đổi sang đơn vị khác được', { code: 'REMOTE_TENANT_CHANGED', from: old.remote_tenant });
    }
    const info = await new KetoanApiAdapter({ baseUrl, apiKey, timeoutMs: CALL_MS }).tenantInfo().catch(remoteError);
    if (info.code !== input.remote_tenant) throw Errors.conflict(`Khoá API thuộc đơn vị "${info.code}", không phải đơn vị vừa nhập`, { code: 'REMOTE_TENANT_MISMATCH', actual: info.code });
    await saveConnection(tx, ctx.tenant.id, { baseUrl, remoteTenant: input.remote_tenant, ...(input.api_key ? { apiKey: input.api_key } : {}) }, ctx.actor.id);
    return state(ctx);
  },
});

const queueRow = z.object({ id: z.string(), doc_ref: z.string(), doc_type: z.string(), doc_no: z.string(), version: z.number(), business_date: z.string(), ledger: z.enum(['post', 'hold']), status: z.enum(DELIVERY_STATUSES),
  next_step: z.enum(['send', 'lookup', 'cancel', 'none']), cancelling: z.boolean().describe('đơn đã huỷ, Kế toán chưa xác nhận huỷ'), next_at: z.string().nullable(), attempts: z.number(), sent_count: z.number(), code: z.string(), message: z.string(), created_at: z.string(), settled_at: z.string().nullable() });
export const ledgerQueueAction = defineAction({
  id: 'kiot.ke-toan.hang-doi', title: 'Danh sách chứng từ gửi Open Kế toán',
  permission: 'kiot:ke-toan-xem', effect: 'read', idempotency: 'natural',
  input: z.object({ status: z.enum(DELIVERY_STATUSES).optional(), attention: z.enum(['true', 'false']).optional().describe('true = chỉ việc cần người xử lý'), date: day.optional(),
    before_id: z.string().regex(/^\d{1,18}$/).optional(), limit: z.coerce.number().int().min(1).max(200).default(50) }),
  output: z.object({ items: z.array(queueRow), next_before_id: z.string().nullable() }),
  expose: { http: { method: 'GET', path: `${BASE}/hang-doi` }, mcp: true, ai: 'read' },
  async handler(ctx, i) {
    const rows = await listQueue(txOf(ctx), ctx.tenant.id, { limit: i.limit + 1, attention: i.attention === 'true', ...(i.status ? { status: i.status } : {}), ...(i.date ? { date: i.date } : {}), ...(i.before_id ? { beforeId: i.before_id } : {}) });
    const page = rows.slice(0, i.limit);
    return { items: page.map((r) => ({ ...r, next_at: r.next_step === 'none' ? null : iso(r.next_at), created_at: r.created_at.toISOString(), settled_at: iso(r.settled_at) })), next_before_id: rows.length > i.limit ? page.at(-1)!.id : null };
  },
});

export const ledgerResendAction = defineAction({
  id: 'kiot.ke-toan.gui-lai', title: 'Gửi lại chứng từ sang Open Kế toán',
  permission: 'kiot:ke-toan-gui', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: z.object({ doc_refs: z.array(z.string().regex(/^kiot\.[a-z_-]+:\S{1,120}$/)).min(1).max(100) }),
  output: z.object({ results: z.array(z.object({ doc_ref: z.string(), result: z.enum(['queued', 'new_version', 'checking', 'refused']), version: z.number(), code: z.string(), message: z.string() })) }),
  expose: { http: { method: 'POST', path: `${BASE}/gui-lai` }, mcp: false, ai: 'deny' },
  async handler(ctx, input) {
    const results = [];
    for (const ref of [...new Set(input.doc_refs)].sort()) results.push(await resend(txOf(ctx), ctx.tenant.id, ref) ?? { doc_ref: ref, result: 'refused' as const, version: 0, code: 'NOT_IN_QUEUE', message: 'Chứng từ không có trong hàng đợi' });
    return { results };
  },
});

const needConnection = async (ctx: ActionContext) => { if (!await shopConnection(txOf(ctx), ctx.tenant.id)) throw Errors.conflict('Cửa hàng chưa nối Open Kế toán', { code: 'NOT_CONNECTED' }); };
export const ledgerPauseAction = defineAction({
  id: 'kiot.ke-toan.tam-dung', title: 'Tạm dừng gửi chứng từ sang Open Kế toán',
  permission: 'kiot:ke-toan-gui', effect: 'write', idempotency: 'natural', sideEffects: ['settings'], input: z.object({ reason: z.string().trim().min(3).max(250).default('Tạm dừng từ màn quản trị') }), output: stateOut,
  expose: { http: { method: 'POST', path: `${BASE}/tam-dung` }, mcp: false, ai: 'deny' },
  async handler(ctx, input) { await needConnection(ctx); await pauseShop(txOf(ctx), ctx.tenant.id, input.reason, ctx.actor.id); return state(ctx); },
});
export const ledgerResumeAction = defineAction({
  id: 'kiot.ke-toan.tiep-tuc', title: 'Tiếp tục gửi chứng từ sang Open Kế toán',
  permission: 'kiot:ke-toan-gui', effect: 'write', idempotency: 'natural', sideEffects: ['settings'], input: z.object({}), output: stateOut,
  expose: { http: { method: 'POST', path: `${BASE}/tiep-tuc` }, mcp: false, ai: 'deny' },
  async handler(ctx) { await needConnection(ctx); await resumeShop(txOf(ctx), ctx.tenant.id, ctx.actor.id); return state(ctx); },
});

// [2026-12-28 08:54 AM Johnny Chu - Chu Hoàng Anh] L3-LECH-KET — công tắc của open-ketoan BH17 "Lập phiếu chênh lệch két"
export const ledgerCashDiffAction = defineAction({
  id: 'kiot.ke-toan.lech-ket.set', title: 'Bật hoặc tắt gửi chênh lệch két sang Kế toán',
  permission: 'kiot:cau-hinh-sua', effect: 'write', idempotency: 'required', sideEffects: ['settings'],
  input: z.object({ cash_diff_journal: z.boolean(), reason: z.string().trim().min(3).max(500).default('Đổi ở màn Kết nối Kế toán') }), output: stateOut,
  expose: { http: { method: 'PUT', path: `${BASE}/lech-ket` }, mcp: false, ai: 'deny' },
  async handler(ctx, input) {
    await setSetting(txOf(ctx) as never, { tenantId: ctx.tenant.id, actor: ctx.actor.id, can: (p) => ctx.can(p as `${string}:${string}`) }, CASH_DIFF_KEY, { value: input.cash_diff_journal ? 'on' : 'off', reason: input.reason });
    return state(ctx);
  },
});

export const ledgerCheckAction = defineAction({
  id: 'kiot.ke-toan.tu-kiem', title: 'Tự kiểm kết nối Open Kế toán',
  permission: 'kiot:ke-toan-xem', effect: 'read', idempotency: 'none', input: z.object({}),
  output: z.object({ ok: z.boolean(), checks: z.array(z.object({ code: z.string(), level: z.enum(['ok', 'warn', 'fail']), message: z.string() })) }),
  expose: { http: { method: 'POST', path: `${BASE}/tu-kiem` }, mcp: false, ai: 'read' },
  async handler(ctx) {
    const { shop, port } = await connected(ctx);
    const checks = await selfCheck(txOf(ctx), ctx.tenant.id, shop, port, today());
    return { ok: checks.every((c) => c.level !== 'fail'), checks };
  },
});

export const ledgerReconcileAction = defineAction({
  id: 'kiot.ke-toan.doi-soat', title: 'Đối soát một ngày bán với Open Kế toán',
  permission: 'kiot:ke-toan-xem', effect: 'read', idempotency: 'none', input: z.object({ date: day }),
  output: z.object({ date: z.string(), ok: z.boolean(), counts: z.record(z.enum(DAY_RESULTS), z.number()), sale_total: z.string(), return_total: z.string(), posted_sale_total: z.string(), posted_return_total: z.string(), receipt_total: z.string(), posted_receipt_total: z.string(), transfer_total: z.string(), posted_transfer_total: z.string(),
    differences: z.array(z.object({ doc_ref: z.string(), doc_no: z.string(), result: z.enum(DAY_RESULTS), kiot_total: z.string().nullable(), ledger_total: z.string().nullable() })) }),
  expose: { http: { method: 'GET', path: `${BASE}/doi-soat` }, mcp: false, ai: 'read' },
  async handler(ctx, input) {
    const { port } = await connected(ctx);
    return reconcileDay(txOf(ctx), ctx.tenant.id, input.date, port).catch(remoteError);
  },
});
