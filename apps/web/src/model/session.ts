// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-26 11:59 PM Johnny Chu - Chu Hoàng Anh] SR-K1B — phiên đăng nhập của web Kiot, phần thuần (không React): màn đăng nhập / đổi mật khẩu là của lõi (@bizcity/web-shell auth-screen),
//   Kiot chỉ quyết khung nào hiện và gắn vé vào mỗi lần gọi. Vé truy cập chỉ ở bộ nhớ; vé làm mới ở cookie HttpOnly do máy chủ đặt.
//   Gọi bị 401 (vé hết hạn) ⇒ làm mới MỘT lần rồi gọi lại; làm mới hỏng ⇒ về màn đăng nhập. Gọi core.auth.* không tự làm mới (tránh vòng lặp).
import type { Call } from '@bizcity/web-shell/components';
import { nextAfterSignIn, type LoginResult } from '@bizcity/web-shell/auth-model';

export type Stage =
  | { kind: 'checking' }
  | { kind: 'signin' }
  | { kind: 'change-password'; login: LoginResult }
  | { kind: 'app'; login: LoginResult };

/** Khung kế tiếp sau khi có kết quả đăng nhập (mật khẩu tạm ⇒ bắt đổi trước khi vào app). */
export function stageAfter(r: LoginResult): Stage {
  return nextAfterSignIn(r) === 'change-password' ? { kind: 'change-password', login: r } : { kind: 'app', login: r };
}

const isUnauthorized = (e: unknown) => {
  const x = e as { status?: number; code?: string } | null;
  return x?.status === 401 || x?.code === 'UNAUTHORIZED';
};

export interface SessionCallOptions {
  /** Dựng hàm gọi có vé (null = chưa đăng nhập). */
  makeCall: (token: string | null) => Call;
  getToken: () => string | null;
  /** Làm mới bằng cookie; trả null khi không làm mới được. */
  refresh: () => Promise<LoginResult | null>;
  onToken: (r: LoginResult) => void;
  onExpired: () => void;
}

/** Hàm gọi cho cả app: gắn vé hiện hành; 401 ⇒ làm mới một lần rồi gọi lại. */
export function createSessionCall(o: SessionCallOptions): Call {
  return async (id, input) => {
    try {
      return await o.makeCall(o.getToken())(id, input);
    } catch (e) {
      if (!isUnauthorized(e) || id.startsWith('core.auth.')) throw e;
      const r = await o.refresh().catch(() => null);
      if (!r) { o.onExpired(); throw e; }
      o.onToken(r);
      return o.makeCall(r.accessToken)(id, input);
    }
  };
}

/** Khôi phục phiên khi mở / tải lại trang: cookie còn hạn ⇒ vé mới; không ⇒ null (hiện màn đăng nhập). */
export async function restore(call: Call): Promise<LoginResult | null> {
  try { return (await call('core.auth.refresh', {})) as LoginResult; } catch { return null; }
}
