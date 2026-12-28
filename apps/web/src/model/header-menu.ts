// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:24 PM Johnny Chu - Chu Hoàng Anh] L4-MENU-QUY — MODEL hai nhóm menu chia cột ở đầu trang quầy: Báo cáo, Quỹ - Ngân hàng. ADAPT open-pos@104b3075:includes/class-tgs-pos-header-menu.php:74-113 (cột của từng nhóm), templates/front/partials/pos-sidebar.php:67-71, 146-152 (ẩn Quản lý quỹ khi sổ quỹ tắt, ẩn cả nhóm khi mục tiền tắt).
import { BANK_TXN_HASH } from './bank-txn/api';
import type { ShopInfo } from './print/shop';
import { reportHash, REPORTS } from './report/route';
import { CUSTOMERS_HASH, EINVOICES_HASH, FUND_HASH, STOCK_MOVE_HASH, TRANSFER_HASH } from './route';
import { stockHash } from './stock/route';

/** Cột: tiêu đề và các mục (địa chỉ, khoá chữ). */
export type MenuCols = readonly (readonly [title: string, items: readonly (readonly [href: string, label: string])[]])[];
export interface HeaderGroup { key: 'reports' | 'fund'; label: string; cols: MenuCols }
/** Mỗi mục của cột Báo cáo: thêm báo cáo thì thêm một dòng vào đúng cột. */
export const REPORT_MENU: MenuCols = [
  ['rp_menu_stock', [[stockHash('ton'), 'st_tab_ton'], [stockHash('so'), 'st_tab_so'], [stockHash('the'), 'st_tab_the'], [STOCK_MOVE_HASH, 'ck_title']]],
  ['rp_menu_sales', REPORTS.filter((x) => x !== 'cskh').map((x) => [reportHash(x), `rp_tab_${x}`] as const)],
  ['rp_menu_customers', [[reportHash('cskh'), 'rp_tab_cskh'], [CUSTOMERS_HASH, 'customer_label']]],
  ['rp_menu_tax', [[EINVOICES_HASH, 'einvoices']]],
];

/** Quầy chưa chọn, hoặc chưa đọc được cài đặt, thì hiện đủ: thiếu mục hại hơn thừa mục, máy chủ vẫn chặn theo quyền. */
export function headerGroups(info: ShopInfo | null, quay: string | undefined): HeaderGroup[] {
  const branch = info?.counters.find((c) => c.code === quay)?.branch, fund = info?.branches.find((b) => b.branch === branch)?.fund !== false;
  const reports: MenuCols = REPORT_MENU.map(([title, items]) => [title, title === 'rp_menu_sales' ? [...items, [BANK_TXN_HASH, 'bt_title']] : items] as const);
  const all: HeaderGroup[] = [
    { key: 'reports', label: 'rp_title', cols: info?.einvoice_issuer === 'accounting' ? reports.filter(([title]) => title !== 'rp_menu_tax') : reports },
    { key: 'fund', label: 'mq_fund', cols: info?.money_section === false ? [] : [['mq_cash', fund ? [[FUND_HASH, 'fund']] : []], ['mq_bank', [[TRANSFER_HASH, 'transfer']]]] },
  ];
  return all.map((g) => ({ ...g, cols: g.cols.filter(([, items]) => items.length > 0) })).filter((g) => g.cols.length > 0);
}
/** Các màn đã nằm trong nhóm thì không đứng riêng trên thanh nữa. Gửi thuế vẫn đứng riêng: hoá đơn chưa gửi được phải nhìn thấy ngay. */
export const IN_GROUP: Readonly<Record<string, HeaderGroup['key']>> = { reports: 'reports', policies: 'reports', 'bank-txn': 'reports', fund: 'fund', transfer: 'fund' };
/** Bật tắt sổ quỹ của một chi nhánh xong thì menu trên máy này đổi ngay. */
export const withFund = (info: ShopInfo, branch: string, fund: boolean): ShopInfo => ({ ...info, branches: info.branches.map((b) => (b.branch === branch ? { ...b, fund } : b)) });
