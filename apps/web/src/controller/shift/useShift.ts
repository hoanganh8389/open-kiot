// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 12:58 PM Johnny Chu - Chu Hoàng Anh] L1-CA — CONTROLLER ca của một quầy: tải số liệu, mở ca, chốt ca, việc còn giữ trên máy. ADAPT open-pos@104b3075:react/src/features/shift/ShiftPage.tsx.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { newId, type KeyedCall } from '../../model/http';
import { cartScope } from '../../model/sale/cart';
import type { Identity } from '../../model/sale/api';
import { sum } from '../../model/sale/money';
import { stockApi } from '../../model/stock/api';
import { saleApi } from '../../model/sale/api';
import { shiftApi, type CloseBody, type ShiftReport, type ShiftSummary } from '../../model/shift/api';
import { useTabReturn } from '../shell/usePageTabs';
import { peekCart } from '../sale/useCart';
import { useOffline } from '../offline/useOffline'; // L1-MAT-MANG-4

/** Trên máy này: hoá đơn còn giữ (chuyển ca sau) và đơn đã gửi mà chưa rõ kết quả (tiền có thể đã nằm trong két). */
export interface OnMachine { held: number; unsure: number; unsureTotal: string }
const NOTHING: OnMachine = { held: 0, unsure: 0, unsureTotal: '0' };

export function useShift(call: KeyedCall, quay: string, who: Identity | null, onChange?: () => void) {
  const api = useMemo(() => shiftApi(call), [call]);
  const [shift, setShift] = useState<ShiftSummary | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ShiftReport | null>(null);
  const [machine, setMachine] = useState(NOTHING);
  const [turn, setTurn] = useState(0);
  /** Một biểu mẫu = một khoá: mất mạng rồi bấm lại vẫn là một lần mở / một lần chốt. */
  const key = useRef(newId());
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  useTabReturn(reload);
  // đơn mất mạng vừa về máy chủ (gửi tay hay tự gửi) thì số liệu ca đã đổi
  const { net } = useOffline(call), left = net.left.waiting + net.left.refused, before = useRef(left);
  useEffect(() => { if (left < before.current) reload(); before.current = left; }, [left, reload]);

  useEffect(() => {
    let off = false;
    setLoadError(null);
    api.current(quay).then((s) => { if (!off) setShift(s); }, (e: unknown) => { if (!off) setLoadError(e); });
    if (who) void peekCart(cartScope({ tenantId: who.tenantId, userId: who.userId, quay })).then((s) => {
      if (off) return;
      const unsure = s.tabs.filter((t) => t.attempt);
      setMachine({ held: s.tabs.filter((t) => t.lines.length > 0 && !t.attempt).length, unsure: unsure.length, unsureTotal: sum(unsure.map((t) => t.attempt!.body.expected_total)) });
    }, () => undefined);
    return () => { off = true; };
  }, [api, quay, who, turn]);

  const run = async (work: () => Promise<void>): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try { await work(); key.current = newId(); onChange?.(); return true; } catch (e) {
      setError(e);
      if ((e as { status?: number }).status === 409) reload(); // ca đã đổi ở nơi khác hoặc vừa có việc dở ⇒ lấy số mới
      return false;
    } finally { setBusy(false); }
  };
  return {
    shift, report, loadError, error, busy, machine, reload, net,
    open: (cash: string) => run(async () => { setShift(await api.open(quay, cash, key.current)); }),
    close: (body: CloseBody) => run(async () => { setReport(await api.close(body, key.current)); setShift(null); }),
    /** Tồn hiện tại ở kho của quầy, cho Excel tồn kho cuối ca. */
    stock: async () => {
      const kho = (await saleApi(call).counters()).find((c) => c.code === quay)?.kho ?? '';
      return { kho, rows: (await stockApi(call).at(kho, (report ?? shift)?.chi_nhanh ?? '')).rows };
    },
    /** Xem xong kết quả ⇒ mở ca mới. */
    done: () => setReport(null),
  };
}
export type ShiftState = ReturnType<typeof useShift>;
