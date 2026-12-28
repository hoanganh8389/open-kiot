// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 11:50 AM Johnny Chu - Chu Hoàng Anh] L4-CHUYEN-KHO — hình trả ra của phiếu chuyển kho; danh sách theo chi nhánh đang xem và chi tiết một phiếu (open-pos ktTransfers / ktTransfer).
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction } from '@bizcity/platform/core/actions';
import { canStep, transferLabel, type TransferStatus } from '@open-kiot/retail-kernel';
import type { Tx } from '../ban-hang/nap.js';
import { chungTuGoc, giaTri } from './gia-tri.js';
import { fundBranch } from '../quy/nap.js';
import { loRa } from '../ton-kho/lo-dong.js';
import { loadPhieu, phiaXem, qty, viewPhieu } from './nap.js';

const TT = z.enum(['draft', 'shipped', 'receiving', 'received', 'rejected', 'cancelled']);
const dong = z.object({ line_key: z.string(), item_id: z.string(), sku: z.string(), name: z.string(), unit: z.string(), qty_base: z.string(), note: z.string(), ...loRa, received: z.string(), settled: z.string(), returned: z.string(), pending: z.string() });
export const phieuOut = z.object({ transfer_ref: z.string(), transfer_no: z.string(), version: z.number(), doc_date: z.string(), from_branch: z.string().nullable(), from_kho: z.string(),
  to_branch: z.string().nullable(), to_kho: z.string(), status: TT, note: z.string(), close_reason: z.string(), created_by: z.string(), edited_by: z.string(), shipped_by: z.string().nullable(), return_of: z.string().nullable(), dot: z.number().describe('đợt xuất; tăng khi quay lại chờ duyệt hoặc khôi phục'),
  returns: z.array(z.object({ transfer_ref: z.string(), transfer_no: z.string(), status: TT, total_qty: z.string() })),
  direction: z.enum(['in', 'out']), status_label: z.string(), tone: z.string(), lines: z.array(dong), total_qty: z.string(), total_received: z.string(), total_pending: z.string(),
  receipts: z.array(z.object({ n: z.number(), kind: z.enum(['receipt', 'settlement']), note: z.string(), received_by: z.string(), received_at: z.string(), cancelled: z.boolean(), lines: z.array(z.object({ line_key: z.string(), qty: z.string(), cause: z.string() })) })) });
const DAY = z.string().regex(/^\d{4}-\d{2}-\d{2}$/), PAGE = 50;
const BUCKET: Record<TransferStatus, 'pending' | 'approved' | 'rejected'> = { draft: 'pending', shipped: 'pending', receiving: 'pending', received: 'approved', rejected: 'rejected', cancelled: 'rejected' };
interface Row { transfer_ref: string; transfer_no: string; doc_date: string; from_branch: string | null; from_kho: string; to_branch: string | null; to_kho: string; status: TransferStatus; note: string; line_count: number; total_qty: string }

export const chuyenKhoListAction = defineAction({
  id: 'kiot.transfer.list', title: 'Danh sách phiếu chuyển kho đi và về của chi nhánh', permission: 'kiot:chuyen-kho-xem', effect: 'read', idempotency: 'natural',
  input: z.object({ chi_nhanh: z.string().regex(/^([A-Z0-9_.-]{1,20})?$/).optional(), direction: z.enum(['all', 'in', 'out']).default('all'), status: z.enum(['all', 'pending', 'approved', 'rejected']).default('all'),
    from: DAY.optional(), to: DAY.optional(), q: z.string().trim().max(100).default(''), page: z.coerce.number().int().min(1).default(1) }),
  output: z.object({ chi_nhanh: z.string(), summary: z.object({ in_total: z.number(), in_pending: z.number(), out_total: z.number(), out_pending: z.number() }), total: z.number(), page: z.number(), pages: z.number(),
    items: z.array(z.object({ transfer_ref: z.string(), transfer_no: z.string(), doc_date: z.string(), from_branch: z.string().nullable(), from_kho: z.string(), to_branch: z.string().nullable(), to_kho: z.string(),
      status: TT, note: z.string(), line_count: z.number(), total_qty: z.string(), direction: z.enum(['in', 'out']), status_label: z.string(), tone: z.string(), can_receive: z.boolean(), can_reject: z.boolean() })) }),
  expose: { http: { method: 'GET', path: '/api/v1/kiot/chuyen-kho' }, mcp: true, ai: 'read' },
  branchOf: async (ctx, i) => (await fundBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, i.chi_nhanh)) || null,
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, me = await fundBranch(tx, t, i.chi_nhanh);
    const { rows } = await sql<Row>`SELECT c.transfer_ref, c.transfer_no, to_char(c.doc_date, 'YYYY-MM-DD') AS doc_date, c.from_branch, c.from_kho, c.to_branch, c.to_kho, c.status, c.note, d.n AS line_count, d.q::text AS total_qty
      FROM kiot_chuyen_kho c JOIN LATERAL (SELECT count(*)::int AS n, sum(qty_base) AS q FROM kiot_chuyen_kho_dong d WHERE d.tenant_id = c.tenant_id AND d.transfer_id = c.id) d ON true
     WHERE c.tenant_id = ${t}::bigint AND (c.from_branch = ${me} OR c.to_branch = ${me}) AND (${i.from ?? null}::date IS NULL OR c.doc_date >= ${i.from ?? null}::date)
       AND (${i.to ?? null}::date IS NULL OR c.doc_date <= ${i.to ?? null}::date) ORDER BY c.doc_date DESC, c.id DESC`.execute(tx);
    // phiếu trong cùng chi nhánh chỉ tính "về" khi còn chờ nhận; phiếu nháp gửi tới thì bên nhận chưa thấy
    const all = rows.map((r) => ({ ...r, total_qty: qty(r.total_qty), direction: (r.to_branch === me && (r.from_branch !== me || canStep(r.status, 'receive')) ? 'in' : 'out') as 'in' | 'out' }))
      .filter((r) => !(r.direction === 'in' && r.status === 'draft'));
    const dem = (d: string, p: boolean) => all.filter((r) => r.direction === d && (!p || BUCKET[r.status] === 'pending')).length, q = i.q.toLowerCase();
    const loc = all.filter((r) => (i.direction === 'all' || r.direction === i.direction) && (i.status === 'all' || BUCKET[r.status] === i.status)
      && (!q || [r.transfer_no, r.note, r.from_kho, r.to_kho, r.from_branch, r.to_branch].some((x) => x?.toLowerCase().includes(q))));
    const pages = Math.max(1, Math.ceil(loc.length / PAGE)), page = Math.min(i.page, pages);
    return { chi_nhanh: me, summary: { in_total: dem('in', false), in_pending: dem('in', true), out_total: dem('out', false), out_pending: dem('out', true) }, total: loc.length, page, pages,
      items: loc.slice((page - 1) * PAGE, page * PAGE).map((r) => { const l = transferLabel(r.status, r.direction); return { ...r, status_label: l.label, tone: l.tone,
        can_receive: r.direction === 'in' && canStep(r.status, 'receive'), can_reject: r.direction === 'in' && canStep(r.status, 'reject') }; }) };
  },
});

export const chuyenKhoXemAction = defineAction({
  id: 'kiot.transfer.get', title: 'Xem một phiếu chuyển kho', permission: 'kiot:chuyen-kho-xem', effect: 'read', idempotency: 'natural',
  input: z.object({ transfer_ref: z.string().regex(/^kiot\.transfer:[0-9A-HJKMNP-TV-Z]{26}$/) }),
  output: phieuOut.extend({ total_amount: z.string().nullable().describe('giá bán đang dùng ở kho gửi × số lượng, tới đồng; null = có dòng chưa có giá'),
    source: z.object({ kind: z.enum(['request', 'return', 'direct']), no: z.string() }).describe('chứng từ sinh ra phiếu: đề nghị điều chuyển, phiếu chuyển gốc của phiếu trả, hoặc lập thẳng') }),
  expose: { http: { method: 'GET', path: '/api/v1/kiot/chuyen-kho/phieu/:transfer_ref' }, mcp: true, ai: 'read' },
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, p = await loadPhieu(tx, t, i.transfer_ref), v = viewPhieu(p, phiaXem(p, ctx.branchScope));
    return { ...v, total_amount: await giaTri(tx, t, p), source: await chungTuGoc(tx, t, p) };
  },
});
