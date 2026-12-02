// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-01 11:35 PM Johnny Chu - Chu Hoàng Anh] P1-4 — MODEL thuần: vị trí nằm trên URL (R-ROUTE): #/<màn>/<view>/<id>?<lọc>. F5 về đúng chỗ. Không React, không fetch.
import type { ScreenRoute } from '@bizcity/web-shell/components';

export interface Location {
  screen: string;
  route: ScreenRoute;
}

const VIEWS = ['list', 'form', 'detail'] as const;

/** "#/kiot.quay/detail/7?q=x" ⇒ { screen: 'kiot.quay', route: { view: 'detail', id: '7', search: 'q=x' } } */
export function parseHash(hash: string): Location {
  const [path = '', search = ''] = hash.replace(/^#\/?/, '').split('?');
  const [screen = '', view = 'list', id] = path.split('/').map(decodeURIComponent);
  const v = (VIEWS as readonly string[]).includes(view) ? (view as ScreenRoute['view']) : 'list';
  return { screen, route: { view: v, ...(id ? { id } : {}), search } };
}

export function hashOf(screen: string, r: ScreenRoute): string {
  const id = r.id ? `/${encodeURIComponent(r.id)}` : '';
  return `#/${encodeURIComponent(screen)}/${r.view}${id}${r.search ? `?${r.search}` : ''}`;
}

/** Đổi lọc / trang của cùng danh sách ⇒ thay lịch sử; mở chỗ khác ⇒ thêm lịch sử. */
export function shouldReplace(from: Location, toScreen: string, to: ScreenRoute): boolean {
  return to.view === 'list' && from.route.view === 'list' && from.screen === toScreen;
}
