// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 10:50 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-2 — MODEL thuần: lập đơn dự phòng từ báo giá đang hiện (docs/contracts/BAN-MAT-MANG-v1.md mục 5). ADAPT open-pos@104b3075:react/src/features/fallback/localOrder.ts (buildLocalOrder).
//   Tiền, giảm, quà lấy đúng số khách đã thấy lúc bấm trả tiền, không tính lại lúc in: bill, đơn gửi bù và tiền trong két luôn là một số.
import { assertBillZ, billZCode, bundleGroups, findUnit, fromScaled, giftTaxOffenders, inSaleWindow, SaleRuleError, SCALE, settlePayments, toScaled, type PromoUse } from '@open-kiot/retail-kernel';
import type { Quote, Receipt } from '../sale/api';
import type { ConfirmBody } from '../sale/attempt';
import { tempCode } from './code-pool';
import { localError, localQuote } from './local-quote';
import { vnNow, type LocalShop } from './local-shop';

export interface OfflineLine { line_key: string; item_id: string; unit: string; unit_ratio: string; qty: string; unit_price_gross: string; discount_gross: string; tax_code: string; is_gift: boolean; bill_z: boolean; manual_reason?: string; program_ids: string[] }
/** Thân `kiot.offline.submit`, đông cứng lúc bán; `seq` và `sent_at` thêm lúc gửi. */
export interface OfflineBody {
  intent_key: string; range_id: string; bundle_version: string; created_at: string; sale_no: string | null; printed_no: string; seller_unverified?: true;
  cart: Pick<ConfirmBody, 'quay' | 'lines' | 'promo' | 'partner_code' | 'partner_name' | 'partner_phone' | 'source' | 'note'>;
  result: { lines: OfflineLine[]; programs: { program_id: string; version: number; hash: string }[]; total: string };
  payments: { method: string; amount: string; tendered?: string }[];
}
export interface SellInput {
  /** Khoá của lần trả tiền; đơn chuyển từ lần gửi chưa rõ kết quả thì giữ nguyên khoá cũ. */
  key: string; body: ConfirmBody; /** Báo giá khách đã thấy. */ shown: Quote; uses: readonly PromoUse[];
  range: { rangeId: string; code: string | null }; bundleVersion: string; /** Giờ máy chủ (đã bù lệch giờ máy). */ now: number; unverified?: boolean;
}

/** Chương trình ở từng dòng của một báo giá máy chủ đã trả trước khi mất mạng. Dựng lại trên máy ra đúng các dòng đó thì lấy theo máy; không thì chỉ biết chắc dòng quà, dòng giảm ghi mọi chương trình đang áp. */
export function usesOf(s: LocalShop, body: ConfirmBody, shown: Quote, now: number): PromoUse[] {
  const same = (q: Quote) => JSON.stringify(q.lines.map((l) => [l.line_key, l.item_id, l.unit, l.qty, l.unit_price_gross, l.discount_gross, l.is_gift]));
  try {
    const mine = localQuote(s, { ...body, promo: { ...(body.promo ?? { selected: [], coupons: [], gift_qty: {} }), auto_select: false } }, now, new Map(), true);
    if (same(mine.quote) === same(shown)) return mine.uses;
  } catch { /* nuot-loi: gói trên máy không dựng lại được giỏ này, dùng phần đã biết ở dưới */ }
  const manual = new Set(body.lines.filter((l) => l.discount_gross || l.is_gift).map((l) => l.line_key)), gift = new Map((shown.promo?.gifts ?? []).map((g) => [g.line_key, g])), on = shown.promo?.applied ?? [];
  return shown.lines.flatMap((l): PromoUse[] => {
    const g = gift.get(l.line_key), from = manual.has(l.line_key) ? [] : g ? on.filter((a) => a.program_id === g.program_id) : Number(l.discount_gross) > 0 ? on.filter((a) => Number(a.discount) > 0) : [];
    return from.map((a) => ({ lineKey: l.line_key, programId: a.program_id, code: a.code, name: a.name, viaCoupon: a.via_coupon, discount: g ? '0' : l.discount_gross, giftKey: g?.key ?? '', buySku: '', qtyBase: l.qty, bundles: [] }));
  });
}

const refuse = (code: string, message: string): never => { throw new SaleRuleError(code, message); };
/** Các luật chặn lập đơn mà máy tự kiểm được, cùng thứ tự với máy chủ (apps/api/src/ban-hang/lap-don.ts confirmSale). */
function check(s: LocalShop, i: SellInput): void {
  const b = i.body;
  if (Number(b.debt ?? 0) > 0 || b.redeem?.length || b.vouchers?.length || Number(b.ship_collect ?? 0) > 0 || b.online_id || i.shown.promo?.applied.some((a) => a.via_coupon)) refuse('OFFLINE_NOT_ALLOWED', 'Mất mạng chưa bán được đơn ghi nợ, đổi điểm, voucher, mã giảm giá, ship thu hộ hoặc đơn online');
  const { open, close } = s.head.sale_window, time = vnNow(i.now).time, min = s.head.min_total, total = i.shown.totals.total;
  if (!inSaleWindow(time, { open, close })) refuse('SALE_WINDOW_CLOSED', `Ngoài khung giờ bán hàng (${open} – ${close}). Bây giờ là ${time} nên không ra đơn được`);
  if (toScaled(min, SCALE.money) > toScaled(total, SCALE.money)) refuse('BELOW_MIN_TOTAL', `Không ra được đơn: tổng thanh toán phải từ ${Number(min).toLocaleString('vi-VN')}đ trở lên. Đơn chỉ có hàng tặng thì thêm ít nhất một món có tiền rồi thanh toán lại`);
  assertBillZ(i.shown.lines.map((l) => ({ lineKey: l.line_key, sku: l.sku, name: l.name, unitQty: l.qty, isGift: l.is_gift, gross: l.gross, sendTax: l.send_tax !== false })), new Set());
  if (i.body.expected_total !== total) refuse('PRICE_CHANGED', 'Giá đã đổi so với màn hình — báo giá lại');
  const wrong = i.body.payments.find((p) => !s.head.payment_methods.includes(p.method));
  if (wrong) refuse('OFFLINE_PAYMENT_METHOD', `Mất mạng chưa nhận được hình thức ${wrong.method}`);
}

/** Đơn gửi bù và biên nhận để in. Đơn sai luật thì ném lỗi cùng hình với máy chủ, chưa có gì được ghi. */
export function sellOffline(s: LocalShop, i: SellInput): { body: OfflineBody; receipt: Receipt } {
  try {
    check(s, i);
    const paid = settlePayments(i.shown.totals.total, i.body.payments), reason = new Map(i.body.lines.map((l) => [l.line_key, l.manual_reason])), printed = i.range.code ?? tempCode(i.key);
    const ratio = (l: { item_id: string; unit: string }) => findUnit(s.items.get(l.item_id)?.units ?? [], l.unit)?.ratio ?? '1';
    const version = new Map(s.head.programs.map((p) => [p.program.id, { version: p.version, hash: p.hash }])), promo = i.body.promo;
    const b = bundleGroups(i.shown.lines.map((l) => ({ lineKey: l.line_key, unitQty: l.qty, unitRatio: ratio(l), unitPriceGross: l.unit_price_gross, total: l.gross })), i.uses), part = (p: { lineKey: string; qty: string; gross: string; total: string }) => ({ line_key: p.lineKey, qty: p.qty, gross: p.gross, total: p.total });
    const payments = i.body.payments.map((p) => ({ method: p.method, amount: p.amount, ...(p.tendered === undefined ? {} : { tendered: p.tendered }) })), z = i.shown.lines.some((l) => l.bill_z);
    const { quay, lines, partner_code, partner_name, partner_phone, source, note } = i.body, buyer = { ...(partner_code ? { partner_code } : {}), ...(partner_name ? { partner_name } : {}), ...(partner_phone ? { partner_phone } : {}) };
    return {
      body: {
        intent_key: i.key, range_id: i.range.rangeId, bundle_version: i.bundleVersion, created_at: new Date(i.now).toISOString(), sale_no: i.range.code, printed_no: printed, ...(i.unverified ? { seller_unverified: true as const } : {}),
        cart: { quay, lines, promo: { selected: promo?.selected ?? [], auto_select: false, coupons: [], gift_qty: promo?.gift_qty ?? {}, ...(promo?.gift_reason ? { gift_reason: promo.gift_reason } : {}) }, ...buyer, ...(source ? { source } : {}), ...(note ? { note } : {}) },
        result: { total: i.shown.totals.total,
          programs: (i.shown.promo?.applied ?? []).flatMap((a) => { const v = a.version !== undefined && a.hash !== undefined ? { version: a.version, hash: a.hash } : version.get(a.program_id); return v ? [{ program_id: a.program_id, ...v }] : []; }),
          lines: i.shown.lines.map((l) => ({ line_key: l.line_key, item_id: l.item_id, unit: l.unit, unit_ratio: ratio(l), qty: l.qty, unit_price_gross: l.unit_price_gross, discount_gross: l.discount_gross, tax_code: l.tax_code, is_gift: l.is_gift, bill_z: l.bill_z === true,
            ...(reason.get(l.line_key) ? { manual_reason: reason.get(l.line_key)! } : {}), program_ids: [...new Set(i.uses.filter((u) => u.lineKey === l.line_key).map((u) => u.programId))] })) },
        payments,
      },
      receipt: { ...i.shown, vouchers: undefined, sale_id: '', sale_no: printed, business_date: vnNow(i.now).date, paid_total: paid.paidTotal, debt: '0', offset: '0', change: paid.change, partner_name: partner_name ?? '', note: note ?? '',
        payment_status: paid.paymentStatus, sale_status: 'confirmed', accounting_status: 'not_configured', qr: null, ship: null, payments: payments.map((p) => ({ method: p.method, amount: p.amount, tendered: p.tendered ?? null })), z_code: z ? billZCode(printed) : '',
        gift_tax_warnings: giftTaxOffenders(i.shown.lines.map((l) => ({ sku: l.sku, name: l.name, unitQty: l.qty, isGift: l.is_gift, sendTax: l.send_tax !== false }))),
        bundles: { groups: b.groups.map((g) => ({ program_id: g.programId, code: g.code, name: g.name, times: g.times, parts: g.parts.map(part) })), rest: b.rest.map(part) } },
    };
  } catch (e) { throw localError(e); }
}

/** Số lượng các đơn chưa gửi đã lấy khỏi quầy, theo mặt hàng, ĐVT nhỏ nhất. Quà ở chi nhánh có kho quà riêng thì không trừ kho quầy. */
export function takenBy(bodies: readonly OfflineBody[], giftApart: boolean): Map<string, string> {
  const out = new Map<string, bigint>();
  for (const l of bodies.flatMap((b) => b.result.lines)) if (!(giftApart && l.is_gift)) out.set(l.item_id, (out.get(l.item_id) ?? 0n) + (toScaled(l.qty, SCALE.qty) * toScaled(l.unit_ratio, 6)) / 1_000_000n);
  return new Map([...out].map(([k, v]) => [k, fromScaled(v, SCALE.qty)]));
}
