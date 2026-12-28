// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:30 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — VIEW chuyển giữa mọi đơn của quầy và đơn bán lúc mất mạng; chỉ hiện khi cửa hàng bật bán lúc mất mạng, còn đơn chờ duyệt, hoặc đang ở màn đó.
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { usePendingReview } from '../../controller/offline-review/pending';
import { useShopInfo } from '../../controller/print/shop-info';
import { OFFLINE_REVIEW_HASH, offlineShown } from '../../model/offline-review/api';
import { ORDERS_HASH } from '../../model/route';

export function OrderViews({ here, t }: { here: 'all' | 'offline'; t: ShellT }) {
  const on = offlineShown(useShopInfo()), n = usePendingReview();
  if (!on && n === 0 && here === 'all') return null;
  return (
    <nav className="ks-chips" aria-label={t('mm_views')}>
      <a className="bz-btn" href={ORDERS_HASH} aria-current={here === 'all' ? 'page' : undefined}>{t('mm_view_all')}</a>
      <a className="bz-btn" href={OFFLINE_REVIEW_HASH} aria-current={here === 'offline' ? 'page' : undefined}>{t('mm_view_offline')}{n > 0 ? ` (${n})` : ''}</a>
    </nav>
  );
}
