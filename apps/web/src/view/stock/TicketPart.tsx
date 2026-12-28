// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 03:19 PM Johnny Chu - Chu Hoàng Anh] L1-CHUYEN-KHO — VIEW phần phiếu chuyển kho của một lần chuyển: dòng hàng, số thực nhận, ghi chú, các bước theo phía và quyền.
import { useEffect, useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { date } from '@bizcity/web-shell/format';
import { Btn } from '@bizcity/web-shell/ui-kit';
import { useSend } from '../../controller/useSend';
import { sendNote } from '../send-note';
import type { StockTransfers } from '../../controller/stock/useStockTransfers';
import { readQty, showMoney, showQty, type Fmt } from '../../model/sale/money';
import { cannotShip, countReceipt, labelFor, placeOf, sideOf, stepsOf } from '../../model/stock/flow';
import type { Ticket, TicketLine } from '../../model/stock/transfer-api';
import { askWith, type Ask } from './AskSheet';
import { Facts } from './TransferDetail';

interface Notes { note: string; lines: { line_key: string; note: string }[] }

export function TicketPart({ v, p, onAsk, t, f }: { v: StockTransfers; p: Ticket; onAsk: (a: Ask) => void; t: ShellT; f: Fmt }) {
  const me = v.data?.branch ?? '', side = sideOf(p, me), steps = stepsOf(p, me, v.who?.permissions ?? []), has = (s: (typeof steps)[number]) => steps.includes(s);
  const receiving = has('receive'), canNote = has('note'), blocked = has('ship') ? cannotShip(p, `user:${v.who?.userId ?? ''}`) : null;
  const [texts, setTexts] = useState<Record<string, string>>(() => Object.fromEntries(p.lines.map((l) => [l.line_key, showQty(l.pending, f)])));
  const [note, setNote] = useState(p.note);
  const [lineNotes, setLineNotes] = useState<Record<string, string>>(() => Object.fromEntries(p.lines.map((l) => [l.line_key, l.note])));
  /** Phiếu đổi bản thì ý định cũ không còn đúng chỗ: mỗi bản một chỗ giữ. */
  const slot = (what: string) => `kho:${what}:${p.transfer_ref}:${p.version}`;
  const notes = useSend<Notes>(`${v.scope}:${slot('ghi-chu')}`, (b, key) => v.api.note(p.transfer_ref, b.note, b.lines, key), v.refresh), kept = notes.held;
  useEffect(() => { if (kept) { setNote(kept.body.note); setLineNotes((x) => ({ ...x, ...Object.fromEntries(kept.body.lines.map((l) => [l.line_key, l.note])) })); } }, [kept]);
  const c = countReceipt(p, Object.fromEntries(p.lines.map((l) => [l.line_key, readQty(texts[l.line_key] ?? '', f)])));
  const changed = p.lines.filter((l) => lineNotes[l.line_key]!.trim() !== l.note).map((l) => ({ line_key: l.line_key, note: lineNotes[l.line_key]!.trim() })), dirty = note.trim() !== p.note || changed.length > 0;
  const typed: Notes = { note: note.trim(), lines: changed };
  const noteSaid = sendNote(notes, t, f);
  const { label, tone } = labelFor(p.status, side), line = `${p.transfer_no}: ${placeOf(p.from_branch, p.from_kho)} → ${placeOf(p.to_branch, p.to_kho)}`;
  const short = c.short.map((s) => `${s.sku} ${showQty(s.got, f)}/${showQty(s.want, f)}`).join(', ');
  const received = (l: TicketLine) => (l.pending !== '0' && receiving
    ? <input className="ks-num" inputMode="decimal" aria-label={t('ck_got_of', { sku: l.sku })} aria-invalid={c.bad.has(l.line_key) || undefined} value={texts[l.line_key] ?? ''} onChange={(e) => setTexts({ ...texts, [l.line_key]: e.target.value })} />
    : p.status === 'draft' || p.status === 'shipped' ? '—' : <span data-tone={l.pending !== '0' ? 'warning' : undefined}>{showQty(l.received, f)}</span>);
  return (
    <section className="ks-card ks-wide" aria-label={t('ck_ticket_title')}>
      <h2>{t('ck_ticket_title')}</h2>
      <Facts rows={[[t('ck_ticket'), p.transfer_no], [t('ck_date'), date(p.doc_date, f)], [t('ck_from'), placeOf(p.from_branch, p.from_kho)], [t('ck_to'), placeOf(p.to_branch, p.to_kho)], [t('ck_line_count'), String(p.lines.length)], [t('ck_total'), showQty(p.total_qty, f)],
        [t('ck_value'), p.total_amount === null ? '' : `${showMoney(p.total_amount, f)}đ`], [t('ck_source'), t(`ck_source_${p.source.kind}`, { no: p.source.no })],
        ...(p.close_reason ? [[t('ck_close_reason'), p.close_reason]] as [string, string][] : [])]} />
      <p><b data-tone={tone} data-testid="ck-status">{label}</b> <small>{t(`ck_hint_${p.status}_${side}`)}</small></p>
      <div className="ks-lines"><table>
        <thead><tr><th>{t('ck_stt')}</th><th>{t('ck_sku')}</th><th>{t('item')}</th><th>{t('unit')}</th><th className="ks-num">{t('ck_qty')}</th><th className="ks-num">{t('ck_got')}</th><th>{t('dn_lot')}</th><th>{t('ck_line_note')}</th></tr></thead>
        <tbody>{p.lines.map((l, i) => (
          <tr key={l.line_key}><td>{i + 1}</td><td>{l.sku}</td><td>{l.name}</td><td>{l.unit}</td><td className="ks-num">{showQty(l.qty_base, f)}</td><td className="ks-num">{received(l)}</td><td>{l.lot_no ? [l.lot_no, l.exp_date ? date(l.exp_date, f) : t('dn_lot_no_exp')].join(' · ') : ''}</td>
            <td>{canNote ? <input aria-label={t('ck_line_note_of', { sku: l.sku })} maxLength={500} disabled={kept !== null} value={lineNotes[l.line_key]} onChange={(e) => setLineNotes({ ...lineNotes, [l.line_key]: e.target.value })} /> : l.note}</td></tr>
        ))}</tbody>
        <tfoot><tr><td>{p.lines.length}</td><td colSpan={3} /><td className="ks-num">{showQty(p.total_qty, f)}</td><td className="ks-num">{showQty(p.total_received, f)}</td><td colSpan={2} /></tr></tfoot>
      </table></div>
      {canNote ? <label className="bz-field">{t('ck_note')}<input value={note} disabled={kept !== null} maxLength={1000} placeholder={t('ck_note_ph')} onChange={(e) => setNote(e.target.value)} /></label> : p.note ? <p>{t('ck_note')}: {p.note}</p> : null}
      {receiving && c.issue ? <p className="ks-warn" role="alert">{t(`ck_issue_${c.issue}`)}</p> : null}
      {noteSaid ? <p className="ks-warn" role="alert">{noteSaid}</p> : null}
      {blocked ? <p className="ks-warn">{blocked}</p> : null}
      <div className="ks-filters">
        {canNote ? <Btn disabled={(!dirty && !kept) || notes.busy || !notes.ready} onClick={() => void notes.submit(kept?.body ?? typed)}>{t(kept ? 'send_again' : 'ck_save_note')}</Btn> : null}
        <span className="ks-gap" />
        {has('unreceive') ? <Btn onClick={() => onAsk({ slot: slot('bo-nhan'), title: t('ck_unreceive'), text: `${line}. ${t('ck_unreceive_text')}`, yes: t('ck_unreceive'), danger: true, run: (key) => v.api.unreceive(p.transfer_ref, key) })}>{t('ck_unreceive')}</Btn> : null}
        {has('unship') ? <Btn onClick={() => onAsk({ slot: slot('bo-xuat'), title: t('cl_unship'), text: `${line}. ${t('cl_unship_text')}`, yes: t('cl_unship'), danger: true, run: (key) => v.api.unship(p.transfer_ref, key) })}>{t('cl_unship')}</Btn> : null}
        {has('restore') ? <Btn onClick={() => onAsk({ slot: slot('khoi-phuc'), title: t('cl_restore'), text: `${line}. ${t('cl_restore_text')}`, yes: t('cl_restore'), run: (key) => v.api.restore(p.transfer_ref, key) })}>{t('cl_restore')}</Btn> : null}
        {has('reject') ? <Btn onClick={() => onAsk({ slot: slot('tu-choi'), title: t('ck_refuse'), text: `${line}. ${t('ck_refuse_text')}`, yes: t('ck_refuse'), reason: t('ck_refuse_reason'), danger: true, run: (key, reason) => v.api.refuse(p.transfer_ref, reason, key) })}>{t('ck_refuse')}</Btn> : null}
        {has('cancel') ? <Btn onClick={() => onAsk({ slot: slot('huy'), title: t('ck_cancel'), text: `${line}. ${t('ck_cancel_text')}`, yes: t('ck_cancel'), reason: t('ck_cancel_reason'), min: 1, danger: true, run: (key, reason) => v.api.cancel(p.transfer_ref, reason, key) })}>{t('ck_cancel')}</Btn> : null}
        {has('ship') ? <Btn tone="primary" disabled={blocked !== null} onClick={() => onAsk({ slot: slot('xuat'), title: t('ck_ship'), text: `${line}. ${t('ck_ship_text')}`, yes: t('ck_ship'), run: (key) => v.api.ship(p.transfer_ref, key) })}>{t('ck_ship')}</Btn> : null}
        {receiving ? <Btn tone="primary" disabled={!c.ready} onClick={() => onAsk(askWith({
          slot: slot('nhan'), data: { lines: c.lines, notes: canNote && dirty ? typed : null }, title: t('ck_receive'), text: `${line}. ${c.short.length > 0 ? t('ck_receive_short', { n: c.short.length, list: short }) : t('ck_receive_full')} ${t('ck_receive_text')}`, yes: t('ck_receive'), reason: t('ck_receive_note'),
          // ghi chú đang gõ dở xuống máy chủ trước, không thì mất
          run: async (key, reason, d) => { if (d.notes) await v.api.note(p.transfer_ref, d.notes.note, d.notes.lines, `${key}:ghi-chu`); await v.api.receive(p.transfer_ref, d.lines, reason, key); },
        }))}>{t('ck_receive')}</Btn> : null}
      </div>
    </section>
  );
}
