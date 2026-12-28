// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:31 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — chữ tiếng Anh của màn duyệt đơn bán lúc mất mạng và công tắc ở Thiết lập.
import type { offlineReviewVi } from './offline-review-vi';

export const offlineReviewEn: Record<keyof typeof offlineReviewVi, string> = {
  mm_title: 'Offline selling', mm_intro: 'When on, the till can still finish orders and print bills without a connection, then sends them once it is back online.', mm_off: 'Off: wait for the connection before selling', mm_on: 'On: allow selling while offline',
  mm_rule_limit: 'While offline only cash, bank transfer and card are accepted, paid in full. No credit, vouchers, points or returns.',
  mm_rule_review: 'Orders with a price or promotion difference, or sold beyond stock, wait for a manager before they reach accounting.',
  mm_rule_off: 'After turning this off, orders already sold offline are still accepted.',
  mm_views: 'Order view', mm_view_all: 'Counter orders', mm_view_offline: 'Sold offline',
  mm_todo: '{n} offline orders to review', mm_todo_hint: 'Review and approve offline orders that do not match',
  mm_status: 'Order status', 'mm_show.pending': 'Waiting for review', 'mm_show.approved': 'Approved', 'mm_show.all': 'All', 'mm_st.pending': 'Waiting for review', 'mm_st.approved': 'Approved', 'mm_st.matched': 'Matches, no review needed',
  mm_unverified_only: 'Only orders with an unchecked password', mm_unverified: 'Password not checked',
  mm_unverified_note: 'This order was made after the page was reloaded offline, so the password could not be checked. Ask {name} whether they made this sale.',
  mm_loading: 'Loading offline orders…', mm_failed: 'Could not load offline orders', mm_none_pending: 'No orders waiting for review', mm_none: 'No orders match the filter',
  mm_truncated: 'Showing only the latest {n} orders. Pick a shorter date range to see all.',
  mm_no: 'Order no.', mm_order: 'Order {no}', mm_printed: 'Number on the bill', mm_created: 'Sold at', mm_received: 'Received at', mm_counter: 'Sold at counter', mm_cashier: 'Sold by', mm_sent_by: 'Sent by',
  mm_collected: 'Collected', mm_recomputed: 'Server total', mm_no_recompute: 'Could not be recalculated', mm_gap: 'Difference', mm_same: 'Same', mm_less: '{amount} too little', mm_more: '{amount} too much',
  mm_why_title: 'Why it needs review', mm_decided: 'Approved by', mm_note: 'Review note', mm_note_input: 'Note (optional)',
  mm_approve: 'Approve', mm_approving: 'Approving…', mm_approve_hint: 'Approving accepts the amount collected and sends the order to accounting. To correct it, create a return afterwards.',
  mm_approved: 'Order {no} approved.', mm_need_manager: 'Waiting for the store manager to approve.', mm_open_order: 'View order details', mm_close: 'Close',
  'mm_why.PRICE_MISMATCH': 'Price differs from the store price at the time of sale', 'mm_why.TOTAL_MISMATCH': 'Total differs from the server total', 'mm_why.TAX_MISMATCH': 'Item tax differs from the server', 'mm_why.UNIT_MISMATCH': 'Unit conversion differs from the server',
  'mm_why.PROMO_VERSION_STALE': 'The till used an old version of a promotion', 'mm_why.PROMO_MISMATCH': 'Discount or gift differs from the server', 'mm_why.PROMO_QUOTA': 'Promotion has run out', 'mm_why.STOCK_SHORT': 'Sold more than was in stock',
  'mm_why.QTY_DECIMAL': 'Fractional quantity is not allowed in this store', 'mm_why.MANUAL_NO_RIGHT': 'Manual discount or gift needs checking', 'mm_why.ITEM_NOT_SELLABLE': 'Item was not for sale or had no price at the time of sale', 'mm_why.HISTORY_MISSING': 'No price history to compare with',
  'mm_why.SALE_NO_INVALID': 'The number on the bill could not be used, a new one was issued', 'mm_why.CLOCK_SKEW': 'The till clock is far from the server clock', 'mm_why.CASHIER_NO_RIGHT': 'The cashier may no longer work at this counter', 'mm_why.COUNTER_CLOSED': 'The counter is not allowed to sell',
  'mm_why.SALE_RULE': 'Breaks a selling rule', 'mm_why.BOOK_CLOSED': 'The order falls in a closed period',
};
