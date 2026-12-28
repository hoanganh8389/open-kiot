// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 11:55 AM Johnny Chu - Chu Hoàng Anh] L1-BILL — VIEW màn Đơn hàng của quầy: khoảng ngày, bảng lọc theo cột có dòng cộng, bấm dòng xem chi tiết. ADAPT open-pos@104b3075:react/src/features/orders/OrdersPage.tsx trên DataGrid + DateRange của lõi.
import { useRef, useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { date, dateTime } from '@bizcity/web-shell/format';
import { DataGrid, DataGridStyles, type Column } from '@bizcity/web-shell/data-grid';
import { DateRange, FilterKitStyles } from '@bizcity/web-shell/filter-kit';
import { Btn, State } from '@bizcity/web-shell/ui-kit';
import { isLedger, LEDGER_SOURCE } from '../../model/orders/ledger'; // L2-BH10
import { useOrders, type Orders } from '../../controller/orders/useOrders';
import { useSaleT } from '../../i18n/sale';
import { ORDER_STATES, type OrderRow, type OrderState, type Printed } from '../../model/orders/api';
import { ORDERS_HASH, orderHash, sellNextHash, sellToHash } from '../../model/route';
import type { Identity } from '../../model/sale/api';
import { cashierError } from '../../model/sale/errors';
import { codeText, countText, customerText, orderSheet, owedOf, paidBy, paidOf, SHEET_WIDTHS, sheetName, sumsOf } from '../../model/orders/list';
import { showMoney, showQty, sign, type Fmt } from '../../model/sale/money';
import { writeBook, XLSX } from '../../model/xlsx';
import { CounterFrame, type CounterPageProps } from '../sale/CounterFrame';
import { saveFile } from '../save-file';
import { OrderViews } from '../offline-review/OrderViews'; // P-OFF-DUYET-MAN
import { PrintNotice } from '../print/PrintNotice';
import { LedgerSheet } from './LedgerSheet';
import { OrderSheet } from './OrderSheet';
import { QrSheet } from './QrSheet';

export function OrdersPage({ call, identity, hash, onSignedOut }: CounterPageProps & { identity?: Identity; hash: string }) {
  const o = useOrders(call, hash, identity);
  const { t, f } = useSaleT();
  // [2026-12-28 12:36 AM Johnny Chu - Chu Hoàng Anh] L2-DHQL — nguồn bán, xuất Excel đúng các dòng đang lọc ở hàng lọc cột (OrdersPage.tsx:51)
  const shown = useRef<OrderRow[]>([]), [note, setNote] = useState<string | null>(null);
  const exportRows = () => {
    const got = o.list.got, rows = got && 'data' in got && got.data.rows.length > 0 ? shown.current : [];
    if (rows.length === 0) { setNote('ol_export_none'); return; }
    try {
      saveFile({ filename: sheetName(o.range.from, o.range.to, new Date()), content_type: XLSX, content: writeBook(t('ol_sheet'), orderSheet(rows, t, f), SHEET_WIDTHS) });
      setNote(null);
    } catch { setNote('ol_export_failed'); } // nuot-loi: màn báo câu không xuất được
  };
  return (
    <CounterFrame c={o} here="orders" call={call} onSignedOut={onSignedOut} t={t} f={f}
      overlay={o.qrOpen
        ? <QrSheet api={o.api} order={o.qrOpen} canCancel={o.canCancel} onPaid={o.leaveQr} onCancelled={o.leaveQr} onClose={o.leaveQr} t={t} f={f} />
        : o.ledger.docId ? <LedgerSheet l={o.ledger} onClose={() => { location.hash = ORDERS_HASH; }} t={t} f={f} />
        : <OrderSheet o={o} onClose={() => { location.hash = ORDERS_HASH; }} t={t} f={f} />}>
      {() => (
        <main className="ks-orders">
          <DataGridStyles /><FilterKitStyles /><PrintNotice t={t} />
          <OrderViews here="all" t={t} />
          <div className="ks-filters">
            <DateRange from={o.range.from} to={o.range.to} remember={false} onChange={o.setRange} />
            <label className="bz-field">{t('o_state')}<select value={o.state} onChange={(e) => o.setState(e.target.value as OrderState | '')}><option value="">{t('o_status_all')}</option>{ORDER_STATES.map((x) => <option key={x} value={x}>{t(`state.${x}`)}</option>)}</select></label>
            <label className="bz-field">{t('source')}<select value={o.source} onChange={(e) => o.setSource(e.target.value)}><option value="">{t('ol_source_all')}</option>{o.sources.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}{o.ledger.linked || o.source === LEDGER_SOURCE ? <option value={LEDGER_SOURCE}>{t('ol_kt.source')}</option> : null}</select></label>
            <label className="bz-field">{t('ol_printed')}<select value={o.printed} onChange={(e) => o.setPrinted(e.target.value as Printed)}>{(['', 'yes', 'no'] as const).map((x) => <option key={x} value={x}>{t(`ol_printed.${x || 'all'}`)}</option>)}</select></label>
            <Btn disabled={o.list.busy} onClick={o.refresh}>{t(o.list.busy ? 'o_refreshing' : 'o_refresh')}</Btn>
            <Btn disabled={o.list.busy} onClick={exportRows}>{t('ol_export')}</Btn>
          </div>
          {note ? <p className="ks-warn" role="alert">{t(note)}</p> : null}
          {o.ledger.note ? <p className="ks-ledger-note" role="status">{t(o.ledger.note.key, o.ledger.note.from ? { from: date(o.ledger.note.from, f) } : {})}</p> : null}
          <Table o={o} shown={shown} t={t} f={f} />
        </main>
      )}
    </CounterFrame>
  );
}

function Table({ o, shown, t, f }: { o: Orders; shown: { current: OrderRow[] }; t: ShellT; f: Fmt }) {
  const got = o.list.got;
  if (!got) return <State kind="loading" title={t('o_loading')} />;
  if ('error' in got) {
    const e = cashierError(got.error, [], t, f);
    return <State kind="error" error={{ message: t('o_failed'), hint: e.title, code: e.code }} action={<Btn tone="primary" onClick={o.refresh}>{t('retry')}</Btn>} />;
  }
  const { rows, truncated, total: all } = got.data;
  if (rows.length === 0) return <State kind="empty" title={t('o_none')} />;
  const total = (r: OrderRow[], key: 'total' | 'paid' | 'owed', id: string) => <b data-testid={id}>{showMoney(sumsOf(r)[key], f)}</b>;
  const columns: Column<OrderRow>[] = [
    { key: 'stt', header: t('stt'), width: 45, value: (r) => rows.indexOf(r) + 1 },
    { key: 'sale_no', header: t('o_code'), type: 'code', width: 185, value: (r) => codeText(r, t), footer: (r) => <span title={r.some(isLedger) ? t('ol_kt.not_summed') : undefined}>{countText(r, t, 'o_count')}</span> },
    { key: 'partner_name', header: t('o_customer'), width: 140, value: (r) => customerText(r, t) },
    { key: 'partner_phone', header: t('o_phone'), width: 105 },
    { key: 'payments', header: t('o_status'), width: 160, value: (r) => paidBy(r, t) },
    { key: 'total', header: t('o_total'), type: 'money', width: 95, value: (r) => Number(r.total), footer: (r) => total(r, 'total', 'orders-total') },
    { key: 'paid_total', header: t('o_paid'), type: 'money', width: 95, value: (r) => Number(paidOf(r)), render: (r) => showMoney(paidOf(r), f), footer: (r) => total(r, 'paid', 'orders-paid') },
    { key: 'debt', header: t('o_unpaid'), type: 'money', width: 95, value: (r) => Number(owedOf(r)), render: (r) => <span className={sign(owedOf(r)) > 0 ? 'ks-owed' : undefined}>{showMoney(owedOf(r), f)}</span>, footer: (r) => total(r, 'owed', 'orders-unpaid') },
    { key: 'items', header: t('o_items'), type: 'number', width: 65, value: (r) => Number(r.items), footer: (r) => showQty(sumsOf(r).items, f) },
    { key: 'created_at', header: t('o_created'), width: 130, value: (r) => dateTime(r.created_at, f) },
    { key: 'created_by_name', header: t('o_staff'), width: 90 },
    { key: 'source_name', header: t('source'), width: 100 },
    { key: 'print_count', header: t('ol_printed'), width: 80, value: (r) => (r.ledger ? '' : r.print_count ? t('ol_printed.times', { n: r.print_count }) : t('ol_printed.no')) },
    { key: 'next', header: '', width: 90, render: (r) => (r.partner_phone && r.ledger?.partner_code !== ''
      ? <Btn size="sm" title={t('next_sale_hint')} aria-label={t('next_sale_for', { name: r.partner_name })} onClick={(e) => { e.stopPropagation(); location.hash = r.ledger ? sellToHash(r.ledger.partner_code) : sellNextHash(r.sale_id); }}>{t('next_sale')}</Btn>
      : <span title={t('next_none')}>-</span>) },
  ];
  return (
    <>
      {truncated ? <p className="ks-warn" role="alert">{t('o_cut', { n: rows.filter((r) => !isLedger(r)).length, total: all })}</p> : null}
      <DataGrid rows={rows} columns={columns} rowKey={(r) => r.sale_id} storageKey="kiot.don-hang" rowClassName={(r) => (isLedger(r) ? 'ks-ledger-row' : '')} viewRef={shown} emptyText={t('ol_no_match')} format={f} onRowClick={(r) => { location.hash = orderHash(r.sale_id); }} />
    </>
  );
}
