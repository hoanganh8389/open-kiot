// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 10:37 AM Johnny Chu - Chu Hoàng Anh] POS-TR — trả hàng tại quầy (OpenPOS hộp "Hoàn hàng" + tgs_pos_prepare/commit_return_order;
//   máy chủ thật ở open-ketoan modules/pos returns). Luật tiền + hạn + quà ở retail-kernel computeReturn (thuần, có vector).
//   kiot.return.prepare: dòng còn trả được của một đơn + hạn trả (chỉ đọc).
//   kiot.return.create: ghi MỘT giao dịch — khoá đơn gốc (hai người trả cùng đơn ⇒ lần lượt), phiếu + dòng (chỉ thêm), hàng về kho quầy nhận trả,
//   đơn gốc đổi trạng thái, phản chiếu chứng từ, sự kiện kiot.return.created. Gửi lại cùng khoá ⇒ cùng phiếu (lõi).
//   kiot.return.list, kiot.return.get: actions/phieu-tra-doc.ts.
//   Đổi hàng: actions/doi-hang.ts. Hàng lỗi, đơn cửa hàng khác, đơn có hoá đơn mã số thuế, yêu cầu duyệt: tra-hang/. Hoá đơn điều chỉnh: hoa-don/dieu-chinh.ts.
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { fromScaled, SCALE, toScaled, returnDeadline, returnableLines, daysSince } from '@open-kiot/retail-kernel';
import { RETURN_DOC_TYPE } from '@open-kiot/module-ban-hang';
import { loadQuay, quayBranch, type Tx } from '../ban-hang/nap.js';
import { countersOf } from '../ban-hang/doc.js';
import { loadLines, loadSale } from '../ban-hang/tra-hang-nap.js';
import { createReturn } from '../ban-hang/lap-phieu-tra.js';
import { blocksOf, PERM_TAX_RETURN, ruleOf } from '../tra-hang/luat.js';
import { today } from '../tra-hang/tinh.js';
import { CONDITION, readRequests, requestOut } from '../tra-hang/yeu-cau.js';

const DEC = z.string().regex(/^\d+(\.\d+)?$/, 'Số thập phân dạng chuỗi, không âm');
const SALE_NO = z.string().regex(/^[A-Z0-9_.-]{1,40}$/);

const lineOut = z.object({ line_key: z.string(), item_id: z.string(), sku: z.string(), name: z.string(), unit: z.string(), is_gift: z.boolean(), sold_qty: z.string(), returned_qty: z.string(), returnable_qty: z.string(),
  line_total: z.string(), refunded_amount: z.string(),
  // [2026-12-27 02:18 PM Johnny Chu - Chu Hoàng Anh] L2-TQ — quà theo chương trình: hàng mua của chương trình (trống = cả đơn) để màn trả tự điền quà phải trả; null = hàng mua hoặc quà tay
  unit_ratio: z.string(), gift: z.object({ program_id: z.string(), program_name: z.string(), main_items: z.array(z.string()) }).nullable(),
  /** Quà đổi điểm: không trả được. */
  point_gift: z.boolean() });

export const returnPrepareAction = defineAction({
  id: 'kiot.return.prepare', title: 'Xem dòng còn trả được của đơn',
  permission: 'kiot:ban-hang-xem', effect: 'read', idempotency: 'natural',
  /** `quay` = quầy định nhận trả: có thì kèm lý do bị chặn, hạn trả và yêu cầu duyệt của chi nhánh đó. */
  input: z.object({ sale_no: SALE_NO, quay: z.string().regex(/^[A-Z0-9_.-]{1,20}$/).optional() }),
  output: z.object({ /** Trống = đơn của quầy người hỏi không được đứng: không mở đơn được. */ sale_id: z.string(), sale_no: z.string(), business_date: z.string(), sale_status: z.string(), days: z.number(), deadline: z.string(), late: z.boolean(), lines: z.array(lineOut),
    sale_branch: z.string(), blocks: z.array(z.object({ code: z.string(), cause: z.string(), message: z.string(), approvable: z.boolean() })), /** Trống = chi nhánh chưa nhận hàng lỗi được. */ bad_kho: z.string(),
    /** Yêu cầu duyệt của đơn ở chi nhánh này, mới nhất trước. */ requests: z.array(requestOut) }),
  expose: { http: { method: 'GET', path: '/api/v1/kiot/tra-hang/chuan-bi' }, mcp: true, ai: 'read' },
  branchOf: async (ctx, i) => (i.quay ? quayBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, i.quay) : null),
  async handler(ctx, input) {
    const tx = ctx.data.tx as unknown as Tx;
    const s = await loadSale(tx, ctx.tenant.id, input.sale_no, false);
    const { rows, sold, done, gifts } = await loadLines(tx, ctx.tenant.id, s.id), named = new Map(rows.map((r) => [r.line_key, r]));
    const at = input.quay ? await loadQuay(tx, ctx.tenant.id, input.quay) : null, branch = at ? at.chiNhanh : s.branch, rule = await ruleOf(tx, ctx.tenant.id, branch), days = rule.days;
    const blocks = at ? await blocksOf(tx, ctx.tenant.id, { sale: s, branch, rule, crossApproved: false, mayTaxReturn: ctx.can(PERM_TAX_RETURN) }) : [];
    const requests = at ? await readRequests(tx, ctx.tenant.id, sql`y.sale_id = ${s.id}::bigint AND y.chi_nhanh = ${branch}`, 20) : [];
    // [2026-12-28 08:22 PM Johnny Chu - Chu Hoàng Anh] L3-MA-THU-CHI — trả luôn mã đơn: màn khỏi hỏi từng quầy (cửa hàng 190 quầy mất 7,5 giây)
    const mine = (await countersOf(tx, ctx.tenant.id, ctx.actor.id, ctx.branchScope)).some((q) => q.code === s.quay);
    return {
      sale_id: mine ? s.doc_ref : '', sale_no: s.sale_no, business_date: s.business_date, sale_status: s.sale_status, days,
      deadline: returnDeadline(s.business_date, days), late: daysSince(s.business_date, today()) > days,
      sale_branch: s.branch, blocks, bad_kho: rule.badKho, requests,
      lines: returnableLines(sold, done).map((l) => ({ line_key: l.lineKey, item_id: l.itemId, sku: named.get(l.lineKey)!.sku, name: named.get(l.lineKey)!.name, unit: named.get(l.lineKey)!.unit, is_gift: l.isGift, sold_qty: l.soldQty, returned_qty: l.returnedQty,
        returnable_qty: l.returnableQty, line_total: l.lineTotal, refunded_amount: l.refundedAmount,
        unit_ratio: fromScaled(toScaled(l.unitRatio ?? '1', SCALE.ratio), SCALE.ratio), gift: l.gift ? { program_id: l.gift.programId, program_name: gifts.get(l.lineKey)!.program_name, main_items: [...l.gift.mainItems] } : null, point_gift: l.kept === true })),
    };
  },
});

export const createIn = z.object({
  quay: z.string().regex(/^[A-Z0-9_.-]{1,20}$/),
  sale_no: SALE_NO,
  lines: z.array(z.object({ line_key: z.string().regex(/^[A-Za-z0-9_.-]{1,64}$/), qty: DEC, /** good về kho bán; bad (lỗi, hết hạn) về kho hàng trả lại của chi nhánh. */ condition: CONDITION.optional() })).min(1).max(200),
  reason: z.string().max(500),
  note: z.string().max(500).optional(),
  refund_method: z.enum(['TM', 'CK']).default('TM'),
  /** Yêu cầu đã duyệt: bắt buộc khi trả quá hạn, hoặc trả đơn của cửa hàng khác mà chi nhánh không nhận; nội dung phiếu phải khớp yêu cầu. */
  approval_id: z.string().regex(/^\d{1,18}$/).optional(),
});
export const createOut = z.object({
  return_id: z.string(), return_no: z.string(), sale_no: z.string(), business_date: z.string(), quay: z.string(), refund_method: z.string(),
  before_tax: z.string(), tax: z.string(), total: z.string(), late: z.boolean(), deadline: z.string(), sale_status: z.string(), version: z.number(),
  lines: z.array(z.object({ line_key: z.string(), item_id: z.string(), qty: z.string(), refund: z.string(), net: z.string(), tax: z.string(), is_gift: z.boolean(), condition: CONDITION, kho: z.string() })),
});

export const returnCreateAction = defineAction({
  id: 'kiot.return.create', title: 'Lập phiếu trả hàng, hoàn tiền',
  permission: 'kiot:tra-hang-lap', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: createIn, output: createOut,
  expose: { http: { method: 'POST', path: '/api/v1/kiot/tra-hang', status: 201 }, mcp: false, ai: 'deny' },
  branchOf: (ctx, input) => quayBranch(ctx.data.tx as unknown as Tx, ctx.tenant.id, input.quay),
  evidence: { objectType: RETURN_DOC_TYPE, objectId: (_i, o) => o.return_id },
  handler: async (ctx, input) => (await createReturn(ctx, input)).out,
});
