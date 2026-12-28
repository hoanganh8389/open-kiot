// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 11:08 AM Johnny Chu - Chu Hoàng Anh] P3-2 — hợp đồng máy chủ màn bán dùng (mã action + hình trả về). Tiền, số lượng là chuỗi thập phân.
import type { PointsPreview, RedeemQuote } from './points';
import type { PromoAsk, PromoQuote } from './promo';
import type { PaperVoucher } from './split';
import type { PaperPaid, SaleVouchers, VoucherQuote } from './vouchers';
import type { KeyedCall } from '../http';
import type { ReturnPart } from './exchange';
import type { ConfirmBody } from './attempt';
import type { FoundItem } from './cart';
import type { SaleSource } from './extras';

export interface Identity { tenantId: string; tenantName: string; userId: string; userName: string; permissions?: string[] }
export interface Counter { code: string; name: string; kho: string }
export interface QuotedLine {
  line_key: string; item_id: string; sku: string; name: string; unit: string; qty: string; unit_price_gross: string; discount_gross: string;
  tax_code: string; gross: string; net: string; tax: string; is_gift: boolean; send_tax?: boolean; /** Dòng quà in ở phiếu riêng. */ bill_z?: boolean;
}
/** Phần của một dòng thuộc bộ combo (hay phần dư ngoài bộ), máy chủ chia sẵn. */
export interface BundlePart { line_key: string; qty: string; gross: string; total: string }
export interface Bundles { groups: { program_id: string; code: string; name: string; times: number; parts: BundlePart[] }[]; rest: BundlePart[] }
/** Khách đi cùng báo giá: lượt khuyến mại, hạng, điểm và voucher tính theo khách. */
export interface QuoteAsk { quay: string; lines: ConfirmBody['lines']; promo: PromoAsk; redeem?: string[]; vouchers?: string[]; partner_code?: string; partner_name?: string; partner_phone?: string; source?: string }
export interface Quote { quay: string; lines: QuotedLine[]; totals: { before_tax: string; tax: string; total: string }; promo?: PromoQuote | null; points?: PointsPreview | null; redeem?: RedeemQuote | null; vouchers?: VoucherQuote | null }
/** Phần chuyển khoản QR của đơn: waiting | paid | cancelled. */
export interface QrPart { amount: string; status: string; expires_at: string; paid_at: string | null; source: string; payment_ref: string }
export interface ShipPaid { amount: string; payments: { method: string; amount: string }[] }
export interface Receipt extends Omit<Quote, 'vouchers'> {
  vouchers?: SaleVouchers;
  sale_id: string; sale_no: string; business_date: string; paid_total: string; debt: string; /** Tiền hàng trả lại đối trừ vào đơn đổi hàng. */ offset: string; change: string; partner_name?: string; note?: string; payment_status: string; sale_status: string; accounting_status: string; qr: QrPart | null; /** Đổi hàng: phiếu hoàn ghi cùng lần. */ exchange_return?: { return_no: string; total: string };
  payments: { method: string; amount: string; tendered: string | null; voucher?: PaperPaid }[]; /** Tiền ship thu hộ: ngoài tổng đơn và phần thu của đơn (L2-SHIP). */ ship?: ShipPaid | null;
  /** Trống = đơn không có bill Z. */ z_code?: string; gift_tax_warnings?: { sku: string; name: string; qty: string }[]; bundles?: Bundles;
}

/** Công tắc của cửa hàng: bán ghi nợ, giảm tay cho mọi nhân viên, sửa khách tại quầy. */
export type MethodAsk = Partial<Record<'CK' | 'QR' | 'POS', string>>;
export interface SaleRule { sell_on_credit: boolean; manual_promo_all: boolean; /** Người đang đăng nhập được giảm tay, tặng quà ngoài chương trình. */ manual_promo_me?: boolean; customer_edit: boolean; require_shift?: boolean; ship_collect?: boolean; /** Câu hỏi lại trước khi chọn hình thức (L1-HOI-HINH-THUC). */ method_ask?: MethodAsk }
export type Shift = { opened_at: string } | null;

const READ = { timeoutMs: 10_000 };
export const CONFIRM_TIMEOUT_MS = 20_000;

export const saleApi = (call: KeyedCall) => ({
  async me(): Promise<Identity> {
    const m = (await call('core.auth.me', {}, READ)) as { user: { id: string; email: string; fullName?: string }; tenant: { id: string; name: string }; permissions?: string[] };
    return { tenantId: m.tenant.id, tenantName: m.tenant.name, userId: m.user.id, userName: m.user.fullName || m.user.email, permissions: m.permissions ?? [] };
  },
  counters: async (): Promise<Counter[]> => ((await call('kiot.counter.mine', {}, READ)) as { items: Counter[] }).items,
  search: async (quay: string, q: string, limit: number): Promise<FoundItem[]> => ((await call('kiot.sale.search-items', { quay, q, limit }, READ)) as { items: FoundItem[] }).items,
  /** Tồn, ĐVT, giá, thuế mới nhất của các mặt hàng trong giỏ; mã đã ngừng bán thì vắng mặt. Chờ ngắn: hỏi không được thì vẫn cho bán. */
  async itemsNow(quay: string, ids: readonly string[]): Promise<FoundItem[]> {
    const out: FoundItem[] = [];
    for (let i = 0; i < ids.length; i += 100) out.push(...((await call('kiot.sale.items-now', { quay, ids: ids.slice(i, i + 100).join(',') }, { timeoutMs: 5_000 })) as { items: FoundItem[] }).items);
    return out;
  },
  /** Quầy nhận được chuyển khoản QR chưa; chưa thì kèm câu nêu lý do. */
  qrReady: async (quay: string): Promise<{ ready: boolean; message: string }> => (await call('kiot.qr.ready', { quay }, READ)) as { ready: boolean; message: string },
  /** Ca đang mở của quầy; máy chủ trả 404 khi chưa có ca. */
  async shift(quay: string): Promise<Shift> {
    try { return (await call('kiot.ca.current', { quay }, READ)) as { opened_at: string }; } catch (e) {
      if ((e as { status?: number }).status === 404) return null;
      throw e;
    }
  },
  saleRule: async (): Promise<SaleRule> => (await call('kiot.sale-rule.get', {}, READ)) as SaleRule,
  blocksStock: async (): Promise<boolean> => ((await call('kiot.stock-policy.get', {}, READ)) as { value: string }).value === 'block',
  /** Các nguồn đang dùng, dòng đầu là mặc định. */
  sources: async (): Promise<SaleSource[]> => ((await call('kiot.sale-source.list', {}, READ)) as { items: SaleSource[] }).items.filter((x) => x.active),
  /** Tổng đơn tối thiểu ở quầy; 0 = tắt. */
  minTotal: async (quay: string): Promise<number> => ((await call('kiot.sale.min-total', { quay }, READ)) as { min_total: number }).min_total,
  paperVouchers: async (quay: string): Promise<PaperVoucher[]> => ((await call('kiot.voucher.paper-types', { quay }, READ)) as { items: PaperVoucher[] }).items,
  quote: (ask: QuoteAsk): Promise<Quote> => call('kiot.sale.quote', { ...ask }, READ),
  confirm: (body: ConfirmBody, key: string): Promise<Receipt> => call('kiot.sale.confirm', { ...body }, { key, timeoutMs: CONFIRM_TIMEOUT_MS }),
  /** Đổi hàng: phiếu hoàn + đơn mới, máy chủ ghi cả hai hoặc không ghi gì. Khách do máy chủ lấy từ đơn gốc. */
  async exchange(part: ReturnPart, { quay, partner_code: _c, partner_name: _n, partner_phone: _p, ...order }: ConfirmBody, key: string): Promise<Receipt> {
    const r = (await call('kiot.exchange.create', { quay, return: part, order }, { key, timeoutMs: CONFIRM_TIMEOUT_MS })) as { return: { return_no: string; total: string }; sale: Receipt };
    return { ...r.sale, exchange_return: r.return };
  },
});
export type SaleApi = ReturnType<typeof saleApi>;
