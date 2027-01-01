// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 08:09 PM Johnny Chu - Chu Hoàng Anh] L2-KIEU-BAY — chữ kiểu bày màn bán, tiếng Anh.
import type { layoutVi } from './layout-vi';
export const layoutEn: Record<keyof typeof layoutVi, string> = {
  lo_title: 'Sale screen layout', lo_intro: 'Desktop counters have two layouts. When asking is on, the next person who opens the sale screen on a desktop is asked once, and the whole shop uses that answer.',
  lo_using: 'Desktops now use', lo_first: 'First answer', lo_first_by: '{choice} · {name} · {at}', lo_first_none: 'Not answered yet',
  lo_off: 'Do not ask', lo_on: 'Ask once while nobody has answered', lo_saved_on: 'The question is on', lo_saved_off: 'The question is off',
  lo_ask: 'Which sale screen layout does the shop want?', lo_ask_sub: 'One answer for the whole shop: every desktop will look the same.', lo_now: 'In use', lo_later: 'Later', lo_yes: 'Confirm',
  'lo_n.simple': 'Simple', 'lo_n.detail': 'Detailed',
  'lo_d.simple': 'Items as picture tiles, the cart in one column. Few columns, large text, one tap adds to the cart.', 'lo_d.detail': 'A table with unit, tax rate, discount, expiry and note on screen, edited in place.',
  lo_change: 'Someone with settings permission can change it later in Settings.',
};
