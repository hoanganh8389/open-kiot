// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-26 11:59 PM Johnny Chu - Chu Hoàng Anh] SR-K1B — CONTROLLER phiên: giữ vé trong bộ nhớ (không localStorage), khôi phục bằng cookie khi mở trang, đưa hàm gọi có vé cho app.
// [2027-01-01 01:39 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — tải lại trang lúc mất mạng: có bản lưu cùng ngày thì vào thẳng màn bán, có mạng lại thì lấy vé bằng cookie; vé của người khác thì mở lại trang (POS-UIA-323).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ActionRoutes } from '@bizcity/web-shell/action-client';
import type { LoginResult } from '@bizcity/web-shell/auth-model';
import { httpCall } from '../model/http'; // [2026-12-27 11:15 AM Johnny Chu - Chu Hoàng Anh] P3-2 — khoá chống trùng do màn đưa vào
import { noAnswer } from '../model/ask-again';
import { boot, BOOT_WAIT_MS } from '../model/offline/boot-snapshot';
import { createSessionCall, expelReason, restore, stageAfter, type Stage } from '../model/session';
import { shopInfo } from './print/shop-info';
import { tracker } from '../model/activity/tracker';

export function useSession(routes: ActionRoutes) {
  const token = useRef<string | null>(null);
  const [stage, setStage] = useState<Stage>({ kind: 'checking' }), [checked, setChecked] = useState(0);
  const makeCall = useCallback((t: string | null) => httpCall(routes, (): Record<string, string> => (t ? { authorization: `Bearer ${t}` } : {})), [routes]);
  const anon = useMemo(() => makeCall(null), [makeCall]);
  const signedIn = useCallback((r: LoginResult) => { token.current = r.accessToken; boot.verified(r.user.id); setStage(stageAfter(r)); }, []);
  const signedOut = useCallback(() => { token.current = null; boot.clear(); setStage({ kind: 'signin' }); }, []);
  /** Có mạng lại sau khi vào bằng bản lưu: đúng người thì đọc lại thông tin cửa hàng. */
  const ticket = useCallback((r: LoginResult) => {
    token.current = r.accessToken;
    if (!boot.unverified()) return;
    if (boot.verified(r.user.id)) setChecked((n) => n + 1); else location.reload();
  }, []);
  const call = useMemo(() => boot.watch(tracker.watch(createSessionCall({
    makeCall, getToken: () => token.current, refresh: (failed) => restore(anon, failed),
    onToken: ticket, onExpired: (id, why) => { tracker.expelled(expelReason(why), id); signedOut(); }, // P5-DAYRA
  }))), [makeCall, anon, signedOut, ticket]);
  useEffect(() => {
    let why: unknown = null;
    const ask = boot.usable() ? (id: string, input: Record<string, unknown>) => anon(id, input, { timeoutMs: BOOT_WAIT_MS }) : anon;
    void restore(ask, (e) => { why = e; }).then((r) => { if (r) signedIn(r); else if (why && noAnswer(why) && boot.enter()) setStage({ kind: 'app' }); else signedOut(); });
  }, [anon, signedIn, signedOut]);
  useEffect(() => { if (stage.kind === 'app') shopInfo.load(call); }, [stage.kind, call, checked]); // P5-TC
  return { stage, call, signedIn, signedOut };
}
