// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 11:39 AM Johnny Chu - Chu Hoàng Anh] L2-DH — lập một đơn bán trong giao dịch của action (tách khỏi actions/ban-hang.ts): dùng chung cho kiot.sale.confirm và đơn mới của kiot.exchange.create.
import type { z } from 'zod';
import { ulidFrom } from '@bizcity/contracts';
import type { ActionContext } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { documentSpine } from '@bizcity/platform/core/document-spine';
import { addDiscount, capabilitiesOf, fromScaled, QR_HOLD_MS, quoteSale, settleExchange, settlePayments, splitWaiting, toScaled, type Buyer, type Quote, type QuoteLineInput } from '@open-kiot/retail-kernel';
import { SALE_DOC_TYPE, saleDocRef } from '@open-kiot/module-ban-hang';
import type { confirmIn, quoteIn } from '../actions/ban-hang.js';
import { checkBillZ, giftTaxWarnings, splitYoungGifts, zCodeOf, zKeys } from './bill-z.js';
import { openCaOf, requireShift } from '../actions/ca.js';
import { asStockPolicy, cutoverAt, STOCK_POLICY_KEY } from './cai-dat.js';
import { collectionIds, insertSale } from './ghi.js';
import { chanLechTon } from '../doi-chieu-ton/luat.js';
import { khoQua } from '../kho-qua/kho.js';
import { truDon } from '../kho-qua/tru.js';
import { assertManualReasons, assertManualRight, buyerOf, saleRuleError } from './khach-va-quyen.js';
import { customerCode, insertPromoUses, shopNow, promote, quoteBundles, viewUses, type PromoResult } from './khuyen-mai.js';
import { insertShortfalls, viewShortfalls } from './tang-thieu.js';
import { assertRedeem, planRedeem, typedVouchers, type RedeemPlan } from '../diem/doi-diem.js';
import { assertLots, lotsToTake } from '../khuyen-mai/dieu-kien.js';
import { completeSale, recordRedeem, saleLoyalty } from '../diem/ghi-doi-diem.js';
import { assertVouchers, brandPayments, ledgerMethodOf, phoneOf, planVouchers, recordVouchers, saleVouchers, VOUCHER_METHOD, withDiscounts, type ShopPlan } from '../voucher/tren-don.js';
import { sourceOfSale } from './nguon-ban.js';
import { assertCounterStaff, loadItems, loadQuay, type Tx } from './nap.js';
import { recordPaper, takePaper, viewPaper, type PaidIn } from '../voucher/giay.js';
import { recordShip, takeShip, viewShip } from './tien-ship.js'; // L2-SHIP
import { assertQtyDecimals } from './so-le.js';
import { nextCashNos, nextSaleNo } from '../ma-phieu/cap-so.js';
import { claimOnline, finishOnline } from '../don-online/noi-don.js';
import { assertSaleWindow } from '../khung-gio/luat.js';
import { assertMinTotal } from '../khung-gio/tong-toi-thieu.js';

type In = z.infer<typeof quoteIn>;
type Ctx = ActionContext;

// [2026-12-27 01:10 PM Johnny Chu - Chu Hoàng Anh] L2-KM2 — có `promo` ⇒ tính khuyến mại rồi báo giá lại trên các dòng đã giảm / tách quà; không gửi ⇒ như trước
/** Báo giá dùng chung cho quote và confirm: luật bán sai ⇒ VALIDATION_ERROR có mã + dòng. */
export async function price(ctx: Ctx, input: In, confirm = false): Promise<{ quay: Awaited<ReturnType<typeof loadQuay>>; quote: Quote; promo: PromoResult | null; /** Báo giá trước mọi khuyến mại. */ base: Quote; /** Quà của hàng dưới 24 tháng vừa tách sang bill Z. */ young: ReadonlySet<string>; redeem: RedeemPlan | null; vouchers: ShopPlan | null }> {
  const tx = ctx.data.tx as unknown as Tx;
  await assertManualRight(ctx, input.lines);
  const dung = await loadQuay(tx, ctx.tenant.id, input.quay), quay = { ...dung, qua: await khoQua(tx, ctx.tenant.id, dung) }; // L4-KHO-QUA
  // [2026-12-26 11:45 PM Johnny Chu - Chu Hoàng Anh] SR-K3 — chỉ người được gán đứng quầy (khi quầy có danh sách)
  await assertCounterStaff(tx, ctx.tenant.id, quay.code, ctx.actor.id);
  const items = await loadItems(tx, ctx.tenant.id, input.lines.map((l) => l.item_id), quay.kho);
  await assertQtyDecimals(tx, ctx.tenant.id, input.lines, items); // L1-SO-LE
  const lines: QuoteLineInput[] = input.lines.map((l) => ({ lineKey: l.line_key, itemId: l.item_id, unit: l.unit, qty: l.qty, discountGross: l.discount_gross, isGift: l.is_gift, zBill: l.bill_z }));
  try {
    const quote = quoteSale(lines, items);
    // [2026-12-27 05:21 PM Johnny Chu - Chu Hoàng Anh] L2-DOI-DIEM L2-DOI-DIEM — mã nhập là voucher đổi điểm thì không đưa sang chương trình khuyến mại; đổi điểm và voucher tính trên đơn đã giảm khuyến mại
    const t = ctx.tenant.id, customer = customerCode(input), typed = await typedVouchers(tx, t, input.promo?.coupons ?? [], confirm), own = new Set(typed.map((v) => v.code));
    const promo = input.promo ? await promote(ctx, quay, { ...input.promo, coupons: input.promo.coupons.filter((c) => !own.has(c.toUpperCase())) }, lines, quote, items,
      { code: customer, name: input.partner_name ?? '', phone: input.partner_phone ?? '' }, await sourceOfSale(tx, t, input.source), confirm) : null;
    const after = promo ? quoteSale(promo.lines, promo.items) : quote;
    const redeem = await planRedeem(tx, t, { branch: quay.chiNhanh, kho: quay.kho, customer, redeem: input.redeem ?? [], vouchers: typed, now: Date.now() }, promo?.lines ?? lines, after, promo?.items ?? items);
    if (redeem && confirm) assertRedeem(redeem);
    const cur = redeem ?? { lines: promo?.lines ?? lines, items: promo?.items ?? items }, base = redeem ? quoteSale(redeem.lines, redeem.items) : after, shown = promo && redeem ? { ...promo, voucherErrors: redeem.voucherErrors } : promo;
    // [2026-12-27 05:48 PM Johnny Chu - Chu Hoàng Anh] L2-VOUCHER — voucher cửa hàng / hãng trừ sau khuyến mại và voucher đổi điểm
    const vouchers = await planVouchers(tx, t, { customer, phone: await phoneOf(tx, t, input), branch: quay.chiNhanh, codes: input.vouchers ?? [], total: after.totals.total }, base, confirm);
    if (vouchers && confirm) assertVouchers(vouchers);
    // [2026-12-27 11:40 PM Johnny Chu - Chu Hoàng Anh] L2-Z24 — tách sau mọi khoản giảm: chỉ đổi cờ gửi thuế của dòng quà, không đổi tiền và số lượng
    const split = await splitYoungGifts(tx, t, vouchers?.discounts.size ? quoteSale(withDiscounts(cur.lines, vouchers), cur.items) : base, promo);
    return { quay, ...split, base: quote, redeem, vouchers, promo: shown };
  } catch (e) { throw saleRuleError(e); }
}

// [2026-12-27 07:35 PM Johnny Chu - Chu Hoàng Anh] L2-KM5
/** Kết quả tính của một đơn. Đổi hàng tính một lần, trước phiếu trả, rồi dùng nguyên cho đơn mới. */
export type Priced = Awaited<ReturnType<typeof price>>;

export const viewLines = (q: Quote, z = zKeys(q)) => q.lines.map((l) => ({
  line_key: l.lineKey, item_id: l.itemId, sku: l.sku, name: l.name, unit: l.unit, qty: l.unitQty, qty_base: l.qtyBase,
  unit_price_gross: l.unitPriceGross, discount_gross: l.discountGross, tax_code: l.taxCode, gross: l.gross, net: l.net, tax: l.tax, is_gift: l.isGift, send_tax: l.sendTax, bill_z: z.has(l.lineKey),
}));
/** Số khách còn phải trả sau khi voucher hãng trả thay. */
export const dueOf = (q: Quote, v: ShopPlan | null) => fromScaled(toScaled(q.totals.total, 2) - toScaled(v?.paid ?? '0', 2), 2);
export const viewTotals = (q: Quote) => ({ before_tax: q.totals.beforeTax, tax: q.totals.tax, total: q.totals.total });

export const newSaleKey = () => ulidFrom(Date.now(), crypto.getRandomValues(new Uint8Array(10)));
/** Đổi hàng: tiền hàng trả đối trừ vào đơn này; khách của đơn mới là khách của đơn gốc. */
export interface ExchangeCredit { key: string; credit: string; returnId: string; returnDocRef: string; buyer: Buyer }

/** Ghi một đơn: kiểm quyền, cổng cắt chuyển, ca, giá, tiền, khách ⇒ trừ kho ⇒ đơn + chứng từ + sự kiện. */
export async function confirmSale(ctx: Ctx, input: z.infer<typeof confirmIn>, ex?: ExchangeCredit, priced?: Priced) {
  const tx = ctx.data.tx as unknown as Tx;
  const { quay, quote, promo, redeem, vouchers, young } = priced ?? await price(ctx, input, true);
  if (input.online_id) await claimOnline(ctx, input.online_id, quay.chiNhanh); // L2-ONLINE — khoá đơn online trước mọi khoá khác
  await assertSaleWindow(ctx, quay); // P5-KG — ngoài khung giờ thì không ra đơn
  await assertMinTotal(ctx, quote.totals.total, quay.chiNhanh); // P5-TT — đơn 0đ hoặc dưới mức tối thiểu thì không ra
  assertManualReasons(input.lines);
  // [2026-12-27 01:50 PM Johnny Chu - Chu Hoàng Anh] L2-Z — bill Z chỉ nhận quà 0đ và phải đi kèm hàng mua; quà mã còn gửi thuế thì chặn nếu cửa hàng bật
  try { await checkBillZ(tx, ctx.tenant.id, quote, new Set(input.lines.filter((l) => l.bill_z).map((l) => l.line_key)), young); } catch (e) { throw saleRuleError(e); }
  // [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — cửa hàng đang để Open POS ghi (legacy / frozen / rollback) ⇒ Kiot không bán thật; shadow bán nhưng không gửi sổ
  // [2026-12-26 11:48 PM Johnny Chu - Chu Hoàng Anh] SR-K4B — đọc ở bậc quầy (quầy đặt riêng thắng, không thì cửa hàng); báo giá chỉ đọc nên chạy trước để biết quầy
  const cutover = (await cutoverAt(tx as never, ctx.tenant.id, quay.id)).state;
  const cap = capabilitiesOf(cutover);
  if (!cap.sell) {
    throw Errors.conflict(`Quầy ${quay.code} đang ở trạng thái chuyển đổi "${cutover}": Kiot chưa được bán`,
      { code: 'CUTOVER_NO_SELL', state: cutover, quay: quay.code, hint: 'Bán bằng Open POS, hoặc nhờ quản trị chuyển trạng thái ở Cài đặt › Chuyển đổi' });
  }
  // [2026-12-27 10:02 AM Johnny Chu - Chu Hoàng Anh] POS-CA — cửa hàng bật "bắt buộc mở ca" mà quầy chưa mở ca ⇒ không bán (open-ketoan POS_SHIFT_REQUIRED)
  if (await requireShift(tx as never, ctx.tenant.id) && !(await openCaOf(tx, ctx.tenant.id, quay.id))) {
    throw Errors.conflict(`Quầy ${quay.code} chưa mở ca — mở ca rồi mới bán`, { code: 'SHIFT_REQUIRED', quay: quay.code, hint: 'Mở ca ở màn Ca bán, hoặc quản lý tắt "Bắt buộc mở ca" ở Cài đặt' });
  }
  await chanLechTon(ctx, quay); // L4-LECH-TON — mặc định tắt
  if (input.expected_total !== undefined && input.expected_total !== quote.totals.total) {
    throw Errors.conflict('Giá đã đổi so với màn hình — báo giá lại', { code: 'PRICE_CHANGED', expected: input.expected_total, total: quote.totals.total });
  }
  // voucher hãng trả thay khách: khách trả phần còn lại, voucher thành dòng thanh toán nối sau
  // [2026-12-28 01:34 AM Johnny Chu - Chu Hoàng Anh] L3-VOUCHER-GIAY — dòng voucher giấy: kiểm loại, mệnh giá, số tờ trước khi khớp tổng
  let given: PaidIn[];
  // [2026-12-28 01:50 AM Johnny Chu - Chu Hoàng Anh] L2-SHIP — tiền ship thu hộ: cắt khỏi phần khách trả trước khi khớp tổng đơn
  let ship;
  try { ship = await takeShip(tx, ctx.tenant.id, await takePaper(tx, ctx.tenant.id, quay.chiNhanh, input.payments), { ship: input.ship_collect, exchange: ex !== undefined, qrWait: input.qr_wait === true, debt: input.debt }); given = ship.payments; } catch (e) { throw saleRuleError(e); }
  const brand = brandPayments(vouchers), brandPaid = vouchers?.paid ?? '0', due = dueOf(quote, vouchers), payments: PaidIn[] = [...given, ...brand];
  // một mã chỉ là một khoản: thu ngân gõ lại mã của voucher hãng thành dòng VOUCHER thì hai khoản lẫn nhau khi ghi sổ
  if (brand.some((b) => input.payments.some((p) => p.method === VOUCHER_METHOD && p.reference?.trim().toUpperCase() === b.reference))) throw Errors.validation('Mã voucher hãng đã dùng ở đơn này: bỏ dòng thanh toán VOUCHER trùng mã', { code: 'PAYMENT_VOUCHER' });
  let pay;
  try { pay = ex ? settleExchange(due, ex.credit, given, input.debt) : { ...settlePayments(due, given, input.debt), offset: '0' }; } catch (e) { throw saleRuleError(e); }
  // [2026-12-27 12:03 PM Johnny Chu - Chu Hoàng Anh] L2-HUY — đơn chờ tiền QR: phần QR chưa tính là đã thu. Đổi hàng thì không: huỷ đơn chờ sẽ bỏ mất tiền hàng trả đã đối trừ
  if (input.qr_wait && ex) throw Errors.validation('Đổi hàng: phần QR phải thu xong mới lập đơn, không để đơn chờ chuyển khoản', { code: 'EXCHANGE_NO_QR_WAIT' });
  let wait;
  try { wait = input.qr_wait ? splitWaiting(given, pay.paidTotal) : undefined; } catch (e) { throw saleRuleError(e); }
  if (wait) pay = { ...pay, paidTotal: wait.paidTotal, paymentStatus: wait.paymentStatus };
  if (brand.length) pay = { ...pay, paidTotal: addDiscount(pay.paidTotal, brandPaid), paymentStatus: pay.paymentStatus === 'unpaid' ? 'partially_paid' as const : pay.paymentStatus };
  const qr = wait && { index: wait.index, amount: wait.waiting, expiresAt: new Date(Date.now() + QR_HOLD_MS) };
  const buyer = await buyerOf(ctx, input, ex?.buyer);
  // [2026-12-27 01:40 PM Johnny Chu - Chu Hoàng Anh] L2-NB — nguồn bán chụp mã + tên; ghi chú của đơn
  const source = await sourceOfSale(tx, ctx.tenant.id, input.source), note = input.note ?? '';
  // [2026-12-15 02:31 PM Johnny Chu - Chu Hoàng Anh] P3-1b — chính sách tồn theo cài đặt của cửa hàng (mặc định block)
  const policy = asStockPolicy(await ctx.settings.get(STOCK_POLICY_KEY));
  await truDon(tx, ctx.tenant.id, quay, quote.lines, policy); // L4-KHO-QUA — dòng quà trừ kho quà nếu chi nhánh có
  const businessDate = shopNow().date;
  const key = ex?.key ?? newSaleKey();
  const docRef = saleDocRef(key);
  const saleNo = await nextSaleNo(ctx, quay, businessDate); // P5-MP — kiểu mã theo chi nhánh
  const receiptNos = await nextCashNos(ctx, quay, 'receipt', payments.length - (qr ? 1 : 0)); // L3-MA-THU-CHI — mỗi khoản thu một mã; phần QR chờ thì lấy mã lúc tiền về
  await insertSale(tx, { tenantId: ctx.tenant.id, docRef, saleNo, quay, businessDate, buyer, actor: ctx.actor.id, actorName: ctx.actor.name, note, source, receiptNos,
    reasons: new Map(input.lines.map((l) => [l.line_key, l.manual_reason ?? ''])), rewards: new Map((redeem?.gifts ?? []).map((g) => [g.lineKey, g.key])), ...(promo?.lots.size ? { lots: lotsToTake(promo.lots) } : {}) },
    quote, pay, payments, ex?.returnId, qr);
  if (promo?.lots.size) await assertLots(tx, ctx.tenant.id, docRef, promo.lots);
  if (input.online_id) await finishOnline(ctx, input.online_id, docRef, saleNo);
  if (promo) { await insertPromoUses(tx, ctx.tenant.id, docRef, promo); await insertShortfalls(tx, ctx.tenant.id, docRef, promo); }
  if (redeem) await recordRedeem(tx, ctx.tenant.id, docRef, customerCode(input), redeem, ctx.actor.id);
  if (vouchers) await recordVouchers(tx, ctx.tenant.id, docRef, vouchers, ctx.actor.id);
  await recordPaper(tx, ctx.tenant.id, docRef, payments);
  await recordShip(tx, ctx.tenant.id, docRef, ship.parts);
  const pointsEarned = await completeSale(tx, ctx.tenant.id, docRef, ctx.actor.id); // L2-DIEM; đơn chờ tiền thì chưa tích, chưa phát voucher
  await documentSpine.mirror(ctx.data.tx, ctx.tenant.id, SALE_DOC_TYPE,
    { key, status: qr ? 'awaiting_payment' : 'confirmed', docNo: saleNo, date: businessDate, title: `Đơn bán ${saleNo}`, total: Number(quote.totals.total) }, ctx.actor.id);
  const lines = viewLines(quote);
  const out = {
    sale_id: docRef, sale_no: saleNo, business_date: businessDate, quay: quay.code, lines, z_code: zCodeOf(saleNo, lines), gift_tax_warnings: giftTaxWarnings(lines, young), totals: viewTotals(quote), bundles: quoteBundles(quote, promo), promotions: viewUses(promo?.uses ?? []), gift_shortfalls: viewShortfalls(promo), points_earned: pointsEarned, loyalty: await saleLoyalty(tx, ctx.tenant.id, docRef), vouchers: await saleVouchers(tx, ctx.tenant.id, docRef), note, source_code: source.code, source_name: source.name,
    paid_total: pay.paidTotal, debt: pay.debt, offset: pay.offset, change: ship.change ?? pay.change, payment_status: pay.paymentStatus, sale_status: qr ? 'awaiting_payment' : 'confirmed',
    qr: qr ? { amount: qr.amount, status: 'waiting', expires_at: qr.expiresAt.toISOString(), paid_at: null, source: '', payment_ref: '' } : null, accounting_status: 'not_configured',
    payments: payments.map((p) => ({ method: p.method, amount: p.amount, tendered: p.tendered ?? null, ...viewPaper(p) })), ship: viewShip(ship.parts),
  };
  // [2026-12-27 11:05 AM Johnny Chu - Chu Hoàng Anh] L2-DOC — bản chứng từ lưu mang mã khoản thu (collection_id) cho bên gửi Kế toán
  const ids = collectionIds(docRef, out.payments.length);
  const received = out.payments.filter((_p, i) => i !== qr?.index);
  const version = await ctx.documents.saveVersion(docRef as never, { ...out, partner_code: buyer.code, partner_name: buyer.name, partner_phone: buyer.phone, payments: out.payments.map((p, i) => ({ ...p, ...(p.method === VOUCHER_METHOD && payments[i]!.reference ? { reference: payments[i]!.reference } : {}), ...ledgerMethodOf(vouchers, payments[i]!), ...(payments[i]!.paper?.ledger ? { ledger_method: payments[i]!.paper!.ledger } : {}), collection_id: ids[i], ...(i === qr?.index ? { awaiting: true } : {}) })),
    offsets: ex && pay.offset !== '0' ? [{ doc_ref: ex.returnDocRef, amount: pay.offset }] : [] });
  // [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — ledger: quyết định lúc xác nhận; bên gửi Kế toán chỉ gửi khi ledger = post VÀ trạng thái lúc gửi còn cho gửi sổ
  await ctx.events.emit('kiot.sale.confirmed', { doc_ref: docRef, sale_no: saleNo, version, total: quote.totals.total, business_date: businessDate,
    ledger: cap.post ? 'post' : 'hold', cutover, ...(qr ? { awaiting: { method: 'QR', amount: qr.amount, collection_id: ids[qr.index] } } : {}) },
    { subject: docRef, version, dedupeKey: `${docRef}@${version}` });
  return { ...out, payments: received, version };
}
