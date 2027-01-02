// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-01 11:35 PM Johnny Chu - Chu Hoàng Anh] P1-4 — VIEW khung quản trị: menu + ScreenRenderer của web-shell + chân trang Open Silk. Bốn trạng thái: đang tải / lỗi / không quyền / có dữ liệu.
//   Màn bán (checkout) KHÔNG đi qua đây — là màn chuyên dụng riêng ở P3 (ADR-0006).
import { useMemo, useState } from 'react';
import { ScreenRenderer, type ScreenRoute } from '@bizcity/web-shell/components';
import { OpenSilkFooter } from '@bizcity/web-shell/footer';
import { SignOutButton } from '@bizcity/web-shell/auth-screen';
import { ScreenStyles } from '@bizcity/web-shell/screen-css';
import { BASE_CSS } from './shell/kiot-css';
import { useShell } from '../controller/useShell';
import { AdminAsksContext } from '../controller/shell/admin-asks';
import { adminMeta, asksOf, moneyInput } from '../model/admin-form';
import type { KeyedCall } from '../model/http';
import { hashOf, SALE_HASH } from '../model/route';
import { vi } from '../i18n/vi';
import './admin/AskButtons';
import { LedgerConnectForm } from './ledger/LedgerConnectForm';

const LEDGER_SCREEN = 'kiot.ket-noi-ke-toan';

// [2026-12-26 11:59 PM Johnny Chu - Chu Hoàng Anh] SR-K1B — onSignedOut: có khi đăng nhập thật ⇒ nút Đăng xuất của lõi (thu hồi phiên ở máy chủ trước)
export function App({ call, onSignedOut }: { call: KeyedCall; onSignedOut?: () => void }) {
  const { menu, screen, meta, route, error, go } = useShell(call);
  const [saves, setSaves] = useState(0);
  // [2027-01-02 05:32 PM Johnny Chu - Chu Hoàng Anh] GIA-GO-TAY, MAT-HANG-SUA, MAT-HANG-HOI — chỗ lõi còn thiếu, xem model/admin-form.ts; ô tiền gõ kiểu Việt Nam đổi về số chuẩn ngay trước khi gửi
  const editing = route.view === 'form' && Boolean(route.id), shown = useMemo(() => (meta ? adminMeta(meta, editing) : meta), [meta, editing]);
  const send = useMemo<KeyedCall>(() => (id, input, opts) => call(id, moneyInput(meta, id, input), opts), [call, meta]);
  const reload = () => setSaves((n) => n + 1), asks = useMemo(() => ({ asks: meta ? asksOf(meta) : [], reload }), [meta]);
  /** Form sửa nằm trên trang chi tiết; đóng form thì dựng lại trang đó để đọc số vừa lưu. */
  const onRoute = (r: ScreenRoute) => { if (route.view === 'form' && r.view === 'detail') reload(); go(r); };
  return (
    <div className="kiot-app">
      {/* [2026-12-01 11:50 PM Johnny Chu - Chu Hoàng Anh] P1-4 — token bizcity_ux@1 + ui-kit của web-shell: thiếu token thì viền ô nhập, nút không có màu */}
      <style>{BASE_CSS}</style>
      <ScreenStyles />
      <header className="kiot-top"><b>{vi.appName}</b> <span className="kiot-sub">{vi.adminSubtitle}</span>{onSignedOut ? <SignOutButton call={call} onSignedOut={onSignedOut} /> : null}</header>
      <nav className="kiot-nav" aria-label={vi.menu}>
        {/* [2026-12-27 11:15 AM Johnny Chu - Chu Hoàng Anh] P3-2 */}<a href={SALE_HASH}>{vi.sale}</a>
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
          : <>
              {/* [2026-12-27 03:38 PM Johnny Chu - Chu Hoàng Anh] P4-3 — form sinh tự động của lõi trả lại giá trị vừa nhập nên khoá API có form riêng; lưu xong thì đọc lại danh sách */}
              {screen === LEDGER_SCREEN && route.view === 'list' ? <LedgerConnectForm call={call} onSaved={reload} /> : null}
              <AdminAsksContext.Provider value={asks}><ScreenRenderer key={`${screen}:${saves}`} meta={shown!} call={send} route={route} onRoute={onRoute} /></AdminAsksContext.Provider>
            </>}
      </main>
      <OpenSilkFooter call={call} />
    </div>
  );
}
