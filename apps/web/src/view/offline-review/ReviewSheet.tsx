// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:30 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — VIEW hộp xem một đơn bán lúc mất mạng: vì sao lệch, đã thu bao nhiêu so với số tính lại, ghi chú và nút Duyệt.
import { useEffect, useState, type ReactNode } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { dateTime } from '@bizcity/web-shell/format';
import { Btn, Sheet } from '@bizcity/web-shell/ui-kit';
import { useSend } from '../../controller/useSend';
import { whyOf, type OfflineOrder } from '../../model/offline-review/api';
import { orderHash } from '../../model/route';
import { showMoney, type Fmt } from '../../model/sale/money';
import { sendNote } from '../send-note';
import { gapText, statusText } from './text';

interface Props { o: OfflineOrder; scope: string; canApprove: boolean; approve: (saleId: string, note: string, key: string) => Promise<OfflineOrder>; onDone: (o: OfflineOrder) => void; /** Đóng khi chưa rõ kết quả: đọc lại danh sách. */ onUnsure: () => void; onClose: () => void; t: ShellT; f: Fmt }
export function ReviewSheet({ o, scope, canApprove, approve, onDone, onUnsure, onClose, t, f }: Props) {
  const [note, setNote] = useState(''), can = canApprove && o.review_status === 'pending';
  const x = useSend<{ note: string }, OfflineOrder>(`${scope}:duyet-mat-mang:${o.sale_id}`, (b, key) => approve(o.sale_id, b.note, key), onDone), { held } = x, close = held ? onUnsure : onClose;
  useEffect(() => { if (held) setNote(held.body.note); }, [held]);
  const row = (label: string, value: ReactNode, id?: string) => <p><span>{label}</span><b data-testid={id}>{value}</b></p>;
  return (
    <Sheet open title={t('mm_order', { no: o.sale_no })} onClose={close} error={can ? sendNote(x, t, f) : null}
      footer={<><Btn onClick={close}>{t('mm_close')}</Btn>{can ? <Btn type="submit" form="ks-review" tone="primary" disabled={x.busy || !x.ready}>{t(x.busy ? 'mm_approving' : held ? 'send_again' : 'mm_approve')}</Btn> : null}</>}>
      <form id="ks-review" className="ks-form ks-result" data-testid="offline-review" onSubmit={(e) => { e.preventDefault(); if (can) void x.submit(held?.body ?? { note: note.trim() }); }}>
        {row(t('mm_collected'), showMoney(o.total, f), 'mm-collected')}
        {row(t('mm_recomputed'), o.recomputed_total === null ? t('mm_no_recompute') : showMoney(o.recomputed_total, f), 'mm-recomputed')}
        {row(t('mm_gap'), gapText(o, t, f), 'mm-gap')}
        {o.reasons.length ? <><b>{t('mm_why_title')}</b><ul>{o.reasons.map((r) => <li key={r.reason}>{whyOf(r, t)}</li>)}</ul></> : null}
        {o.seller_unverified ? <p className="ks-warn" role="note">{t('mm_unverified_note', { name: o.cashier_name })}</p> : null}
        {o.printed_no !== o.sale_no ? row(t('mm_printed'), o.printed_no) : null}
        {row(t('mm_counter'), [o.quay, o.branch].filter(Boolean).join(' · '))}
        {row(t('mm_created'), dateTime(o.created_at, f))}
        {row(t('mm_received'), dateTime(o.received_at, f))}
        {row(t('mm_cashier'), o.cashier_name)}
        {o.sent_by_name !== o.cashier_name ? row(t('mm_sent_by'), o.sent_by_name) : null}
        {o.review_status === 'pending' ? null : row(t('mm_status'), statusText(o, t))}
        {o.decided_at ? row(t('mm_decided'), [o.decided_by_name, dateTime(o.decided_at, f)].join(' · ')) : null}
        {o.note ? row(t('mm_note'), o.note) : null}
        {can ? <><label>{t('mm_note_input')}<input maxLength={500} value={note} disabled={held !== null} onChange={(e) => setNote(e.target.value)} /></label><p><small>{t('mm_approve_hint')}</small></p></>
          : o.review_status === 'pending' ? <p role="note">{t('mm_need_manager')}</p> : null}
        <a href={orderHash(o.sale_id)}>{t('mm_open_order')}</a>
      </form>
    </Sheet>
  );
}
