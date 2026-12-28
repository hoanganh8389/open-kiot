// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 11:39 AM Johnny Chu - Chu Hoàng Anh] L2-DH — lập một phiếu trả trong giao dịch của action (tách khỏi actions/tra-hang.ts): dùng chung cho kiot.return.create và phiếu trả của kiot.exchange.create.
//   Đổi hàng: hình thức DOI_TRU, không chi tiền (open-ketoan modules/pos/api/domain/returns.ts:385); quyền, ca, hạn, quà kiểm như phiếu trả thường.
import type { z } from 'zod';
import { sql } from 'kysely';
import { ulidFrom } from '@bizcity/contracts';
import type { ActionContext } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { documentSpine } from '@bizcity/platform/core/document-spine';
import { capabilitiesOf, returnDeadline, returnableLines, daysSince } from '@open-kiot/retail-kernel';
import { RETURN_DOC_TYPE, SALE_DOC_TYPE, returnDocRef } from '@open-kiot/module-ban-hang';
import { openCaOf, requireShift } from '../actions/ca.js';
import type { createIn } from '../actions/tra-hang.js';
import { reverseForReturn } from '../diem/so-diem.js';
import { cutoverAt } from './cai-dat.js';
import { phanLo } from '../ton-kho/lo.js';
import { canTru, chanKhoQuaSai, khoQua } from '../kho-qua/kho.js';
import { lockStock } from './ghi.js';
import { assertCounterStaff, loadQuay, type Tx } from './nap.js';
import { revokeForReturn } from '../voucher/tren-don.js';
import { loadLines, loadSale } from './tra-hang-nap.js';
import { nextCashNos, nextReturnNo } from '../ma-phieu/cap-so.js';
import { assertReturnHere, PERM_TAX_RETURN, ruleOf } from '../tra-hang/luat.js';
import { assertReturnable, conditionLines, today, weighReturn } from '../tra-hang/tinh.js';
import { markUsed, requestForReturn } from '../tra-hang/yeu-cau.js';

type ReturnIn = Omit<z.infer<typeof createIn>, 'refund_method'> & { refund_method: 'TM' | 'CK' | 'DOI_TRU' };
/** Phiếu trả của đổi hàng: chứng từ đơn mới nhận đối trừ + số đơn mới sẽ trừ ở từng kho (khoá cùng lúc, cùng thứ tự). */
export interface ReturnForExchange { saleDocRef: string; stock: ReturnType<typeof canTru> }

export async function createReturn(ctx: ActionContext, input: ReturnIn, ex?: ReturnForExchange) {
  const tx = ctx.data.tx as unknown as Tx;
  const t = ctx.tenant.id;
  const quay = await loadQuay(tx, t, input.quay);
  await assertCounterStaff(tx, t, quay.code, ctx.actor.id);
  const cutover = (await cutoverAt(tx as never, t, quay.id)).state;
  if (!capabilitiesOf(cutover).sell) {
    throw Errors.conflict(`Quầy ${quay.code} đang ở trạng thái chuyển đổi "${cutover}": trả hàng làm ở Open POS`, { code: 'CUTOVER_NO_SELL', state: cutover, quay: quay.code });
  }
  if (await requireShift(tx as never, t) && !(await openCaOf(tx, t, quay.id))) {
    throw Errors.conflict(`Quầy ${quay.code} chưa mở ca — mở ca rồi mới trả hàng`, { code: 'SHIFT_REQUIRED', quay: quay.code });
  }
  const s = await loadSale(tx, t, input.sale_no, true); // khoá đơn gốc: hai phiếu trả cùng đơn ghi lần lượt, không trả vượt
  assertReturnable(s);
  // [2026-12-28 12:11 AM Johnny Chu - Chu Hoàng Anh] L2-TRA-DUYET — chi nhánh nhận trả: hạn riêng, đơn cửa hàng khác, đơn có hoá đơn mã số thuế, yêu cầu đã duyệt, hàng lỗi về kho hàng trả lại
  const rule = await ruleOf(tx, t, quay.chiNhanh), days = rule.days;
  const asked = input.approval_id ? await requestForReturn(tx, t, input.approval_id, { saleId: s.id, branch: quay.chiNhanh, lines: conditionLines(input.lines) }) : null;
  await assertReturnHere(tx, t, { sale: s, branch: quay.chiNhanh, rule, crossApproved: asked?.crossShop === true, mayTaxReturn: ctx.can(PERM_TAX_RETURN) });
  const late = daysSince(s.business_date, today()) > days;
  if (late && !asked) { // người có quyền duyệt cũng không tự lập được: yêu cầu phải do người khác duyệt
    throw Errors.validation(`Quá hạn trả (hạn cuối ${returnDeadline(s.business_date, days)}): gửi yêu cầu duyệt trả quá hạn, được duyệt rồi mới lập phiếu`,
      { code: 'RETURN_EXPIRED', deadline: returnDeadline(s.business_date, days), hint: 'Người có quyền kiot:tra-hang-duyet duyệt yêu cầu này' });
  }
  const { r, rows, conditions, badKho } = await weighReturn(tx, t, { sale: s, branch: quay.chiNhanh, rule, lines: input.lines, reason: input.reason, approved: late });
  const businessDate = today();
  const key = ulidFrom(Date.now(), crypto.getRandomValues(new Uint8Array(10)));
  const docRef = returnDocRef(key);
  const returnNo = await nextReturnNo(ctx, quay, businessDate); // P5-MP — kiểu mã theo chi nhánh
  // L3-MA-THU-CHI — có tiền trả khách thì có mã phiếu chi; đối trừ khi đổi hàng và phiếu 0đ thì không
  const [paymentNo] = input.refund_method !== 'DOI_TRU' && !/^0(\.0+)?$/.test(r.refund) ? await nextCashNos(ctx, quay, 'payment', 1) : [];
  const ins = await sql<{ id: string; collection_id: string | null }>`
    INSERT INTO kiot_return (tenant_id, doc_ref, return_no, payment_no, sale_id, quay_id, business_date, reason, note, refund_method, before_tax, tax, total, late,
                             approved_by, approval_note, created_by, created_by_name)
    VALUES (${t}::bigint, ${docRef}, ${returnNo}, ${paymentNo ?? null}, ${s.id}::bigint, ${quay.id}::bigint, ${businessDate}::date, ${input.reason.trim()}, ${input.note ?? ''},
            ${input.refund_method}, ${r.net}::numeric, ${r.tax}::numeric, ${r.refund}::numeric, ${late},
            ${asked?.approvedBy ?? null}, ${asked?.note ?? null}, ${ctx.actor.id}, ${ctx.actor.name.slice(0, 200)})
    RETURNING id::text, collection_id`.execute(tx);
  const returnId = ins.rows[0]!.id;
  const byKey = new Map(rows.map((l) => [l.line_key, l]));
  if (asked) await markUsed(tx, ctx, asked.id, returnId, returnNo);
  // L4-KHO-QUA — quà nguyên vẹn về kho quà của chi nhánh nhận trả (open-ketoan returns.ts:440, NT-BH-035); chưa có kho quà thì về kho bán
  const qua = await khoQua(tx, t, quay), khoVe = (c: string, gift: boolean) => (c === 'bad' ? badKho : gift ? qua.kho : quay.kho);
  if (r.lines.some((l) => l.isGift && conditions.get(l.lineKey) !== 'bad')) chanKhoQuaSai(qua, quay.chiNhanh);
  const moves: { kho: string; itemId: string; q: string }[] = [];
  for (const l of r.lines) {
    const src = byKey.get(l.lineKey)!;
    const qb = await sql<{ q: string }>`SELECT round(${l.qty}::numeric * ${src.unit_ratio}::numeric, 4)::text AS q`.execute(tx);
    const qtyBase = qb.rows[0]!.q, condition = conditions.get(l.lineKey)!, kho = khoVe(condition, l.isGift);
    await sql`INSERT INTO kiot_return_line (tenant_id, return_id, line_key, item_id, unit_qty, qty_base, gross, net, tax, is_gift, condition, kho, kho_so)
      VALUES (${t}::bigint, ${returnId}::bigint, ${l.lineKey}, ${l.itemId}, ${l.qty}::numeric, ${qtyBase}::numeric, ${l.refund}::numeric,
              ${l.net}::numeric, ${l.tax}::numeric, ${l.isGift}, ${condition}, ${kho}, ${condition === 'bad' || (l.isGift && qua.rieng) ? kho : ''})`.execute(tx);
    await sql`INSERT INTO kiot_stock_move (tenant_id, item_id, kho, qty_base, reason, source_doc_ref, source_line_key, created_by)
      VALUES (${t}::bigint, ${l.itemId}, ${kho}, ${qtyBase}::numeric, 'sale_return', ${docRef}, ${l.lineKey}, ${ctx.actor.id})`.execute(tx);
    moves.push({ kho, itemId: l.itemId, q: qtyBase });
  }
  // đơn gốc: trả hết mọi dòng ⇒ returned, không thì partially_returned
  const after = await loadLines(tx, t, s.id);
  const all = returnableLines(after.sold, after.done).every((l) => /^0(\.0+)?$/.test(l.returnableQty));
  await revokeForReturn(tx, t, { saleId: s.id, saleNo: s.sale_no, returnNo, all, by: ctx.actor.id }); // L2-VOUCHER — thu hồi voucher lần mua sau; trước khi khoá kho
  // đổi hàng: khoá luôn số dư các mặt hàng của đơn mới, để hai lần đổi chéo nhau không khoá chéo
  //   kho theo mã, mặt hàng theo mã: cùng thứ tự khoá với bán, huỷ đơn và chuyển kho
  for (const kho of [...new Set([...moves.map((m) => m.kho), ...(ex?.stock ?? []).map(([k]) => k)])].sort()) {
    await lockStock(tx, t, kho, [...moves.filter((m) => m.kho === kho).map((m) => m.itemId), ...(ex?.stock ?? []).flatMap(([k, m]) => (k === kho ? [...m.keys()] : []))]);
  }
  for (const { kho, itemId, q } of moves) {
    await sql`INSERT INTO kiot_stock_balance (tenant_id, item_id, kho, qty_base) VALUES (${t}::bigint, ${itemId}, ${kho}, ${q}::numeric)
      ON CONFLICT (tenant_id, item_id, kho) DO UPDATE SET qty_base = kiot_stock_balance.qty_base + EXCLUDED.qty_base, updated_at = now()`.execute(tx);
  }
  await phanLo(tx, t, { ref: docRef, reason: 'sale_return' }); // [2026-12-27 03:07 PM Johnny Chu - Chu Hoàng Anh] L4-LO — ADR-0012: hàng về đúng lô đã bán
  const saleStatus = all ? 'returned' : 'partially_returned';
  await reverseForReturn(tx, t, { saleId: s.id, returnId, docRef, refund: r.refund, by: ctx.actor.id }); // L2-DIEM
  await sql`UPDATE kiot_sale SET sale_status = ${saleStatus}, updated_at = now() WHERE tenant_id = ${t}::bigint AND id = ${s.id}::bigint`.execute(tx);
  await documentSpine.mirror(ctx.data.tx, t, SALE_DOC_TYPE, { key: s.doc_ref.split(':')[1]!, status: saleStatus, docNo: s.sale_no, date: s.business_date,
    title: `Đơn bán ${s.sale_no}` }, ctx.actor.id);
  await documentSpine.mirror(ctx.data.tx, t, RETURN_DOC_TYPE, { key, status: 'confirmed', docNo: returnNo, date: businessDate,
    title: `Phiếu trả ${returnNo} (đơn ${s.sale_no})`, total: Number(r.refund) }, ctx.actor.id);
  const out = {
    return_id: docRef, return_no: returnNo, sale_no: s.sale_no, business_date: businessDate, quay: quay.code, refund_method: input.refund_method,
    before_tax: r.net, tax: r.tax, total: r.refund, late, deadline: r.deadline, sale_status: saleStatus,
    lines: r.lines.map((l) => ({ line_key: l.lineKey, item_id: l.itemId, qty: l.qty, refund: l.refund, net: l.net, tax: l.tax, is_gift: l.isGift, condition: conditions.get(l.lineKey)!, kho: khoVe(conditions.get(l.lineKey)!, l.isGift) })),
  };
  // khoản tiền trả khách thật, mang mã khoản hoàn (cột sinh kiot_return.collection_id); đối trừ thì không có
  const collectionId = ins.rows[0]!.collection_id;
  const payments = collectionId ? [{ method: input.refund_method, amount: r.refund, collection_id: collectionId }] : [];
  const version = await ctx.documents.saveVersion(docRef as never, { ...out, sale_doc_ref: s.doc_ref, reason: input.reason.trim(), payments, ...(ex ? { exchange_sale_doc_ref: ex.saleDocRef } : {}) });
  await ctx.events.emit('kiot.return.created', { doc_ref: docRef, return_no: returnNo, sale_doc_ref: s.doc_ref, version, total: r.refund,
    refund_method: input.refund_method, business_date: businessDate, late, ...(ex ? { exchange_sale_doc_ref: ex.saleDocRef } : {}) },
    { subject: docRef, version, dedupeKey: `${docRef}@${version}` });
  return { out: { ...out, version }, id: returnId };
}
