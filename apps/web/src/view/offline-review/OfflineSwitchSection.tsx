// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:30 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — VIEW mục Bán khi mất mạng ở Thiết lập: công tắc của cửa hàng kèm lý do, nhắc số đơn còn chờ duyệt.
import { useMemo } from 'react';
import { usePendingReview } from '../../controller/offline-review/pending';
import { shopInfo } from '../../controller/print/shop-info';
import { newId } from '../../model/http';
import { OFFLINE_REVIEW_HASH, offlineReviewApi, type ShopOffline } from '../../model/offline-review/api';
import { SwitchSection } from '../settings/SaleSwitchSection';
import type { SectionProps } from '../settings/SettingsPage';

export function OfflineSwitchSection(p: SectionProps) {
  const { call, t } = p, api = useMemo(() => { const x = offlineReviewApi(call); return { get: x.rule, save: (on: boolean, reason: string) => x.setRule(on, reason, newId()) }; }, [call]), n = usePendingReview();
  return (
    <>
      <SwitchSection {...p} name="offline_sale" api={api} word={{ title: 'mm_title', intro: 'mm_intro', off: 'mm_off', on: 'mm_on', saved: 'gt_saved' }}
        done={(on) => { const now = shopInfo.now(); if (now) { const next: ShopOffline = { ...now, offline_sale: on }; shopInfo.set(next); } }} />
      <ul>{(['mm_rule_limit', 'mm_rule_review', 'mm_rule_off'] as const).map((k) => <li key={k}>{t(k)}</li>)}</ul>
      {n > 0 ? <p role="note"><a href={OFFLINE_REVIEW_HASH}>{t('mm_todo', { n })}</a></p> : null}
    </>
  );
}
