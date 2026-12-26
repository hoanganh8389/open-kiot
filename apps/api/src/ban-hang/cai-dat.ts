// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:31 PM Johnny Chu - Chu Hoàng Anh] P3-1b — khoá cài đặt của module kiot (registry cài đặt của lõi, phạm vi đơn vị = cửa hàng):
//   bizcity.kiot.stock_policy = block (mặc định, KB-SALE-04) | allow_negative (ADR-0009 §2). Ghi qua core.settings.set (có phiên bản, nhật ký),
//   đọc trong action bán bằng ctx.settings.get. Không tự viết bảng / route cài đặt riêng.
import { registerModuleSettings, type SettingEntry } from '@bizcity/platform/core/settings';
import type { StockPolicy } from './ghi.js';
import { isCutoverState, type CutoverState } from '@open-kiot/retail-kernel';

export const STOCK_POLICY_KEY = 'bizcity.kiot.stock_policy';
// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — trạng thái cắt chuyển của cửa hàng (một người ghi, ADR-0010); mặc định native = cửa hàng chưa từng dùng Open POS
export const CUTOVER_KEY = 'bizcity.kiot.cutover';

const ENTRIES: SettingEntry[] = [{
  key: STOCK_POLICY_KEY, label: 'Chính sách tồn khi bán', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.stock_policy', default: '"block"', class: 'B', permission: 'kiot:ton-kho-sua',
  valueType: 'enum(block|allow_negative)', usedBy: [{ kind: 'action', ref: 'kiot.sale.confirm' }],
}, {
  // [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — chỉ đổi qua kiot.cutover.set (kiểm bảng chuyển); quyền riêng của khoá = kiot:cau-hinh-sua (rủi ro cao)
  key: CUTOVER_KEY, label: 'Trạng thái chuyển từ Open POS sang Kiot', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.cutover', default: '"native"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(native|legacy|shadow|frozen|kiot|rollback)', usedBy: [{ kind: 'action', ref: 'kiot.sale.confirm' }, { kind: 'action', ref: 'kiot.cutover.set' }],
}];

export const KIOT_SETTINGS = ENTRIES.map((e) => e.key);

let done = false;

/** Đăng ký một lần cho mỗi tiến trình (lõi báo lỗi khi khai trùng của module khác). */
export function registerKiotSettings(): void {
  if (done) return;
  registerModuleSettings('kiot', ENTRIES, KIOT_SETTINGS);
  done = true;
}

/** Giá trị lạ (registry đổi, dữ liệu cũ) ⇒ về `block`: an toàn hơn cho phép bán âm. */
export function asStockPolicy(v: unknown): StockPolicy {
  return v === 'allow_negative' ? 'allow_negative' : 'block';
}

// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — giá trị lạ ⇒ frozen: không bán, không gửi sổ (an toàn hơn đoán là được bán)
export function asCutoverState(v: unknown): CutoverState {
  return isCutoverState(v) ? v : 'frozen';
}
