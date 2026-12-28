// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:50 PM Johnny Chu - Chu Hoàng Anh] L1-TRA — CONTROLLER màn Hoàn hàng: phiếu trong khoảng ngày, và hộp Hoàn hàng của một đơn (một lần mở = một khoá, gửi lại không thành hai phiếu).
import { useMemo, useState } from 'react';
import { todayIso } from '@bizcity/web-shell/date-model';
import type { KeyedCall } from '../../model/http';
import { returnsApi, type Returnable, type ReturnBody, type ReturnDone, type ReturnsFound } from '../../model/returns/api';
import { approvalApi, type RequestBody, type ReturnRequest } from '../../model/return-approval/api';
import { returnOf } from '../../model/route';
import { saleApi, type Identity } from '../../model/sale/api';
import { useCounter } from '../sale/useCounter';
import { useLoaded } from '../useLoaded';
import { useSend } from '../useSend';

export function useReturns(call: KeyedCall, hash: string, known?: Identity) {
  const api = useMemo(() => returnsApi(call), [call]);
  const counter = useCounter(useMemo(() => saleApi(call), [call]), known);
  const [range, setRange] = useState(() => { const d = todayIso(); return { from: d, to: d }; });
  const [turn, setTurn] = useState(0);
  const list = useLoaded<ReturnsFound>(counter.quay ? JSON.stringify([range, turn]) : null, () => api.list(range.from, range.to));
  return { ...counter, call, api, range, setRange: (from: string, to: string) => { if (from && to) setRange({ from, to }); }, list, turn, order: returnOf(hash), refresh: () => setTurn((n) => n + 1) };
}
export type Returns = ReturnType<typeof useReturns>;

/** Phiếu hoàn đã rời máy: nội dung gửi, kèm số đang hiện lúc bấm để mở lại hộp vẫn thấy đúng lần đó (đơn có thể đã trừ phần này rồi). */
export interface SentReturn { body: ReturnBody; rows: Record<string, { qty: string; refund: string }>; total: string }

export function useReturnForm(r: Returns, quay: string, saleNo: string, saleId: string | null) {
  const { api } = r;
  const [done, setDone] = useState<ReturnDone | null>(null), [seen, setSeen] = useState(0);
  const got = useLoaded<Returnable>(JSON.stringify([saleNo, saleId, seen]), () => api.load(saleNo, saleId, quay)).got;
  const send = useSend<SentReturn, ReturnDone>(`${r.scope}:hoan:${saleNo.toUpperCase()}`, (b, key) => api.create(b.body, key), (x) => { setDone(x); r.refresh(); });
  // [2026-12-28 12:26 AM Johnny Chu - Chu Hoàng Anh] L2-TRA-DUYET-MAN — gửi yêu cầu duyệt xong thì đọc lại đơn: hộp sang bước chờ duyệt
  const again = () => setSeen((n) => n + 1), ask = useSend<RequestBody, ReturnRequest>(`${r.scope}:xin-tra:${saleNo.toUpperCase()}`, (b, key) => approvalApi(r.call).send(b, key), again);
  return { got, done, send, ask, again };
}
