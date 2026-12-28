// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 06:51 PM Johnny Chu - Chu Hoàng Anh] L4-MAN-NKCK — báo cáo chuyển kho theo dòng hàng: mỗi trang 50 phiếu, tổng của trang (open-pos GET /internal-transfers/report). Phiếu Kiot không mang giá nên giá là giá bán đang dùng ở kho gửi.
import { sql } from 'kysely';
import { z } from 'zod';
import { defineAction } from '@bizcity/platform/core/actions';
import { fromScaled, SCALE, toScaled, transferLabel, type TransferStatus } from '@open-kiot/retail-kernel';
import { loadItemHeads, type Tx } from '../ban-hang/nap.js';
import { fundBranch, today } from '../quy/nap.js';
import { loRa } from '../ton-kho/lo-dong.js';
import { tienDong } from './gia-tri.js';
import { qty } from './nap.js';

const DAY = z.string().regex(/^\d{4}-\d{2}-\d{2}$/), PAGE = 50;
const GROUP: Record<'all' | 'pending' | 'approved' | 'rejected', TransferStatus[]> = { all: ['draft', 'shipped', 'receiving', 'received', 'rejected', 'cancelled'], pending: ['draft', 'shipped', 'receiving'], approved: ['received'], rejected: ['rejected', 'cancelled'] };
interface Row { id: string; transfer_ref: string; transfer_no: string; doc_date: string; from_branch: string | null; from_kho: string; to_branch: string | null; to_kho: string; status: TransferStatus; note: string; direction: 'in' | 'out'; request_no: string | null; total: number }
interface Dong { transfer_id: string; item_id: string; sku: string; name: string; unit: string; qty_base: string; note: string; lot_no: string | null; exp_date: string | null }

export const chuyenKhoBaoCaoAction = defineAction({
  id: 'kiot.transfer.report', title: 'Báo cáo chuyển kho nội bộ theo dòng hàng', permission: 'kiot:chuyen-kho-xem', effect: 'read', idempotency: 'natural',
  input: z.object({ chi_nhanh: z.string().regex(/^([A-Z0-9_.-]{1,20})?$/).optional(), from: DAY.optional().describe('Trống = hôm nay'), to: DAY.optional().describe('Trống = hôm nay'), direction: z.enum(['all', 'in', 'out']).default('all'),
    status: z.enum(['all', 'pending', 'approved', 'rejected']).default('all').describe('pending = chưa nhận đủ, approved = đã nhận, rejected = từ chối hoặc huỷ'), page: z.coerce.number().int().min(1).default(1) }),
  output: z.object({ chi_nhanh: z.string(), from: z.string(), to: z.string(), total: z.number().describe('Số phiếu'), page: z.number(), pages: z.number(), totals: z.object({ lines: z.number(), qty: z.string(), amount: z.string() }),
    rows: z.array(z.object({ transfer_ref: z.string(), transfer_no: z.string(), request_no: z.string().nullable(), doc_date: z.string(), direction: z.enum(['in', 'out']), partner_branch: z.string().nullable(), partner_kho: z.string(), item_id: z.string(), sku: z.string(), name: z.string(), unit: z.string(),
      qty_base: z.string(), price: z.string(), amount: z.string(), ...loRa, doc_note: z.string(), note: z.string(), status: z.string(), status_label: z.string(), tone: z.string() })) }),
  expose: { http: { method: 'GET', path: '/api/v1/kiot/chuyen-kho/bao-cao' }, mcp: true, ai: 'read' },
  branchOf: async (ctx, i) => (await fundBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, i.chi_nhanh)) || null,
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, me = await fundBranch(tx, t, i.chi_nhanh), from = i.from ?? today(), to = i.to ?? today();
    // chiều của phiếu cùng luật với kiot.transfer.list; bên nhận chưa thấy phiếu nháp
    const nap = async (page: number) => (await sql<Row>`WITH p AS (SELECT c.*, CASE WHEN c.to_branch = ${me} AND (c.from_branch IS DISTINCT FROM ${me} OR c.status IN ('shipped', 'receiving')) THEN 'in' ELSE 'out' END AS direction
          FROM kiot_chuyen_kho c WHERE c.tenant_id = ${t}::bigint AND (c.from_branch = ${me} OR c.to_branch = ${me}) AND c.doc_date BETWEEN ${from}::date AND ${to}::date AND c.status = ANY(${GROUP[i.status]}::text[]))
      SELECT p.id::text AS id, p.transfer_ref, p.transfer_no, to_char(p.doc_date, 'YYYY-MM-DD') AS doc_date, p.from_branch, p.from_kho, p.to_branch, p.to_kho, p.status, p.note, p.direction, d.request_no, count(*) OVER ()::int AS total
        FROM p LEFT JOIN kiot_de_nghi_chuyen d ON d.tenant_id = p.tenant_id AND d.transfer_ref = p.transfer_ref
       WHERE NOT (p.direction = 'in' AND p.status = 'draft') AND (${i.direction} = 'all' OR p.direction = ${i.direction}) ORDER BY p.doc_date DESC, p.id DESC LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`.execute(tx)).rows;
    let page = i.page, phieu = await nap(page);
    if (phieu.length === 0 && page > 1) phieu = await nap(page = 1);
    const dong = phieu.length === 0 ? [] : (await sql<Dong>`SELECT transfer_id::text AS transfer_id, item_id, sku, name, unit, qty_base::text AS qty_base, note, lot_no, to_char(exp_date, 'YYYY-MM-DD') AS exp_date
        FROM kiot_chuyen_kho_dong WHERE tenant_id = ${t}::bigint AND transfer_id = ANY(${phieu.map((p) => p.id)}::bigint[]) ORDER BY transfer_id, pos`.execute(tx)).rows;
    const gia = new Map<string, Awaited<ReturnType<typeof loadItemHeads>>>();
    for (const kho of new Set(phieu.map((p) => p.from_kho))) { const o = new Set(phieu.filter((p) => p.from_kho === kho).map((p) => p.id)); gia.set(kho, await loadItemHeads(tx, t, dong.filter((d) => o.has(d.transfer_id)).map((d) => d.item_id), kho)); }
    let q = 0n, a = 0n;
    const rows = phieu.flatMap((p) => dong.filter((d) => d.transfer_id === p.id).map((d) => {
      const { price, tien } = tienDong(gia.get(p.from_kho)!.get(d.item_id), d.unit, d.qty_base), n = toScaled(d.qty_base, SCALE.qty), l = transferLabel(p.status, p.direction);
      q += n; a += tien;
      return { transfer_ref: p.transfer_ref, transfer_no: p.transfer_no, request_no: p.request_no, doc_date: p.doc_date, direction: p.direction, partner_branch: p.direction === 'in' ? p.from_branch : p.to_branch, partner_kho: p.direction === 'in' ? p.from_kho : p.to_kho,
        item_id: d.item_id, sku: d.sku, name: d.name, unit: d.unit, qty_base: qty(d.qty_base), price, amount: String(tien), ...(d.lot_no ? { lot_no: d.lot_no, exp_date: d.exp_date } : {}), doc_note: p.note, note: d.note, status: p.status, status_label: l.label, tone: l.tone };
    }));
    const total = phieu[0]?.total ?? 0;
    return { chi_nhanh: me, from, to, total, page, pages: Math.max(1, Math.ceil(total / PAGE)), totals: { lines: rows.length, qty: fromScaled(q, SCALE.qty), amount: String(a) }, rows };
  },
});
