// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 07:54 PM Johnny Chu - Chu Hoàng Anh] L1-TAB — CONTROLLER tab trang: địa chỉ trang là nguồn duy nhất, tab chỉ nhớ các địa chỉ đã mở. Trang con đọc lượt mở của tab mình để lấy số mới và báo thay đổi chưa lưu.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { KeyedCall } from '../../model/http';
import { closeAll, closeTab, hashOfTab, moveTab, pinIf, pinned, SALE_TAB, tabKey, visit, type TabsState } from '../../model/page-tabs';
import { SALE_HASH, STOCK_MOVE_HASH, STOCK_MOVE_TODO_HASH } from '../../model/route';
import { POLICY_HASH } from '../../model/report/route';
import { BANK_TXN_HASH } from '../../model/bank-txn/api';
import { isOnlineHash, ONLINE_HASH, onlineFeedbackHash } from '../../model/online/api';
import { onlineShown } from '../../model/print/shop';
import { useShopInfo } from '../print/shop-info';
import { usePendingReviewPoll } from '../offline-review/pending';
import { useOnlineBadge } from './useOnlineBadge';
import { useTransferBadge } from './useTransferBadge';

/** `isPage`: địa chỉ thuộc một màn quầy; trang quản trị và địa chỉ lạ không thành tab. */
export function usePageTabs(call: KeyedCall, hash: string, isPage: (hash: string) => boolean) {
  // [2026-12-28 07:30 PM Johnny Chu - Chu Hoàng Anh] L2-TAB-GIAO-DICH — ghim thêm Giao dịch thanh toán, đứng cuối cụm ghim như màn cũ
  const [s, setS] = useState<TabsState>(() => ({ tabs: [pinned(STOCK_MOVE_HASH), pinned(ONLINE_HASH), pinned(POLICY_HASH), pinned(BANK_TXN_HASH)], active: SALE_TAB }));
  const dirty = useRef(new Set<string>());
  const page = isPage(hash);
  const now = page ? visit(s, hash, dirty.current) : s;
  if (now !== s) setS(now); // theo địa chỉ ngay trong lượt vẽ này, không nháy màn cũ
  const badge = useTransferBadge(call, page), useOnline = onlineShown(useShopInfo()), online = useOnlineBadge(call, page && useOnline !== false, !isOnlineHash(hash)), looks = useRef(0);
  usePendingReviewPoll(call, page); // P-OFF-DUYET-MAN
  const setDirty = useCallback((key: string, on: boolean) => { if (on) dirty.current.add(key); else dirty.current.delete(key); }, []);
  /** Đóng tab đang xem thì địa chỉ sang tab liền kề; nút Quay lại không mở lại tab đã đóng. */
  const go = (next: TabsState) => {
    if (next.active !== now.active) { history.replaceState(null, '', hashOfTab(next, next.active)); dispatchEvent(new HashChangeEvent('hashchange')); } // đổi ngay trong lượt này, tab vừa đóng không mở lại
    setS(next);
  };
  // công tắc Đơn online của cửa hàng (L2-ONLINE-TAB); chưa đọc được thì giữ tab như đang có
  useEffect(() => { if (useOnline !== undefined) { const next = pinIf(now, ONLINE_HASH, useOnline, STOCK_MOVE_HASH); if (next !== now) go(next); } }, [useOnline, now]); // eslint-disable-line react-hooks/exhaustive-deps -- `go` dựng lại mỗi lượt vẽ
  return {
    tabs: now.tabs, active: page ? now.active : null, badge, online, setDirty,
    /** Mở đơn có khách phản hồi (nút Xem của lời báo). */
    seeNews: () => { online.hideNews(); location.hash = onlineFeedbackHash(++looks.current); },
    open: (key: string) => { location.hash = key === SALE_TAB ? SALE_HASH : key === tabKey(STOCK_MOVE_HASH) && badge.total > 0 ? STOCK_MOVE_TODO_HASH : hashOfTab(now, key); },
    /** Địa chỉ của mục trên menu: màn đã mở thì về đúng chỗ đang xem dở; đang ở chính màn đó thì về đầu màn. */
    hrefOf: (base: string) => { const key = tabKey(base), t = now.tabs.find((x) => x.key === key); return t?.seen && now.active !== key ? t.hash : base; },
    isDirty: (key: string) => dirty.current.has(key),
    close: (key: string) => go(closeTab(now, key)),
    closeAll: () => go(closeAll(now)),
    move: (drag: string, drop: string) => setS(moveTab(now, drag, drop)),
  };
}
export type PageTabs = ReturnType<typeof usePageTabs>;

export const PageTabsContext = createContext<PageTabs | null>(null);
/** `turn`: số lần tab được mở lại sau khi ẩn. */
export const OwnTabContext = createContext<{ key: string; turn: number; shown: boolean }>({ key: SALE_TAB, turn: 0, shown: true });
/** Trang có thay đổi chưa lưu: đóng tab thì hỏi lại, chạm trần không tự bỏ. */
export function useTabDirty(on: boolean): void {
  const setDirty = useContext(PageTabsContext)?.setDirty, { key } = useContext(OwnTabContext);
  useEffect(() => {
    if (!on || !setDirty) return;
    setDirty(key, true);
    return () => setDirty(key, false);
  }, [on, key, setDirty]);
}
/** Mở lại tab đã xem trước đó thì gọi `load` một lần. Lần dựng đầu không gọi (trang tự đọc), tab đang ẩn không gọi. */
export function useTabReturn(load: () => void): void {
  const { turn } = useContext(OwnTabContext), seen = useRef(turn), latest = useRef(load);
  latest.current = load;
  useEffect(() => { if (seen.current !== turn) { seen.current = turn; latest.current(); } }, [turn]);
}
/** Tab của trang đang hiện: việc tự lặp theo giờ dừng khi tab ẩn. */
export const useTabShown = (): boolean => useContext(OwnTabContext).shown;
