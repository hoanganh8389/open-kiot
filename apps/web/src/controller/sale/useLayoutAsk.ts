// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 08:09 PM Johnny Chu - Chu Hoàng Anh] L2-KIEU-BAY — CONTROLLER câu hỏi kiểu bày màn bán: chỉ trên máy bàn, chỉ khi máy chủ bảo hỏi. Trả lời xong hay người khác đã trả lời thì đọc lại thông tin cửa hàng.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { newId, type KeyedCall } from '../../model/http';
import { shopInfoApi } from '../../model/print/shop';
import { DESKTOP_QUERY, saleLayoutApi, type LayoutChoice } from '../../model/settings/sale-layout';
import { shopInfo, useShopInfo } from '../print/shop-info';

const wide = (l: () => void) => { const m = matchMedia(DESKTOP_QUERY); m.addEventListener('change', l); return () => m.removeEventListener('change', l); };
export function useLayoutAsk(call: KeyedCall) {
  const shop = useShopInfo(), desktop = useSyncExternalStore(wide, () => matchMedia(DESKTOP_QUERY).matches);
  const [later, setLater] = useState(false), [picked, setPicked] = useState<LayoutChoice | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<unknown>(null), key = useRef({ of: '', id: '' });
  const open = Boolean(shop?.layout_ask) && desktop && !later;
  useEffect(() => {
    if (!open) return;
    // phím tắt của màn bán không được chạy sau lưng câu hỏi
    const hold = (e: KeyboardEvent) => { if (/^F\d{1,2}$/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); } };
    addEventListener('keydown', hold, true);
    return () => removeEventListener('keydown', hold, true);
  }, [open]);
  const save = async () => {
    if (!picked || busy) return;
    if (key.current.of !== picked) key.current = { of: picked, id: newId() }; // mất trả lời rồi bấm lại thì cùng khoá
    setBusy(true); setError(null);
    try { await saleLayoutApi(call).choose(picked, key.current.id); } catch (e) { setError(e); }
    try { shopInfo.set(await shopInfoApi(call).get()); } catch { /* nuot-loi: lỗi lúc lưu đã hiện trong hộp; lưu được mà đọc lại hỏng thì bấm lại nhận đúng câu trả lời cũ */ }
    setBusy(false);
  };
  return { open, picked, pick: setPicked, busy, error, save, close: () => setLater(true) };
}
