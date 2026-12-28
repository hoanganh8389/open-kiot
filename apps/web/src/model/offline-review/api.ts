// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:30 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — MODEL đơn bán lúc mất mạng chờ quản lý duyệt: hợp đồng docs/contracts/BAN-MAT-MANG-v1.md mục 7 và 1, địa chỉ màn, số tiền lệch.
import type { KeyedCall } from '../http';
import type { ShopInfo } from '../print/shop';
import { ORDERS_HASH } from '../route';
import { minus } from '../sale/money';

export const PERM_APPROVE = 'kiot:mat-mang-duyet';
export interface Reason { reason: string; message: string; items?: string[] }
export type ReviewStatus = '' | 'pending' | 'approved';
export interface OfflineOrder { sale_id: string; sale_no: string; printed_no: string; quay: string; branch: string; business_date: string; created_at: string; received_at: string; cashier_name: string; sent_by_name: string;
  /** Lập sau khi tải lại trang lúc mất mạng: chưa kiểm được mật khẩu người bán. */ seller_unverified: boolean; /** Số đã thu của khách. */ total: string; /** Số máy chủ tính lại; null = không tính lại được. */ recomputed_total: string | null;
  reasons: Reason[]; review_status: ReviewStatus; decided_by_name: string; decided_at: string | null; note: string }
export interface Filter { status: 'pending' | 'approved' | 'all'; unverified: boolean; from: string; to: string }
export interface OfflineList { items: OfflineOrder[]; pending: number; /** Còn đơn chưa tải. */ truncated: boolean }

const READ = { timeoutMs: 10_000 }, PAGE = 200, MAX_PAGES = 5;
interface Page { items: OfflineOrder[]; next_cursor: string | null; pending: number }
export const offlineReviewApi = (call: KeyedCall) => ({
  async list(f: Filter, stopped: () => boolean = () => false): Promise<OfflineList> {
    const items: OfflineOrder[] = [];
    let cursor: string | null = null, pending = 0;
    for (let n = 0; n < MAX_PAGES && !stopped(); n++) {
      // đơn chờ duyệt hiện hết, không theo ngày: đơn cũ bị bỏ quên mới là đơn cần thấy
      const got = (await call('kiot.offline.list', { status: f.status, limit: PAGE, ...(f.unverified ? { unverified: 'true' } : {}), ...(f.status === 'pending' ? {} : { from: f.from, to: f.to }), ...(cursor ? { cursor } : {}) }, READ)) as Page;
      if (n === 0) pending = got.pending;
      items.push(...got.items);
      cursor = got.next_cursor;
      if (!cursor) break;
    }
    return { items, pending, truncated: cursor !== null };
  },
  count: async (): Promise<number> => ((await call('kiot.offline.list', { status: 'pending', limit: 1 }, READ)) as Page).pending,
  approve: (saleId: string, note: string, key: string): Promise<OfflineOrder> => call('kiot.offline.approve', { sale_id: saleId, note }, { key, timeoutMs: 20_000 }) as Promise<OfflineOrder>,
  rule: async (): Promise<boolean> => ((await call('kiot.offline.rule.get', {}, READ)) as { on: boolean }).on,
  setRule: async (on: boolean, reason: string, key: string): Promise<boolean> => ((await call('kiot.offline.rule.set', { on, reason }, { key, timeoutMs: 20_000 })) as { on: boolean }).on,
});

/** Nằm trong màn Đơn hàng: cùng một tab, cùng mục trên menu. */
export const OFFLINE_REVIEW_HASH = `${ORDERS_HASH}/mat-mang`;
export const isOfflineReviewHash = (hash: string): boolean => /^#\/?don-hang\/mat-mang(\?|$)/.test(hash);
/** Cửa hàng đang bật bán khi mất mạng; máy chủ cũ không gửi trường này = tắt. */
export type ShopOffline = ShopInfo & { offline_sale?: boolean };
export const offlineShown = (shop: ShopInfo | null): boolean => (shop as ShopOffline | null)?.offline_sale === true;

/** Đã thu trừ số tính lại: âm = thu thiếu, dương = thu thừa; null = máy chủ không tính lại được. */
export const gapOf = (o: Pick<OfflineOrder, 'total' | 'recomputed_total'>): string | null => (o.recomputed_total === null ? null : minus(o.total, o.recomputed_total));

/** Lý do có câu riêng trên màn (mm_why.<MÃ>). */
export const REASONS = ['PRICE_MISMATCH', 'TOTAL_MISMATCH', 'TAX_MISMATCH', 'UNIT_MISMATCH', 'PROMO_VERSION_STALE', 'PROMO_MISMATCH', 'PROMO_QUOTA', 'STOCK_SHORT', 'QTY_DECIMAL', 'MANUAL_NO_RIGHT', 'ITEM_NOT_SELLABLE', 'HISTORY_MISSING',
  'SALE_NO_INVALID', 'CLOCK_SKEW', 'CASHIER_NO_RIGHT', 'COUNTER_CLOSED', 'SALE_RULE', 'BOOK_CLOSED'] as const;
/** Lý do chung chung thì kèm câu của máy chủ để biết đúng luật nào. */
const WITH_DETAIL: readonly string[] = ['SALE_RULE', 'BOOK_CLOSED', 'COUNTER_CLOSED', 'MANUAL_NO_RIGHT', 'SALE_NO_INVALID'];
/** Câu dễ hiểu cho quản lý; mã lạ thì dùng câu của máy chủ. */
export function whyOf(r: Reason, t: (key: string, p?: Record<string, string>) => string): string {
  const own = (REASONS as readonly string[]).includes(r.reason), text = own ? t(`mm_why.${r.reason}`) : r.message;
  return [text, r.items?.length ? ` (${r.items.join(', ')})` : '', own && WITH_DETAIL.includes(r.reason) && r.message ? `: ${r.message}` : ''].join('');
}
