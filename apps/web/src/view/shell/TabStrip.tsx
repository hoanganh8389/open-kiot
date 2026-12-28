// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 07:55 PM Johnny Chu - Chu Hoàng Anh] L1-TAB — VIEW thanh tab trang (PORT open-pos@104b3075:react/src/features/sale/legacy/LegacyHeader.tsx): Bán hàng, tab ghim Phiếu chuyển kho kèm số việc đang chờ, các trang đã mở; kéo thả, đóng một tab, đóng tất cả.
import { useContext, useState, type DragEvent } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn, Confirm } from '@bizcity/web-shell/ui-kit';
import { PageTabsContext } from '../../controller/shell/usePageTabs';
import { SALE_TAB, tabKey, type PageTab } from '../../model/page-tabs';
import { STOCK_MOVE_HASH } from '../../model/route';
import { PendingReviewLink } from '../offline-review/PendingReviewLink'; // P-OFF-DUYET-MAN
import { ONLINE_HASH } from '../../model/online/api';

export function TabStrip({ labelOf, t }: { labelOf: (key: string) => string; t: ShellT }) {
  const tabs = useContext(PageTabsContext);
  const [drag, setDrag] = useState<string | null>(null);
  const [asking, setAsking] = useState<{ key: string } | { all: number } | null>(null);
  if (!tabs || tabs.active === null) return null;
  const { badge, online } = tabs, one = asking && 'key' in asking ? asking.key : null;
  const close = (key: string) => (tabs.isDirty(key) ? setAsking({ key }) : tabs.close(key));
  const closeAll = () => { const all = tabs.tabs.filter((x) => !x.pinned && tabs.isDirty(x.key)).length; if (all) setAsking({ all }); else tabs.closeAll(); };
  const drop = (key: string) => ({ onDragOver: (e: DragEvent) => { if (drag) e.preventDefault(); }, onDrop: (e: DragEvent) => { e.preventDefault(); if (drag) tabs.move(drag, key); setDrag(null); } });
  const Tab = (x: Pick<PageTab, 'key' | 'pinned'>) => {
    const label = labelOf(x.key), isOnline = x.key === tabKey(ONLINE_HASH), n = isOnline ? online.todo : x.key === tabKey(STOCK_MOVE_HASH) ? badge.total : 0, hot = n > 0; // L2-ONLINE-TAB
    const count = isOnline ? t('tabs_online', { n }) : t('tabs_waiting', { receipts: badge.receipts, approvals: badge.approvals });
    return (
      <span key={x.key} className="ks-page" data-on={tabs.active === x.key || undefined} data-hot={hot || undefined} draggable={!x.pinned} onDragStart={() => setDrag(x.key)} onDragEnd={() => setDrag(null)} {...drop(x.key)}>
        <button type="button" role="tab" aria-selected={tabs.active === x.key} title={t(x.pinned ? 'tabs_fixed' : 'tabs_drag', { name: label })} onClick={() => tabs.open(x.key)}>
          {label}{hot ? <>{' '}<em title={count} aria-label={count}>({n})</em></> : null}
        </button>
        {x.pinned ? null : <button type="button" aria-label={t('tabs_close', { name: label })} title={t('tabs_close', { name: label })} onClick={() => close(x.key)}>×</button>}
      </span>
    );
  };
  return (
    <>
    <div className="ks-pages">
      <div role="tablist" aria-label={t('tabs_title')}>{Tab({ key: SALE_TAB, pinned: true })}{tabs.tabs.map(Tab)}</div>
      <PendingReviewLink t={t} />
      {tabs.tabs.some((x) => !x.pinned) ? <Btn size="sm" title={t('tabs_close_all_title')} onClick={closeAll}>{t('tabs_close_all')}</Btn> : null}
      <Confirm open={asking !== null} title={one ? t('tabs_ask_one', { name: labelOf(one) }) : t('tabs_ask_all')} consequence={one ? t('tabs_lose_one') : t('tabs_lose_all', { n: asking && 'all' in asking ? asking.all : 0 })}
        confirmLabel={t('tabs_lose_yes')} onCancel={() => setAsking(null)} onConfirm={() => { setAsking(null); if (one) tabs.close(one); else tabs.closeAll(); }} />
    </div>
    {online.news > 0 ? <p className="ks-news" role="status">{t('tabs_news', { n: online.news })} <Btn size="sm" tone="primary" onClick={tabs.seeNews}>{t('tabs_news_see')}</Btn> <Btn size="sm" onClick={online.hideNews}>{t('tabs_news_hide')}</Btn></p> : null}
    </>
  );
}
