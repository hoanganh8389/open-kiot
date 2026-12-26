// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer module
// [2026-12-01 11:20 PM Johnny Chu - Chu Hoàng Anh] P1-4 — MẪU màn quản trị: một defineEntity + một defineScreen ⇒ lõi sinh thêm / sửa / lưu trữ / đọc / danh sách
//   (lọc, tìm, con trỏ) / xuất — đều là action có quyền, bằng chứng, chống gửi lặp; web-shell vẽ màn từ metadata. Bảng: db/migrations/0201_kiot_quay.sql.
//   Màn quản trị mới của Kiot làm đúng như tệp này (ADR-0006: không tự dựng bảng / lọc / form).
import { defineEntity, field } from '@bizcity/platform/entity/entity';
import { defineScreen } from '@bizcity/platform/entity/screen';

const CODE = /^[A-Z0-9_.-]{1,20}$/;

export const Quay = defineEntity({
  key: 'kiot.quay',
  label: 'Quầy bán',
  class: 'record',
  storage: { table: 'kiot_quay' },
  lifecycle: 'archive',
  permissions: { read: 'kiot:cau-hinh-xem', write: 'kiot:cau-hinh-sua' },
  path: '/api/v1/kiot/quay',
  fields: {
    code: field.code('Mã quầy', { upper: true, unique: true, pattern: CODE, patternMessage: 'Mã quầy: chữ hoa, số, - _ . (tối đa 20 ký tự)' }),
    name: field.text('Tên quầy', { max: 120, search: true }),
    kho: field.code('Kho xuất', { upper: true, default: '', pattern: /^$|^[A-Z0-9_.-]{1,20}$/, patternMessage: 'Mã kho theo danh mục kế toán (branch / warehouse code)' }),
    cho_phep_ban: field.bool('Cho phép bán', { default: true }),
    // [2026-12-26 11:45 PM Johnny Chu - Chu Hoàng Anh] SR-K3 — chi nhánh của quầy: đơn bán khai branchOf = mã này, lõi so với phạm vi chi nhánh của người gọi
    chi_nhanh: field.code('Chi nhánh', { upper: true, default: '', pattern: /^$|^[A-Z0-9_.-]{1,20}$/, patternMessage: 'Mã chi nhánh theo danh mục kế toán' }),
  },
});

// [2026-12-26 11:45 PM Johnny Chu - Chu Hoàng Anh] SR-K3 — người được đứng quầy (SR-Q7). Quầy chưa gán ai ⇒ mọi người có quyền bán; đã gán ⇒ chỉ người trong danh sách.
export const QuayNguoi = defineEntity({
  key: 'kiot.quay-nguoi',
  label: 'Người đứng quầy',
  class: 'record',
  storage: { table: 'kiot_quay_nguoi' },
  lifecycle: 'archive',
  permissions: { read: 'kiot:cau-hinh-xem', write: 'kiot:cau-hinh-sua' },
  path: '/api/v1/kiot/quay-nguoi',
  fields: {
    quay: field.code('Mã quầy', { upper: true, pattern: CODE, patternMessage: 'Mã quầy: chữ hoa, số, - _ . (tối đa 20 ký tự)' }),
    nguoi: field.text('Người (mã người dùng)', { max: 200, search: true }),
  },
});

export const ManQuay = defineScreen({
  entity: 'kiot.quay',
  views: ['list', 'form', 'detail'],
  searchable: ['code', 'name'],
  filters: ['cho_phep_ban', 'archived_at'],
  actions: ['create', 'update', 'archive'],
  export: true,
  activities: true,
  menu: { group: 'kiot', label: 'Quầy bán', order: 10 },
});

export const ManQuayNguoi = defineScreen({
  entity: 'kiot.quay-nguoi',
  views: ['list', 'form', 'detail'],
  searchable: ['quay', 'nguoi'],
  filters: ['quay', 'archived_at'],
  actions: ['create', 'archive'],
  export: true,
  activities: true,
  menu: { group: 'kiot', label: 'Người đứng quầy', order: 11 },
});
