// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 05:19 PM Johnny Chu - Chu Hoàng Anh] P5-HDDT-MC — hoá đơn điện tử của đơn bán: xem trước, phát hành chạy ngầm, gửi lại (open-pos includes/class-tgs-pos-einvoice-gateway.php; react/src/features/einvoice).
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction, type ActionContext } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { assertReviewed } from '../ban-mat-mang/cho-duyet.js';
import { invoiceBuyerName, taxDigits } from '@open-kiot/retail-kernel';
import { SALE_DOC_TYPE } from '@open-kiot/module-ban-hang';
import { queueBill } from '../bao-zalo/gui.js';
import { saleBranch } from '../ban-hang/doc.js';
import type { Tx } from '../ban-hang/nap.js';
import { assertBookOpen, bookClosed } from '../khoa-so/chan.js';
import { mayPost } from '../ke-toan/duoc-ghi.js';
import { lastMail, requeue, saveDraft, writeLog } from './ghi.js';
import { mailingOf } from './thu.js';
import { defaultProvider } from './nha-cung-cap.js';
import { allZ, isFrozen, issuerOf, OPEN, problemOf, review, STALE_Z, staleZ, totalsOf, type Review } from './xem-truoc.js';

export const SALE = z.string().regex(/^kiot\.sale:[0-9A-HJKMNP-TV-Z]{26}$/), PATH = '/api/v1/kiot/hoa-don/don/:sale_id';
const text = (n: number) => z.string().trim().max(n).default('');
const buyerIn = z.object({ tax_code: text(20), name: text(200), company: text(300), address: text(400), phone: text(20), email: text(200) });
const buyerOut = z.object({ tax_code: z.string(), name: z.string(), company: z.string(), address: z.string(), phone: z.string(), email: z.string() });
export const STATES = ['none', 'queued', 'issued', 'done', 'issue_error', 'cqt_error', 'skipped', 'accounting'] as const;
const line = z.object({ line_key: z.string(), sku: z.string(), name: z.string(), unit: z.string(), qty: z.string(), unit_price: z.string(), tax_code: z.string(), net: z.string(), tax: z.string(), gross: z.string(), is_gift: z.boolean(), under24: z.boolean(), /** Quà không rõ của hàng nào: máy không tự bỏ, chỉ nhắc xem lại. */ parent_unknown: z.boolean(),
  /** Có lên hoá đơn không; lock ≠ null là không đổi được. */
  send: z.boolean(), lock: z.enum(['z', 'under24', 'under24_order', 'paid']).nullable() });
export const einvoiceOut = z.object({
  sale_id: z.string(), sale_no: z.string(), z_code: z.string(), issuer: z.enum(['none', 'kiot', 'accounting']), state: z.enum(STATES),
  /** Nhà cung cấp giả lập: số hoá đơn không có giá trị thật. */
  simulated: z.boolean(), /** Câu báo khi đơn đã khoá sổ; trống = còn mở. */ book_closed: z.string(), can_issue: z.boolean(), can_retry: z.boolean(),
  /** Tra theo mã giao dịch; gắn số đã lập bên nhà cung cấp; tự ghi số hoặc ngày (cần quyền riêng). */
  can_lookup: z.boolean(), can_attach: z.boolean(), can_amend: z.boolean(), all_z: z.boolean(),
  buyer: buyerOut, buyer_problem: z.object({ field: z.enum(['taxCode', 'name', 'address', 'email']), message: z.string() }).nullable(), lines: z.array(line), totals: z.object({ net: z.string(), tax: z.string(), gross: z.string() }),
  /** Phiếu bán của hoá đơn. */
  doc: z.object({ created_at: z.string(), customer: z.string(), phone: z.string(), cashier: z.string(), total: z.string(), debt: z.string(), payments: z.array(z.object({ method: z.string(), amount: z.string() })) }),
  invoice_no: z.string(), invoice_date: z.string().nullable(), code: z.string(), message: z.string(),
  /** Lần gửi thư gần nhất cho khách; null = chưa gửi. */
  mail: z.object({ ok: z.boolean(), /** Không biết thư đã đi hay chưa. */ unsure: z.boolean(), message: z.string() }).nullable(), mailing: z.string().describe('địa chỉ của thư còn đang gửi; trống là không có'),
});

const LIVE = ['done', 'issue_error', 'cqt_error'];
export const ended = (s: string) => s !== 'awaiting_payment' && s !== 'voided';
export const show = async (ctx: ActionContext, r: Review) => {
  const { sale, row, lines, buyer } = r, issuer = await issuerOf(ctx.data.tx as unknown as Tx, ctx.tenant.id), sent = lines.filter((l) => l.send);
  const tx = ctx.data.tx as unknown as Tx, id = (await saleRow(tx, ctx.tenant.id, sale.sale_id))!.id, closed = await bookClosed(tx, ctx.tenant.id, { sales: [id] }), open = closed === null; // P5-KSO
  const frozen = isFrozen(row); // đã gửi thì xem đúng bản đã gửi
  return { sale_id: sale.sale_id, sale_no: sale.sale_no, z_code: sale.z_code, issuer, state: row?.state ?? ('none' as const), simulated: (row?.provider || defaultProvider(ctx.tenant.id)?.name) === 'gia_lap',
    book_closed: closed ?? '', can_issue: open && issuer !== 'none' && ended(sale.sale_status) && (!row || (OPEN.includes(row.state) && !row.uncertain)), can_retry: open && (row?.state === 'issue_error' || row?.state === 'cqt_error') && !staleZ(r).length,
    can_lookup: open && issuer === 'kiot' && row?.state === 'issue_error', can_attach: open && issuer === 'kiot' && ended(sale.sale_status) && !allZ(lines) && (!row || row.state === 'issue_error'), can_amend: open && issuer === 'kiot' && ctx.can('kiot:hoa-don-sua') && LIVE.includes(row?.state ?? ''), all_z: allZ(lines),
    buyer, buyer_problem: problemOf(buyer), lines, totals: frozen ? { net: row!.net, tax: row!.tax, gross: row!.gross } : totalsOf(sent),
    doc: { created_at: sale.created_at, customer: sale.partner_name, phone: sale.partner_phone, cashier: sale.created_by_name, total: sale.totals.total, debt: sale.debt, payments: sale.payments.map(({ method, amount }) => ({ method, amount })) },
    invoice_no: row?.invoice_no ?? '', invoice_date: row?.invoice_date ?? null, code: row?.code ?? '', message: row?.message ?? '', mail: row ? await lastMail(tx, row.id) : null, mailing: row ? await mailingOf(tx, row.id) : '' };
};

export const einvoiceGetAction = defineAction({
  id: 'kiot.einvoice.get', title: 'Xem hoá đơn điện tử của đơn bán',
  permission: 'kiot:hoa-don-xem', effect: 'read', idempotency: 'natural',
  input: z.object({ sale_id: SALE }), output: einvoiceOut,
  expose: { http: { method: 'GET', path: PATH }, mcp: false, ai: 'read' },
  branchOf: (ctx, i) => saleBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, i.sale_id),
  handler: async (ctx, i) => show(ctx, await review(ctx.data.tx as unknown as Tx, ctx.tenant.id, i.sale_id, ctx.actor.id)),
});

const saleRow = async (tx: Tx, t: string, ref: string) => (await sql<{ id: string }>`SELECT id::text FROM kiot_sale WHERE tenant_id = ${t}::bigint AND doc_ref = ${ref}`.execute(tx)).rows[0];
/** Khoá đơn bán: hai người cùng bấm thì người sau thấy bản người trước vừa lập. */
export const lockSale = async (tx: Tx, t: string, ref: string) => {
  const s = (await sql<{ id: string; quay_id: string }>`SELECT id::text, quay_id::text FROM kiot_sale WHERE tenant_id = ${t}::bigint AND doc_ref = ${ref} FOR UPDATE`.execute(tx)).rows[0];
  if (s) await assertReviewed(tx, t, s.id); // P-OFF: đơn mất mạng chưa duyệt thì chưa gửi thuế
  return s;
};

export const einvoiceIssueAction = defineAction({
  id: 'kiot.einvoice.issue', title: 'Phát hành hoá đơn điện tử của đơn bán',
  permission: 'kiot:hoa-don-lap', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: z.object({ sale_id: SALE, buyer: buyerIn, /** Dòng 0đ người lập bỏ khỏi hoá đơn. */ skip: z.array(z.string().max(64)).max(500).default([]),
    /** Người lập đã xem lại đơn có hàng dưới 24 tháng. */ confirm_under24: z.boolean().default(false) }), output: einvoiceOut,
  expose: { http: { method: 'POST', path: `${PATH}/phat-hanh` }, mcp: false, ai: 'deny' },
  branchOf: (ctx, i) => saleBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, i.sale_id),
  evidence: { objectType: SALE_DOC_TYPE, objectId: (i) => i.sale_id },
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, s = await lockSale(tx, t, i.sale_id);
    const r = await review(tx, t, i.sale_id, ctx.actor.id, i.skip), { sale, row } = r;
    const no = (code: string, m: string) => Errors.conflict(m, { code });
    await assertBookOpen(tx, t, { sales: [s!.id] });
    if (!ended(sale.sale_status)) throw no('SALE_NOT_COMPLETED', `Đơn ${sale.sale_no} ${sale.sale_status === 'voided' ? 'đã huỷ' : 'đang chờ tiền'}: chưa xuất hoá đơn được`);
    const issuer = await issuerOf(tx, t);
    if (issuer === 'none') throw no('EINVOICE_OFF', 'Cửa hàng chưa bật hoá đơn điện tử');
    if (row?.state === 'queued') throw no('EINVOICE_BUSY', `Hoá đơn của đơn ${sale.sale_no} đang được phát hành`);
    if (row && !OPEN.includes(row.state)) throw no('EINVOICE_ISSUED', `Đơn ${sale.sale_no} đã có hoá đơn ${row.invoice_no}`);
    if (row?.uncertain) throw no('EINVOICE_UNCERTAIN', 'Lần gửi trước chưa rõ kết quả: bấm Gửi lại để tra trước, chưa sửa nội dung được');
    if (issuer === 'kiot' && !(await mayPost(tx, t, { quayId: s!.quay_id }))) throw no('CUTOVER_NO_POST', 'Quầy này chưa ghi sổ ở Kiot: hoá đơn do hệ thống cũ phát hành');
    const bad = problemOf(i.buyer);
    if (bad) throw Errors.validation(bad.message, { code: 'BUYER_INVALID', field: bad.field });
    const provider = defaultProvider(t);
    if (issuer === 'kiot' && !provider) throw no('NO_PROVIDER', 'Chưa nối nhà cung cấp hoá đơn điện tử');
    const young = [...new Set(r.lines.filter((l) => l.under24).map((l) => l.sku))]; // P5-HDDT-24
    if (issuer === 'kiot' && young.length && !i.confirm_under24) throw Errors.conflict(`Đơn có hàng dưới 24 tháng (${young.join(', ')}): kiểm lại dòng gửi thuế rồi gửi lần nữa`, { code: 'UNDER24_CONFIRM', skus: young });
    const buyer = { ...i.buyer, tax_code: taxDigits(i.buyer.tax_code), name: invoiceBuyerName(i.buyer.name) };
    const lines = r.lines.filter((l) => l.send).map(({ sku: _s, is_gift: _g, under24: _u, parent_unknown: _p, send: _n, lock: _l, ...l }) => l);
    const state = issuer === 'accounting' ? 'accounting' as const : lines.length ? 'queued' as const : 'skipped' as const;
    const id = await saveDraft(tx, t, { saleId: s!.id, state, provider: state === 'queued' ? provider!.name : '', buyer, skip: [...new Set(i.skip)], lines, ...totalsOf(lines), by: ctx.actor });
    if (state === 'skipped') await queueBill(tx, t, id, 'no_tax'); // L2-BAO-ZALO
    await writeLog(tx, t, id, { step: 'request', outcome: state, actor: ctx.actor.name });
    return show(ctx, await review(tx, t, i.sale_id, ctx.actor.id));
  },
});

export const einvoiceRetryAction = defineAction({
  id: 'kiot.einvoice.retry', title: 'Gửi lại hoá đơn điện tử bị lỗi',
  permission: 'kiot:hoa-don-lap', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: z.object({ sale_id: SALE }), output: einvoiceOut,
  expose: { http: { method: 'POST', path: `${PATH}/gui-lai` }, mcp: false, ai: 'deny' },
  branchOf: (ctx, i) => saleBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, i.sale_id),
  evidence: { objectType: SALE_DOC_TYPE, objectId: (i) => i.sale_id },
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id;
    await assertBookOpen(tx, t, { sales: [(await lockSale(tx, t, i.sale_id))?.id ?? '0'] });
    const r = await review(tx, t, i.sale_id, ctx.actor.id), { row } = r, z = staleZ(r);
    if (row?.state !== 'issue_error' && row?.state !== 'cqt_error') throw Errors.conflict('Hoá đơn không ở trạng thái lỗi', { code: 'NOTHING_TO_RETRY', state: row?.state ?? 'none' });
    if (z.length) throw Errors.conflict(STALE_Z.message, { code: STALE_Z.code, line_keys: z }); // L2-GUI-LAI-Z
    await requeue(tx, row.id, row.state === 'issue_error' ? 'queued' : 'issued');
    await writeLog(tx, t, row.id, { step: 'request', outcome: 'retry', actor: ctx.actor.name });
    return show(ctx, await review(tx, t, i.sale_id, ctx.actor.id));
  },
});
