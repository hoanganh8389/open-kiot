// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-01 11:35 PM Johnny Chu - Chu Hoàng Anh] P1-4 — VIEW khung quản trị: menu + ScreenRenderer của web-shell + chân trang Open Silk. Bốn trạng thái: đang tải / lỗi / không quyền / có dữ liệu.
//   Màn bán (checkout) KHÔNG đi qua đây — là màn chuyên dụng riêng ở P3 (ADR-0006).
import type { Call } from '@bizcity/web-shell/components';
import { ScreenRenderer } from '@bizcity/web-shell/components';
import { OpenSilkFooter } from '@bizcity/web-shell/footer';
import { SignOutButton } from '@bizcity/web-shell/auth-screen';
import { ScreenStyles } from '@bizcity/web-shell/screen-css';
import { TOKENS_CSS } from '@bizcity/web-shell/ui-kit-tokens';
import { UI_KIT_CSS } from '@bizcity/web-shell/ui-kit-css';
import { useShell } from '../controller/useShell';
import { hashOf } from '../model/route';
import { vi } from '../i18n/vi';

// [2026-12-26 11:59 PM Johnny Chu - Chu Hoàng Anh] SR-K1B — onSignedOut: có khi đăng nhập thật ⇒ nút Đăng xuất của lõi (thu hồi phiên ở máy chủ trước)
export function App({ call, onSignedOut }: { call: Call; onSignedOut?: () => void }) {
  const { menu, screen, meta, route, error, go } = useShell(call);
  return (
    <div className="kiot-app">
      {/* [2026-12-01 11:50 PM Johnny Chu - Chu Hoàng Anh] P1-4 — token bizcity_ux@1 + ui-kit của web-shell: thiếu token thì viền ô nhập, nút không có màu */}
      <style>{TOKENS_CSS}{UI_KIT_CSS}</style>
      <ScreenStyles />
      <header className="kiot-top"><b>{vi.appName}</b> <span className="kiot-sub">{vi.adminSubtitle}</span>{onSignedOut ? <SignOutButton call={call} onSignedOut={onSignedOut} /> : null}</header>
      <nav className="kiot-nav" aria-label={vi.menu}>
        {menu === null ? <span className="bz-hint">{vi.loading}</span>
          : menu.map((g) => (
            <div key={g.group}>
              {g.items.map((it) => (
                <a key={it.screen} href={hashOf(it.screen, { view: 'list' })} aria-current={it.screen === screen ? 'page' : undefined}>{it.label}</a>
              ))}
            </div>
          ))}
      </nav>
      <main className="kiot-main">
        {error ? <div className="bz-state bz-error" role="alert">{error.message}{error.code ? ` (${error.code})` : ''}</div>
          : meta === undefined ? <div className="bz-state bz-loading" role="status">{vi.loadingScreen}</div>
          : meta === null ? <div className="bz-state bz-forbidden" role="alert">{vi.forbidden}</div>
          : <ScreenRenderer key={screen} meta={meta} call={call} route={route} onRoute={go} />}
      </main>
      <OpenSilkFooter call={call} />
    </div>
  );
}
