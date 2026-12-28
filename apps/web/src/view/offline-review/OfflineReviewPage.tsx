// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:30 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — VIEW danh sách đơn bán lúc mất mạng cho quản lý: đơn chờ duyệt đứng trước, đã thu cạnh số tính lại, lý do lệch; bấm dòng để xem và duyệt.
import { useMemo, useState } from 'react';
import { todayIso } from '@bizcity/web-shell/date-model';
import { DataGrid, DataGridStyles, type Column } from '@bizcity/web-shell/data-grid';
import { DateRange, FilterKitStyles } from '@bizcity/web-shell/filter-kit';
import { dateTime } from '@bizcity/web-shell/format';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Badge, Btn, State } from '@bizcity/web-shell/ui-kit';
import { pendingReview } from '../../controller/offline-review/pending';
import { useCounter } from '../../controller/sale/useCounter';
import { useFresh } from '../../controller/useFresh';
import { useSaleT } from '../../i18n/sale';
import { quickRange } from '../../model/fund/rules';
import { offlineReviewApi, PERM_APPROVE, whyOf, gapOf, type Filter, type OfflineOrder } from '../../model/offline-review/api';
import { saleApi, type Identity } from '../../model/sale/api';
import { cashierError } from '../../model/sale/errors';
import { showMoney, type Fmt } from '../../model/sale/money';
import { CounterFrame, type CounterPageProps } from '../sale/CounterFrame';
import { OrderViews } from './OrderViews';
import { ReviewSheet } from './ReviewSheet';
import { gapText, statusText } from './text';

const TONE = { pending: 'warning', approved: 'success', '': undefined } as const;

export function OfflineReviewPage({ call, identity, onSignedOut }: CounterPageProps & { identity?: Identity }) {
  const c = useCounter(useMemo(() => saleApi(call), [call]), identity), { t, f } = useSaleT(), api = useMemo(() => offlineReviewApi(call), [call]);
  const [filter, setFilter] = useState<Filter>(() => ({ status: 'pending', unverified: false, ...quickRange('7', todayIso()) })), [open, setOpen] = useState<OfflineOrder | null>(null), [done, setDone] = useState<string | null>(null);
  const canApprove = Boolean(c.who?.permissions?.includes(PERM_APPROVE));
  const list = useFresh(c.who ? JSON.stringify([c.who.userId, filter]) : null, async () => { const got = await api.list(filter); if (canApprove) pendingReview.put(got.pending); return got; });
  const change = (part: Partial<Filter>) => { setDone(null); setFilter((x) => ({ ...x, ...part })); };
  const leave = () => { setOpen(null); list.again(); };
  const e = list.error ? cashierError(list.error, [], t, f) : null, data = list.data;
  return (
    <CounterFrame c={c} here="orders" call={call} onSignedOut={onSignedOut} anyCounter t={t} f={f}
      overlay={open ? <ReviewSheet key={open.sale_id} o={open} scope={c.scope} canApprove={canApprove} approve={api.approve} onDone={(o) => { setDone(o.sale_no); leave(); }} onUnsure={leave} onClose={() => setOpen(null)} t={t} f={f} /> : null}>
      {() => (
        <main className="ks-orders">
          <DataGridStyles /><FilterKitStyles />
          <OrderViews here="offline" t={t} />
          <div className="ks-filters">
            <label className="bz-field">{t('mm_status')}<select value={filter.status} onChange={(x) => change({ status: x.target.value as Filter['status'] })}>{(['pending', 'approved', 'all'] as const).map((s) => <option key={s} value={s}>{t(`mm_show.${s}`)}</option>)}</select></label>
            {filter.status === 'pending' ? null : <DateRange from={filter.from} to={filter.to} remember={false} onChange={(from, to) => change({ from, to })} />}
            <label><input type="checkbox" checked={filter.unverified} onChange={(x) => change({ unverified: x.target.checked })} /> {t('mm_unverified_only')}</label>
            <Btn disabled={list.busy} onClick={list.again}>{t(list.busy ? 'o_refreshing' : 'o_refresh')}</Btn>
          </div>
          {done ? <p role="status">{t('mm_approved', { no: done })}</p> : null}
          {e ? <State kind="error" error={{ message: t('mm_failed'), hint: e.title, code: e.code }} action={<Btn tone="primary" onClick={list.again}>{t('retry')}</Btn>} /> : null}
          {data?.truncated ? <p className="ks-warn" role="alert">{t('mm_truncated', { n: data.items.length })}</p> : null}
          {data ? data.items.length ? <DataGrid rows={data.items} columns={columnsOf(t, f)} rowKey={(o) => o.sale_id} storageKey="kiot.don-mat-mang" format={f} onRowClick={setOpen} />
            : <State kind="empty" title={t(filter.status === 'pending' && !filter.unverified ? 'mm_none_pending' : 'mm_none')} /> : e ? null : <State kind="loading" title={t('mm_loading')} />}
        </main>
      )}
    </CounterFrame>
  );
}

const columnsOf = (t: ShellT, f: Fmt): Column<OfflineOrder>[] => [
  { key: 'sale_no', header: t('mm_no'), width: 150, render: (o) => <>{o.sale_no}{o.printed_no !== o.sale_no ? <><br /><small>{t('mm_printed')}: {o.printed_no}</small></> : null}</>, value: (o) => (o.printed_no === o.sale_no ? o.sale_no : `${o.sale_no} ${o.printed_no}`) },
  { key: 'created_at', header: t('mm_created'), width: 130, value: (o) => dateTime(o.created_at, f) },
  { key: 'quay', header: t('mm_counter'), width: 110, value: (o) => [o.quay, o.branch].filter(Boolean).join(' · ') },
  { key: 'cashier_name', header: t('mm_cashier'), width: 140, value: (o) => (o.seller_unverified ? `${o.cashier_name} · ${t('mm_unverified')}` : o.cashier_name), render: (o) => <>{o.cashier_name}{o.seller_unverified ? <> <Badge tone="warning">{t('mm_unverified')}</Badge></> : null}</> },
  { key: 'total', header: t('mm_collected'), type: 'money', width: 105, value: (o) => Number(o.total), render: (o) => showMoney(o.total, f) },
  { key: 'recomputed_total', header: t('mm_recomputed'), type: 'money', width: 120, value: (o) => (o.recomputed_total === null ? null : Number(o.recomputed_total)), render: (o) => (o.recomputed_total === null ? '—' : showMoney(o.recomputed_total, f)) },
  { key: 'gap', header: t('mm_gap'), width: 125, value: (o) => gapText(o, t, f), render: (o) => { const g = gapOf(o); return g !== null && g !== '0' ? <b>{gapText(o, t, f)}</b> : gapText(o, t, f); } },
  { key: 'why', header: t('mm_why_title'), width: 300, value: (o) => o.reasons.map((r) => whyOf(r, t)).join('. ') },
  { key: 'review_status', header: t('mm_status'), width: 120, value: (o) => statusText(o, t), render: (o) => <Badge tone={TONE[o.review_status]}>{statusText(o, t)}</Badge> },
  { key: 'decided', header: t('mm_decided'), width: 170, value: (o) => [o.decided_by_name, o.note].filter(Boolean).join(' · ') },
];
