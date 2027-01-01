// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:24 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-2 — names of header menu groups and columns.
// [2026-12-31 09:29 PM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN — admin menu group names.
// [2026-12-27 07:40 PM Johnny Chu - Chu Hoàng Anh] L1-KHUNG — app frame and header texts, English (same keys as shell-vi.ts).
import type { shellVi } from './shell-vi';

export const shellEn: Record<keyof typeof shellVi, string> = {
  crash_title: 'This screen could not be opened', crash_text: 'Something went wrong while opening the screen. Press Reload to try again; if it still fails, tell support.', crash_stale: 'The POS was just updated. Press Reload to use the new version.',
  crash_reloading: 'A new POS version is available, reloading…', crash_reload: 'Reload', to_sale: 'Back to selling', crash_detail: 'Details for support', page_404: '404 - No such page',
  account: 'Staff on duty', account_title: 'Account: change password, sign out',
  shift_btn_open_title: 'Open shift: count the opening cash, then start selling', shift_btn_close_title: 'Close shift: count the drawer, review open work, print the shift report',
  menu_new: 'New', menu_new_in: 'Has new items', admin_open: 'Open admin pages', admin_loading: 'Loading…',
  mn_menu: 'Menu', mn_overview: 'Overview', mn_stock: 'Stock', mn_fund: 'Cash and bank', mn_reports: 'Reports', mn_setup: 'Setup',
  mn_move: 'Transfers', mn_onhand: 'Stock on hand', mn_cash: 'Cash fund', mn_bank: 'Bank', mn_shop: 'Store', mn_catalog: 'Catalog', mn_other: 'Other', mn_settings: 'Settings',
  pw_title: 'Change password', pw_hint: 'One password for every store and the admin pages.', pw_current: 'Current password', pw_next: 'New password', pw_confirm: 'Repeat new password',
  pw_need_current: 'Enter the current password', pw_too_short: 'The new password needs at least {min} characters', pw_same: 'The new password must differ from the current one', pw_need_confirm: 'Repeat the new password', pw_mismatch: 'The two new passwords do not match',
  pw_wrong: 'The current password is wrong', pw_failed: 'Could not change the password', pw_busy: 'Changing…', pw_done: 'Password changed.', pw_cancel: 'Cancel',
  tabs_title: 'Open pages', tabs_fixed: '{name} (fixed tab)', tabs_drag: '{name} — drag to reorder', tabs_close: 'Close page {name}', tabs_close_all: 'Close all', tabs_close_all_title: 'Close every page, keep Sell and the fixed tabs',
  tabs_online: '{n} online orders waiting', tabs_news: 'Customers just responded on {n} online orders (change, cancel, message, complaint).', tabs_news_see: 'View', tabs_news_hide: 'Hide',
  tabs_waiting: '{receipts} transfers to receive · {approvals} requests to approve', tabs_ask_one: 'Close {name}?', tabs_ask_all: 'Close all pages?', tabs_lose_yes: 'Close, drop changes',
  tabs_lose_one: 'This page has unsaved changes. Closing it drops them.', tabs_lose_all: '{n} pages have unsaved changes. Closing them drops the changes.',
  mq_logo: 'Shop logo', mq_title: 'Cash - Bank menu', mq_off: 'Hide this group', mq_on: 'Show this group',
  mq_intro: 'When hidden, the counter menu has no Cash - Bank group. Data and permissions do not change; the screens still open from the links below. Cash fund hides itself at branches whose cash book is off.',
};
