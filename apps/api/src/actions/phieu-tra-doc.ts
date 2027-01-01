// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 03:18 PM Johnny Chu - Chu Hoàng Anh] L2-DL — đọc phiếu trả cho màn Hoàn hàng: danh sách có khách, SĐT, tên hàng; chi tiết một phiếu (open-pos features/returns/returnRows.ts, ReturnDetailDialog.tsx; open-ketoan return-list.ts).
// [2026-12-28 12:53 AM Johnny Chu - Chu Hoàng Anh] L3-TRA-QL — kèm số lượng từng món, điểm khách còn thiếu, tình trạng và kho nhận của dòng, nơi bán đơn gốc, khoản tiền đã trả khách. Tiền trả khách ghi cùng giao dịch với phiếu nên không có phiếu chi lập sau (open-pos functions/class-tgs-pos-return-payment.php:31,240).
//   Chỉ thấy phiếu lập ở quầy thuộc chi nhánh của mình, và quầy đã gán người thì phải có tên trong danh sách: như danh sách đơn bán.
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction, type ActionContext } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { money, qty } from '../ban-hang/doc.js';
import type { Tx } from '../ban-hang/nap.js';
import { CONDITION } from '../tra-hang/yeu-cau.js';
import { noLike } from '../ban-hang/so-phieu.js';

const DAY = z.string().regex(/^\d{4}-\d{2}-\d{2}$/), CODE = z.string().regex(/^[A-Z0-9_.-]{1,20}$/);
const head = { return_id: z.string(), return_no: z.string(), sale_id: z.string(), sale_no: z.string(), quay: z.string(), business_date: z.string(), created_at: z.string(), created_by_name: z.string(),
  partner_code: z.string(), partner_name: z.string(), partner_phone: z.string(), total: z.string(), refund_method: z.string(), reason: z.string(), late: z.boolean(),
  /** Tổng số lượng trả theo đơn vị bán, gồm quà. */
  items: z.string(),
  /** Điểm phải hoàn mà khách không còn đủ để trừ; trống = đã trừ đủ hoặc không có điểm. */ points_short: z.string() };
interface Row { id: string; return_id: string; return_no: string; sale_id: string; sale_no: string; quay: string; business_date: string; created_at: Date; created_by_name: string; partner_code: string; partner_name: string; partner_phone: string;
  total: string; refund_method: string; reason: string; late: boolean; items: string; points_short: string; branch: string; sale_branch: string; collection_id: string | null; payment_no: string; before_tax: string; tax: string; note: string; approval_note: string; sale_quay: string; exchange_sale_no: string }
const COLS = sql`r.id::text, r.doc_ref AS return_id, r.return_no, s.doc_ref AS sale_id, s.sale_no, q.code AS quay, to_char(r.business_date, 'YYYY-MM-DD') AS business_date, r.created_at, r.created_by_name, s.partner_code, s.partner_name, s.partner_phone,
  r.total::text, r.refund_method, r.reason, r.late, (SELECT coalesce(sum(l.unit_qty), 0)::text FROM kiot_return_line l WHERE l.tenant_id = r.tenant_id AND l.return_id = r.id) AS items,
  coalesce((SELECT CASE WHEN (e.meta->>'due')::numeric > -e.points THEN ((e.meta->>'due')::numeric + e.points)::text END FROM kiot_point_entry e WHERE e.tenant_id = r.tenant_id AND e.return_id = r.id AND e.kind = 'reverse'), '') AS points_short`;
const FROM = sql`FROM kiot_return r JOIN kiot_sale s ON s.id = r.sale_id AND s.tenant_id = r.tenant_id JOIN kiot_quay q ON q.id = r.quay_id AND q.tenant_id = r.tenant_id`;
const mine = (ctx: ActionContext) => sql`r.tenant_id = ${ctx.tenant.id}::bigint AND (${ctx.branchScope === null} OR q.chi_nhanh = '' OR q.chi_nhanh = ANY(${[...(ctx.branchScope ?? [])]}::text[]))
  AND (NOT EXISTS (SELECT 1 FROM kiot_quay_nguoi n WHERE n.tenant_id = q.tenant_id AND n.quay = q.code AND n.archived_at IS NULL)
       OR EXISTS (SELECT 1 FROM kiot_quay_nguoi n WHERE n.tenant_id = q.tenant_id AND n.quay = q.code AND n.archived_at IS NULL AND n.nguoi = ${ctx.actor.id}))`;
const view = (r: Row) => ({ return_id: r.return_id, return_no: r.return_no, sale_id: r.sale_id, sale_no: r.sale_no, quay: r.quay, business_date: r.business_date, created_at: r.created_at.toISOString(), created_by_name: r.created_by_name,
  partner_code: r.partner_code, partner_name: r.partner_name, partner_phone: r.partner_phone, total: money(r.total), refund_method: r.refund_method, reason: r.reason, late: r.late, items: qty(r.items), points_short: r.points_short && qty(r.points_short) });

export const returnListAction = defineAction({
  id: 'kiot.return.list', title: 'Danh sách phiếu trả hàng',
  permission: 'kiot:ban-hang-xem', effect: 'read', idempotency: 'natural',
  input: z.object({ from: DAY, to: DAY, quay: CODE.optional(), q: z.string().trim().max(100).default('') }),
  output: z.object({ items: z.array(z.object({ ...head, item_count: z.number(), item_names: z.array(z.string()), goods: z.array(z.object({ name: z.string(), unit: z.string(), qty: z.string(), condition: CONDITION })) })), total: z.string(), count: z.number() }),
  expose: { http: { method: 'GET', path: '/api/v1/kiot/tra-hang' }, mcp: true, ai: 'read' },
  async handler(ctx, i) {
    if (i.from > i.to) throw Errors.validation('Ngày bắt đầu sau ngày kết thúc', { code: 'RANGE_INVALID' });
    const tx = ctx.data.tx as unknown as Tx, p = `%${i.q.replace(/[\\%_]/g, '\\$&')}%`;
    const where = sql`${mine(ctx)} AND r.business_date BETWEEN ${i.from}::date AND ${i.to}::date AND (${i.quay ?? null}::text IS NULL OR q.code = ${i.quay ?? null})
      AND (${i.q} = '' OR r.return_no ILIKE ${p} OR ${noLike('s', p)} OR s.partner_name ILIKE ${p} OR s.partner_phone ILIKE ${p})`;
    const sum = (await sql<{ n: number; t: string }>`SELECT count(*)::int AS n, coalesce(sum(r.total), 0)::text AS t ${FROM} WHERE ${where}`.execute(tx)).rows[0]!;
    const rows = (await sql<Row & { goods: { name: string; unit: string; qty: string; condition: 'good' | 'bad' }[] }>`SELECT ${COLS}, (SELECT json_agg(json_build_object('name', o.name, 'unit', o.unit, 'qty', l.unit_qty::text, 'condition', l.condition) ORDER BY l.id) FROM kiot_return_line l JOIN kiot_sale_line o ON o.tenant_id = l.tenant_id AND o.sale_id = r.sale_id AND o.line_key = l.line_key
        WHERE l.tenant_id = r.tenant_id AND l.return_id = r.id) AS goods ${FROM} WHERE ${where} ORDER BY r.id DESC LIMIT 2000`.execute(tx)).rows;
    return { items: rows.map((r) => ({ ...view(r), item_count: r.goods.length, item_names: r.goods.map((g) => g.name), goods: r.goods.map((g) => ({ ...g, qty: qty(g.qty) })) })), total: money(sum.t), count: sum.n };
  },
});

export const returnGetAction = defineAction({
  id: 'kiot.return.get', title: 'Xem một phiếu trả hàng',
  permission: 'kiot:ban-hang-xem', effect: 'read', idempotency: 'natural',
  input: z.object({ return_no: z.string().regex(/^[A-Z0-9_.-]{1,40}$/) }),
  output: z.object({ ...head, before_tax: z.string(), tax: z.string(), note: z.string(), approval_note: z.string(), sale_quay: z.string(), /** Chi nhánh nhận trả và chi nhánh bán đơn gốc; trống = quầy chung. */ branch: z.string(), sale_branch: z.string(),
    /** Tiền đã trả khách lúc lập phiếu: `paid` chi ra thật (kèm mã khoản), `offset` đối trừ vào đơn mới của lần đổi hàng. */
    refund: z.object({ paid: z.string(), offset: z.string(), collection_id: z.string(), /** Mã phiếu chi (L2-MA-THU-CHI); trống = chi nhánh không dùng dãy mã, hoặc phiếu lập trước đây. */ payment_no: z.string() }),
    /** Đơn mới của lần đổi hàng; trống = trả hàng thường. */
    exchange_sale_no: z.string(),
    lines: z.array(z.object({ line_key: z.string(), item_id: z.string(), sku: z.string(), name: z.string(), unit: z.string(), qty: z.string(), refund: z.string(), net: z.string(), tax: z.string(), is_gift: z.boolean(), condition: CONDITION, /** Kho đã nhận hàng. */ kho: z.string() })) }),
  expose: { http: { method: 'GET', path: '/api/v1/kiot/tra-hang/phieu/:return_no' }, mcp: true, ai: 'read' },
  async handler(ctx, { return_no }) {
    const tx = ctx.data.tx as unknown as Tx;
    const r = (await sql<Row>`SELECT ${COLS}, r.before_tax::text, r.tax::text, r.note, coalesce(r.approval_note, '') AS approval_note, sq.code AS sale_quay, q.chi_nhanh AS branch, sq.chi_nhanh AS sale_branch, r.collection_id, coalesce(r.payment_no, '') AS payment_no,
        coalesce((SELECT x.sale_no FROM kiot_sale x WHERE x.tenant_id = r.tenant_id AND x.exchange_return_id = r.id), '') AS exchange_sale_no
      ${FROM} JOIN kiot_quay sq ON sq.id = s.quay_id AND sq.tenant_id = s.tenant_id WHERE ${mine(ctx)} AND r.return_no = ${return_no}`.execute(tx)).rows[0];
    if (!r) throw Errors.notFound(`phiếu trả ${return_no}`);
    const lines = (await sql<{ line_key: string; item_id: string; sku: string; name: string; unit: string; qty: string; refund: string; net: string; tax: string; is_gift: boolean; condition: 'good' | 'bad'; kho: string }>`
      SELECT l.line_key, l.item_id, o.sku, o.name, o.unit, l.unit_qty::text AS qty, l.gross::text AS refund, l.net::text, l.tax::text, l.is_gift, l.condition, l.kho
        FROM kiot_return_line l JOIN kiot_sale_line o ON o.tenant_id = l.tenant_id AND o.line_key = l.line_key AND o.sale_id = (SELECT x.sale_id FROM kiot_return x WHERE x.id = l.return_id)
       WHERE l.tenant_id = ${ctx.tenant.id}::bigint AND l.return_id = ${r.id}::bigint ORDER BY l.id`.execute(tx)).rows;
    return { ...view(r), before_tax: money(r.before_tax), tax: money(r.tax), note: r.note, approval_note: r.approval_note, sale_quay: r.sale_quay, branch: r.branch, sale_branch: r.sale_branch, refund: { paid: r.collection_id ? money(r.total) : '0', offset: r.refund_method === 'DOI_TRU' ? money(r.total) : '0', collection_id: r.collection_id ?? '', payment_no: r.payment_no }, exchange_sale_no: r.exchange_sale_no,
      lines: lines.map((l) => ({ ...l, qty: qty(l.qty), refund: money(l.refund), net: money(l.net), tax: money(l.tax) })) };
  },
});
