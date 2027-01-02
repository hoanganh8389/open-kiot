// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 04:16 PM Johnny Chu - Chu Hoàng Anh] L1-QUAY — CONTROLLER phím tắt của màn bán (F2, F4, F7, F8, F9). Tách từ useSale.ts; một bộ nghe duy nhất, luôn dùng bản mới nhất của `on`.
import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { commandOf, type Command } from '../../model/sale/shortcut';

export function useSaleKeys(on: (c: Command) => void, ready: boolean) {
  const latest = useRef<(e: KeyboardEvent) => void>(() => {});
  latest.current = (e) => {
    const c = commandOf(e);
    if (!c || !ready) return;
    e.preventDefault();
    // [2027-01-02 05:32 PM Johnny Chu - Chu Hoàng Anh] CHOT-SL — ô trong bảng hàng chỉ ghi vào giỏ khi mất con trỏ: bấm phím thanh toán lúc đang gõ thì ghi số đó trước, để bước kiểm tồn thấy đúng số.
    const at = document.activeElement;
    if (c.do === 'pay' && at instanceof HTMLInputElement && at.closest('[data-cart]')) {
      flushSync(() => at.blur());
      if (at.getAttribute('aria-invalid') === 'true') return; // ô báo không đọc được thì sửa trước đã
    }
    on(c);
  };
  useEffect(() => {
    const hear = (e: KeyboardEvent) => latest.current(e);
    addEventListener('keydown', hear);
    return () => removeEventListener('keydown', hear);
  }, []);
}
