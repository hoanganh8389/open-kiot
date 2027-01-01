// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 12:03 PM Johnny Chu - Chu Hoàng Anh] L2-HUY — đơn chờ tiền chuyển khoản QR: tiền về, gia hạn mã, huỷ. Theo open-ketoan@e387cf7f4:modules/pos/api/actions/{order-qr-confirm,order-qr-renew,order-cancel}.ts
//   và open-pos react/src/features/checkout/QrDialog.tsx. Đơn đã hoàn tất không huỷ được (lập phiếu trả); đơn đã huỷ không nhận tiền nữa.
//   Khác module pos: "ngân hàng báo có" cần quyền riêng của khoá máy (kiot:qr-bao-co); ở module pos ai có quyền bán cũng tự khai được, nên né được hạn trong ngày bán.
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction, type ActionContext } from '@bizcity/platform/core/actions';
import { documentSpine } from '@bizcity/platform/core/document-spine';
import { Errors } from '@bizcity/platform/core/errors';
import { assertReviewed } from '../ban-mat-mang/cho-duyet.js';
import { addDiscount, capabilitiesOf, QR_HOLD_MS, QR_METHOD, refuseCancel, refuseReceived, refuseRenew, type AwaitingRefusal } from '@open-kiot/retail-kernel';
import { SALE_DOC_TYPE, type SaleStatus } from '@open-kiot/module-ban-hang';
import { cutoverAt } from '../ban-hang/cai-dat.js';
import { money, readSale, saleBranch } from '../ban-hang/doc.js';
import { putBackSale } from '../ban-hang/ghi.js';
import { shipOf } from '../ban-hang/tien-ship.js'; // L2-SHIP
import { nextCashNos } from '../ma-phieu/cap-so.js';
import { assertCounterStaff, type Tx } from '../ban-hang/nap.js';
import { completeSale, undoRedeem } from '../diem/ghi-doi-diem.js';
import { paidByCustomer, releaseVouchers } from '../voucher/tren-don.js';
import { reopenOnline } from '../don-online/noi-don.js';
import { saleOut } from './ban-hang-doc.js';

export const SALE_ID = z.string().regex(/^kiot\.sale:[0-9A-HJKMNP-TV-Z]{26}$/);
const BASE = '/api/v1/kiot/ban-hang/:sale_id';
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

interface Row { id: string; sale_no: string; quay: string; quay_id: string; sale_status: string; business_date: string; total: string; paid: string; qr_total: string; qr_collection_id: string }
/** Khoá đơn trước mọi việc khác: tiền về và huỷ đến cùng lúc thì xếp hàng, chỉ một việc được làm. */
async function lockSale(ctx: ActionContext, ref: string, staff: boolean) {
  const tx = ctx.data.tx as unknown as Tx;
  const r = (await sql<Row>`SELECT s.id::text, s.sale_no, q.code AS quay, s.quay_id::text, s.sale_status, to_char(s.business_date, 'YYYY-MM-DD') AS business_date, s.total::text,
      s.paid_total::text AS paid, s.qr_total::text, s.qr_collection_id FROM kiot_sale s JOIN kiot_quay q ON q.id = s.quay_id AND q.tenant_id = s.tenant_id
    WHERE s.tenant_id = ${ctx.tenant.id}::bigint AND s.doc_ref = ${ref} FOR UPDATE OF s`.execute(tx)).rows[0];
  if (!r) throw Errors.notFound(`đơn bán ${ref}`);
  if (staff) await assertCounterStaff(tx, ctx.tenant.id, r.quay, ctx.actor.id);
  return { ...r, rule: { status: r.sale_status, saleNo: r.sale_no, businessDate: r.business_date, today: today(), waiting: money(r.qr_total) } };
}
const refuse = (r: AwaitingRefusal | null) => {
  if (r) throw (r.kind === 'conflict' ? Errors.conflict : Errors.validation)(r.message, { code: r.code, ...r.details });
};
/** Sau khi đổi đơn: đầu phiếu của lõi, bản chứng từ mới, sự kiện cho bên gửi Kế toán. */
async function publish(ctx: ActionContext, ref: string, s: Row, type: string, extra: Record<string, unknown>, actor: string | null) {
  const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id;
  const view = await readSale(tx, t, ref, actor);
  const payments = (await sql<{ method: string; amount: string; collection_id: string }>`SELECT method_code AS method, amount::text, collection_id FROM kiot_sale_payment_hl
    WHERE tenant_id = ${t}::bigint AND sale_id = ${s.id}::bigint ORDER BY id, n`.execute(tx)).rows.map((p) => ({ ...p, amount: money(p.amount) }));
  const { version: _version, moves: _moves, ...body } = view;
  const version = await ctx.documents.saveVersion(ref as never, { ...body, payments, offsets: [] });
  await sql`UPDATE kiot_sale SET version = ${version} WHERE tenant_id = ${t}::bigint AND id = ${s.id}::bigint`.execute(tx);
  await documentSpine.mirror(ctx.data.tx, t, SALE_DOC_TYPE, { key: ref.split(':')[1]!, status: view.sale_status as SaleStatus, docNo: s.sale_no, date: s.business_date,
    title: `Đơn bán ${s.sale_no}`, total: Number(s.total) }, ctx.actor.id);
  const cutover = (await cutoverAt(tx as never, t, s.quay_id)).state;
  await ctx.events.emit(type, { doc_ref: ref, sale_no: s.sale_no, version, business_date: s.business_date, total: money(s.total),
    ledger: capabilitiesOf(cutover).post ? 'post' : 'hold', cutover, ...extra }, { subject: ref, version, dedupeKey: `${type}:${ref}` });
  return { ...view, version };
}

interface Received { sale_id: string; amount: string; payment_ref?: string; paid_at?: string; note?: string }
/** Nhận tiền của phần QR: thêm dòng thu với mã đã cấp lúc bán, đơn thành hoàn tất. Đơn đã hoàn tất: gọi lại không đổi gì. */
export async function receive(ctx: ActionContext, i: Received, source: 'bank' | 'manual') {
  const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, actor = source === 'bank' ? null : ctx.actor.id;
  const s = await lockSale(ctx, i.sale_id, source === 'manual');
  if (s.sale_status !== 'awaiting_payment' && s.sale_status !== 'voided') return readSale(tx, t, i.sale_id, actor);
  refuse(refuseReceived(s.rule, { source, amount: i.amount }));
  const at = i.paid_at ? new Date(i.paid_at) : new Date();
  const [receiptNo] = await nextCashNos(ctx, { chiNhanh: (await saleBranch(tx, t, i.sale_id)) ?? '' }, 'receipt', 1); // L2-MA-THU-CHI — tiền về mới cấp mã phiếu thu
  await sql`INSERT INTO kiot_sale_payment (tenant_id, sale_id, method_code, amount, reference, collection_id, receipt_no)
    VALUES (${t}::bigint, ${s.id}::bigint, ${QR_METHOD}, ${s.qr_total}::numeric, ${i.payment_ref ?? ''}, ${s.qr_collection_id}, ${receiptNo ?? null})`.execute(tx);
  await sql`UPDATE kiot_sale SET sale_status = 'confirmed', qr_status = 'paid', qr_paid_at = ${at}, qr_source = ${source}, qr_confirmed_by = ${ctx.actor.id}, qr_note = ${i.note ?? ''},
      paid_total = paid_total + qr_total, payment_status = CASE WHEN debt_total = 0 THEN 'paid' ELSE 'partially_paid' END, updated_at = now()
    WHERE tenant_id = ${t}::bigint AND id = ${s.id}::bigint`.execute(tx);
  await completeSale(tx, t, i.sale_id, ctx.actor.id); // L2-DIEM, L2-DOI-DIEM — đơn hoàn tất lúc này mới tích điểm, phát voucher đã đổi
  return publish(ctx, i.sale_id, s, 'kiot.sale.transfer-received', { method: QR_METHOD, amount: money(s.qr_total), collection_id: s.qr_collection_id, source,
    payment_ref: i.payment_ref ?? '', received_at: at.toISOString() }, actor);
}
const receivedIn = z.object({ sale_id: SALE_ID, amount: z.string().regex(/^\d+(\.\d{1,2})?$/), payment_ref: z.string().trim().max(100).optional() });
const common = { effect: 'write', idempotency: 'required', sideEffects: ['documents'], output: saleOut,
  branchOf: (ctx: ActionContext, i: { sale_id: string }) => saleBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, i.sale_id) } as const;

export const qrConfirmAction = defineAction({
  ...common, sideEffects: ['documents'], id: 'kiot.sale.qr-confirm', title: 'Thu ngân xác nhận đã nhận tiền chuyển khoản', permission: 'kiot:ban-hang-lap',
  input: receivedIn.extend({ note: z.string().trim().max(500).optional() }),
  expose: { http: { method: 'POST', path: `${BASE}/qr/xac-nhan` }, mcp: false, ai: 'deny' },
  evidence: { objectType: SALE_DOC_TYPE, objectId: (i) => i.sale_id },
  handler: (ctx, i) => receive(ctx, i, 'manual'),
});

export const qrReceivedAction = defineAction({
  ...common, sideEffects: ['documents'], id: 'kiot.sale.qr-received', title: 'Cổng thanh toán báo tiền chuyển khoản đã về', permission: 'kiot:qr-bao-co',
  input: receivedIn.extend({ paid_at: z.string().datetime({ offset: true }).optional() }),
  expose: { http: { method: 'POST', path: `${BASE}/qr/bao-co` }, mcp: false, ai: 'deny' },
  evidence: { objectType: SALE_DOC_TYPE, objectId: (i) => i.sale_id },
  handler: (ctx, i) => receive(ctx, i, 'bank'),
});

export const qrRenewAction = defineAction({
  id: 'kiot.sale.qr-renew', title: 'Gia hạn mã QR của đơn chờ trả tiền',
  ...common, sideEffects: ['documents'], permission: 'kiot:ban-hang-lap', input: z.object({ sale_id: SALE_ID }),
  expose: { http: { method: 'POST', path: `${BASE}/qr/gia-han` }, mcp: false, ai: 'deny' },
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, s = await lockSale(ctx, i.sale_id, true);
    if (s.sale_status === 'awaiting_payment' || s.sale_status === 'voided') {
      refuse(refuseRenew(s.rule));
      await sql`UPDATE kiot_sale SET qr_expires_at = ${new Date(Date.now() + QR_HOLD_MS)}, updated_at = now() WHERE tenant_id = ${t}::bigint AND id = ${s.id}::bigint`.execute(tx);
    }
    return readSale(tx, t, i.sale_id, ctx.actor.id);
  },
});

export const saleCancelAction = defineAction({
  id: 'kiot.sale.cancel', title: 'Huỷ đơn đang chờ tiền chuyển khoản',
  ...common, sideEffects: ['documents'], permission: 'kiot:don-huy',
  input: z.object({ sale_id: SALE_ID, reason: z.string().trim().max(500).optional() }),
  /** refund_due: phần đã thu bằng hình thức khác, thu ngân trả lại khách. */
  output: saleOut.extend({ refund_due: z.string() }),
  expose: { http: { method: 'POST', path: `${BASE}/huy` }, mcp: false, ai: 'deny' },
  evidence: { objectType: SALE_DOC_TYPE, objectId: (i) => i.sale_id },
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, s = await lockSale(ctx, i.sale_id, true), refund_due = addDiscount(money(await paidByCustomer(tx, t, s.id, s.paid)), (await shipOf(tx, t, s.id)).ship?.amount ?? '0'); // gồm tiền ship thu hộ (L2-SHIP)
    await assertReviewed(tx, t, s.id); // P-OFF
    refuse(refuseCancel(s.sale_status));
    if (s.sale_status === 'voided') return { ...(await readSale(tx, t, i.sale_id, ctx.actor.id)), refund_due };
    const reason = i.reason || 'Huỷ đơn chờ thanh toán từ máy bán';
    await putBackSale(tx, t, i.sale_id, ctx.actor.id);
    await undoRedeem(tx, t, i.sale_id, ctx.actor.id); // L2-DOI-DIEM
    await releaseVouchers(tx, t, i.sale_id, ctx.actor.id); // L2-VOUCHER
    await reopenOnline(ctx, i.sale_id); // L2-ONLINE
    await sql`UPDATE kiot_sale SET sale_status = 'voided', qr_status = 'cancelled', voided_at = now(), voided_by = ${ctx.actor.id}, void_reason = ${reason}, updated_at = now()
      WHERE tenant_id = ${t}::bigint AND id = ${s.id}::bigint`.execute(tx);
    return { ...(await publish(ctx, i.sale_id, s, 'kiot.sale.voided', { reason, refund_due }, ctx.actor.id)), refund_due };
  },
});
