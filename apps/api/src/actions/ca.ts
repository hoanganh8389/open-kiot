// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 10:02 AM Johnny Chu - Chu Hoàng Anh] POS-CA — ca bán theo quầy (OpenPOS /pos/shifts/current|open|close; máy chủ thật ở open-ketoan modules/pos pos.shift.*).
//   kiot.ca.current: ca đang mở của quầy + số liệu tới lúc này (không có ca mở ⇒ 404 như OpenPOS).
//   kiot.ca.open: mở ca với tiền đầu ca; quầy đã có ca mở ⇒ 409 SHIFT_ALREADY_OPEN (khoá theo quầy, chống hai người mở cùng lúc).
//   kiot.ca.close: chốt ca — đếm két (có thể theo mệnh giá; Σ phải = tiền đếm được), phải có, chênh lệch, biên bản lưu trong ca. Ca đã chốt ⇒ 409 SHIFT_CLOSED.
//   Số liệu lấy từ đơn của quầy trong khoảng mở → chốt; tiền là chuỗi, tính bằng retail-kernel (bigint).
// [2027-01-02 07:10 PM Johnny Chu - Chu Hoàng Anh] MCP-1 — mở lệnh ĐỌC cho trợ lý AI; lệnh ghi giữ nguyên deny.
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { cashCountTotal, cashDifference, fromScaled, shiftNumbers, ShiftRuleError, toScaled, type ShiftSale } from '@open-kiot/retail-kernel';
import { assertCounterStaff, loadQuay, quayBranch, type Tx } from '../ban-hang/nap.js';
import { getSetting, setSetting } from '@bizcity/platform/core/settings';
import { REQUIRE_SHIFT_KEY } from '../ban-hang/cai-dat.js';
import { offlinePending } from '../ban-mat-mang/ly-do.js';
import { shiftTransfers } from '../quy/ket-quay.js';

type Db = Parameters<typeof getSetting>[0];
/** Cài đặt bắt buộc mở ca của cửa hàng; giá trị lạ ⇒ off (giữ hành vi bán cũ). */
export const requireShift = async (db: Db, tenantId: string): Promise<boolean> => (await getSetting(db, tenantId, REQUIRE_SHIFT_KEY)).value === 'on';

export const caRuleGetAction = defineAction({
  id: 'kiot.ca.rule.get', title: 'Xem cài đặt bắt buộc mở ca',
  permission: 'kiot:cau-hinh-xem', effect: 'read', idempotency: 'natural',
  input: z.object({}), output: z.object({ require_shift: z.boolean() }),
  expose: { http: { method: 'GET', path: '/api/v1/kiot/ca/bat-buoc' }, mcp: false, ai: 'read' },
  async handler(ctx) { return { require_shift: await requireShift(ctx.data.tx as unknown as Db, ctx.tenant.id) }; },
});

export const caRuleSetAction = defineAction({
  id: 'kiot.ca.rule.set', title: 'Đổi cài đặt bắt buộc mở ca',
  permission: 'kiot:cau-hinh-sua', effect: 'write', idempotency: 'required', sideEffects: ['settings'],
  input: z.object({ require_shift: z.boolean(), reason: z.string().min(3).max(500) }), output: z.object({ require_shift: z.boolean() }),
  expose: { http: { method: 'PUT', path: '/api/v1/kiot/ca/bat-buoc' }, mcp: false, ai: 'deny' },
  async handler(ctx, input) {
    const db = ctx.data.tx as unknown as Db;
    await setSetting(db, { tenantId: ctx.tenant.id, actor: ctx.actor.id, can: (p) => ctx.can(p as `${string}:${string}`) },
      REQUIRE_SHIFT_KEY, { value: input.require_shift ? 'on' : 'off', reason: input.reason });
    return { require_shift: await requireShift(db, ctx.tenant.id) };
  },
});

const BASE = '/api/v1/kiot/ca';
/** Chuẩn hoá chuỗi tiền (bỏ số 0 thừa) theo quy ước retail-kernel. */
const money = (v: string) => fromScaled(toScaled(v, 2), 2);
const DEC = z.string().regex(/^\d+(\.\d{1,2})?$/, 'Số tiền dạng chuỗi, không âm, tối đa 2 số lẻ');
const Quay = z.string().regex(/^[A-Z0-9_.-]{1,20}$/);
const methodOut = z.object({ method: z.string(), amount: z.string() });
const summaryOut = z.object({
  ca_id: z.string(), quay: z.string(), status: z.enum(['open', 'closed']), opened_at: z.string(), opened_by: z.string(), opened_by_name: z.string(), opening_cash: z.string(),
  order_count: z.number(), total: z.string(), by_payment: z.array(methodOut), cash_sales: z.string(), return_count: z.number(), cash_refunds: z.string(), expected_cash: z.string(),
  debt_sales: z.string(), debt_order_count: z.number(), debt_collected: z.array(methodOut), cash_debt_collected: z.string(), // thu nợ: L2-TNO
  /** Tiền ship thu hộ trong ca, đã nằm trong by_payment; phiếu chốt cũ không có. */ ship_collected: z.string().optional(), // L2-SHIP
  // [2026-12-28 06:00 PM Johnny Chu - Chu Hoàng Anh] L3-CA-CHUYEN-TIEN — tiền mặt chuyển khỏi két trong ca, đã trừ ở expected_cash; phiếu chốt cũ không có
  /** Chi nhánh của quầy; phiếu chốt cũ không có. */ chi_nhanh: z.string().optional(), cash_transfer_out: z.string().optional(), cash_transfers: z.array(z.object({ transfer_ref: z.string(), transfer_no: z.string(), amount: z.string() })).optional(),
  // [2026-12-27 12:00 PM Johnny Chu - Chu Hoàng Anh] L2-HUY — việc dở của ca: đơn còn chờ tiền QR; còn việc dở thì chốt ca phải chọn chốt bất chấp và ghi lý do
  blockers: z.array(z.object({ kind: z.literal('awaiting_payment'), ref: z.string(), message: z.string() })),
});
export const reportOut = summaryOut.extend({
  closed_at: z.string(), closed_by: z.string(), closed_by_name: z.string(), counted_cash: z.string(), difference: z.string(), note: z.string(), forced: z.boolean(),
  cash_count: z.array(z.object({ denom: z.number(), qty: z.number() })).nullable(), cash_other: z.string().nullable(), offline_pending: offlinePending.nullable().optional(),
});

interface CaRow { id: string; quay_id: string; quay: string; chi_nhanh: string; status: 'open' | 'closed'; opened_at: Date; opened_by: string; opened_by_name: string; opening_cash: string; closed_at: Date | null; report: unknown }

export const caSelect = (tx: Tx, tenantId: string, where: ReturnType<typeof sql>) => sql<CaRow>`
  SELECT c.id::text, c.quay_id::text, q.code AS quay, q.chi_nhanh, c.status, c.opened_at, c.opened_by, c.opened_by_name, c.opening_cash::text, c.closed_at, c.report
    FROM kiot_ca c JOIN kiot_quay q ON q.id = c.quay_id AND q.tenant_id = c.tenant_id
   WHERE c.tenant_id = ${tenantId}::bigint AND ${where}`.execute(tx);

/** Ca đang mở của một quầy (theo id quầy) — dùng cả ở bán hàng (bắt buộc mở ca). */
export async function openCaOf(tx: Tx, tenantId: string, quayId: string, lock = false): Promise<CaRow | null> {
  const r = await sql<CaRow>`SELECT c.id::text, c.quay_id::text, '' AS quay, '' AS chi_nhanh, c.status, c.opened_at, c.opened_by, c.opened_by_name, c.opening_cash::text, c.closed_at, c.report
    FROM kiot_ca c WHERE c.tenant_id = ${tenantId}::bigint AND c.quay_id = ${quayId}::bigint AND c.status = 'open' ${lock ? sql`FOR UPDATE` : sql``}`.execute(tx);
  return r.rows[0] ?? null;
}

async function summaryOf(tx: Tx, tenantId: string, c: CaRow, until: Date | null) {
  const sales = (await sql<{ sale_no: string; sale_status: string; total: string; debt: string; payments: { method: string; amount: string }[]; ship: { method: string; amount: string }[] }>`
    SELECT s.sale_no, s.sale_status, s.total::text, s.debt_total::text AS debt,
           coalesce((SELECT json_agg(json_build_object('method', p.method_code, 'amount', p.amount::text) ORDER BY p.id, p.n)
                       FROM kiot_sale_payment_hl p WHERE p.tenant_id = s.tenant_id AND p.sale_id = s.id), '[]'::json) AS payments,
           coalesce((SELECT json_agg(json_build_object('method', h.method_code, 'amount', h.amount::text) ORDER BY h.seq) FROM kiot_sale_ship h WHERE h.tenant_id = s.tenant_id AND h.sale_id = s.id), '[]'::json) AS ship
      FROM kiot_sale s
     WHERE s.tenant_id = ${tenantId}::bigint AND s.quay_id = ${c.quay_id}::bigint AND s.created_at >= ${c.opened_at}
       AND (${until}::timestamptz IS NULL OR s.created_at <= ${until}::timestamptz)`.execute(tx)).rows;
  // [2026-12-27 10:38 AM Johnny Chu - Chu Hoàng Anh] POS-TR — tiền hoàn của phiếu trả lập ở quầy này trong ca (tiền mặt trừ vào két phải có)
  const refunds = (await sql<{ method: string; amount: string }>`
    SELECT r.refund_method AS method, r.total::text AS amount FROM kiot_return r
     WHERE r.tenant_id = ${tenantId}::bigint AND r.quay_id = ${c.quay_id}::bigint AND r.created_at >= ${c.opened_at}
       AND (${until}::timestamptz IS NULL OR r.created_at <= ${until}::timestamptz) ORDER BY r.id`.execute(tx)).rows;
  const collections = (await sql<{ method: string; amount: string }>`SELECT method_code AS method, amount::text FROM kiot_debt_receipt_hl d
     WHERE d.tenant_id = ${tenantId}::bigint AND d.quay_id = ${c.quay_id}::bigint AND d.created_at >= ${c.opened_at} AND (${until}::timestamptz IS NULL OR d.created_at <= ${until}::timestamptz)`.execute(tx)).rows;
  const transfers = await shiftTransfers(tx, tenantId, c.id);
  const n = shiftNumbers({ openingCash: c.opening_cash, sales: sales.map((s): ShiftSale => ({ ref: s.sale_no, status: s.sale_status, total: s.total, debt: s.debt, payments: s.payments, ship: s.ship })), refunds, collections, transfersOut: transfers });
  return {
    ca_id: c.id, quay: c.quay, chi_nhanh: c.chi_nhanh, status: c.status, opened_at: c.opened_at.toISOString(), opened_by: c.opened_by, opened_by_name: c.opened_by_name, opening_cash: money(c.opening_cash),
    order_count: n.orderCount, total: n.total, by_payment: n.byPayment, cash_sales: n.cashSales, return_count: n.returnCount, cash_refunds: n.cashRefunds, expected_cash: n.expectedCash,
    debt_sales: n.debtSales, debt_order_count: n.debtOrderCount, debt_collected: n.debtCollected, cash_debt_collected: n.cashDebtCollected, ship_collected: n.shipCollected, cash_transfer_out: n.cashTransferOut, cash_transfers: transfers, blockers: n.blockers,
  };
}

export async function caBranch(tx: Tx, tenantId: string, caId: string): Promise<string | null> {
  const r = await sql<{ chi_nhanh: string }>`SELECT q.chi_nhanh FROM kiot_ca c JOIN kiot_quay q ON q.id = c.quay_id AND q.tenant_id = c.tenant_id
    WHERE c.tenant_id = ${tenantId}::bigint AND c.id = ${caId}::bigint`.execute(tx);
  return r.rows[0]?.chi_nhanh || null;
}

export const caCurrentAction = defineAction({
  id: 'kiot.ca.current', title: 'Xem ca đang mở của quầy',
  permission: 'kiot:ban-hang-xem', effect: 'read', idempotency: 'natural',
  input: z.object({ quay: Quay }), output: summaryOut,
  expose: { http: { method: 'GET', path: BASE }, mcp: true, ai: 'read' },
  branchOf: (ctx, input) => quayBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, input.quay),
  async handler(ctx, input) {
    const tx = ctx.data.tx as unknown as Tx;
    const c = (await caSelect(tx, ctx.tenant.id, sql`q.code = ${input.quay} AND c.status = 'open'`)).rows[0];
    if (!c) throw Errors.notFound(`ca đang mở của quầy ${input.quay}`);
    return summaryOf(tx, ctx.tenant.id, c, null);
  },
});

export const caOpenAction = defineAction({
  id: 'kiot.ca.open', title: 'Mở ca bán',
  permission: 'kiot:ca-mo', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: z.object({ quay: Quay, opening_cash: DEC }), output: summaryOut,
  expose: { http: { method: 'POST', path: `${BASE}/mo`, status: 201 }, mcp: false, ai: 'deny' },
  branchOf: (ctx, input) => quayBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, input.quay),
  async handler(ctx, input) {
    const tx = ctx.data.tx as unknown as Tx;
    const quay = await loadQuay(tx, ctx.tenant.id, input.quay);
    await assertCounterStaff(tx, ctx.tenant.id, quay.code, ctx.actor.id);
    await sql`SELECT pg_advisory_xact_lock(hashtext(${`kiot:ca:${ctx.tenant.id}:${quay.id}`}))`.execute(tx);
    const cur = await openCaOf(tx, ctx.tenant.id, quay.id);
    if (cur) throw Errors.conflict(`Quầy ${quay.code} đang có ca mở — chốt ca đó trước`, { code: 'SHIFT_ALREADY_OPEN', ca_id: cur.id });
    const id = (await sql<{ id: string }>`INSERT INTO kiot_ca (tenant_id, quay_id, status, opened_by, opened_by_name, opening_cash)
      VALUES (${ctx.tenant.id}::bigint, ${quay.id}::bigint, 'open', ${ctx.actor.id}, ${ctx.actor.name.slice(0, 200)}, ${input.opening_cash}::numeric) RETURNING id::text`.execute(tx)).rows[0]!.id;
    await ctx.events.emit('kiot.shift.opened', { ca_id: id, quay: quay.code, opening_cash: input.opening_cash }, { subject: `kiot-ca:${id}` });
    const c = (await caSelect(tx, ctx.tenant.id, sql`c.id = ${id}::bigint`)).rows[0]!;
    return summaryOf(tx, ctx.tenant.id, c, null);
  },
});

export const caCloseAction = defineAction({
  id: 'kiot.ca.close', title: 'Chốt ca bán, đếm két',
  permission: 'kiot:ca-khoa', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: z.object({
    ca_id: z.string().regex(/^[0-9]{1,18}$/),
    counted_cash: DEC.describe('Tiền mặt đếm được trong két'),
    cash_count: z.array(z.object({ denom: z.number().int().positive(), qty: z.number().int().min(0).max(1_000_000) })).max(20).optional()
      .describe('Đếm theo mệnh giá; có thì Σ mệnh giá × số tờ + cash_other phải = counted_cash'),
    cash_other: DEC.optional(),
    note: z.string().trim().max(500).optional(),
    force: z.boolean().optional().describe('Chốt bất chấp khi còn đơn chờ tiền; phải kèm note'),
    offline_pending: offlinePending.optional().describe('Còn đơn mất mạng chưa gửi thì phải khai số đơn, tổng tiền và lý do vẫn chốt'),
  }),
  output: reportOut,
  expose: { http: { method: 'POST', path: `${BASE}/chot` }, mcp: false, ai: 'deny' },
  branchOf: (ctx, input) => caBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, input.ca_id),
  async handler(ctx, input) {
    const tx = ctx.data.tx as unknown as Tx;
    if (input.cash_count) {
      let sum: string;
      try { sum = cashCountTotal(input.cash_count, input.cash_other ?? '0'); } catch (e) {
        if (e instanceof ShiftRuleError) throw Errors.validation(e.message, { field: 'cash_count', code: e.code, ...e.details });
        throw e;
      }
      if (cashDifference(input.counted_cash, sum) !== '0') {
        throw Errors.validation(`Tiền đếm theo mệnh giá (${sum}) khác tiền đếm được (${input.counted_cash}) — đếm lại`, { field: 'cash_count', code: 'CASH_COUNT_MISMATCH', counted: input.counted_cash, sum });
      }
    }
    const row = (await sql<{ id: string; status: string; quay_id: string }>`SELECT id::text, status, quay_id::text FROM kiot_ca
      WHERE tenant_id = ${ctx.tenant.id}::bigint AND id = ${input.ca_id}::bigint FOR UPDATE`.execute(tx)).rows[0];
    if (!row) throw Errors.notFound(`ca ${input.ca_id}`);
    if (row.status === 'closed') throw Errors.conflict('Ca đã chốt', { code: 'SHIFT_CLOSED', ca_id: row.id });
    const c = (await caSelect(tx, ctx.tenant.id, sql`c.id = ${row.id}::bigint`)).rows[0]!;
    await assertCounterStaff(tx, ctx.tenant.id, c.quay, ctx.actor.id);
    const closedAt = (await sql<{ now: Date }>`SELECT now() AS now`.execute(tx)).rows[0]!.now;
    const s = await summaryOf(tx, ctx.tenant.id, c, closedAt);
    const refs = s.blockers.map((b) => b.ref), note = input.note ?? '';
    if (refs.length && !input.force) throw Errors.conflict('Còn việc dở trong ca — chọn chốt bất chấp và ghi lý do', { code: 'SHIFT_BLOCKED', items: refs });
    if (refs.length && !note) throw Errors.validation('Chốt bất chấp phải ghi lý do', { code: 'SHIFT_BLOCKED', items: refs });
    const counted = money(input.counted_cash);
    const report = {
      ...s, status: 'closed' as const, closed_at: closedAt.toISOString(), closed_by: ctx.actor.id, closed_by_name: ctx.actor.name, counted_cash: counted,
      difference: cashDifference(counted, s.expected_cash), note, forced: refs.length > 0,
      cash_count: input.cash_count?.filter((l) => l.qty > 0) ?? null, cash_other: input.cash_count ? (input.cash_other ?? '0') : null,
      offline_pending: input.offline_pending?.count ? input.offline_pending : null,
    };
    await sql`UPDATE kiot_ca SET status = 'closed', closed_at = ${closedAt}, closed_by = ${ctx.actor.id}, closed_by_name = ${ctx.actor.name.slice(0, 200)}, counted_cash = ${input.counted_cash}::numeric,
      expected_cash = ${s.expected_cash}::numeric, difference = ${report.difference}::numeric, note = ${report.note}, report = ${JSON.stringify(report)}::jsonb
      WHERE tenant_id = ${ctx.tenant.id}::bigint AND id = ${row.id}::bigint`.execute(tx);
    await ctx.events.emit('kiot.shift.closed', { ca_id: row.id, quay: c.quay, expected_cash: s.expected_cash, counted_cash: counted, difference: report.difference },
      { subject: `kiot-ca:${row.id}` });
    return report;
  },
});
