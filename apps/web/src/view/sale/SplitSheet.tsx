// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 11:13 AM Johnny Chu - Chu Hoàng Anh] P3-2 — VIEW chia tiền. ADAPT open-pos@104b3075:react/src/features/checkout/SplitDialog.tsx: bày sẵn mọi hình thức, phần chênh dồn về dòng cân bằng; thêm tiền khách đưa cho phần tiền mặt.
import { useEffect, useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn, Confirm, Sheet } from '@bizcity/web-shell/ui-kit';
import type { Sale } from '../../controller/sale/useSale';
import { abs, minus, readMoney, showMoney, sign, type Fmt } from '../../model/sale/money';
import type { MethodAsk } from '../../model/sale/api';
import { shipShort } from '../../model/sale/ship';
import { askFirst, balanceOf, initialSplit, remaining, setAmount, sheetIssue, sheetsOf, splitIssue, splitMethods, splitParts, toggleRow, type PayChoice, type SplitRow } from '../../model/sale/split';

export function SplitSheet({ s, choice, t, f }: { s: Sale; choice: PayChoice; t: ShellT; f: Fmt }) {
  const total = s.due;
  return (
    total === null
      ? <Sheet open title={t('split_title')} onClose={s.closePay}><p role="status">{t('quoting')}</p></Sheet>
      : <SplitForm key={total} total={total} s={s} choice={choice} t={t} f={f} />
  );
}

function SplitForm({ total, s, choice, t, f }: { total: string; s: Sale; choice: PayChoice; t: ShellT; f: Fmt }) {
  const [{ methods, balance, papers }] = useState(() => { const list = splitMethods(s.qrReady, Boolean(s.exchange)); return { methods: list, papers: s.papers, balance: balanceOf(choice, list, s.ship === '0' && s.qrReady) }; }); // hộp đang mở không đổi dòng giữa chừng
  const askOf = (r: SplitRow | undefined) => (r && r.method in s.methodAsk ? s.methodAsk[r.method as keyof MethodAsk] : undefined);
  // [2026-12-28 07:24 PM Johnny Chu - Chu Hoàng Anh] L1-HOI-HINH-THUC — hình thức có câu hỏi lại thì hỏi trước khi dùng: lúc tick, lúc gõ tiền vào dòng chưa tick, và lúc hộp mở thẳng vào hình thức đó (SplitDialog.tsx:54 của OpenPOS)
  const [first] = useState(() => askFirst(initialSplit(total, balance, methods, papers), (r) => Boolean(askOf(r))));
  const [rows, setRows] = useState<SplitRow[]>(first.rows), [asking, setAsking] = useState<number | null>(first.asking);
  const tick = (i: number) => setRows((x) => toggleRow(x, i, total, balance)), mustAsk = (i: number) => !rows[i]!.active && Boolean(askOf(rows[i]));
  const [cashText, setCashText] = useState('');
  const cash = rows.find((r) => r.method === 'TM' && r.active);
  const given = cash && cashText.trim() ? readMoney(cashText, f) : null;
  const badCash = Boolean(cash && cashText.trim() && given === null);
  const issue = splitIssue(rows, total, given);
  const left = remaining(rows, total);
  const method = (m: SplitRow['method']) => t(`method.${m}`), nameOf = (r: SplitRow) => r.voucher?.name ?? method(r.method);
  const sheet = (r: SplitRow) => { const e = sheetIssue(r), d = showMoney(r.voucher?.denomination, f); return !e ? null : e.code === 'none' ? t('pv_one', { d }) : t('pv_multiple', { d, near: showMoney(e.nearest, f) }); };
  const parts = splitParts(rows, given), noShip = issue ? '0' : shipShort(parts, s.ship);
  const why = badCash ? t('bad_amount') : !issue ? (sign(noShip) > 0 ? t('ship_short', { amount: showMoney(noShip, f) }) : null)
    : issue.code === 'sheets' ? sheet(rows.find((r) => sheetIssue(r))!) : issue.code === 'none' ? t('issue_none') : issue.code === 'zero' ? t('issue_zero', { method: method(issue.method) })
    : issue.code === 'tendered' ? t('issue_tendered') : t(issue.code === 'short' ? 'short_by' : 'over', { amount: showMoney(issue.amount, f) });
  const submit = () => {
    if (why !== null || sign(total) <= 0) return;
    s.closePay();
    s.checkout.pay(parts, total);
  };
  return (
    <>
    <Sheet open title={t('split_title')} onClose={s.closePay} error={why}
      footer={<><Btn onClick={s.closePay}>{t('cancel')}</Btn><Btn type="submit" form="ks-split" tone="primary" disabled={why !== null}>{t('confirm')}</Btn></>}>
      <form id="ks-split" className="ks-form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <small>{t('split_hint')}</small>
        <p className="ks-due"><span>{t('due')}</span><b>{showMoney(total, f)}</b></p>
        <ul className="ks-split">
          {rows.map((r, i) => (
            <li key={r.voucher ? `v:${r.voucher.code}` : r.method} data-on={r.active || undefined}>
              <label><input type="checkbox" checked={r.active} onChange={() => (mustAsk(i) ? setAsking(i) : tick(i))} /> {nameOf(r)}{sheetsOf(r) ? <small> {t('pv_sheets', { n: sheetsOf(r)! })}</small> : null}</label>
              <AmountInput label={t('amount_of', { method: nameOf(r) })} row={r} f={f} onValue={(v) => (mustAsk(i) && sign(v) > 0 ? setAsking(i) : setRows((x) => setAmount(x, i, v, total, balance)))} />
              {sheetIssue(r) ? <small className="ks-row-bad" role="alert">{sheet(r)}</small> : null}
            </li>
          ))}
        </ul>
        {cash ? (
          <label>{t('tendered')}
            <input inputMode="numeric" autoComplete="off" value={cashText} placeholder={showMoney(cash.amount, f)} onChange={(e) => setCashText(e.target.value)} />
          </label>
        ) : null}
        {cash && given !== null && sign(minus(given, cash.amount)) >= 0 ? <p className="ks-change"><span>{t('change')}</span><b data-testid="change">{showMoney(minus(given, cash.amount), f)}</b></p> : null}
        <p className="ks-due"><span>{t('entered')}</span><b data-testid="entered">{showMoney(minus(total, left), f)}</b></p>
        <p className="ks-left-over" data-ok={sign(left) === 0 || undefined}>{sign(left) === 0 ? t('matched') : t(sign(left) > 0 ? 'short_by' : 'over', { amount: showMoney(abs(left), f) })}</p>
        {rows.some((r) => r.active && r.method !== 'TM' && r.method !== 'QR') ? <small>{t('received_note')}</small> : null}
      </form>
    </Sheet>
    <Confirm open={asking !== null} danger={false} title={t('method_ask', { method: asking === null ? '' : nameOf(rows[asking]!) })} consequence={asking === null ? '' : askOf(rows[asking]) ?? ''} confirmLabel={t('method_ask_yes')} onCancel={() => setAsking(null)} onConfirm={() => { if (asking !== null) tick(asking); setAsking(null); }} />
    </>
  );
}

function AmountInput({ row, label, f, onValue }: { row: SplitRow; label: string; f: Fmt; onValue: (v: string) => void }) {
  const shown = row.active ? showMoney(row.amount, f) : '';
  const [text, setText] = useState(shown);
  const [editing, setEditing] = useState(false);
  useEffect(() => { if (!editing) setText(shown); }, [shown, editing]);
  return (
    <input inputMode="numeric" autoComplete="off" aria-label={label} placeholder="0" value={text} onFocus={(e) => { setEditing(true); e.target.select(); }} onBlur={() => setEditing(false)}
      onChange={(e) => { setText(e.target.value); onValue(readMoney(e.target.value, f) ?? '0'); }} />
  );
}
