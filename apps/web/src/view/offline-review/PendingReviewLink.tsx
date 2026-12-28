// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:30 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — VIEW dấu nhắc số đơn bán lúc mất mạng chờ duyệt, nằm cạnh hàng tab của mọi màn quầy; bấm vào là tới danh sách.
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { usePendingReview } from '../../controller/offline-review/pending';
import { OFFLINE_REVIEW_HASH } from '../../model/offline-review/api';
import './pending.css';

export function PendingReviewLink({ t }: { t: ShellT }) {
  const n = usePendingReview();
  return n > 0 ? <a className="ks-pending-review" href={OFFLINE_REVIEW_HASH} title={t('mm_todo_hint')}>{t('mm_todo', { n })}</a> : null;
}
