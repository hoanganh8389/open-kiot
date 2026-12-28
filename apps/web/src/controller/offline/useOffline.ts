// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:06 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3 — CONTROLLER bán khi mất mạng: một bộ điều phối cho cả trang, nhịp thử nối lại 15 giây, gửi bù 20 giây, giữ gói và dải số 2 phút (hỏng thì 1 phút). Theo open-pos@104b3075:react/src/features/fallback/{store.ts,FallbackBanner.tsx}.
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { openLocalStore } from '../../core-candidate/local-store';
import { openOutboxStore } from '../../core-candidate/outbox-store';
import { clockSkew } from '../../model/clock';
import { newId, type KeyedCall } from '../../model/http';
import { offlineEngine, startView, type OfflineEngine, type OfflineRow, type OfflineView } from '../../model/offline/engine';
import { PROBE_MS, REPLAY_MS } from '../../model/offline/mode';
import { offlineApi } from '../../model/offline/offline-api';
import { saleApi, type Identity, type SaleApi } from '../../model/sale/api';
import type { PaperVoucher } from '../../model/sale/split';
import { useShopInfo } from '../print/shop-info';
import { useTabShown } from '../shell/usePageTabs';

export const KEEP_MS = 120_000;
/** Lúc bán dự phòng không nhận voucher giấy. */
export const NO_PAPERS: PaperVoucher[] = [];
const RETRY_KEEP_MS = 60_000;
const serverNow = () => Date.now() + clockSkew();

/** Mã máy để máy chủ nhận lại đúng số của máy này; không phải bí mật. */
function deviceId(): string {
  const k = 'open-kiot:ma-may';
  try { const old = localStorage.getItem(k); if (old) return old; const id = newId(); localStorage.setItem(k, id); return id; } catch { return newId(); /* nuot-loi: không nhớ được thì mã mới, số trả lại bị bỏ */ }
}
const engines = new WeakMap<KeyedCall, OfflineEngine>();
function engineOf(call: KeyedCall): OfflineEngine {
  let e = engines.get(call);
  if (!e) engines.set(call, (e = offlineEngine({ call, kv: openLocalStore('open-kiot-mat-mang', 'kho'), outbox: openOutboxStore<OfflineRow>('open-kiot-gui-bu'), now: serverNow, newId, device: deviceId(), ...(globalThis.navigator?.locks ? { locks: navigator.locks } : {}) })));
  return e;
}

export { offlineBlock, type OfflineBlock } from '../../model/offline/allowed';
export interface Net extends OfflineView { engine: OfflineEngine }
export function useOffline(call: KeyedCall): { api: SaleApi; net: Net } {
  const engine = useMemo(() => engineOf(call), [call]);
  const view = useSyncExternalStore(engine.subscribe, engine.view, () => startView);
  return { api: useMemo(() => offlineApi(saleApi(call), engine, serverNow), [call, engine]), net: useMemo(() => ({ ...view, engine }), [view, engine]) };
}

/** Gắn người và quầy đang đứng, chạy các nhịp nền. Đổi chế độ thì tính lại giỏ: khuyến mại lúc có mạng do máy chủ tính (POS-UIA-315). */
export function useOfflineAt(net: Net, who: Identity | null, quay: string | null, requote: () => void): void {
  const { engine, active, stale } = net, on = useShopInfo()?.offline_sale;
  useEffect(() => {
    if (on === undefined) return;
    engine.allow(on);
    if (on) void navigator.storage?.persist?.().catch(() => undefined); // xin trình duyệt đừng tự xoá đơn chờ gửi khi máy đầy
  }, [engine, on]);
  const tenantId = who?.tenantId, userId = who?.userId, shown = useTabShown();
  const place = useMemo(() => (tenantId && userId && quay ? { tenantId, userId, quay } : null), [tenantId, userId, quay]);
  useEffect(() => (place ? engine.join(place) : undefined), [engine, place]);
  useEffect(() => { if (place && shown) engine.front(place); }, [engine, place, shown]);
  useEffect(() => {
    const back = () => { void engine.probe(); void engine.push(); };
    const probe = setInterval(() => void engine.probe(), PROBE_MS), push = setInterval(() => void engine.push(), REPLAY_MS);
    addEventListener('online', back);
    return () => { clearInterval(probe); clearInterval(push); removeEventListener('online', back); };
  }, [engine]);
  useEffect(() => { const keep = setInterval(() => void engine.keep(), stale ? RETRY_KEEP_MS : KEEP_MS); return () => clearInterval(keep); }, [engine, stale]);
  const was = useRef(active);
  useEffect(() => { if (was.current !== active) { was.current = active; requote(); } }, [active, requote]);
}
