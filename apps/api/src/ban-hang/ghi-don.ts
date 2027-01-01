// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-28 10:49 PM Johnny Chu - Chu Hoàng Anh] P-OFF-MAY-CHU — ghi một đơn đã tính xong: đầu đơn, dòng, tiền, khuyến mại, điểm, chứng từ, sự kiện. Tách khỏi lap-don.ts để đơn bán có mạng và đơn gửi bù lúc mất mạng dùng chung một chỗ ghi.
import type { ActionContext } from '@bizcity/platform/core/actions';
import { documentSpine } from '@bizcity/platform/core/document-spine';
import { SALE_DOC_TYPE, saleDocRef } from '@open-kiot/module-ban-hang';
import type { Buyer, Quote, Settlement } from '@open-kiot/retail-kernel';
import { completeSale, recordRedeem, saleLoyalty } from '../diem/ghi-doi-diem.js';
import type { RedeemPlan } from '../diem/doi-diem.js';
import { finishOnline } from '../don-online/noi-don.js';
import { assertLots, lotsToTake } from '../khuyen-mai/dieu-kien.js';
import { recordPaper, viewPaper, type PaidIn } from '../voucher/giay.js';
import { ledgerMethodOf, recordVouchers, saleVouchers, VOUCHER_METHOD, type ShopPlan } from '../voucher/tren-don.js';
import { giftTaxWarnings, zCodeOf, zKeys } from './bill-z.js';
import { collectionIds, insertSale, type QrWait } from './ghi.js';
import { nextCashNos } from '../ma-phieu/cap-so.js';
import { insertPromoUses, insertUses, quoteBundles, viewStored, viewUses, type PromoResult, type StoredUse } from './khuyen-mai.js';
import type { QuayBan, Tx } from './nap.js';
import { insertShortfalls, viewShortfalls } from './tang-thieu.js';
import { recordShip, viewShip, type takeShip } from './tien-ship.js';

export const viewLines = (q: Quote, z = zKeys(q)) => q.lines.map((l) => ({
  line_key: l.lineKey, item_id: l.itemId, sku: l.sku, name: l.name, unit: l.unit, qty: l.unitQty, qty_base: l.qtyBase,
  unit_price_gross: l.unitPriceGross, discount_gross: l.discountGross, tax_code: l.taxCode, gross: l.gross, net: l.net, tax: l.tax, is_gift: l.isGift, send_tax: l.sendTax, bill_z: z.has(l.lineKey),
}));
export const viewTotals = (q: Quote) => ({ before_tax: q.totals.beforeTax, tax: q.totals.tax, total: q.totals.total });


/** Đơn lập lúc mất mạng: giờ lập, người lập lấy từ dải số; `uses` có giá trị thì khuyến mại ghi theo phiếu đã in; `hold` = chờ duyệt. */
export interface OfflinePart { at: Date; /** Số trên phiếu khách cầm. */ printedNo: string; cashier: { id: string; name: string }; uses: StoredUse[] | null; hold: boolean }
export interface SaleRecord {
  key: string; saleNo: string; businessDate: string; quay: QuayBan; quote: Quote; promo: PromoResult | null; young: ReadonlySet<string>; redeem: RedeemPlan | null; vouchers: ShopPlan | null;
  buyer: Buyer; customer: string | undefined; note: string; source: { code: string; name: string }; reasons: ReadonlyMap<string, string>;
  pay: Settlement & { offset: string }; payments: PaidIn[]; ship: Awaited<ReturnType<typeof takeShip>>; cutover: string; post: boolean;
  qr?: QrWait; ex?: { returnId: string; returnDocRef: string }; onlineId?: string; intentKey?: string; offline?: OfflinePart;
}

export async function recordSale(ctx: ActionContext, r: SaleRecord) {
  const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, { key, saleNo, businessDate, quay, quote, promo, young, redeem, vouchers, buyer, note, source, pay, payments, ship, qr, offline: off } = r;
  const docRef = saleDocRef(key), seller = off?.cashier ?? { id: ctx.actor.id, name: ctx.actor.name };
  const receiptNos = await nextCashNos(ctx, quay, 'receipt', payments.length - (qr ? 1 : 0)); // L2-MA-THU-CHI — mỗi khoản thu một mã; phần QR chờ thì lấy mã lúc tiền về
  await insertSale(tx, { tenantId: t, docRef, saleNo, receiptNos, quay, businessDate, buyer, actor: seller.id, actorName: seller.name, note, source, reasons: r.reasons, rewards: new Map((redeem?.gifts ?? []).map((g) => [g.lineKey, g.key])),
    ...(promo?.lots.size ? { lots: lotsToTake(promo.lots) } : {}), ...(r.intentKey ? { intentKey: r.intentKey } : {}), ...(off ? { createdAt: off.at, printedNo: off.printedNo } : {}) }, quote, pay, payments, r.ex?.returnId, qr);
  if (promo?.lots.size) await assertLots(tx, t, docRef, promo.lots);
  if (r.onlineId) await finishOnline(ctx, r.onlineId, docRef, saleNo);
  if (off?.uses) await insertUses(tx, t, docRef, off.uses);
  else if (promo) { await insertPromoUses(tx, t, docRef, promo); await insertShortfalls(tx, t, docRef, promo); }
  if (redeem) await recordRedeem(tx, t, docRef, r.customer, redeem, ctx.actor.id);
  if (vouchers) await recordVouchers(tx, t, docRef, vouchers, ctx.actor.id);
  await recordPaper(tx, t, docRef, payments);
  await recordShip(tx, t, docRef, ship.parts);
  const pointsEarned = await completeSale(tx, t, docRef, ctx.actor.id); // L2-DIEM; đơn chờ tiền thì chưa tích, chưa phát voucher
  await documentSpine.mirror(ctx.data.tx, t, SALE_DOC_TYPE,
    { key, status: qr ? 'awaiting_payment' : 'confirmed', docNo: saleNo, date: businessDate, title: `Đơn bán ${saleNo}`, total: Number(quote.totals.total) }, ctx.actor.id);
  const lines = viewLines(quote);
  const out = {
    sale_id: docRef, sale_no: saleNo, business_date: businessDate, quay: quay.code, lines, z_code: zCodeOf(saleNo, lines), gift_tax_warnings: giftTaxWarnings(lines, young), totals: viewTotals(quote), bundles: quoteBundles(quote, promo), promotions: off?.uses ? off.uses.map(viewStored) : viewUses(promo?.uses ?? []), gift_shortfalls: viewShortfalls(promo), points_earned: pointsEarned, loyalty: await saleLoyalty(tx, t, docRef), vouchers: await saleVouchers(tx, t, docRef), note, source_code: source.code, source_name: source.name,
    paid_total: pay.paidTotal, debt: pay.debt, offset: pay.offset, change: ship.change ?? pay.change, payment_status: pay.paymentStatus, sale_status: qr ? 'awaiting_payment' : 'confirmed',
    qr: qr ? { amount: qr.amount, status: 'waiting', expires_at: qr.expiresAt.toISOString(), paid_at: null, source: '', payment_ref: '' } : null, accounting_status: 'not_configured',
    payments: payments.map((p) => ({ method: p.method, amount: p.amount, tendered: p.tendered ?? null, ...viewPaper(p) })), ship: viewShip(ship.parts),
  };
  // [2026-12-27 11:05 AM Johnny Chu - Chu Hoàng Anh] L2-DOC — bản chứng từ lưu mang mã khoản thu (collection_id) cho bên gửi Kế toán
  const ids = collectionIds(docRef, out.payments.length);
  const received = out.payments.filter((_p, i) => i !== qr?.index);
  const version = await ctx.documents.saveVersion(docRef as never, { ...out, partner_code: buyer.code, partner_name: buyer.name, partner_phone: buyer.phone, payments: out.payments.map((p, i) => ({ ...p, ...(p.method === VOUCHER_METHOD && payments[i]!.reference ? { reference: payments[i]!.reference } : {}), ...ledgerMethodOf(vouchers, payments[i]!), ...(payments[i]!.paper?.ledger ? { ledger_method: payments[i]!.paper!.ledger } : {}), collection_id: ids[i], ...(i === qr?.index ? { awaiting: true } : {}) })),
    offsets: r.ex && pay.offset !== '0' ? [{ doc_ref: r.ex.returnDocRef, amount: pay.offset }] : [] });
  // [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — ledger: quyết định lúc xác nhận; bên gửi Kế toán chỉ gửi khi ledger = post VÀ trạng thái lúc gửi còn cho gửi sổ
  const event = { doc_ref: docRef, sale_no: saleNo, version, total: quote.totals.total, business_date: businessDate,
    ledger: r.post ? 'post' : 'hold', cutover: r.cutover, ...(qr ? { awaiting: { method: 'QR', amount: qr.amount, collection_id: ids[qr.index] } } : {}) };
  // P-OFF: đơn chờ duyệt thì chưa phát, nên chưa có gì sang Kế toán; lúc duyệt mới phát đúng nội dung này
  if (!off?.hold) await emitConfirmed(ctx, event);
  return { out: { ...out, payments: received, version }, event };
}
/** Phát "đơn đã xác nhận": một phiên bản chứng từ chỉ phát một lần. */
export const emitConfirmed = (ctx: ActionContext, e: { doc_ref: string; version: number } & Record<string, unknown>): Promise<unknown> =>
  ctx.events.emit('kiot.sale.confirmed', e, { subject: e.doc_ref, version: e.version, dedupeKey: `${e.doc_ref}@${e.version}` });
