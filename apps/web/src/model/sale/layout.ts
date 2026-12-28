// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:47 PM Johnny Chu - Chu Hoàng Anh] L4-MAN-CHAM — MODEL chọn cách bày màn bán: bảng, hay màn chạm đi từng bước. PORT open-pos@104b3075:includes/class-tgs-pos-mobile-v2.php:72-90,205-230 và class-tgs-pos-shop-theme.php:54-56 (khổ màn).
import type { ShopInfo } from '../print/shop';
import { isSaleHash, SALE_HASH } from '../route';

/** Màn hẹp hơn chừng này là màn chạm. */
export const TOUCH_BELOW = 1024;
export type SaleLayout = 'table' | 'touch';
export type Step = 'items' | 'cart' | 'customer' | 'pay';
export const STEPS: readonly Step[] = ['items', 'cart', 'customer', 'pay'];
/** bat, tat: đổi cho cả cửa hàng, hỏi lại trước khi lưu; xem: thử trên máy này, không lưu. */
export type TouchAsk = 'bat' | 'tat' | 'xem';

export const touchAskOf = (hash: string): TouchAsk | null => {
  const v = isSaleHash(hash) ? new URLSearchParams(hash.split('?')[1] ?? '').get('man-cham') : null;
  return v === 'bat' || v === 'tat' || v === 'xem' ? v : null;
};
export const touchHash = (v: TouchAsk): string => `${SALE_HASH}?man-cham=${v}`;
export const isNarrow = (width: number): boolean => width < TOUCH_BELOW;
/** Chưa đọc được cài đặt thì theo mặc định của máy chủ: màn hẹp bày màn chạm, máy tính bày bảng. */
export function layoutOf(width: number, info: ShopInfo | null, ask: TouchAsk | null): SaleLayout {
  if (ask === 'xem') return 'touch';
  return (isNarrow(width) ? info?.touch_sale !== false : info?.touch_on_pc === true) ? 'touch' : 'table';
}
/** Bước kế tiếp của nút dưới đáy: khách là bước ghé qua, không bắt buộc. */
export const nextStep = (s: Step): Step => (s === 'items' ? 'cart' : 'pay');
