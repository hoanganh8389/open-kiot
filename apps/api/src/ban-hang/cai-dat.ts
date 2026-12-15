// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:31 PM Johnny Chu - Chu Hoàng Anh] P3-1b — khoá cài đặt của module kiot (registry cài đặt của lõi, phạm vi đơn vị = cửa hàng):
//   bizcity.kiot.stock_policy = block (mặc định, KB-SALE-04) | allow_negative (ADR-0009 §2). Ghi qua core.settings.set (có phiên bản, nhật ký),
//   đọc trong action bán bằng ctx.settings.get. Không tự viết bảng / route cài đặt riêng.
import { registerModuleSettings, type SettingEntry } from '@bizcity/platform/core/settings';
import type { StockPolicy } from './ghi.js';

export const STOCK_POLICY_KEY = 'bizcity.kiot.stock_policy';

const ENTRIES: SettingEntry[] = [{
  key: STOCK_POLICY_KEY, label: 'Chính sách tồn khi bán', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.stock_policy', default: '"block"', class: 'B', permission: 'kiot:ton-kho-sua',
  valueType: 'enum(block|allow_negative)', usedBy: [{ kind: 'action', ref: 'kiot.sale.confirm' }],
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
