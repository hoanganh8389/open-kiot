// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:30 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — VIEW câu chữ dùng chung của danh sách và hộp duyệt.
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { gapOf, type OfflineOrder } from '../../model/offline-review/api';
import { abs, showMoney, sign, type Fmt } from '../../model/sale/money';

export const statusText = (o: OfflineOrder, t: ShellT): string => t(`mm_st.${o.review_status || 'matched'}`);
export function gapText(o: OfflineOrder, t: ShellT, f: Fmt): string {
  const g = gapOf(o);
  return g === null ? '—' : sign(g) === 0 ? t('mm_same') : t(sign(g) < 0 ? 'mm_less' : 'mm_more', { amount: showMoney(abs(g), f) });
}
