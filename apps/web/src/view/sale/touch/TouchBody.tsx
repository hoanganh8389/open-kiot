// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 10:37 AM Johnny Chu - Chu Hoàng Anh] L1-CACH-BAY — máy tự đưa con trỏ về ô tìm (chọn khách, đóng hộp) thì không đổi bước, chỉ F2 mới đổi; mã quét không vào giỏ được thì về bước Chọn hàng để thấy câu báo.
// [2026-12-28 07:47 PM Johnny Chu - Chu Hoàng Anh] L4-MAN-CHAM — VIEW màn bán cho màn chạm: bốn bước Chọn hàng, Giỏ hàng, Khách hàng, Thanh toán; máy tính thì giỏ bên trái, lưới hàng bên phải. Chỉ xếp lại các khối của màn bán, không có luồng bán thứ hai. PORT open-pos@104b3075:templates/front/partials/mobile-v2/{vo-man,man-ban-hang,man-ban-hang-pc}.php.
import { useEffect, useState, type FocusEvent, type ReactNode } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn } from '@bizcity/web-shell/ui-kit';
import type { Sale } from '../../../controller/sale/useSale';
import type { KeyedCall } from '../../../model/http';
import { nextStep, STEPS, type Step } from '../../../model/sale/layout';
import { showMoney, showQty, sumQty, type Fmt } from '../../../model/sale/money';
import { BrowseBody } from '../BrowseSheet';
import { TouchCart } from './TouchCart';
import './touch.css';

export interface SaleParts { toolbar: ReactNode; tabs: ReactNode; notes: ReactNode; lines: ReactNode; customer: ReactNode; pay: ReactNode }
interface Props { /** Máy tính: lưới hàng luôn hiện ở cột phải nên không còn là một bước. */ wide: boolean; call: KeyedCall; quay: string; s: Sale; bad: string[]; parts: SaleParts; t: ShellT; f: Fmt }

export function TouchBody({ wide, call, quay, s, bad, parts, t, f }: Props) {
  const { tab, quote } = s, [at, setStep] = useState<Step>(() => (tab.lines.length ? 'cart' : 'items')), step = wide && at === 'items' ? 'cart' : at;
  // hoá đơn khác (đổi tab, hoặc vừa bán xong): về đúng chỗ của hoá đơn đó
  useEffect(() => { setStep(tab.lines.length ? 'cart' : 'items'); }, [tab.id]); // eslint-disable-line react-hooks/exhaustive-deps -- chỉ theo lúc đổi hoá đơn
  const priced = quote.status === 'ok' ? quote.quote : quote.status === 'loading' ? quote.last : undefined, n = sumQty(tab.lines.map((l) => l.qty));
  const { note, failed, items } = s.search, told = Boolean(note || failed || items || s.notAdded);
  useEffect(() => { /* F2 lúc con trỏ đã ở ô tìm thì không có sự kiện focus, nên nghe thẳng phím */ const on = (e: KeyboardEvent) => { if (e.key === 'F2' && !document.querySelector('[role="dialog"]')) setStep('items'); }; addEventListener('keydown', on, true); return () => removeEventListener('keydown', on, true); }, []);
  useEffect(() => { if (told) setStep('items'); }, [told]);
  /** Phím tắt và nút "bổ sung thông tin khách" đưa con trỏ vào khối đang khuất: chuyển tới bước đó. */
  const follow = ({ target: x }: FocusEvent<HTMLElement>) => {
    const to = x.closest('.ks-toolbar') ? (x.closest('.ks-search') ? 'items' : 'pay') : (x.closest('section[data-step]') as HTMLElement | null)?.dataset.step as Step | undefined;
    if (to && to !== step && to !== 'items') setStep(to);
  };
  const part = (id: Step, body: ReactNode) => <section data-step={id} data-on={step === id || undefined} aria-label={t(`mc_${id}`)}>{body}</section>;
  return (
    <div className="ks-touch" data-at={step} onFocusCapture={follow}>
      {parts.tabs}
      <nav aria-label={t('mc_steps')}>{STEPS.filter((x) => !wide || x !== 'items').map((x) => <button key={x} type="button" aria-current={step === x ? 'step' : undefined} onClick={() => setStep(x)}>{t(`mc_${x}`)}{x === 'cart' && tab.lines.length ? <b>{showQty(n, f)}</b> : null}</button>)}</nav>
      <div className="ks-touch-notes">{parts.notes}</div>
      <div className="ks-touch-tools">{parts.toolbar}</div>
      {part('items', <BrowseBody call={call} quay={quay} s={s} t={t} f={f} />)}
      {part('cart', <TouchCart s={s} bad={bad} table={parts.lines} t={t} f={f} />)}
      {part('customer', parts.customer)}
      {part('pay', parts.pay)}
      {step === 'pay' ? null : (
        <footer>
          <span><small>{t('mc_total')}</small><b data-testid="touch-total">{tab.lines.length === 0 ? '0' : priced ? showMoney(priced.totals.total, f) : '…'}đ</b></span>
          <Btn tone="primary" disabled={tab.lines.length === 0} onClick={() => setStep(nextStep(step))}>{t(step === 'items' ? 'mc_to_cart' : 'mc_to_pay')}</Btn>
        </footer>
      )}
    </div>
  );
}
