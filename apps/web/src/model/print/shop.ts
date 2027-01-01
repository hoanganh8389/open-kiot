// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 07:32 PM Johnny Chu - Chu Hoàng Anh] P5-TC — MODEL thông tin cửa hàng in trên phiếu: hợp đồng API, ghép dòng chung với dòng của chi nhánh. ADAPT open-pos@104b3075:react/src/core/receipt.ts:196-226 và features/receipt/receiptStore.ts. Ô chưa điền thì không in, không có số mẫu.
import { newId, type KeyedCall } from '../http';

export const SHOP_FIELDS = ['name', 'phone', 'address', 'hours', 'website', 'logo'] as const;
export const SHOP_MAX = { name: 200, phone: 50, address: 300, hours: 100, website: 200, logo: 500 } as const;
export type ShopForm = Record<(typeof SHOP_FIELDS)[number], string>;
export interface ShopInfo { shop: ShopForm; branches: (ShopForm & { branch: string; theme?: string; accent?: string; /** Sổ quỹ két đang bật. */ fund?: boolean })[]; counters: { code: string; branch: string }[]; /** Cửa hàng cho bán khi mất mạng; máy chủ cũ không có trường này = tắt. */ offline_sale?: boolean; /** Tắt thì menu quầy không có nhóm Quỹ - Ngân hàng. */ money_section?: boolean; /** Tắt thì không có tab và màn Đơn online, trừ khi còn đơn dở. */ online_orders?: boolean; /** Đơn online chưa xử lý xong. */ online_left?: number; /** Kế toán phát hành thì máy bán không có màn Gửi thuế. */ einvoice_issuer?: 'none' | 'kiot' | 'accounting' }
// [2026-12-28 07:00 PM Johnny Chu - Chu Hoàng Anh] L2-ONLINE-CON-DO — tắt nhận đơn mới nhưng đơn đang giao, chờ thu tiền vẫn phải xử lý được
export const onlineShown = (info: ShopInfo | null): boolean | undefined => (info ? info.online_orders !== false || (info.online_left ?? 0) > 0 : undefined);
// [2027-01-01 10:13 AM Johnny Chu - Chu Hoàng Anh] L1-MENU-QUY — ẩn theo công tắc (ADAPT open-pos@104b3075:templates/front/partials/pos-sidebar.php:67-71, 146-152). Chưa chọn quầy hoặc chưa đọc được cài đặt thì hiện đủ: máy chủ vẫn chặn theo quyền.
export const fundShown = (info: ShopInfo | null, quay: string | null | undefined): boolean => info?.branches.find((b) => b.branch === info.counters.find((c) => c.code === quay)?.branch)?.fund !== false;
/** Tắt, bật sổ quỹ của một chi nhánh xong thì menu trên máy này đổi ngay. */
export const withFund = (info: ShopInfo, branch: string, fund: boolean): ShopInfo => ({ ...info, branches: info.branches.map((b) => (b.branch === branch ? { ...b, fund } : b)) });
export interface BillShop { lines: string[]; foot: string[]; logo?: string }

/** Chi nhánh của quầy đặt ô nào thì in ô đó, còn lại theo dòng chung; tên trống thì là tên cửa hàng đã đăng ký. */
export function shopAt(info: ShopInfo | null, quay: string | undefined): ShopForm | null {
  if (!info) return null;
  const branch = info.counters.find((c) => c.code === quay)?.branch, own = info.branches.find((b) => b.branch === branch);
  return Object.fromEntries(SHOP_FIELDS.map((k) => [k, own?.[k] || info.shop[k]])) as ShopForm;
}

export function billShop(info: ShopInfo | null, quay: string | undefined, tenantName: string | undefined): { store: string; shop?: BillShop } {
  const s = shopAt(info, quay), store = s?.name || tenantName || '';
  if (!s) return { store };
  const lines = [[s.phone, s.website].filter(Boolean).join('  |  '), s.address, s.hours && `Giờ mở cửa: ${s.hours}`].filter(Boolean);
  const foot = [s.phone && `Hotline: ${s.phone}`, s.website && `Đặt hàng trực tuyến: ${s.website}`].filter(Boolean);
  return { store, shop: { lines, foot, ...(s.logo ? { logo: s.logo } : {}) } };
}

/** Ô phải sửa trước khi lưu; null là lưu được. */
export const shopProblem = (f: ShopForm): 'logo' | null => (f.logo.trim() && !/^https:\/\/[^\s"'<>]+$/.test(f.logo.trim()) ? 'logo' : null);

export const shopInfoApi = (call: KeyedCall) => ({
  get: (): Promise<ShopInfo> => call('kiot.shop-info.get', {}, { timeoutMs: 10_000 }) as Promise<ShopInfo>,
  save: (branch: string, f: ShopForm): Promise<ShopInfo> => call('kiot.shop-info.set', { branch, ...f }, { key: newId(), timeoutMs: 20_000 }) as Promise<ShopInfo>,
});
