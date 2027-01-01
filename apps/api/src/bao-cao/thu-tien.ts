// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 08:03 PM Johnny Chu - Chu Hoàng Anh] L4-BCB-1 — đọc các khoản thu tiền bán hàng của chi nhánh: tiền thu lúc bán và phiếu thu nợ, mỗi hình thức một dòng. Đối trừ đổi hàng và phần ghi nợ không phải tiền thu.
import { sql } from 'kysely';
import type { Tx } from '../ban-hang/nap.js';
import type { Loc } from './nap.js';

export interface KhoanThu { key: string; kind: 'sale' | 'debt'; receipt_no: string; received_at: Date; sale_id: string; sale_no: string; sale_at: Date | null; amount: string; method: string; partner_code: string; partner_name: string; sale_branch: string; note: string; created_by_name: string }
/** Ngày thu quyết định khoản nằm trong khoảng: đơn bán theo ngày kinh doanh của đơn, phiếu thu nợ theo ngày của phiếu. Phiếu thu nợ trừ vào nhiều đơn vẫn là một dòng. */
export async function khoanThu(tx: Tx, l: Loc, f: { method: string; page: number; size: number }) {
  const d = sql`d AS (
    SELECT p.collection_id AS key, 'sale' AS kind, coalesce((SELECT g.receipt_no FROM kiot_sale_payment g WHERE g.tenant_id = p.tenant_id AND g.id = p.id), nullif(p.reference, ''), s.sale_no) AS receipt_no, CASE WHEN p.origin_id = s.qr_collection_id THEN coalesce(s.qr_paid_at, p.created_at) ELSE p.created_at END AS received_at,
           s.doc_ref AS sale_id, s.sale_no, s.created_at AS sale_at, p.amount, p.method_code AS method, s.partner_code, s.partner_name, q.chi_nhanh AS sale_branch, s.note, s.created_by_name, s.business_date, 0 AS nhom, p.id AS so, p.n
      FROM kiot_sale s JOIN kiot_quay q ON q.tenant_id = s.tenant_id AND q.id = s.quay_id JOIN kiot_sale_payment_hl p ON p.tenant_id = s.tenant_id AND p.sale_id = s.id
     WHERE s.tenant_id = ${l.t}::bigint AND q.chi_nhanh = ${l.cn} AND s.business_date BETWEEN ${l.from}::date AND ${l.to}::date AND s.sale_status NOT IN ('awaiting_payment', 'voided') AND p.amount > 0
    UNION ALL
    SELECT h.collection_id, 'debt', h.receipt_no, h.created_at, CASE WHEN a.n = 1 THEN a.sale_id ELSE '' END, a.sale_no, a.sale_at, h.amount, h.method_code, r.partner_code, r.partner_name, a.sale_branch, r.note, r.created_by_name, r.business_date, 1, h.id, h.n
      FROM kiot_debt_receipt_hl h JOIN kiot_debt_receipt r ON r.tenant_id = h.tenant_id AND r.id = h.id JOIN kiot_quay q ON q.tenant_id = h.tenant_id AND q.id = h.quay_id
           JOIN LATERAL (SELECT count(*) AS n, min(s.doc_ref) AS sale_id, string_agg(s.sale_no, ', ' ORDER BY x.id) AS sale_no, CASE WHEN count(*) = 1 THEN min(s.created_at) END AS sale_at, string_agg(DISTINCT sq.chi_nhanh, ', ') AS sale_branch
             FROM kiot_debt_allocation x JOIN kiot_sale s ON s.tenant_id = x.tenant_id AND s.id = x.sale_id JOIN kiot_quay sq ON sq.id = s.quay_id WHERE x.tenant_id = h.tenant_id AND x.receipt_id = h.id) a ON true
     WHERE h.tenant_id = ${l.t}::bigint AND q.chi_nhanh = ${l.cn} AND r.business_date BETWEEN ${l.from}::date AND ${l.to}::date)`;
  const loc = sql`(${f.method} = '' OR d.method = ${f.method})`;
  const theo = (await sql<{ method: string; amount: string; n: number }>`WITH ${d} SELECT method, sum(amount)::text AS amount, count(*)::int AS n FROM d GROUP BY 1 ORDER BY sum(amount) DESC, 1`.execute(tx)).rows;
  const { rows } = await sql<KhoanThu>`WITH ${d} SELECT key, kind, receipt_no, received_at, sale_id, sale_no, sale_at, d.amount::text, method, partner_code, partner_name, sale_branch, note, created_by_name
    FROM d WHERE ${loc} ORDER BY d.business_date, d.received_at, d.nhom, d.so, d.n LIMIT ${f.size} OFFSET ${(f.page - 1) * f.size}`.execute(tx);
  return { theo, rows };
}
