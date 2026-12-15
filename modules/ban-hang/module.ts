// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer module
// [2026-12-02 12:45 AM Johnny Chu - Chu Hoàng Anh] P2-5 — module bán hàng: loại chứng từ kiot.sale theo chế độ PHẢN CHIẾU (mirror) của lõi.
//   Kiot giữ trạng thái trong kiot_sale (db/migrations/0202); sau mỗi lần ghi gọi documentSpine.mirror() để lõi giữ đầu phiếu, phiên bản, hoạt động (ADR-0002).
//   Quyền theo loại chứng từ: xem / lập / huỷ / xuất ⇒ quyền kiot:* (KB-QUYEN-01). Action bán (quote / confirm) đến ở P3-1.
import { defineDocumentType } from '@bizcity/platform/core/document-spine';
import { registerDocumentType } from '@bizcity/platform/core/auth';
import type { StatusGroup } from '@bizcity/platform/core/workflow';
import { defineEntity, field } from '@bizcity/platform/entity/entity';
import { defineScreen } from '@bizcity/platform/entity/screen';

export const SALE_DOC_TYPE = 'kiot.sale';

/** Trạng thái bán của Kiot → sáu nhóm chuẩn của lõi (STD-DOC-4). Trả hàng là chứng từ riêng; đơn đã trả vẫn là "xong". */
export const SALE_STATUS_GROUPS = {
  confirmed: 'done',
  partially_returned: 'done',
  returned: 'done',
  voided: 'cancelled',
} as const satisfies Record<string, StatusGroup>;

export type SaleStatus = keyof typeof SALE_STATUS_GROUPS;

export const SaleDocument = defineDocumentType({
  type: SALE_DOC_TYPE,
  label: 'Đơn bán lẻ',
  mirror: { statuses: SALE_STATUS_GROUPS },
});

registerDocumentType(SALE_DOC_TYPE, {
  read: 'kiot:ban-hang-xem',
  create: 'kiot:ban-hang-lap',
  cancel: 'kiot:don-huy',
  export: 'kiot:ban-hang-xem',
});

/** doc_ref của một đơn bán: kiot.sale:<ULID> — cũng là docKey gửi kế toán (ADR-0008 §3, CONFLICTS C-04). */
export function saleDocRef(ulid: string): string {
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(ulid)) throw new Error(`ULID không hợp lệ: ${ulid}`);
  return `${SALE_DOC_TYPE}:${ulid}`;
}

// [2026-12-15 02:21 PM Johnny Chu - Chu Hoàng Anh] P2-6 — màn khai thuế + giá bán (bảng kiot_hang_ban / kiot_gia, migration 0203 + 0204), làm như modules/quay:
//   lõi sinh thêm / sửa / đọc / danh sách / xuất có quyền, bằng chứng, chống gửi lặp. Thu ngân xem; quản lý (kiot:danh-muc-sua) sửa.
//   Kiểm mặt hàng có thật + ĐVT thuộc mặt hàng nằm ở tầng app (apps/api/src/ban-hang/kiem-gia.ts) vì phải đọc danh mục cc_items của lõi.
const ULID = /^[0-9A-HJKMNP-TV-Z]{26}$/;
const PERM = { read: 'kiot:ban-hang-xem', write: 'kiot:danh-muc-sua' } as const;
export const TAX_CODES = ['KCT', 'R00', 'R05', 'R08', 'R10'] as const;

export const HangBan = defineEntity({
  key: 'kiot.hang-ban',
  label: 'Thuế suất mặt hàng',
  class: 'record',
  storage: { table: 'kiot_hang_ban' },
  permissions: PERM,
  path: '/api/v1/kiot/hang-ban',
  fields: {
    item_id: field.code('Mặt hàng (item_id)', { unique: true, pattern: ULID, patternMessage: 'item_id là ULID của danh mục' }),
    tax_code: field.enum('Mã thuế', TAX_CODES),
    la_hang_chinh: field.bool('Hàng chính (chỉ lấy giá công ty)', { default: false }),
  },
});

export const Gia = defineEntity({
  key: 'kiot.gia',
  label: 'Giá bán',
  class: 'record',
  storage: { table: 'kiot_gia' },
  permissions: PERM,
  path: '/api/v1/kiot/gia',
  fields: {
    item_id: field.code('Mặt hàng (item_id)', { pattern: ULID, patternMessage: 'item_id là ULID của danh mục' }),
    unit: field.text('ĐVT', { max: 20, search: true, pattern: /^\S{1,20}$/, patternMessage: 'ĐVT không có khoảng trắng, tối đa 20 ký tự' }),
    kho: field.code('Kho (trống = giá công ty)', { upper: true, default: '', pattern: /^$|^[A-Z0-9_.-]{1,20}$/, patternMessage: 'Mã kho hoặc để trống' }),
    gia: field.money('Giá gồm VAT của cả ĐVT', { min: 0, scale: 4 }),
  },
});

export const ManHangBan = defineScreen({
  entity: 'kiot.hang-ban', views: ['list', 'form', 'detail'], searchable: ['item_id'], filters: ['tax_code', 'la_hang_chinh'],
  actions: ['create', 'update'], export: true, activities: true, menu: { group: 'kiot', label: 'Thuế suất mặt hàng', order: 30 },
});

export const ManGia = defineScreen({
  entity: 'kiot.gia', views: ['list', 'form', 'detail'], searchable: ['item_id', 'unit'], filters: ['kho'],
  actions: ['create', 'update'], export: true, activities: true, menu: { group: 'kiot', label: 'Giá bán', order: 31 },
});
