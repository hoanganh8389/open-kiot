// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:48 PM Johnny Chu - Chu Hoàng Anh] L4-MAN-CHAM — English strings (same keys as touch-vi.ts).
import type { touchVi } from './touch-vi';

export const touchEn: Record<keyof typeof touchVi, string> = {
  mc_steps: 'Sale steps',
  mc_items: 'Items',
  mc_cart: 'Cart',
  mc_customer: 'Customer',
  mc_pay: 'Payment',
  mc_total: 'Total',
  mc_to_cart: 'View cart',
  mc_to_pay: 'Go to payment',
  mc_empty_hint: 'Tap an item in the Items step, or scan a barcode.',
  mc_table: 'Detail table',
  mc_cards: 'Back to cards',
  mc_title: 'Touch sale screen',
  mc_intro: 'Phones and tablets show the sale screen step by step, with large buttons. Cart, prices and payment stay the same.',
  mc_off: 'Off: small screens keep the item table',
  mc_on: 'On: screens narrower than 1024 pixels use the touch layout',
  mc_pc_title: 'Touch layout on computers',
  mc_pc_intro: 'Counter computers also show the cart on the left and the item grid on the right. Applies to the whole shop.',
  mc_pc_off: 'Off: computers use the item table',
  mc_pc_on: 'On: computers use the touch layout',
  mc_try: 'Preview on this device, without saving',
  mc_ask_on: 'Turn on the touch layout on computers',
  mc_ask_off: 'Turn off the touch layout on computers',
  mc_ask_no: 'Keep as is',
  mc_ask_on_text: 'Every computer in the shop will switch to the touch layout. Carts in progress are kept.',
  mc_ask_off_text: 'Every computer in the shop will go back to the item table. Carts in progress are kept.',
  mc_already_on: 'The touch layout is already on for computers.',
  mc_already_off: 'The touch layout is already off for computers.',
  mc_ask_denied: 'This account cannot change shop settings. Ask a manager.',
  mc_url_reason: 'Changed from the sale screen address',
};
