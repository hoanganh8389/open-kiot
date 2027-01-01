// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:31 PM Johnny Chu - Chu Hoàng Anh] P3-1b — khoá cài đặt của module kiot (registry cài đặt của lõi, phạm vi đơn vị = cửa hàng):
//   bizcity.kiot.stock_policy = block (mặc định, KB-SALE-04) | allow_negative (ADR-0009 §2). Ghi qua core.settings.set (có phiên bản, nhật ký),
//   đọc trong action bán bằng ctx.settings.get. Không tự viết bảng / route cài đặt riêng.
import { getSetting, registerModuleSettings, registerSettingScopes, type SettingEntry } from '@bizcity/platform/core/settings';
import { sql } from 'kysely';
import type { StockPolicy } from './ghi.js';
import { isCutoverState, type CutoverState } from '@open-kiot/retail-kernel';
import { AUTHORITY_KEY, AXES } from '../lien-thong/quyen.js';

export const STOCK_POLICY_KEY = 'bizcity.kiot.stock_policy';
// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — trạng thái cắt chuyển của cửa hàng (một người ghi, ADR-0010); mặc định native = cửa hàng chưa từng dùng Open POS
export const CUTOVER_KEY = 'bizcity.kiot.cutover';
// [2026-12-26 11:48 PM Johnny Chu - Chu Hoàng Anh] SR-K4B — bậc cài đặt "quầy" (app khai với lõi, giữa tenant và branch): trạng thái cắt chuyển đặt riêng một quầy; quầy không đặt ⇒ theo cửa hàng
export const QUAY_SCOPE = 'kiot_quay';
// [2026-12-27 10:02 AM Johnny Chu - Chu Hoàng Anh] POS-CA — bắt buộc mở ca trước khi bán (open-ketoan Cài đặt bán hàng "Bắt buộc mở ca trước khi bán"; mặc định tắt = ca theo ngày)
export const REQUIRE_SHIFT_KEY = 'bizcity.kiot.require_shift';
// [2026-12-27 10:37 AM Johnny Chu - Chu Hoàng Anh] POS-TR — hạn trả hàng theo ngày lịch kể từ ngày bán (OpenPOS mặc định 3, POS-RULE-116)
export const RETURN_DAYS_KEY = 'bizcity.kiot.return_days';
// [2026-12-27 11:19 AM Johnny Chu - Chu Hoàng Anh] L2-NO — hai công tắc của máy bán, mặc định tắt như open-ketoan modules/pos (settings.registry.json:295, settings.ts:85)
export const SELL_ON_CREDIT_KEY = 'bizcity.kiot.sell_on_credit';
export const MANUAL_PROMO_ALL_KEY = 'bizcity.kiot.manual_promo_all';
// [2026-12-27 01:50 PM Johnny Chu - Chu Hoàng Anh] L2-Z — quà dùng mã còn gửi thuế: mặc định cảnh báo, bật thì chặn chốt đơn (open-pos core/giftTax.ts)
export const GIFT_TAX_BLOCK_KEY = 'bizcity.kiot.gift_tax_block';
// [2026-12-27 03:02 PM Johnny Chu - Chu Hoàng Anh] L2-KSN — sửa thông tin khách tại máy bán, mặc định tắt (open-ketoan bizcity.pos.feature_customer_edit)
export const CUSTOMER_EDIT_KEY = 'bizcity.kiot.customer_edit';
// [2026-12-27 05:19 PM Johnny Chu - Chu Hoàng Anh] P5-HDDT-MC — ai phát hành hoá đơn điện tử: chưa dùng, Kiot, hoặc Kế toán (open-pos công tắc BH17 "kế toán phát hành hoá đơn"); một đơn chỉ một nơi phát hành
export const EINVOICE_ISSUER_KEY = 'bizcity.kiot.einvoice_issuer';
// [2026-12-27 06:53 PM Johnny Chu - Chu Hoàng Anh] P5-TT — tổng tối thiểu của một đơn bán; 0 là tắt (open-pos@104b3075:functions/class-tgs-pos-order-handler.php:283-286)
export const MIN_TOTAL_KEY = 'bizcity.kiot.min_sale_total';
// [2026-12-28 01:49 AM Johnny Chu - Chu Hoàng Anh] L2-SHIP — thu hộ tiền ship cùng đơn, mặc định tắt (open-ketoan bizcity.pos.feature_ship_collect)
export const SHIP_COLLECT_KEY = 'bizcity.kiot.ship_collect';
// [2026-12-28 02:06 AM Johnny Chu - Chu Hoàng Anh] L1-SO-LE — bán số lượng lẻ, mặc định tắt (open-pos features.decimalQty)
export const DECIMAL_QTY_KEY = 'bizcity.kiot.decimal_qty';
// [2026-12-28 05:58 PM Johnny Chu - Chu Hoàng Anh] L2-ONLINE-TAB — dùng đơn online; mặc định BẬT vì Kiot đã có sẵn màn này (open-ketoan bizcity.pos.feature_online_orders mặc định tắt)
export const ONLINE_ORDERS_KEY = 'bizcity.kiot.online_orders';
// [2026-12-28 08:53 AM Johnny Chu - Chu Hoàng Anh] L3-LECH-KET — chốt ca lệch két thì lập phiếu kế toán, mặc định bật (open-ketoan modules/pos/api/settings.ts:76 cashDiffJournal)
export const CASH_DIFF_KEY = 'bizcity.kiot.cash_diff_journal';
// [2026-12-28 07:24 PM Johnny Chu - Chu Hoàng Anh] L1-HOI-HINH-THUC — câu hỏi lại trước khi chọn một hình thức thu (open-pos@104b3075:react/src/features/checkout/SplitDialog.tsx:21, chuyển khoản về tài khoản công ty tổng); trống là không hỏi
export const ASK_METHODS = ['CK', 'QR', 'POS'] as const;
export const METHOD_ASK_KEY = (m: (typeof ASK_METHODS)[number]) => `bizcity.kiot.method_ask.${m.toLowerCase()}`;
// [2026-12-28 10:37 PM Johnny Chu - Chu Hoàng Anh] P-OFF-MAY-CHU — bán hàng khi mất mạng, mặc định tắt (ADR-0007 bổ sung 28/12)
export const OFFLINE_SALE_KEY = 'bizcity.kiot.offline_sale';
// [2027-01-01 10:35 AM Johnny Chu - Chu Hoàng Anh] L1-CACH-BAY — màn chạm dưới 1024px mặc định bật; bật cả trên máy tính mặc định tắt (open-pos@104b3075:includes/class-tgs-pos-mobile-v2.php:45,59). Hỏi cửa hàng chọn kiểu bày: mặc định không hỏi, như Open POS từ 28/09/2026 (class-tgs-pos-pc-ux-choice.php)
export const TOUCH_SALE_KEY = 'bizcity.kiot.touch_sale', TOUCH_ON_PC_KEY = 'bizcity.kiot.touch_on_pc', ASK_LAYOUT_KEY = 'bizcity.kiot.ask_sale_layout';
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
},
{
  key: TOUCH_SALE_KEY, label: 'Màn bán cho màn chạm', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.touch_sale', default: '"on"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.shop-info.get' }, { kind: 'action', ref: 'kiot.sale-rule.set' }],
}, {
  key: TOUCH_ON_PC_KEY, label: 'Dùng màn chạm trên máy tính', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.touch_on_pc', default: '"off"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.shop-info.get' }, { kind: 'action', ref: 'kiot.sale-rule.set' }, { kind: 'action', ref: 'kiot.sale-layout.choose' }],
}, {
  key: ASK_LAYOUT_KEY, label: 'Hỏi cửa hàng chọn kiểu bày màn bán', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.ask_sale_layout', default: '"off"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.shop-info.get' }, { kind: 'action', ref: 'kiot.sale-layout.ask' }],
},
// [2026-12-27 09:39 AM Johnny Chu - Chu Hoàng Anh] SR-K2A — chủ quản từng trục (ADR-0009): app = Kiot cài một mình tự quản; erp = Open Kế toán cấp qua API đồng bộ. Chỉ đổi qua kiot.lien-thong.set
{
  key: REQUIRE_SHIFT_KEY, label: 'Bắt buộc mở ca trước khi bán', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.require_shift', default: '"off"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.sale.confirm' }, { kind: 'action', ref: 'kiot.ca.rule.set' }],
}, {
  key: RETURN_DAYS_KEY, label: 'Hạn trả hàng (ngày lịch kể từ ngày bán)', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.return_days', default: '3', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'integer[0..365]', usedBy: [{ kind: 'action', ref: 'kiot.return.create' }, { kind: 'action', ref: 'kiot.return.prepare' }],
}, {
  key: SELL_ON_CREDIT_KEY, label: 'Bán ghi nợ tại máy bán', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.sell_on_credit', default: '"off"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.sale.confirm' }, { kind: 'action', ref: 'kiot.sale-rule.set' }],
}, {
  key: MANUAL_PROMO_ALL_KEY, label: 'Mọi nhân viên máy bán được tặng quà / giảm ngoài chương trình', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.manual_promo_all', default: '"off"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.sale.quote' }, { kind: 'action', ref: 'kiot.sale.confirm' }, { kind: 'action', ref: 'kiot.sale-rule.set' }],
},
{
  key: GIFT_TAX_BLOCK_KEY, label: 'Chặn tặng mã có gửi lên thuế', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.gift_tax_block', default: '"off"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.sale.confirm' }, { kind: 'action', ref: 'kiot.sale-rule.set' }],
},
{
  key: CUSTOMER_EDIT_KEY, label: 'Sửa thông tin khách tại máy bán', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.customer_edit', default: '"off"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.customer.update' }, { kind: 'action', ref: 'kiot.sale-rule.set' }],
},
{
  key: SHIP_COLLECT_KEY, label: 'Thu hộ tiền ship cùng đơn', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.ship_collect', default: '"off"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.sale.confirm' }, { kind: 'action', ref: 'kiot.sale-rule.set' }],
},
{
  key: ONLINE_ORDERS_KEY, label: 'Đơn online', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.online_orders', default: '"on"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.online.create' }, { kind: 'action', ref: 'kiot.online-bot.create' }, { kind: 'action', ref: 'kiot.sale-rule.set' }],
},
{
  key: EINVOICE_ISSUER_KEY, label: 'Nơi phát hành hoá đơn điện tử', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.einvoice_issuer', default: '"none"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(none|kiot|accounting)', usedBy: [{ kind: 'action', ref: 'kiot.einvoice.issue' }, { kind: 'action', ref: 'kiot.einvoice-rule.set' }],
},
{
  key: MIN_TOTAL_KEY, label: 'Tổng đơn tối thiểu (đồng, 0 là tắt)', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.min_sale_total', default: '1000', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'integer[0..1000000]', usedBy: [{ kind: 'action', ref: 'kiot.sale.confirm' }, { kind: 'action', ref: 'kiot.min-total.set' }],
},
{
  key: DECIMAL_QTY_KEY, label: 'Bán số lượng lẻ', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.decimal_qty', default: '"off"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.sale.quote' }, { kind: 'action', ref: 'kiot.sale.confirm' }, { kind: 'action', ref: 'kiot.decimal-qty.set' }],
},
{
  key: CASH_DIFF_KEY, label: 'Gửi chênh lệch két khi chốt ca sang Kế toán', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.cash_diff_journal', default: '"on"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.ca.close' }, { kind: 'action', ref: 'kiot.ke-toan.lech-ket.set' }],
},
{
  key: OFFLINE_SALE_KEY, label: 'Bán hàng khi mất mạng', owner: 'kiot', scopes: ['tenant'],
  storage: 'tenants.settings.kiot.offline_sale', default: '"off"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(off|on)', usedBy: [{ kind: 'action', ref: 'kiot.offline.bundle' }, { kind: 'action', ref: 'kiot.offline.range' }, { kind: 'action', ref: 'kiot.offline.rule.set' }],
},
...ASK_METHODS.map((m): SettingEntry => ({
  key: METHOD_ASK_KEY(m), label: `Câu hỏi lại trước khi chọn hình thức ${m}`, owner: 'kiot', scopes: ['tenant'],
  storage: `tenants.settings.kiot.method_ask.${m.toLowerCase()}`, default: '""', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'string', usedBy: [{ kind: 'action', ref: 'kiot.sale-rule.get' }, { kind: 'action', ref: 'kiot.sale-rule.set' }],
})),
...AXES.map((axis): SettingEntry => ({
  key: AUTHORITY_KEY(axis), label: axis === 'users' ? 'Ai quản tài khoản người dùng' : 'Ai gán vai cho người dùng', owner: 'kiot', scopes: ['tenant'],
  storage: `tenants.settings.kiot.authority.${axis}`, default: '"app"', class: 'B', permission: 'kiot:cau-hinh-sua',
  valueType: 'enum(app|erp)', usedBy: [{ kind: 'action', ref: 'kiot.lien-thong.set' }, { kind: 'action', ref: 'kiot.lien-thong.cap-quyen' }],
}))];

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

// [2026-12-27 11:19 AM Johnny Chu - Chu Hoàng Anh] L2-NO — công tắc bật / tắt của cửa hàng; giá trị lạ ⇒ tắt
export const switchOn = async (db: Db, tenantId: string, key: string): Promise<boolean> => (await getSetting(db, tenantId, key)).value === 'on';

/** Câu hỏi lại theo hình thức, chỉ các hình thức có câu; không có câu nào ⇒ undefined. */
export async function methodAsks(db: Db, tenantId: string): Promise<Partial<Record<(typeof ASK_METHODS)[number], string>> | undefined> {
  const all = await Promise.all(ASK_METHODS.map(async (m) => [m, (await getSetting(db, tenantId, METHOD_ASK_KEY(m))).value] as const)), on = all.filter((x): x is [(typeof ASK_METHODS)[number], string] => typeof x[1] === 'string' && x[1] !== '');
  return on.length ? Object.fromEntries(on) : undefined;
}
