// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:51 PM Johnny Chu - Chu Hoàng Anh] L4-MAN-CHAM — chọn cách bày màn bán: bề ngang, hai công tắc, tham số địa chỉ.
import { describe, expect, it } from 'vitest';
import type { ShopInfo } from '../src/model/print/shop';
import { layoutOf, nextStep, touchAskOf, touchHash } from '../src/model/sale/layout';

const info = (touch_sale: boolean, touch_on_pc: boolean) => ({ touch_sale, touch_on_pc }) as ShopInfo;
describe('L4-MAN-CHAM', () => {
  it('màn hẹp hơn 1024 dùng màn chạm khi công tắc bật; máy tính chỉ dùng khi cửa hàng bật riêng; hai công tắc không lẫn nhau', () => {
    expect([390, 1023, 1024, 1366].map((w) => layoutOf(w, info(true, false), null))).toEqual(['touch', 'touch', 'table', 'table']);
    expect([390, 1023, 1024, 1366].map((w) => layoutOf(w, info(false, true), null))).toEqual(['table', 'table', 'touch', 'touch']);
  });
  it('chưa đọc được cài đặt thì theo mặc định của máy chủ', () => expect([layoutOf(390, null, null), layoutOf(1366, null, null)]).toEqual(['touch', 'table']));
  it('địa chỉ xem thử thì bày màn chạm dù mọi công tắc tắt; bat, tat chưa đổi gì khi chưa xác nhận; giá trị lạ và màn khác thì bỏ qua', () => {
    expect(layoutOf(1366, info(false, false), touchAskOf(touchHash('xem')))).toBe('touch');
    expect([layoutOf(1366, info(true, false), touchAskOf(touchHash('bat'))), layoutOf(1366, info(true, true), touchAskOf(touchHash('tat')))]).toEqual(['table', 'touch']);
    expect([touchAskOf('#/ban-hang?man-cham=1'), touchAskOf('#/don-hang?man-cham=bat'), touchAskOf('#/ban-hang')]).toEqual([null, null, null]);
  });
  it('nút dưới đáy đi Chọn hàng, Giỏ hàng, Thanh toán; đang ở Khách hàng thì sang Thanh toán', () => expect((['items', 'cart', 'customer'] as const).map(nextStep)).toEqual(['cart', 'pay', 'pay']));
});
