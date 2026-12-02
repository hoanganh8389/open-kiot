// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-01 11:35 PM Johnny Chu - Chu Hoàng Anh] P1-4 — CONTROLLER một hook cho khung quản trị: menu (core.meta.menu, đã lọc quyền ở máy chủ), metadata màn (core.meta.screens), vị trí URL.
//   View không tự fetch (R-WEBARCH-1); mọi đọc / ghi qua `call` của action-client.
import { useEffect, useState } from 'react';
import type { Call, ScreenRoute } from '@bizcity/web-shell/components';
import type { ScreenMeta } from '@bizcity/web-shell/model';
import { hashOf, parseHash, shouldReplace, type Location } from '../model/route';

export interface MenuGroup { group: string; items: { screen: string; label: string }[] }

export function useShell(call: Call) {
  const [menu, setMenu] = useState<MenuGroup[] | null>(null);
  const [screens, setScreens] = useState<Record<string, ScreenMeta | null>>({});
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [loc, setLoc] = useState<Location>(() => parseHash(location.hash));

  useEffect(() => {
    const on = () => setLoc(parseHash(location.hash));
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);

  useEffect(() => {
    call('core.meta.menu', {}).then((m) => setMenu((m as { groups: MenuGroup[] }).groups), setError);
  }, [call]);

  const screen = loc.screen || menu?.[0]?.items[0]?.screen || '';
  useEffect(() => {
    if (!screen || screens[screen] !== undefined) return;
    call('core.meta.screens', { key: screen })
      .then((r) => setScreens((s) => ({ ...s, [screen]: (r as { screens: ScreenMeta[] }).screens[0] ?? null })), setError);
  }, [call, screen, screens]);

  const go = (r: ScreenRoute) => {
    const next = hashOf(screen, r);
    if (shouldReplace(loc, screen, r)) history.replaceState(null, '', next); else history.pushState(null, '', next);
    setLoc(parseHash(location.hash));
  };

  return { menu, screen, meta: screen ? screens[screen] : undefined, route: loc.screen ? loc.route : { view: 'list' as const }, error, go };
}
