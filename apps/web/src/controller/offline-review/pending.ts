// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:30 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — CONTROLLER số đơn mất mạng chờ duyệt, dùng chung cho dấu nhắc ở mọi màn và màn duyệt: duyệt xong thì dấu nhắc đổi ngay. Chỉ hỏi khi người đang đăng nhập có quyền duyệt.
import { useEffect, useSyncExternalStore } from 'react';
import type { KeyedCall } from '../../model/http';
import { offlineReviewApi, PERM_APPROVE } from '../../model/offline-review/api';
import { saleApi } from '../../model/sale/api';

export const PENDING_REFRESH_MS = 60_000;
let n = 0;
const listeners = new Set<() => void>();
export const pendingReview = {
  now: () => n,
  put(next: number) { if (next !== n) { n = next; for (const l of listeners) l(); } },
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};
export const usePendingReview = (): number => useSyncExternalStore(pendingReview.subscribe, pendingReview.now, () => 0);

export function usePendingReviewPoll(call: KeyedCall, on: boolean): void {
  useEffect(() => {
    if (!on) return;
    let off = false;
    const api = offlineReviewApi(call), who = saleApi(call).me();
    const ask = () => {
      if (document.visibilityState !== 'visible') return;
      who.then((i) => (i.permissions?.includes(PERM_APPROVE) ? api.count() : 0)).then((x) => { if (!off) pendingReview.put(x); }, () => { /* nuot-loi: mất mạng thì giữ số đang có, lần sau hỏi lại */ });
    };
    ask();
    const i = setInterval(ask, PENDING_REFRESH_MS);
    return () => { off = true; clearInterval(i); };
  }, [call, on]);
}
