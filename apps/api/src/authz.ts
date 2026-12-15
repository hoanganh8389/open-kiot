// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:40 PM Johnny Chu - Chu Hoàng Anh] P1-3 — quyền + vai của Kiot khai qua sổ của lõi (registerModulePermissions / registerRoles), không tự dựng bảng quyền.
//   Khuôn quyền `kiot:<chức-năng>-<động-từ>` (BIZCITY-USERS-ROLES). Quyền rủi ro cao (sửa giá, huỷ đơn, trả hàng, gửi lại kế toán…) không cấp cho khoá API (lõi chặn).
//   Thu ngân chỉ bán và mở / đóng ca; sửa giá, giảm tay, huỷ, trả hàng thuộc quản lý cửa hàng (KB-QUYEN-01, G25).
import { registerModulePermissions, type ModulePermissionDef } from '@bizcity/platform/core/auth';
import { registerRoles } from '@bizcity/platform/core/roles';
import { setupCatalog } from './catalog.js';

export const KIOT_MODULE = 'kiot';

export const KIOT_PERMISSIONS: readonly ModulePermissionDef[] = [
  { key: 'kiot:ban-hang-xem', label: 'Xem đơn bán', risk: 'low' },
  { key: 'kiot:ban-hang-lap', label: 'Bán hàng, thu tiền tại quầy', risk: 'low' },
  { key: 'kiot:gia-sua', label: 'Sửa giá bán tại quầy', risk: 'high' },
  { key: 'kiot:chiet-khau-sua', label: 'Sửa chiết khấu (giảm giá tay) trên đơn', risk: 'high' },
  { key: 'kiot:don-huy', label: 'Huỷ đơn đã xác nhận (trong ca, trước khi gửi kế toán)', risk: 'high' },
  { key: 'kiot:tra-hang-lap', label: 'Nhận trả / đổi hàng, hoàn tiền', risk: 'high' },
  { key: 'kiot:ca-mo', label: 'Mở ca, khai tiền đầu ca', risk: 'low' },
  { key: 'kiot:ca-khoa', label: 'Đóng ca, đếm tiền', risk: 'low' },
  { key: 'kiot:danh-muc-sua', label: 'Sửa danh mục hàng, bảng giá của cửa hàng', risk: 'high' },
  // [2026-12-15 02:13 PM Johnny Chu - Chu Hoàng Anh] P3-1c — nhập tồn đầu kỳ / kiểm kê: đổi số tồn ⇒ rủi ro cao, chỉ quản lý
  { key: 'kiot:ton-kho-sua', label: 'Nhập tồn đầu kỳ, điều chỉnh tồn sau kiểm kê', risk: 'high' },
  { key: 'kiot:cau-hinh-xem', label: 'Xem cấu hình cửa hàng', risk: 'low' },
  { key: 'kiot:cau-hinh-sua', label: 'Sửa cấu hình cửa hàng, quầy, kết nối', risk: 'high' },
  { key: 'kiot:ke-toan-xem', label: 'Xem trạng thái gửi chứng từ kế toán', risk: 'low' },
  { key: 'kiot:ke-toan-gui', label: 'Gửi lại, tạm dừng, tiếp tục gửi chứng từ kế toán', risk: 'high' },
];

// [2026-12-02 01:05 AM Johnny Chu - Chu Hoàng Anh] P2-2a — thu ngân xem danh mục (tìm hàng khi bán); quản lý sửa danh mục cục bộ (catalog:write).
const CASHIER = ['kiot:ban-hang-xem', 'kiot:ban-hang-lap', 'kiot:ca-mo', 'kiot:ca-khoa', 'catalog:read'];

export const KIOT_ROLES = [
  { key: 'kiot_thu_ngan', label: 'Thu ngân', permissions: CASHIER },
  {
    key: 'kiot_quan_ly',
    label: 'Quản lý cửa hàng',
    permissions: [...CASHIER, 'kiot:gia-sua', 'kiot:chiet-khau-sua', 'kiot:don-huy', 'kiot:tra-hang-lap', 'kiot:danh-muc-sua', 'kiot:ton-kho-sua',
      'kiot:cau-hinh-xem', 'kiot:ke-toan-xem', 'catalog:write'],
  },
] as const;

let registered = false;

// [2026-12-01 11:20 PM Johnny Chu - Chu Hoàng Anh] P1-4 — tự đăng ký khi nạp tệp: module (defineEntity) khai quyền kiot:* phải thấy sổ quyền đã có.
/** Đăng ký một lần cho mỗi tiến trình (lõi báo lỗi khi khai trùng). */
export function registerKiotAuthz(): void {
  if (registered) return;
  setupCatalog(); // quyền catalog:* phải có trong sổ trước khi khai vai dùng chúng
  registerModulePermissions(KIOT_MODULE, KIOT_PERMISSIONS);
  registerRoles(KIOT_MODULE, KIOT_ROLES.map((r) => ({ ...r, permissions: [...r.permissions] })));
  registered = true;
}
registerKiotAuthz();
