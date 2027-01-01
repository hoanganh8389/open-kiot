// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:24 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-2 — danh mục màn của máy bán và chỗ đứng của từng màn trên menu: năm nhóm thả xuống, tab ghim. Thêm màn mà quên xếp chỗ thì test/menu-nhom.test.ts đỏ.
import { BANK_TXN_HASH } from './bank-txn/api';
import { REVIEW_HASH } from './offline-review/api';
import { ONLINE_HASH } from './online/api';
import { QR_SETUP_HASH } from './qr-config/api';
import { OVERVIEW_HASH } from './report/overview';
import { isReportHash, POLICY_HASH, REPORT_HASH, REPORTS, reportHash, type ReportId } from './report/route';
import { ADMIN_HASH, CUSTOMERS_HASH, EINVOICES_HASH, FUND_HASH, hashOf, LOOKUP_HASH, ORDERS_HASH, RETURNS_HASH, SALE_HASH, SHIFT_HASH, STOCK_MOVE_HASH, stockMoveTabHash, stockMoveTabOf, TRANSFER_HASH } from './route';
import { SETTINGS_HASH } from './settings/doc-code';
import { STOCK_HASH, stockHash, stockOf, type StockTab } from './stock/route';
import { TRAINING_HASH } from './training';

/** Mỗi màn một dòng: khoá, địa chỉ, khoá chữ. Thêm màn thì thêm dòng ở đây rồi xếp vào GROUPS hoặc PIN_ONLY. */
export const MENU = [
  ['sale', SALE_HASH, 'title'], ['orders', ORDERS_HASH, 'orders'], ['returns', RETURNS_HASH, 'returns'], ['offline-review', REVIEW_HASH, 'om_title'],
  ['customers', CUSTOMERS_HASH, 'customer_label'], ['lookup', LOOKUP_HASH, 'tc_title'], ['shift', SHIFT_HASH, 'shift_screen'], ['fund', FUND_HASH, 'fund'],
  ['transfer', TRANSFER_HASH, 'transfer'], ['stock', STOCK_HASH, 'stock_screen'], ['stock-move', STOCK_MOVE_HASH, 'ck_title'], ['overview', OVERVIEW_HASH, 'tq_title'],
  ['reports', REPORT_HASH, 'rp_title'], ['policies', POLICY_HASH, 'rp_tab_cs'], ['einvoices', EINVOICES_HASH, 'einvoices'], ['settings', SETTINGS_HASH, 'settings'],
  ['qr-config', QR_SETUP_HASH, 'qc_title'], ['online', ONLINE_HASH, 'ol_title'], ['bank-txn', BANK_TXN_HASH, 'bt_title'], ['training', TRAINING_HASH, 'dao_title'],
] as const;
export type Screen = (typeof MENU)[number][0];
/** Tab ghim, theo thứ tự trên dải tab; Bán hàng luôn đứng đầu. */
export const PINS = [STOCK_MOVE_HASH, ONLINE_HASH, POLICY_HASH, BANK_TXN_HASH] as const;
/** Màn chỉ có ở tab ghim, không nằm trong nhóm nào. */
export const PIN_ONLY: readonly Screen[] = ['sale', 'online'];

export type IconName = 'bars' | 'box' | 'card' | 'paper' | 'tune' | 'order' | 'back' | 'person' | 'clock' | 'swap' | 'qr' | 'shield';
/** `label` là khoá chữ; mục quản trị do máy chủ đặt tên nên mang sẵn `text`. */
export interface MenuItem { screen: Screen | null; href: string; label: string; text?: string; icon: IconName }
export interface MenuColumn { key: string; title: string | null; items: readonly MenuItem[] }
export interface MenuGroup { key: string; label: string; icon: IconName; columns: readonly MenuColumn[] }

const at = (screen: Screen, icon: IconName, label?: string): MenuItem => { const m = MENU.find(([k]) => k === screen)!; return { screen, href: m[1], label: label ?? m[2], icon }; };
const stock = (tab: StockTab, icon: IconName = 'paper'): MenuItem => ({ screen: 'stock', href: stockHash(tab), label: `st_tab_${tab}`, icon });
const report = (id: ReportId, icon: IconName = 'paper'): MenuItem => ({ screen: 'reports', href: reportHash(id), label: `rp_tab_${id}`, icon });
const col = (key: string, title: string | null, items: readonly MenuItem[]): MenuColumn => ({ key, title, items });

export const GROUPS: readonly MenuGroup[] = [
  { key: 'overview', label: 'mn_overview', icon: 'bars', columns: [col('overview', null, [at('overview', 'bars'), at('orders', 'order'), at('returns', 'back'), at('offline-review', 'shield'), at('customers', 'person'), at('shift', 'clock'), at('training', 'paper')])] },
  { key: 'stock', label: 'mn_stock', icon: 'box', columns: [
    col('move', 'mn_move', [at('stock-move', 'swap'), stock('dc'), { screen: 'stock-move', href: stockMoveTabHash('nhat-ky'), label: 'ck_tab_nhat-ky', icon: 'paper' }, { screen: 'stock-move', href: stockMoveTabHash('bao-cao'), label: 'ck_tab_bao-cao', icon: 'bars' }]),
    col('onhand', 'mn_onhand', [stock('ton', 'box'), stock('so'), stock('the'), stock('ke', 'box'), stock('han', 'clock'), stock('max', 'tune'), stock('max-moi', 'tune')]),
  ] },
  { key: 'fund', label: 'mn_fund', icon: 'card', columns: [col('cash', 'mn_cash', [at('fund', 'card')]), col('bank', 'mn_bank', [at('transfer', 'swap'), at('bank-txn', 'card')])] },
  { key: 'reports', label: 'mn_reports', icon: 'paper', columns: [
    col('sales', 'rp_menu_sales', [report('dong'), report('phieu', 'bars'), report('thu', 'card'), report('nhom', 'bars'), report('ngay', 'bars'), at('policies', 'paper')]),
    col('people', 'rp_menu_customers', [at('lookup', 'person'), report('cskh', 'person')]), col('tax', 'rp_menu_tax', [at('einvoices', 'paper')]),
  ] },
  { key: 'setup', label: 'mn_setup', icon: 'tune', columns: [col('shop', 'mn_shop', [at('settings', 'tune', 'mn_settings'), at('qr-config', 'qr')]), col('catalog', 'mn_catalog', []), col('other', 'mn_other', [])] },
];

/** Mục quản trị lấy động từ máy chủ (core.meta.menu): chỗ đứng của mục đã biết; mục lạ của mô-đun mới vẫn hiện, ở cột Khác. */
export interface AdminGroup { group: string; items: readonly { screen: string; label: string }[] }
const ADMIN_AT: Record<string, readonly [string, IconName]> = {
  'kiot.quay': ['shop', 'tune'], 'kiot.quay-nguoi': ['shop', 'person'], 'kiot.vung-ban': ['shop', 'tune'], 'kiot.tai-khoan-thu': ['shop', 'card'], 'kiot.ket-noi-ke-toan': ['shop', 'swap'], 'kiot.chung-tu-ke-toan': ['shop', 'paper'],
  'kiot.gia': ['catalog', 'paper'], 'kiot.hang-ban': ['catalog', 'paper'], 'kiot.ma-vach-lo': ['catalog', 'qr'],
  'kiot.kho-qua': ['other', 'box'], 'kiot.voucher-giay': ['other', 'paper'], 'kiot.nhom-chien-luoc': ['other', 'bars'],
};
function withAdmin(group: MenuGroup, admin: readonly AdminGroup[]): MenuGroup {
  const all = admin.flatMap((g) => g.items.map((x) => { const [column, icon] = ADMIN_AT[x.screen] ?? [g.group === 'danh-muc' ? 'catalog' : 'other', 'paper' as const]; return { column, item: { screen: null, href: hashOf(x.screen, { view: 'list' }), label: x.screen, text: x.label, icon } satisfies MenuItem }; }));
  const open: MenuItem = { screen: null, href: ADMIN_HASH, label: 'admin_open', icon: 'tune' };
  return { ...group, columns: group.columns.map((c) => ({ ...c, items: [...c.items, ...all.filter((x) => x.column === c.key).map((x) => x.item), ...(c.key === 'other' ? [open] : [])] })) };
}

/** Menu của người đang đứng quầy. `admin`: null = không được vào trang quản trị. */
export function menuFor(p: { hidden: ReadonlySet<Screen>; admin: readonly AdminGroup[] | null; /** Công tắc mục tiền của cửa hàng: false = bỏ cả nhóm Quỹ - Ngân hàng, lọc theo khoá nhóm. */ money?: boolean }): readonly MenuGroup[] {
  return GROUPS.filter((g) => g.key !== 'fund' || p.money !== false).map((g) => (g.key === 'setup' && p.admin ? withAdmin(g, p.admin) : g))
    .map((g) => ({ ...g, columns: g.columns.map((c) => ({ ...c, items: c.items.filter((x) => !x.screen || !p.hidden.has(x.screen)) })).filter((c) => c.items.length > 0) })).filter((g) => g.columns.length > 0);
}

/** Địa chỉ của mục đang mở: màn có nhiều phần thì đúng phần đang xem. */
export function currentHref(here: Screen, hash: string): string {
  if (here === 'stock') return stockHash(stockOf(hash).tab);
  if (here === 'stock-move') return stockMoveTabHash(stockMoveTabOf(hash));
  if (here === 'reports') { const id = (isReportHash(hash) && REPORTS.find((x) => hash.split('?')[0]!.endsWith(`/${x}`))) || 'dong'; return id === 'cs' ? POLICY_HASH : reportHash(id); }
  return MENU.find(([k]) => k === here)![1];
}
export const inGroup = (g: MenuGroup, here: Screen): boolean => g.columns.some((c) => c.items.some((x) => x.screen === here));
