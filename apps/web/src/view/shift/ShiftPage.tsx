// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:01 PM Johnny Chu - Chu Hoàng Anh] L1-CA — VIEW trang Ca bán (#/ca) và hộp Mở ca / Chốt ca trên màn bán: cùng một ShiftPanel. ADAPT open-pos@104b3075:react/src/features/shift/ShiftDialog.tsx.
import { useMemo } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Sheet } from '@bizcity/web-shell/ui-kit';
import { useCounter } from '../../controller/sale/useCounter';
import { useOffline, useOfflineAt } from '../../controller/offline/useOffline';
import { useShift } from '../../controller/shift/useShift';
import { useSaleT } from '../../i18n/sale';
import type { KeyedCall } from '../../model/http';
import { saleApi, type Identity } from '../../model/sale/api';
import type { Fmt } from '../../model/sale/money';
import { CounterFrame, type CounterPageProps } from '../sale/CounterFrame';
import { ShiftPanel } from './ShiftPanel';

const NOTHING = () => undefined;
interface Props { call: KeyedCall; quay: string; who: Identity | null; counter: string; t: ShellT; f: Fmt }

export function ShiftPage({ call, identity, onSignedOut }: CounterPageProps & { identity?: Identity }) {
  const c = useCounter(useMemo(() => saleApi(call), [call]), identity);
  const { t, f } = useSaleT();
  return (
    <CounterFrame c={c} here="shift" call={call} onSignedOut={onSignedOut} t={t} f={f}>
      {(quay) => <main className="ks-orders"><OnPage key={quay} call={call} quay={quay} who={c.who} counter={c.counterName ?? quay} t={t} f={f} /></main>}
    </CounterFrame>
  );
}

function OnPage({ call, quay, ...p }: Props) {
  useOfflineAt(useOffline(call).net, p.who, quay, NOTHING); // mở thẳng trang này vẫn thấy và gửi được đơn mất mạng
  const x = useShift(call, quay, p.who);
  return <><h1 className="ks-h1">{t0(x, p.t)}</h1><ShiftPanel x={x} {...p} /></>;
}
/** Vừa chốt xong vẫn là Chốt ca, để in phiếu. */
const t0 = (x: ReturnType<typeof useShift>, t: ShellT) => t(x.report || x.shift ? 'shift_close_title' : x.shift === null ? 'shift_open_title' : 'shift_screen');

export function ShiftSheet({ call, quay, onChange, onClose, ...p }: Props & { onChange: () => void; onClose: () => void }) {
  const x = useShift(call, quay, p.who, onChange);
  return <Sheet open title={t0(x, p.t)} onClose={onClose}><ShiftPanel x={x} {...p} onOpened={onClose} /></Sheet>;
}
