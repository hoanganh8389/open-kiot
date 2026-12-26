// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:31 PM Johnny Chu - Chu Hoàng Anh] P3-1b — khoá cài đặt của module kiot (registry cài đặt của lõi, phạm vi đơn vị = cửa hàng):
//   bizcity.kiot.stock_policy = block (mặc định, KB-SALE-04) | allow_negative (ADR-0009 §2). Ghi qua core.settings.set (có phiên bản, nhật ký),
//   đọc trong action bán bằng ctx.settings.get. Không tự viết bảng / route cài đặt riêng.
import { getSetting, registerModuleSettings, registerSettingScopes, type SettingEntry } from '@bizcity/platform/core/settings';
import { sql } from 'kysely';
import type { StockPolicy } from './ghi.js';
import { isCutoverState, type CutoverState } from '@open-kiot/retail-kernel';

export const STOCK_POLICY_KEY = 'bizcity.kiot.stock_policy';
// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — trạng thái cắt chuyển của cửa hàng (một người ghi, ADR-0010); mặc định native = cửa hàng chưa từng dùng Open POS
export const CUTOVER_KEY = 'bizcity.kiot.cutover';
// [2026-12-26 11:48 PM Johnny Chu - Chu Hoàng Anh] SR-K4B — bậc cài đặt "quầy" (app khai với lõi, giữa tenant và branch): trạng thái cắt chuyển đặt riêng một quầy; quầy không đặt ⇒ theo cửa hàng
export const QUAY_SCOPE = 'kiot_quay';
type Db = Parameters<typeof getSetting>[0];

const ENTRIES: SettingEntry[] = [{
  key: STOCK_POLICY_KEY, label: 'Chính sách tồn khi bán', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.stock_policy', default: '"block"', class: 'B', permission: 'kiot:ton-kho-sua',
  valueType: 'enum(block|allow_negative)', usedBy: [{ kind: 'action', ref: 'kiot.sale.confirm' }],
}, {
  // [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — chỉ đổi qua kiot.cutover.set (kiểm bảng chuyển); quyền riêng của khoá = kiot:cau-hinh-sua (rủi ro cao)
  key: CUTOVER_KEY, label: 'Trạng thái chuyển từ Open POS sang Kiot', owner: 'kiot', scopes: ['tenant', QUAY_SCOPE],
  storage: 'tenants.settings.kiot.cutover', default: '"native"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(native|legacy|shadow|frozen|kiot|rollback)', usedBy: [{ kind: 'action', ref: 'kiot.sale.confirm' }, { kind: 'action', ref: 'kiot.cutover.set' }],
}];

export const KIOT_SETTINGS = ENTRIES.map((e) => e.key);

let done = false;

/** Đăng ký một lần cho mỗi tiến trình (lõi báo lỗi khi khai trùng của module khác). */
export function registerKiotSettings(): void {
  if (done) return;
  // [2026-12-26 11:48 PM Johnny Chu - Chu Hoàng Anh] SR-K4B — id quầy (định danh, không phải mã — ECP-04) phải là quầy của chính đơn vị
  registerSettingScopes([{ key: QUAY_SCOPE, exists: async (trx, tenantId, id) => {
    if (!/^\d{1,18}$/.test(id)) return false;
    const r = await sql<{ n: number }>`SELECT count(*)::int AS n FROM kiot_quay WHERE tenant_id = ${tenantId}::bigint AND id = ${id}::bigint`.execute(trx as never);
    return (r.rows[0]?.n ?? 0) > 0;
  } }]);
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

// [2026-12-26 11:48 PM Johnny Chu - Chu Hoàng Anh] SR-K4B — trạng thái hiệu lực ở một quầy (quầy đặt riêng thắng, không thì cửa hàng, không thì mặc định native) + nơi lấy giá trị
export async function cutoverAt(db: Db, tenantId: string, quayId: string | null): Promise<{ state: CutoverState; scope: 'tenant' | 'kiot_quay' | 'default'; configVersion: number }> {
  const r = await getSetting(db, tenantId, CUTOVER_KEY, quayId ? { scopes: { [QUAY_SCOPE]: quayId } } : undefined);
  const scope = r.source === 'default' ? 'default' : typeof r.source === 'object' && r.source.scope === QUAY_SCOPE ? 'kiot_quay' : 'tenant';
  return { state: asCutoverState(r.value), scope, configVersion: r.configVersion };
}
