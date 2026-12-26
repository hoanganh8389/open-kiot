// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-01 11:35 PM Johnny Chu - Chu Hoàng Anh] P1-4 — điểm vào web: lấy bảng tuyến từ API (/api/v1/system/core-routes), dựng action-client của web-shell.
//   Máy dev: khoá kiotdev_ qua VITE_KIOT_DEV_KEY (API phải bật KIOT_DEV_AUTH=1). Đăng nhập thật thay thế ở việc P1-9 — không đưa khoá vào bản build thật.
import { createRoot } from 'react-dom/client';
import { createHttpCall } from '@bizcity/web-shell/action-client';
import { App } from './view/App';
import { AuthGate } from './view/AuthGate';
import './app.css';

const el = document.getElementById('app')!;
const devKey = import.meta.env.VITE_KIOT_DEV_KEY as string | undefined;

// [2026-12-26 11:59 PM Johnny Chu - Chu Hoàng Anh] SR-K1B — không có khoá dev ⇒ đăng nhập thật bằng màn của lõi (core.auth.*). Khoá dev chỉ cho máy dev (API cấm KIOT_DEV_AUTH khi production).
//   Không dùng await ở mức trên cùng: đích build (es2020) không hỗ trợ — bản trước build hỏng vì đúng chỗ này.
async function start() {
  const routes = await fetch('/api/v1/system/core-routes').then((r) => r.json());
  if (devKey) {
    const call = createHttpCall(routes, { headers: () => ({ 'x-api-key': devKey }) });
    createRoot(el).render(<App call={call} />);
  } else {
    createRoot(el).render(<AuthGate routes={routes} tenantCode={import.meta.env.VITE_KIOT_TENANT as string | undefined} />);
  }
}
void start();
