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

export { ManNhomChienLuoc, NhomChienLuoc } from './nhom-chien-luoc.js';
export { itemUnits, priceSetAction } from './ghi-gia.js'; // P9-GIA

export const SALE_DOC_TYPE = 'kiot.sale';

/** Trạng thái bán của Kiot → sáu nhóm chuẩn của lõi (STD-DOC-4). Trả hàng là chứng từ riêng; đơn đã trả vẫn là "xong". */
export const SALE_STATUS_GROUPS = {
  awaiting_payment: 'in_progress', // chờ tiền QR (L2-HUY)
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

// [2026-12-27 10:37 AM Johnny Chu - Chu Hoàng Anh] POS-TR — phiếu trả hàng: chứng từ riêng kiot.return (phản chiếu), trả là xong ngay khi lập.
export const RETURN_DOC_TYPE = 'kiot.return';
export const ReturnDocument = defineDocumentType({ type: RETURN_DOC_TYPE, label: 'Phiếu trả hàng bán lẻ', mirror: { statuses: { confirmed: 'done' } } });
registerDocumentType(RETURN_DOC_TYPE, { read: 'kiot:ban-hang-xem', create: 'kiot:tra-hang-lap', cancel: 'kiot:don-huy', export: 'kiot:ban-hang-xem' });
export function returnDocRef(ulid: string): string {
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(ulid)) throw new Error(`ULID không hợp lệ: ${ulid}`);
  return `${RETURN_DOC_TYPE}:${ulid}`;
}

// [2026-12-27 03:30 PM Johnny Chu - Chu Hoàng Anh] L2-TNO — phiếu thu nợ khách tại quầy: thu là xong ngay khi lập, mỗi hình thức một phiếu.
export const DEBT_RECEIPT_DOC_TYPE = 'kiot.debt_receipt';
export const DebtReceiptDocument = defineDocumentType({ type: DEBT_RECEIPT_DOC_TYPE, label: 'Phiếu thu nợ khách', mirror: { statuses: { confirmed: 'done' } } });
registerDocumentType(DEBT_RECEIPT_DOC_TYPE, { read: 'kiot:ban-hang-xem', create: 'kiot:ban-hang-lap', cancel: 'kiot:don-huy', export: 'kiot:ban-hang-xem' });
export function debtReceiptDocRef(ulid: string): string {
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(ulid)) throw new Error(`ULID không hợp lệ: ${ulid}`);
  return `${DEBT_RECEIPT_DOC_TYPE}:${ulid}`;
}

// [2026-12-15 02:21 PM Johnny Chu - Chu Hoàng Anh] P2-6 — màn khai thuế + giá bán (bảng kiot_hang_ban / kiot_gia, migration 0203 + 0204), làm như modules/quay:
//   lõi sinh thêm / sửa / đọc / danh sách / xuất có quyền, bằng chứng, chống gửi lặp. Thu ngân xem; quản lý (kiot:danh-muc-sua) sửa.
//   Kiểm mặt hàng có thật + ĐVT thuộc mặt hàng nằm ở tầng app (apps/api/src/ban-hang/kiem-gia.ts) vì phải đọc danh mục cc_items của lõi.
// [2027-01-02 05:34 PM Johnny Chu - Chu Hoàng Anh] TEN-HANG-GIA — item_id khai là tham chiếu tới danh mục: danh sách hiện tên hàng thay mã 26 ký tự, form là ô chọn. Cột và giá trị gửi lên không đổi; validator ở apps/api vẫn kiểm mặt hàng đã ngừng.
const ITEM = field.ref('Mặt hàng', 'catalog.item', { display: 'name', search: true });
const PERM = { read: 'kiot:ban-hang-xem', write: 'kiot:danh-muc-sua' } as const;
export const TAX_CODES = ['KCT', 'R00', 'R05', 'R08', 'R10'] as const;

export const HangBan = defineEntity({
  key: 'kiot.hang-ban',
  label: 'Thuế suất mặt hàng',
  class: 'record',
  storage: { table: 'kiot_hang_ban' }, defaultSort: 'item_id',
  permissions: PERM,
  path: '/api/v1/kiot/hang-ban',
  fields: {
    item_id: { ...ITEM, unique: true },
    tax_code: field.enum('Mã thuế', TAX_CODES),
    la_hang_chinh: field.bool('Hàng chính (chỉ lấy giá công ty)', { default: false }),
    // [2026-12-27 01:50 PM Johnny Chu - Chu Hoàng Anh] L2-Z — mã quà / nội bộ bỏ ô này: dòng 0đ đi bill Z, không lên hoá đơn
    gui_thue: field.bool('Gửi lên thuế', { default: true }),
    // [2026-12-27 09:36 PM Johnny Chu - Chu Hoàng Anh] L4-DANH-MUC — open-pos@104b3075:react/src/features/catalog/productUnits.ts: Nội bộ bán 0đ ở mọi ĐVT; dòng lên hoá đơn khi vừa gửi thuế vừa khai thuế, Nội bộ thì không
    khai_thue: field.bool('Khai thuế', { default: true }),
    noi_bo: field.bool('Hàng nội bộ (bán 0đ, không lên hoá đơn)', { default: false }),
    // [2026-12-27 10:01 PM Johnny Chu - Chu Hoàng Anh] L4-KHO-R — open-pos@104b3075:functions/class-tgs-pos-material-policy.php:607; OpenPOS lấy cờ từ HTsoft (chỉ vật tư, tài sản), Kiot mặc định cho xuất và cửa hàng tự tắt
    cho_xuat_dc: field.bool('Cho xuất điều chỉnh', { default: true }),
    // [2026-12-28 01:24 AM Johnny Chu - Chu Hoàng Anh] L3-QUET-MAY-CHU — open-pos@104b3075:functions/class-tgs-pos-material-policy.php:541-550: vật tư cấm bán thì luôn được xuất điều chỉnh, kể cả khi ô trên tắt
    khong_ban: field.bool('Không được bán (vật tư, tài sản; chỉ xuất điều chỉnh)', { default: false }),
    // [2026-12-27 11:30 PM Johnny Chu - Chu Hoàng Anh] L4-HCL — trống = không thuộc nhóm chiến lược
    nhom_cl: field.code('Nhóm hàng chiến lược (mã nhóm)', { upper: true, default: '', pattern: /^$|^[A-Z0-9_.-]{1,20}$/, patternMessage: 'Mã ở màn Nhóm hàng chiến lược, hoặc để trống' }),
  },
});

export const Gia = defineEntity({
  key: 'kiot.gia',
  label: 'Giá bán',
  class: 'record',
  storage: { table: 'kiot_gia' }, defaultSort: 'item_id',
  permissions: PERM,
  path: '/api/v1/kiot/gia',
  fields: {
    item_id: ITEM,
    unit: field.text('ĐVT', { max: 20, search: true, pattern: /^\S{1,20}$/, patternMessage: 'ĐVT không có khoảng trắng, tối đa 20 ký tự' }),
    kho: field.code('Kho (trống = giá công ty)', { upper: true, default: '', pattern: /^$|^[A-Z0-9_.-]{1,20}$/, patternMessage: 'Mã kho hoặc để trống' }),
    gia: field.money('Giá gồm VAT của cả ĐVT', { min: 0, scale: 4 }),
  },
});

export const ManHangBan = defineScreen({
  entity: 'kiot.hang-ban', views: ['list', 'form', 'detail'], searchable: ['item_id'], filters: ['tax_code', 'la_hang_chinh', 'gui_thue', 'khai_thue', 'noi_bo', 'cho_xuat_dc', 'khong_ban', 'nhom_cl'],
  actions: ['create', 'update'], export: true, activities: true, menu: { group: 'kiot', label: 'Thuế suất mặt hàng', order: 30 },
});

export const ManGia = defineScreen({
  entity: 'kiot.gia', views: ['list', 'form', 'detail'], searchable: ['item_id', 'unit'], filters: ['kho'],
  actions: ['create', 'update'], export: true, activities: true, menu: { group: 'kiot', label: 'Giá bán', order: 31 },
});
export { ManMaVachLo, MaVachLo } from './ma-vach-lo.js';
export { ManVoucherGiay, VoucherGiay } from './voucher-giay.js';
