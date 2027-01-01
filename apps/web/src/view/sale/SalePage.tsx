// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:29 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-2 — xếp như mockup: khối tìm hàng, khối hoá đơn (dải hoá đơn + bảng), hàng dưới là khách hàng và tiền.
// [2026-12-27 11:13 AM Johnny Chu - Chu Hoàng Anh] P3-2 — VIEW màn bán: đầu trang, thanh tab, ô tìm, bảng dòng, khung thanh toán. Chỉ nhận dữ liệu từ useSale, không fetch.
import { useMemo, useState } from 'react';
import { Btn, State } from '@bizcity/web-shell/ui-kit';
import { useSale } from '../../controller/sale/useSale';
import { useSaleT } from '../../i18n/sale';
import { onlineBillOf, sellNextOf, sellToOf } from '../../model/route';
import type { Identity } from '../../model/sale/api';
import { cashierError } from '../../model/sale/errors';
import { saleError } from '../../model/returns/errors';
import { showMoney, sign } from '../../model/sale/money';
import { isWaiting } from '../../model/sale/qr';
import { PrintNotice } from '../print/PrintNotice';
import { QrSheet } from '../orders/QrSheet';
import { AfterSale } from './AfterSale';
import { useIssuer } from '../../controller/sale/useAfterSale';
import { einvoiceApi } from '../../model/einvoice/api';
import type { KeyedCall } from '../../model/http';
import { ClockWarning } from '../ClockWarning';
import { BrowseSheet } from './BrowseSheet';
import { CashSheet } from './CashSheet';
import { CounterFrame, type CounterPageProps } from './CounterFrame';
import { LinesTable } from './LinesTable';
import { PayPanel } from './PayPanel';
import { LimitNote } from './PromoPanel';
import { PromoSheet } from './PromoSheet';
import { SaleTabs } from './SaleTabs';
import { SaleToolbar } from './SaleToolbar';
import { CustomerBlock } from './CustomerBlock';
import { GiftSheet, LowerGiftSheet, ReasonSheet } from './ManualSheets';
import { SplitSheet } from './SplitSheet';
import { VerifySheet } from './VerifySheet';
import { ShiftSheet } from '../shift/ShiftPage';
import { useOnlineBill } from '../../controller/online/useOnlineBill';
import { ThemeEffects } from './hieu-ung/ThemeEffects'; // L2-HIEU-UNG
import { OfflineBanner, OfflinePromoNote } from './OfflineBanner';
import { BillNote } from '../online/BillNote';
import { useSaleLayout } from '../../controller/sale/useSaleLayout'; // L1-CACH-BAY
import { LayoutAsk } from './LayoutAsk';
import { TouchAsk } from './touch/TouchAsk';
import { TouchBody, type SaleParts } from './touch/TouchBody';

export function SalePage({ call, identity, hash, onSignedOut }: CounterPageProps & { identity?: Identity; hash: string }) {
  const s = useSale(call, identity, sellNextOf(hash), sellToOf(hash));
  const online = useOnlineBill(call, s.cart, s.quay, s.customers, onlineBillOf(hash)); // L2-ONLINE-BAN
  const { t, f } = useSaleT(), { layout, wide, ask } = useSaleLayout(hash);
  return (
    <CounterFrame c={s} here="sale" lockCounter={Object.keys(s.checkout.sending).length > 0} shift={s.quay ? { open: s.shift === undefined ? undefined : s.shift !== null, onClick: s.openShift } : undefined} call={call} onSignedOut={onSignedOut} t={t} f={f}>
      {(quay) => (
        <>
          <PrintNotice t={t} />
          <OfflineBanner net={s.net} t={t} f={f} />
          <BillNote x={online} tab={s.tab} shipShown={s.shipShown} t={t} f={f} />
          {ask ? <TouchAsk key={ask} call={call} ask={ask} permissions={s.who?.permissions} t={t} f={f} /> : <LayoutAsk call={call} t={t} f={f} />}
          <Body call={call} quay={quay} s={s} touch={layout === 'touch'} wide={wide} t={t} f={f} />
          {s.shiftOpen ? <ShiftSheet key={quay} call={call} quay={quay} who={s.who} counter={s.counterName ?? quay} onChange={s.refreshShift} onClose={s.closeShift} t={t} f={f} /> : null}
        </>
      )}
    </CounterFrame>
  );
}

type Tr = ReturnType<typeof useSaleT>;

function Body({ call, quay, s, touch, wide, t, f }: { call: KeyedCall; quay: string; s: ReturnType<typeof useSale>; touch: boolean; wide: boolean } & Pick<Tr, 't' | 'f'>) {
  const [browsing, setBrowsing] = useState(false);
  const [focus, setFocus] = useState(false); // Toàn cảnh: thu gọn phần đầu, giữ khu thanh toán (LegacyInvoiceTabs của OpenPOS)
  const api = useMemo(() => einvoiceApi(call), [call]), issuer = useIssuer(api, s.tab.id);
  if (s.cart.phase === 'waiting') return <State kind="empty" title={t('other_window')} desc={t('other_window_hint')} />;
  if (s.cart.phase === 'loading') return <State kind="loading" />;
  const asked = s.discounting;
  const failure = s.checkout.failure?.tabId === s.tab.id ? saleError(s.checkout.failure.error, s.tab, t, f) : null;
  const quoteError = s.quote.status === 'error' ? cashierError(s.quote.error, s.tab.lines, t, f) : null;
  const done = s.checkout.receipt;
  const waiting = done && isWaiting(done.receipt) ? done.receipt : null;
  const { notice } = s, bad = (failure ?? quoteError)?.lineKeys ?? [];
  /** Các khối của màn bán; hai cách bày dùng chung, chỉ khác chỗ đứng (L1-CACH-BAY). */
  const parts: SaleParts = {
    toolbar: <SaleToolbar s={s} onBrowse={() => setBrowsing(true)} t={t} f={f} />,
    tabs: <SaleTabs s={s} t={t} focus={focus} onFocus={() => setFocus((x) => !x)} />,
    notes: (
      <>
        {s.cart.saved ? null : <p className="ks-warn" role="alert">{t('not_saved')}</p>}
        {notice ? <p className="ks-warn" role="status">{t(/^(next|off)_/.test(notice.kind) ? notice.kind : notice.kind === 'busy' ? 'next_busy' : notice.kind === 'exchange' ? 'exchange_started' : notice.kind === 'exchange_full' ? 'exchange_full' : notice.kind === 'exchange_qr' ? 'exchange_no_qr' : notice.kind === 'qr_off' ? 'qr_off_pay' : notice.kind === 'ship_qr' ? 'ship_no_qr' : notice.kind === 'open' ? 'qr_left_open' : sign(notice.refund) > 0 ? 'qr_cancelled_refund' : 'qr_cancelled', { no: notice.no, amount: showMoney(notice.refund, f), why: s.qrOff ?? '' })}</p> : null}
        {s.exchange ? <p className="ks-swap-banner" data-testid="exchange-banner"><em>{t('exchange_tag')}</em> <span>{t('exchange_for', { no: s.exchange.part.sale_no, amount: showMoney(s.exchange.credit, f) })}</span> {s.tab.attempt ? null : <Btn size="sm" title={t('exchange_drop_title')} onClick={s.dropExchange}>{t('exchange_drop')}</Btn>}</p> : null}
        {s.repriced.length ? <p className="ks-warn" role="status">{t('repriced', { n: s.repriced.length, skus: s.repriced.join(', ') })}</p> : null}
        {s.unchecked ? <p className="ks-warn" role="status">{t('kt_unchecked')}</p> : null}
        <LimitNote s={s} />
        <OfflinePromoNote s={s} t={t} f={f} />
      </>
    ),
    lines: <LinesTable call={call} quay={quay} s={s} bad={bad} t={t} f={f} />,
    customer: <CustomerBlock s={s} t={t} f={f} />,
    pay: <PayPanel s={s} failure={failure} quoteError={quoteError} t={t} f={f} />,
  };
  return (
    <>
      {touch ? null : parts.toolbar}
      {browsing ? <BrowseSheet call={call} quay={quay} s={s} onClose={() => { setBrowsing(false); s.searchRef.current?.focus(); }} t={t} f={f} /> : null}
      <ClockWarning t={t} />
      {touch ? <TouchBody wide={wide} call={call} quay={quay} s={s} bad={bad} parts={parts} t={t} f={f} /> : (
        <div className="ks-body">
          <section className="ks-left">
            {parts.tabs}
            <ThemeEffects quay={quay} />
            {parts.notes}
            {parts.lines}
          </section>
          {parts.customer}
          {parts.pay}
        </div>
      )}
      {s.promo.open ? <PromoSheet key={s.tab.id} call={call} quay={quay} s={s} t={t} f={f} /> : null}
      <VerifySheet s={s} t={t} f={f} />
      {s.dialog === 'TM' ? <CashSheet s={s} t={t} f={f} /> : null}
      {s.dialog && s.dialog !== 'TM' && s.dialog !== 'QR' ? <SplitSheet key={s.dialog} s={s} choice={s.dialog} t={t} f={f} /> : null}
      {s.manual?.kind === 'gift' ? <GiftSheet call={call} quay={quay} s={s} t={t} f={f} /> : null}
      {asked ? <ReasonSheet key={asked.key} title={t('reason_title', { name: asked.name })} initial={asked.reason ?? ''} onSave={s.saveDiscount} onClose={s.closeManual} t={t} /> : null}
      <LowerGiftSheet s={s} t={t} f={f} />
      {waiting ? (
        <QrSheet key={waiting.sale_id} api={s.orders} order={waiting} canCancel={Boolean(s.who?.permissions?.includes('kiot:don-huy'))} onPaid={s.checkout.settled}
          onCancelled={(o) => s.leaveQr({ kind: 'cancelled', no: o.sale_no, refund: o.refund_due ?? o.paid_total })} onClose={() => s.leaveQr({ kind: 'open', no: waiting.sale_no, refund: '0' })} t={t} f={f} />
      ) : null}
      {done && !waiting ? <AfterSale key={done.receipt.sale_id} api={api} issuer={issuer} s={s} receipt={done.receipt} sends={done.sends} t={t} f={f} /> : null}
    </>
  );
}
