// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-01 11:35 PM Johnny Chu - Chu Hoàng Anh] P1-4 — điểm vào web: lấy bảng tuyến từ API (/api/v1/system/core-routes), dựng action-client của web-shell.
//   Máy dev: khoá kiotdev_ qua VITE_KIOT_DEV_KEY (API phải bật KIOT_DEV_AUTH=1). Đăng nhập thật thay thế ở việc P1-9 — không đưa khoá vào bản build thật.
// [2027-01-01 01:39 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — máy chủ không trả lời lúc tải lại trang thì lấy bảng tuyến đã lưu, không để trang trắng (POS-UIA-323).
import { createRoot } from 'react-dom/client';
import { httpCall } from './model/http';
import { bootRoutes } from './model/offline/boot-snapshot';
import { legacyHash, LEGACY_BASE } from './model/legacy-path';
import { Root } from './view/Root';
import { AuthGate } from './view/AuthGate';
import './phong-chu.css';
import './app.css';

// [2026-12-28 02:36 AM Johnny Chu - Chu Hoàng Anh] L1-DUONG-CU — đổi địa chỉ OpenPOS trước khi vẽ; giữ /pos/ để tải lại vẫn vào đúng thư mục đang phục vụ, và không để lại địa chỉ cũ trong lịch sử.
const moved = legacyHash(location.pathname, location.search, location.hash);
if (moved) history.replaceState(null, '', `${LEGACY_BASE}/${moved}`);

const el = document.getElementById('app')!;
const devKey = import.meta.env.VITE_KIOT_DEV_KEY as string | undefined;

// [2026-12-26 11:59 PM Johnny Chu - Chu Hoàng Anh] SR-K1B — không có khoá dev ⇒ đăng nhập thật bằng màn của lõi (core.auth.*). Khoá dev chỉ cho máy dev (API cấm KIOT_DEV_AUTH khi production).
//   Không dùng await ở mức trên cùng: đích build (es2020) không hỗ trợ — bản trước build hỏng vì đúng chỗ này.
async function start() {
  const routes = await bootRoutes((signal) => fetch('/api/v1/system/core-routes', signal ? { signal } : undefined));
  if (devKey) {
    // [2026-12-27 11:15 AM Johnny Chu - Chu Hoàng Anh] P3-2 — khoá dev không có dòng người dùng ở lõi nên core.auth.me không trả được: dùng danh tính cố định cho giỏ của máy dev
    const call = httpCall(routes, () => ({ 'x-api-key': devKey }));
    createRoot(el).render(<Root call={call} identity={{ tenantId: 'dev', tenantName: 'dev', userId: 'dev', userName: 'dev' }} />);
  } else {
    createRoot(el).render(<AuthGate routes={routes} tenantCode={import.meta.env.VITE_KIOT_TENANT as string | undefined} />);
  }
}
void start();
