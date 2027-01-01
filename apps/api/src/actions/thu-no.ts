// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 03:30 PM Johnny Chu - Chu Hoàng Anh] L2-TNO — xem nợ và thu nợ khách tại quầy (open-ketoan modules/pos/api/actions/customer-debt{,-collect}.ts; open-pos add_order_payment, add_order_payment_multi).
//   Mỗi hình thức một phiếu thu `kiot.debt_receipt:<ULID>`; sự kiện kiot.debt.collected mang phần chia về từng đơn để bên gửi Kế toán lập phiếu thu tiền khách.
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction } from '@bizcity/platform/core/actions';
import { documentSpine } from '@bizcity/platform/core/document-spine';
import { Errors } from '@bizcity/platform/core/errors';
import { ulidFrom } from '@bizcity/contracts';
import { capabilitiesOf, collectDebt, SaleRuleError, sumAmounts, WALK_IN } from '@open-kiot/retail-kernel';
import { DEBT_RECEIPT_DOC_TYPE, debtReceiptDocRef } from '@open-kiot/module-ban-hang';
import { cutoverAt } from '../ban-hang/cai-dat.js';
import { debtOrders, type DebtOrderRow } from '../ban-hang/cong-no.js';
import { money } from '../ban-hang/doc.js';
import { findCustomers } from '../ban-hang/khach.js';
import { assertCounterStaff, loadQuay, quayBranch, type Tx } from '../ban-hang/nap.js';
import { assertBookOpen } from '../khoa-so/chan.js';
import { nextCashNos } from '../ma-phieu/cap-so.js';
import { CODE } from './khach.js';

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
const order = z.object({ sale_id: z.string(), sale_no: z.string(), quay: z.string(), business_date: z.string(), total: z.string(), debt: z.string(), collected: z.string(), remaining: z.string() });
const debtOut = { partner_code: z.string(), partner_name: z.string(), partner_phone: z.string(),
  /** Tổng còn nợ trên các đơn bán ở Kiot; không gồm nợ kế toán ghi riêng. */
  remaining: z.string(), orders: z.array(order) };

async function debtOf(tx: Tx, t: string, code: string, lock: boolean) {
  const c = code === WALK_IN ? undefined : (await findCustomers(tx, t, { code }))[0];
  const rows = await debtOrders(tx, t, code, lock);
  if (!c && !rows.length) throw Errors.notFound(`khách ${code}`);
  return { rows, name: c?.name ?? code, phone: c?.phone ?? '' };
}
const view = (code: string, d: { rows: DebtOrderRow[]; name: string; phone: string }) => ({ partner_code: code, partner_name: d.name, partner_phone: d.phone,
  remaining: sumAmounts(d.rows.map((r) => money(r.remaining))),
  orders: d.rows.map((r) => ({ sale_id: r.sale_id, sale_no: r.sale_no, quay: r.quay, business_date: r.business_date, total: money(r.total), debt: money(r.debt), collected: money(r.collected), remaining: money(r.remaining) })) });

export const customerDebtAction = defineAction({
  id: 'kiot.customer.debt', title: 'Các đơn khách còn nợ',
  permission: 'kiot:ban-hang-lap', effect: 'read', idempotency: 'natural',
  input: z.object({ code: CODE }), output: z.object(debtOut),
  expose: { http: { method: 'GET', path: '/api/v1/kiot/khach/:code/no' }, mcp: false, ai: 'read' },
  handler: async (ctx, { code }) => view(code, await debtOf(ctx.data.tx as unknown as Tx, ctx.tenant.id, code, false)),
});

export const debtCollectAction = defineAction({
  id: 'kiot.debt.collect', title: 'Thu nợ khách tại quầy',
  permission: 'kiot:ban-hang-lap', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: z.object({ quay: z.string().regex(/^[A-Z0-9_.-]{1,20}$/), partner_code: CODE,
    /** Có thì chỉ trừ vào đơn này; không có thì đơn cũ trước. */
    sale_id: z.string().regex(/^kiot\.sale:[0-9A-HJKMNP-TV-Z]{26}$/).optional(),
    payments: z.array(z.object({ method: z.string().max(32), amount: z.string().regex(/^\d{1,15}$/, 'Số tiền là số đồng nguyên'), reference: z.string().trim().max(100).default('') })).min(1).max(3),
    note: z.string().trim().max(500).default('') }),
  output: z.object({ collected: z.string(), receipts: z.array(z.object({ receipt_id: z.string(), receipt_no: z.string(), method: z.string(), amount: z.string(),
    allocations: z.array(z.object({ sale_id: z.string(), sale_no: z.string(), amount: z.string() })) })), debt: z.object(debtOut) }),
  expose: { http: { method: 'POST', path: '/api/v1/kiot/thu-no' }, mcp: false, ai: 'deny' },
  branchOf: (ctx, i) => quayBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, i.quay),
  evidence: { objectType: DEBT_RECEIPT_DOC_TYPE, objectId: (_i, o) => o.receipts[0]!.receipt_id },
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, quay = await loadQuay(tx, t, i.quay);
    await assertCounterStaff(tx, t, quay.code, ctx.actor.id);
    const d = await debtOf(tx, t, i.partner_code, true), byRef = new Map(d.rows.map((r) => [r.sale_id, r]));
    let plan;
    try { plan = collectDebt(d.rows.map((r) => ({ ref: r.sale_id, remaining: r.remaining })), i.payments, i.sale_id); } catch (e) {
      if (e instanceof SaleRuleError) throw Errors.validation(e.message, { code: e.code });
      throw e;
    }
    await assertBookOpen(tx, t, { sales: plan.flatMap((p) => p.allocations.map((a) => byRef.get(a.ref)!.id)) }); // P5-KSO
    const date = today(), cutover = (await cutoverAt(tx as never, t, quay.id)).state, receipts = [];
    const nos = await nextCashNos(ctx, quay, 'receipt', plan.length); // L2-MA-THU-CHI — chi nhánh đánh số theo năm thì vẫn TN
    for (const [n, p] of plan.entries()) {
      const key = ulidFrom(Date.now(), crypto.getRandomValues(new Uint8Array(10))), docRef = debtReceiptDocRef(key), collectionId = `kiot:${key}:1`, { reference } = i.payments[n]!;
      const no = nos[n] ?? await ctx.documents.nextNumber('TN', { date });
      const id = (await sql<{ id: string }>`INSERT INTO kiot_debt_receipt (tenant_id, doc_ref, receipt_no, collection_id, quay_id, business_date, partner_code, partner_name, partner_phone, method_code, amount, reference, note, created_by, created_by_name)
        VALUES (${t}::bigint, ${docRef}, ${no}, ${collectionId}, ${quay.id}::bigint, ${date}::date, ${i.partner_code}, ${d.name}, ${d.phone}, ${p.method}, ${p.amount}::numeric, ${reference}, ${i.note}, ${ctx.actor.id}, ${ctx.actor.name.slice(0, 200)})
        RETURNING id::text`.execute(tx)).rows[0]!.id;
      for (const a of p.allocations) await sql`INSERT INTO kiot_debt_allocation (tenant_id, receipt_id, sale_id, amount) VALUES (${t}::bigint, ${id}::bigint, ${byRef.get(a.ref)!.id}::bigint, ${a.amount}::numeric)`.execute(tx);
      const allocations = p.allocations.map((a) => ({ sale_id: a.ref, sale_no: byRef.get(a.ref)!.sale_no, amount: a.amount }));
      const body = { doc_ref: docRef, receipt_no: no, business_date: date, quay: quay.code, partner_code: i.partner_code, partner_name: d.name, partner_phone: d.phone, method: p.method, amount: p.amount, reference, collection_id: collectionId, allocations };
      await documentSpine.mirror(ctx.data.tx, t, DEBT_RECEIPT_DOC_TYPE, { key, status: 'confirmed', docNo: no, date, title: `Thu nợ ${d.name}`, total: Number(p.amount) }, ctx.actor.id);
      const version = await ctx.documents.saveVersion(docRef as never, { ...body, note: i.note });
      await ctx.events.emit('kiot.debt.collected', { ...body, version, ledger: capabilitiesOf(cutover).post ? 'post' : 'hold', cutover }, { subject: docRef, version, dedupeKey: `${docRef}@${version}` });
      receipts.push({ receipt_id: docRef, receipt_no: no, method: p.method, amount: p.amount, allocations });
    }
    return { collected: sumAmounts(plan.map((p) => p.amount)), receipts, debt: view(i.partner_code, { ...d, rows: await debtOrders(tx, t, i.partner_code) }) };
  },
});
