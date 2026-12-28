// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:24 PM Johnny Chu - Chu Hoàng Anh] L4-MENU-QUY — English strings (same keys as header-menu-vi.ts).
import type { headerMenuVi } from './header-menu-vi';

export const headerMenuEn: Record<keyof typeof headerMenuVi, string> = {
  mq_fund: 'Cash - Bank',
  mq_cash: 'Cash',
  mq_bank: 'Bank',
  mq_logo: 'Shop logo',
  mq_title: 'Cash - Bank menu',
  mq_intro: 'When off, the counter menu has no Cash - Bank group. Data and permissions do not change; the screens still open from the links below. Cash fund hides itself at branches whose cash book is off.',
  mq_off: 'Hide this group',
  mq_on: 'Show this group',
};
