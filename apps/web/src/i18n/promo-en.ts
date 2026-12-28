// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:59 PM Johnny Chu - Chu Hoàng Anh] L1-KM — promotion strings, English (same keys as promo-vi.ts).
import type { promoVi } from './promo-vi';

export const promoEn: Record<keyof typeof promoVi, string> = {
  promo: 'Promotions', promo_button: 'Promotions ({n})', promo_need_lines: 'Add an item first', promo_table: 'Choose gifts / prices', promo_none: 'No promotion applies to this cart yet.',
  promo_cheapest: 'Cheapest item free', promo_out: 'OUT OF STOCK', promo_discount: 'PROMO PRICE', promo_gift: 'GIFT {qty}', promo_block_out_of_stock: 'The gift is out of stock', promo_block_conflict: 'Overlaps with a promotion already chosen',
  coupon: 'Discount code', coupon_ph: 'Enter a discount code', coupon_add: 'Apply', coupon_drop: 'Remove code {code}', tag_promo: 'PROMO',
  promo_from_cart: 'taken from the items in the cart', promo_cut_stock: 'Only {qty}/{max} gifts in stock', promo_cut_pool: 'Shared gift pool has {qty}/{max} left', promo_cut_limit: 'Program limit reached, {qty} of {max} left to give', promo_lowered: 'Lowered to {qty}/{max}', promo_gift_qty: 'Gift quantity {name}',
  promo_title: 'Choose gifts / promotional prices', promo_extras: 'Discount code · points', promo_go: 'Go to payment (Enter)', promo_check: 'Check the promotions before payment', promo_sum: '{rows} promotion lines, {on} chosen', promo_filtered: 'showing {n} lines',
  promo_locked: 'This invoice is waiting for the server; promotions cannot be changed.', promo_cannot: 'This line cannot be chosen:', promo_removed: 'Promotion removed:', promo_applied: 'Promotion applied:', promo_again: 'Choose again',
  promo_filter: 'Filter promotions', promo_filter_ph: 'Filter by item code or name...', promo_pick: 'Pick', promo_pick_of: 'Choose {name}, {item}', promo_kind: 'Type', promo_qty: 'Gift qty', promo_n_of: 'customer picks {n} gifts', promo_one_of: 'pick one of the group',
  promo_nothing: 'No promotion to confirm.', promo_no_match: 'No line matches "{text}".', promo_pending: 'Choose every gift (as many per group as the customer may pick; unselect gifts that ran out) before payment.',
  promo_off: '{pct}% OFF', promo_stock: 'Stock', promo_list: 'List price', promo_price: 'Promo price', promo_picked: 'Selected', promo_skipped: 'NOT APPLIED', promo_skip_show: 'Show {n} programs that do not apply', promo_skip_hide: 'Hide {n} programs that do not apply',
  'err.PROMO_CHANGED': 'The promotions have just changed', 'err.PROMO_CHANGED.hint': 'The order was not created. Everything was recalculated: check the promotions and the total, then pay again.',
  need_title: 'The promotion requires customer details', need_of: '{name} needs {fields}', need_f_phone: 'Phone', need_f_name: 'Name', need_f_address: 'Address', need_f_tax_code: 'Tax code', need_f_email: 'Email', need_f_birthday: 'Birthday',
  need_pick: 'Choose customer (F4)', need_pick_hint: 'Choose the customer, then pay again.', need_edit: 'Add customer details', need_edit_hint: 'Complete this customer, then pay again.', need_add: 'Add customer details', need_add_hint: 'Complete this customer, then pay again.',
  need_other: 'Choose another customer', need_other_hint: 'This customer cannot be completed at the counter: choose another one or deselect the promotion.', need_off: 'The customer of this bill cannot be changed: deselect the promotion to sell at the normal price.',
  'err.PROMO_NEED_CUSTOMER': 'The promotion needs more customer details', 'err.PROMO_NEED_CUSTOMER.hint': 'The order was not created. Complete the customer or deselect the promotion, then pay again.',
  lower_title: 'Lower gift: {name}', lower_note: 'Giving {qty}/{max} (the program gives {max}). The order keeps the shortfall and this reason.', lower_save: 'Lower gift', blocked_gift_reason: 'A program gift was lowered without a reason. Edit the gift quantity to enter one.',
  o_short: 'Gifts given short', o_short_of: 'Gave {given}/{entitled}: {reason}',
};
