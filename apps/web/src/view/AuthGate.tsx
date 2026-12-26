// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-26 11:59 PM Johnny Chu - Chu Hoàng Anh] SR-K1B — VIEW cổng đăng nhập: màn của lõi (SignInScreen u1, ChangePasswordScreen u9 — @bizcity/web-shell); Kiot không vẽ lại màn đăng nhập.
import type { ActionRoutes } from '@bizcity/web-shell/action-client';
import { AuthStyles, ChangePasswordScreen, SignInScreen } from '@bizcity/web-shell/auth-screen';
import { TOKENS_CSS } from '@bizcity/web-shell/ui-kit-tokens';
import { UI_KIT_CSS } from '@bizcity/web-shell/ui-kit-css';
import { useSession } from '../controller/useSession';
import { App } from './App';
import { vi } from '../i18n/vi';

export function AuthGate({ routes, tenantCode }: { routes: ActionRoutes; tenantCode?: string }) {
  const { stage, call, signedIn, signedOut } = useSession(routes);
  if (stage.kind === 'app') return <App call={call} onSignedOut={signedOut} />;
  return (
    <>
      <style>{TOKENS_CSS}{UI_KIT_CSS}</style>
      <AuthStyles />
      {stage.kind === 'checking' ? <div className="bz-state bz-loading" role="status">{vi.loading}</div>
        : stage.kind === 'change-password'
          ? <ChangePasswordScreen call={call} user={stage.login.user} onChanged={signedIn} onSignedOut={signedOut} />
          : <SignInScreen call={call} appName={vi.appName} tenantCode={tenantCode} onSignedIn={signedIn} />}
    </>
  );
}
