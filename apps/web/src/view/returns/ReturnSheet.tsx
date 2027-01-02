// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:50 PM Johnny Chu - Chu Hoàng Anh] L1-TRA — VIEW hộp Hoàn hàng của một đơn: số lượng trả từng dòng, tiền hoàn, hình thức, lý do, duyệt trả quá hạn. ADAPT open-pos@104b3075:react/src/features/returns/ReturnDialog.tsx trên Sheet của lõi.
import { useEffect, useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { date } from '@bizcity/web-shell/format';
import { Btn, Sheet, State } from '@bizcity/web-shell/ui-kit';
import { useReturnForm, type Returns } from '../../controller/returns/useReturns';
import type { Returnable } from '../../model/returns/api';
import { gateOf, type Condition } from '../../model/return-approval/api';
import { cannotReturn, clampQty, missing, overLeft, planReturn, type ReturnLine } from '../../model/returns/draft';
import { SALE_HASH } from '../../model/route';
import { customerOf } from '../../model/sale/customer';
import { handOver } from '../../model/sale/exchange';
import { returnError, returnLoadError } from '../../model/returns/errors';
import { ApprovalNote } from '../return-approval/ApprovalNote';
import { ReturnTax } from '../einvoice/ReturnTax';
import { sendNote } from '../send-note';
import { showMoney, showQty, sign, type Fmt } from '../../model/sale/money';

interface Props { r: Returns; quay: string; order: { no: string; id: string | null }; onClose: () => void; t: ShellT; f: Fmt }

export function ReturnSheet(p: Props) {
  const { t, f, order, onClose } = p;
  const form = useReturnForm(p.r, p.quay, order.no);
  const { got, done } = form;
  if (got && 'data' in got && !done) return <Form {...p} form={form} info={got.data} />;
  const failed = got && 'error' in got ? returnLoadError(got.error, t, f) : null;
  const unknown = got && 'error' in got && (got.error as { status?: number }).status === 404;
  return (
    <Sheet open title={t('return_title', { no: order.no })} onClose={onClose} footer={<>{done ? <ReturnTax call={p.r.call} returnNo={done.return_no} t={t} /> : null}<Btn tone="primary" autoFocus onClick={onClose}>{t('o_close')}</Btn></>}>
      {done ? <p className="ks-due" role="status"><span>{t('return_done', { no: done.return_no })}</span><b data-testid="return-total">{showMoney(done.total, f)}</b></p>
        : failed ? <State kind="error" error={{ message: unknown ? t('o_not_found') : failed.title, hint: unknown ? undefined : failed.hint, code: failed.code }} /> : <State kind="loading" />}
    </Sheet>
  );
}

function Form({ r, quay, info, form, onClose, t, f }: Props & { info: Returnable; form: ReturnType<typeof useReturnForm> }) {
  // [2026-12-28 12:27 AM Johnny Chu - Chu Hoàng Anh] L2-TRA-DUYET-MAN — đã duyệt thì hộp điền sẵn và khoá đúng nội dung đã duyệt (open-pos ReturnDialog.tsx:86)
  const gate = gateOf(info), fixed = gate.step === 'approved' ? gate.request : null;
  const [typed, setTyped] = useState<Record<string, string>>(() => Object.fromEntries((fixed?.lines ?? []).map((l) => [l.line_key, l.qty])));
  const [bad, setBad] = useState<Record<string, boolean>>(() => Object.fromEntries((fixed?.lines ?? []).map((l) => [l.line_key, l.condition === 'bad'])));
  const [method, setMethod] = useState<'TM' | 'CK'>('TM');
  const [reason, setReason] = useState(fixed?.reason ?? '');
  const [note, setNote] = useState(fixed?.note ?? '');
  const [asked, setAsked] = useState<'back' | 'swap' | null>(null);
  const { send, ask } = form, { held } = send, sent = held?.body, asking = !held && (gate.step === 'ask' || ask.held !== null), waiting = !held && gate.step === 'wait' && !ask.held, locked = held !== null || ask.held !== null || fixed !== null || waiting;
  useEffect(() => { if (sent) { setMethod(sent.body.refund_method); setReason(sent.body.reason); setNote(sent.body.note ?? ''); } }, [sent]);
  const can = (p: string) => Boolean(r.who?.permissions?.includes(p));
  const plan = planReturn(info.lines, typed);
  const nothingLeft = info.lines.every((l) => sign(l.left) === 0);
  // còn lần hoàn chưa rõ kết quả thì chỉ gửi lại được lần đó, kể cả khi đơn đã hết hàng để trả
  const blocked = held ? null : cannotReturn(info.status) ? t(`return_blocked_${info.status}`) : nothingLeft ? t('return_all_done') : !can('kiot:tra-hang-lap') ? t('return_denied') : gate.stop;
  const need = held ? null : missing({ picked: plan.picked.length, reason });
  const lines = plan.picked.map((x) => ({ line_key: x.line.key, qty: x.qty, condition: (bad[x.line.key] ? 'bad' : 'good') as Condition })), approved = fixed ? { approval_id: fixed.request_id } : {};
  const why = (e: unknown) => returnError(e, t, f);
  const close = () => { onClose(); if (held || ask.held) r.refresh(); };
  const swap = () => {
    setAsked('swap');
    if (blocked || need) return;
    const c = info.order ? customerOf(info.order) : undefined;
    const part = { sale_no: info.saleNo, lines, reason: reason.trim(), ...(note.trim() ? { note: note.trim() } : {}), ...approved };
    const goods = plan.picked.map((x, i) => ({ name: x.line.name, unit: x.line.unit, qty: x.qty, condition: lines[i]!.condition }));
    handOver({ quay, exchange: { credit: plan.total, part, goods, ...(c ? { customer: c } : {}) } });
    location.hash = SALE_HASH;
  };
  const submit = () => {
    if (held) { void send.submit(held.body); return; }
    if (ask.held) { void ask.submit(ask.held.body); return; }
    if (waiting) return;
    setAsked('back');
    if (blocked || need) return;
    if (asking) { void ask.submit({ quay, sale_no: info.saleNo, lines, reason: reason.trim(), note: note.trim() }); return; }
    void send.submit({ total: plan.total, rows: Object.fromEntries(plan.rows.map((x) => [x.line.key, { qty: x.qty, refund: x.refund }])), body: { quay, sale_no: info.saleNo, lines, reason: reason.trim(), refund_method: method, ...(note.trim() ? { note: note.trim() } : {}), ...approved } });
  };
  return (
    <Sheet open title={t('return_title', { no: info.saleNo })} onClose={close} error={sendNote(send, t, f, why) ?? sendNote(ask, t, f, why) ?? (asked && need && !blocked ? t(asked === 'swap' && need === 'return_need_qty' ? 'exchange_need_qty' : asked === 'swap' && need === 'return_need_reason' ? 'exchange_need_reason' : need) : null)}
      footer={<><span className="ks-sum"><span>{t('return_refund')}</span><b data-testid="return-refund">{showMoney(sent?.total ?? plan.total, f)}</b></span><Btn onClick={close}>{t('cancel')}</Btn><Btn disabled={send.busy || !send.ready || held !== null || asking || waiting || blocked !== null || !can('kiot:ban-hang-lap')} onClick={swap}>{t('exchange')}</Btn>{waiting ? <Btn tone="primary" onClick={form.again}>{t('ra_check')}</Btn> : <Btn type="submit" form="ks-return" tone="primary" disabled={send.busy || ask.busy || !send.ready || !ask.ready || blocked !== null}>{t(send.busy || ask.busy ? 'return_sending' : held || ask.held ? 'send_again' : asking ? 'ra_send' : 'return_submit')}</Btn>}</>}>
      <form id="ks-return" className="ks-form ks-return" data-testid="return" onSubmit={(x) => { x.preventDefault(); submit(); }}>
        <small>{[info.order ? info.order.partner_name || t('walk_in') : null, info.order ? t('return_paid', { amount: showMoney(info.order.totals.total, f) }) : null, t('return_deadline', { date: date(info.deadline, f) })].filter(Boolean).join(' · ')}</small>
        {blocked ? <p className="ks-warn" role="alert">{blocked}</p> : held ? null : <ApprovalNote gate={gate} t={t} f={f} />}
        {info.badKho || blocked ? null : <small>{t('ra_no_bad_kho')}</small>}
        <div className="ks-lines">
          <table>
            <thead><tr><th>{t('item')}</th><th className="ks-num">{t('return_sold')}</th><th className="ks-num">{t('return_before')}</th><th className="ks-num">{t('return_now')}</th><th>{t('ra_condition')}</th><th className="ks-num">{t('return_money')}</th></tr></thead>
            <tbody>
              {plan.rows.map(({ line: l, qty, refund, forced }) => (
                <tr key={l.key}>
                  <td>{l.name} {l.gift ? <em>{t('o_gift')}</em> : null}<small>{[l.sku, l.unit].filter(Boolean).join(' · ')}</small></td>
                  <td className="ks-num">{showQty(l.sold, f)}</td><td className="ks-num">{showQty(l.returned, f)}</td>
                  <td className="ks-num">{sent ? showQty(sent.rows[l.key]?.qty ?? '0', f) : sign(l.left) > 0 ? <QtyInput line={l} value={qty} label={t('return_qty_of', { name: l.name })} disabled={blocked !== null || locked} t={t} f={f} onValue={(v) => setTyped((x) => ({ ...x, [l.key]: v }))} /> : t(l.pointGift ? 'return_point_gift' : 'return_out')}</td>
                  <td>{sign(l.left) > 0 || sent ? <select aria-label={t('ra_condition_of', { name: l.name })} disabled={blocked !== null || locked} value={(sent ? sent.body.lines.find((y) => y.line_key === l.key)?.condition === 'bad' : bad[l.key]) ? 'bad' : 'good'} onChange={(e) => setBad((x) => ({ ...x, [l.key]: e.target.value === 'bad' }))}><option value="good">{t('ra_good')}</option><option value="bad" disabled={!info.badKho}>{t('ra_bad')}</option></select> : null}</td>
                  <td className="ks-num">{showMoney(sent ? sent.rows[l.key]?.refund ?? '0' : refund, f)}{forced ? <small>{t('return_gift_too')}</small> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
       <fieldset className="ks-held" disabled={held !== null}>
        <label>{t('return_by')}<select value={method} disabled={asking || waiting} onChange={(x) => setMethod(x.target.value as 'TM' | 'CK')}><option value="TM">{t('method.TM')}</option><option value="CK">{t('method.CK')}</option></select></label>
        <label>{t('return_reason')}<input value={reason} disabled={locked} maxLength={500} onChange={(x) => setReason(x.target.value)} /></label>
        <label>{t('shift_note')}<input value={note} disabled={locked && !fixed} maxLength={500} onChange={(x) => setNote(x.target.value)} /></label>
       </fieldset>
      </form>
    </Sheet>
  );
}

// [2027-01-02 05:32 PM Johnny Chu - Chu Hoàng Anh] TRA-QUA-SO — gõ quá phần còn trả được thì nói ngay dưới ô; lời báo còn đó sau khi rời ô, tới lần gõ sau
/** Gõ tự do; rời ô thì số được kẹp trong 0..còn trả được. */
function QtyInput({ line, value, label, disabled, t, f, onValue }: { line: ReturnLine; value: string; label: string; disabled: boolean; t: ShellT; f: Fmt; onValue: (v: string) => void }) {
  const shown = sign(value) > 0 ? showQty(value, f) : '';
  const [text, setText] = useState(shown);
  const [editing, setEditing] = useState(false), [over, setOver] = useState(false);
  useEffect(() => { if (!editing) setText(shown); }, [shown, editing]);
  return <><input inputMode="decimal" autoComplete="off" aria-invalid={over || undefined} aria-label={label} placeholder="0" disabled={disabled} value={text} onFocus={(e) => { setEditing(true); e.target.select(); }} onBlur={() => setEditing(false)}
    onChange={(e) => { setText(e.target.value); setOver(overLeft(e.target.value, line, f)); onValue(clampQty(e.target.value, line, f)); }} />
    {over ? <small role="alert" className="ks-warn">{t('return_only_left', { qty: showQty(line.left, f) })}</small> : null}</>;
}
