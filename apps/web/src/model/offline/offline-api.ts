// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:06 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3 — MODEL: cùng hình với SaleApi. Có mạng thì hỏi máy chủ; mất mạng hoặc đang bán dự phòng thì trả lời bằng gói trên máy, để các phần của màn bán không phải biết đang ở chế độ nào.
import type { Receipt, SaleApi, SaleRule } from '../sale/api';
import type { ConfirmBody } from '../sale/attempt';
import { searchLocal } from './catalog';
import { noAnswer, type OfflineEngine } from './engine';
import { localQuote } from './local-quote';
import { withStock, type LocalShop } from './local-shop';

/** Đơn có phần chỉ máy chủ làm được: lần gửi dở của nó phải chờ có mạng, không chuyển sang bán dự phòng. */
export const needsServer = (b: ConfirmBody): boolean => Number(b.debt ?? 0) > 0 || Boolean(b.redeem?.length || b.vouchers?.length || b.online_id) || Number(b.ship_collect ?? 0) > 0 || (b.promo?.coupons.length ?? 0) > 0 || b.payments.some((p) => p.method === 'QR' || p.method === 'VOUCHER');

export function offlineApi(raw: SaleApi, net: OfflineEngine, now: () => number): SaleApi {
  let rule: SaleRule | null = null;
  /** Đếm lần máy chủ trả lời và không trả lời; không đổi kết quả. */
  const watch = async <T>(ask: () => Promise<T>): Promise<T> => {
    try { const r = await ask(); if (net.view().allowed) net.success(); return r; } catch (e) { if (net.view().allowed) (noAnswer(e) ? net.failure : net.success)(); throw e; }
  };
  const either = async <T>(quay: string | null, ask: () => Promise<T>, local: (s: LocalShop) => T): Promise<T> => {
    const { allowed, active } = net.view();
    if (!allowed || (quay !== null && !net.serves(quay))) return ask();
    if (active) return local(net.shop()!);
    try { return await watch(ask); } catch (e) { const s = net.shop(); if (s && noAnswer(e)) return local(s); throw e; }
  };
  return {
    ...raw,
    search: (quay, q, limit) => either(quay, () => raw.search(quay, q, limit), (s) => withStock(s, searchLocal(s.index, q, limit), net.taken())),
    itemsNow: (quay, ids) => either(quay, () => raw.itemsNow(quay, ids), (s) => withStock(s, ids.flatMap((id) => s.found.get(id) ?? []), net.taken())),
    quote: (ask) => either(ask.quay, () => raw.quote(ask), (s) => localQuote(s, ask, now(), net.taken()).quote),
    shift: (quay) => either(quay, () => raw.shift(quay), (s) => s.head.shift),
    saleRule: () => either(null, async () => (rule = await raw.saleRule()), (s) => ({ sell_on_credit: false, manual_promo_all: false, customer_edit: false, require_shift: s.head.require_shift, ...rule })),
    blocksStock: () => either(null, () => raw.blocksStock(), (s) => s.head.stock_policy === 'block'),
    sources: () => either(null, () => raw.sources(), (s) => s.head.sources.map((x) => ({ code: x.code, name: x.name, active: true }))),
    minTotal: (quay) => either(quay, () => raw.minTotal(quay), (s) => Number(s.head.min_total)),
    qrReady: (quay) => either(quay, () => raw.qrReady(quay), () => ({ ready: false, message: 'Mất mạng: chưa nhận được chuyển khoản QR' })),
    paperVouchers: (quay) => either(quay, () => raw.paperVouchers(quay), () => []),
    confirm(body, key, shown): Promise<Receipt> {
      if (net.view().active && net.serves(body.quay) && shown && !needsServer(body)) return net.sell(body, key, shown);
      return watch(() => raw.confirm(body, key));
    },
    exchange: (part, body, key) => watch(() => raw.exchange(part, body, key)),
  };
}
