// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer module
// [2026-12-28 01:50 AM Johnny Chu - Chu Hoàng Anh] L3-MA-VACH-LO — mã vạch dán theo lô: quét ở quầy ra mặt hàng kèm số lô, hạn dùng (open-pos@104b3075:functions/ajax/class-tgs-pos-ajax-product.php:28-139).
import { defineEntity, field } from '@bizcity/platform/entity/entity';
import { defineScreen } from '@bizcity/platform/entity/screen';

export const MaVachLo = defineEntity({
  key: 'kiot.ma-vach-lo', label: 'Mã vạch theo lô', class: 'record', storage: { table: 'kiot_ma_vach_lo' }, path: '/api/v1/kiot/ma-vach-lo',
  permissions: { read: 'kiot:ban-hang-xem', write: 'kiot:danh-muc-sua' },
  fields: {
    ma: field.code('Mã vạch', { unique: true, pattern: /^[\x21-\x7E]{3,64}$/, patternMessage: 'Mã vạch: 3 tới 64 ký tự, không dấu, không khoảng trắng' }),
    item_id: field.ref('Mặt hàng', 'catalog.item', { display: 'name', search: true }), // [2027-01-02 05:34 PM Johnny Chu - Chu Hoàng Anh] TEN-HANG-GIA
    so_lo: field.text('Số lô (trống = lô chỉ có hạn dùng)', { max: 64, default: '', search: true }),
    han: field.date('Hạn dùng (trống = không có hạn)', { optional: true }),
    dang_dung: field.bool('Đang dùng', { default: true }),
  },
});
export const ManMaVachLo = defineScreen({
  entity: 'kiot.ma-vach-lo', views: ['list', 'form', 'detail'], searchable: ['ma', 'so_lo', 'item_id'], filters: ['dang_dung'],
  actions: ['create', 'update'], export: true, activities: true, menu: { group: 'kiot', label: 'Mã vạch theo lô', order: 34 },
});
