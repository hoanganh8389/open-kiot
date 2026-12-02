// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// [2026-12-01 11:35 PM Johnny Chu - Chu Hoàng Anh] P1-4 — web dev 127.0.0.1:5180, /api chuyển sang API :8130 (cùng gốc ⇒ không CORS).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5180, strictPort: true, proxy: { '/api': 'http://127.0.0.1:8130' } },
});
