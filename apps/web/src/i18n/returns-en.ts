// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:50 PM Johnny Chu - Chu Hoàng Anh] L1-TRA — returns strings, English (same keys as returns-vi.ts).
import type { returnsVi } from './returns-vi';

export const returnsEn: Record<keyof typeof returnsVi, string> = {
  returns: 'Returns', return_more: 'Return more', return_find: 'Return / exchange', return_loading: 'Loading returns…', return_failed: 'Could not load the returns', return_none: 'No returns in this range.',
  return_cut: 'This range has many returns; only the latest {n} of {all} are loaded. Narrow the dates to see them all.', return_count: '{n} returns', return_no: 'Return no.', return_sale: 'Original order', return_items: 'Items', return_date: 'Date', return_late_tag: 'late',
  return_title: 'Return for order {no}', return_paid: 'order total {amount}', return_deadline: 'return by {date}', return_sold: 'Sold', return_before: 'Returned', return_now: 'Return now', return_money: 'Refund',
  return_qty_of: 'Return {name}', return_out: 'None left', return_only_left: 'Only {qty} left to return, so {qty} was used.', return_gift_too: 'gift goes back too', return_by: 'Refund by', return_reason: 'Reason', return_refund: 'Refund to customer', return_submit: 'Confirm return', return_sending: 'Sending…', return_done: '{no} saved, refund',
  return_need_qty: 'Choose the quantity to return.', return_need_reason: 'Enter the reason.', return_all_done: 'Everything in this order has been returned.',
  return_denied: 'This account cannot create returns; ask a manager.', return_blocked_voided: 'This order was cancelled and cannot be returned.', return_blocked_awaiting_payment: 'This order is still waiting for a transfer and cannot be returned yet.',
  'method.DOI_TRU': 'Offset (exchange)',
  'err.SALE_NOT_RETURNABLE': 'This order was cancelled or is still waiting for payment, so it cannot be returned', 'err.RETURN_EXPIRED': 'Past the return date', 'err.RETURN_EXPIRED.hint': 'Close this box and open it again to send an approval request.', 'err.RETURN_APPROVAL_NOTE': 'Past the return date: an approved request is needed',
  'err.RETURN_REASON': 'Enter the reason', 'err.RETURN_EMPTY': 'Choose the quantity to return', 'err.RETURN_QTY': 'More than what can still be returned', 'err.RETURN_QTY.hint': 'It may have just been returned on another machine: close this box and open it again.', 'err.RETURN_GIFT_REQUIRED': 'The gifts that came with these items must go back too',
  // [2026-12-28 12:55 AM Johnny Chu - Chu Hoàng Anh] L3-TRA-QL — lịch sử, chi tiết phiếu, câu lỗi
  return_customer: 'Customer', return_phone: 'Phone', return_goods: 'Goods returned', return_sum: '{n} returns in total', return_excel: 'Export to Excel', return_nothing_out: 'There are no returns to export.', return_offline: 'No connection: returns and exchanges have to wait until you are back online.', return_points_short: '{n} points still missing', return_doc: 'Return {no}', return_doc_failed: 'Could not open the return', return_open_sale: 'Open the original order', return_who: 'Created by', return_sold_at: 'Sold at', return_approval: 'Approval note', return_to_kho: 'to warehouse {kho}', return_paid_out: 'Refunded {amount} by {by} at {at}, payment ref {ref}.', return_offset_into: '{amount} offset against order {no}.', return_point_gift: 'Points gift, not returnable',
  'err.RETURN_TAX_INVOICE': 'This order has an invoice with the buyer’s tax code: ask the accountant to create the return',
  'err.RETURN_NO_BAD_KHO': 'This branch has no returned-goods warehouse for faulty or expired goods: ask for one to be set up, or choose Intact',
  'err.RETURN_BAD_KHO_SELLS': 'The returned-goods warehouse is also a selling warehouse: ask for another one to be chosen',
  'err.RETURN_CONDITION': 'One condition per line: create a separate return for the faulty part',
  'err.RETURN_REQUEST_MISMATCH': 'The goods, quantity or condition differ from what was approved: match the approval or send a new request',
  'err.RETURN_REQUEST_NOT_NEEDED': 'Still within the return date: create the return, no approval needed',
  'err.RETURN_REQUEST_REASON': 'Enter a reason when rejecting',
  'err.RETURN_OTHER_SHOP.OFF': 'Sold at {shop}, and this store does not take its returns: send the customer there, or send a request for approval',
  'err.RETURN_OTHER_SHOP.TAX_CODE_MISSING': 'Sold at {shop}, and a tax code is missing: other stores’ orders can be returned only when both share a tax code',
  'err.RETURN_OTHER_SHOP.TAX_CODE_DIFFERENT': 'Sold at {shop}, which has a different tax code: return it at a store with the same tax code',
  'err.RETURN_REQUEST_STATE.pending': 'This request has not been approved yet',
  'err.RETURN_REQUEST_STATE.approved': 'This request was already approved',
  'err.RETURN_REQUEST_STATE.rejected': 'This request was rejected',
  'err.RETURN_REQUEST_STATE.used': 'This request was already used for another return',
  'err.RETURN_REQUEST_OPEN.pending': 'This order already has a request waiting: close this box and open it again',
  'err.RETURN_REQUEST_OPEN.approved': 'This order already has an approved request: close this box and open it again to use it',
};
