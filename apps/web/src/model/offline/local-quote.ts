// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 10:50 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-2 — MODEL thuần: báo giá trên máy lúc mất mạng, cùng hình với kiot.sale.quote. Giá, thuế, khuyến mại, làm tròn đều do retail-kernel tính; máy chủ tính lại khi gửi bù.
import { DecimalError, missingCustomer, promoteOrder, quoteSale, SaleRuleError, splitBillZ, type PromoOrder, type PromoUse, type Quote as KernelQuote, type QuoteLineInput } from '@open-kiot/retail-kernel';
import type { Quote, QuoteAsk } from '../sale/api';
import type { PromoAsk, PromoQuote } from '../sale/promo';
import { stockLeft, vnNow, type LocalShop, type Taken } from './local-shop';

/** open-pos@104b3075:react/src/features/promotions/offlinePromo.ts:23 (NT-BH-077 S1). */
export const PROMO_MAX_AGE_MS = 60 * 60_000;
/** Chương trình lưu trên máy còn dùng được: máy chủ xác nhận cùng ngày bán, không quá 60 phút. */
export function promoFresh(confirmedAt: string, now: number): boolean {
  const at = Date.parse(confirmedAt);
  return now - at <= PROMO_MAX_AGE_MS && vnNow(at).date === vnNow(now).date;
}

/** Lỗi luật bán ở máy mang cùng hình với lỗi máy chủ, để màn báo đúng dòng như khi có mạng. */
export function localError(e: unknown): unknown {
  if (!(e instanceof SaleRuleError) && !(e instanceof DecimalError)) return e;
  const code = e instanceof SaleRuleError ? e.code : 'NUMBER_INVALID', line = e instanceof SaleRuleError ? e.lineKey : undefined;
  return Object.assign(new Error(e.message), { status: 400, code: 'VALIDATION_ERROR', details: { code, ...(line === undefined ? {} : { line_key: line }) } });
}

const COUPON_OFFLINE = 'Mất mạng: mã giảm giá cần kiểm trên máy chủ, chưa dùng được';
const NONE: PromoQuote = { rows: [], selected: [], gifts: [], fingerprint: '', applied: [], coupon_errors: [] };

function promoView(p: PromoOrder, s: LocalShop, buyer: Pick<QuoteAsk, 'partner_name' | 'partner_phone'>): PromoQuote {
  const o = p.outcome, of = (sku: string) => s.bySku.get(sku), base = (sku: string) => of(sku)?.units[0]?.unit ?? '', line = new Map(p.uses.filter((u) => u.giftKey !== '').map((u) => [u.giftKey, u.lineKey]));
  return { ...NONE, selected: o.selected,
    rows: o.rows.map((r) => ({ key: r.key, program_id: r.programId, code: r.code, name: r.name, type: r.type, sku: r.sku, item_name: of(r.sku)?.name ?? '', unit: r.unit || base(r.sku), gift_qty: r.giftQty, choice_group: r.choiceGroup ?? null, ...(r.choose ? { choose: r.choose } : {}),
      selected: r.selected, blocked: r.blocked, gift_stock: r.giftStock ?? null, list_price: r.listPrice ?? null, promo_price: r.promoPrice ?? null, item_id: of(r.sku)?.itemId ?? '', gift_ratio: of(r.sku)?.units.find((u) => u.unit === r.unit)?.ratio ?? '1' })),
    applied: o.applied.map((a) => ({ program_id: a.programId, code: a.code, name: a.name, via_coupon: a.viaCoupon, discount: a.discount })),
    gifts: o.gifts.map((g) => ({ key: g.key, line_key: line.get(g.key) ?? null, program_id: g.programId, sku: g.sku, item_name: of(g.sku)?.name ?? '', unit: g.unit || base(g.sku), qty: g.qty, entitled: g.entitled, cut: g.cut ?? '' })),
    need_customer: o.applied.flatMap((a) => {
      const fields = missingCustomer(s.head.programs.find((x) => x.program.id === a.programId)?.require_customer ?? [], { name: buyer.partner_name ?? '', phone: buyer.partner_phone ?? '' });
      return fields.length ? [{ program_id: a.programId, code: a.code, fields }] : [];
    }),
    limits: p.limits.map((l) => ({ program_id: l.programId, code: l.code, dropped: l.dropped, text: l.text })),
    skipped: [...o.skipped.map((x) => ({ program_id: x.programId, code: x.code, name: x.name, reason: x.reason })),
      ...s.head.programs.filter((x) => !x.offline).map((x) => ({ program_id: x.program.id, code: x.program.code, name: x.program.name, reason: x.offline_reason }))] };
}

export const quoteView = (quay: string, q: KernelQuote, promo: PromoQuote): Quote => {
  const z = splitBillZ(q.lines);
  return { quay, promo, points: null, redeem: null, vouchers: null, totals: { before_tax: q.totals.beforeTax, tax: q.totals.tax, total: q.totals.total },
    lines: q.lines.map((l) => ({ line_key: l.lineKey, item_id: l.itemId, sku: l.sku, name: l.name, unit: l.unit, qty: l.unitQty, unit_price_gross: l.unitPriceGross, discount_gross: l.discountGross, tax_code: l.taxCode, gross: l.gross, net: l.net, tax: l.tax, is_gift: l.isGift, send_tax: l.sendTax, bill_z: z.has(l.lineKey) })) };
};

export interface LocalQuote { quote: Quote; /** Chương trình ở từng dòng, để in combo và gửi bù. */ uses: PromoUse[]; /** false: chương trình lưu trên máy quá cũ, đang bán giá thường. */ promoOn: boolean }
export type LocalAsk = Pick<QuoteAsk, 'quay' | 'lines' | 'source' | 'partner_name' | 'partner_phone'> & { promo: PromoAsk };

/** Ném lỗi cùng hình với máy chủ. `anyAge`: dựng lại đúng kết quả đang hiện, không xét tuổi của chương trình. */
export function localQuote(s: LocalShop, ask: LocalAsk, now: number, taken: Taken, anyAge = false): LocalQuote {
  const lines: QuoteLineInput[] = ask.lines.map((l) => ({ lineKey: l.line_key, itemId: l.item_id, unit: l.unit, qty: l.qty, ...(l.discount_gross ? { discountGross: l.discount_gross } : {}), ...(l.is_gift ? { isGift: true } : {}) }));
  const errors = ask.promo.coupons.map((coupon) => ({ coupon, code: 'COUPON_OFFLINE', message: COUPON_OFFLINE }));
  try {
    const base = quoteSale(lines, s.items);
    if (!anyAge && !promoFresh(s.confirmedAt, now)) return { quote: quoteView(ask.quay, base, { ...NONE, coupon_errors: errors }), uses: [], promoOn: false };
    const own = s.head.programs.filter((p) => p.offline), source = s.head.sources.find((x) => x.code === ask.source) ?? s.head.sources.find((x) => x.is_default), split = s.head.gift_kho !== null;
    const p = promoteOrder({ lines, base, items: s.items.values(), programs: own.map((x) => x.program), now: vnNow(now), branch: s.head.counter.branch, orderType: 'retail', ...(source ? { channel: { code: source.code, kind: source.kind } } : {}),
      selected: ask.promo.selected, autoSelect: ask.promo.auto_select !== false, coupons: [], giftQty: ask.promo.gift_qty, giftStockSeparate: split,
      stockOf: (i) => { const r = s.raw.get(i.itemId)!; return split ? r.gift_stock : stockLeft(r, taken); }, remaining: new Map(own.flatMap((x) => (x.remaining ? [[x.program.id, x.remaining] as const] : []))) });
    return { quote: quoteView(ask.quay, quoteSale(p.lines, s.items), { ...promoView(p, s, ask), coupon_errors: errors }), uses: p.uses, promoOn: true };
  } catch (e) { throw localError(e); }
}
