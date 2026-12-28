// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:24 PM Johnny Chu - Chu Hoàng Anh] L1-HOI-HINH-THUC — VIEW mục Hỏi lại hình thức thu: mỗi hình thức một câu, trống là không hỏi. Đổi phải ghi lý do.
import { useMemo, useState } from 'react';
import { Btn, State } from '@bizcity/web-shell/ui-kit';
import { useLoaded } from '../../controller/useLoaded';
import { cashierError } from '../../model/sale/errors';
import { ASK_METHODS, askChanges, methodAskApi, type AskForm } from '../../model/settings/method-ask';
import type { SectionProps } from './SettingsPage';

export function MethodAskSection({ call, canEdit, t, f }: SectionProps) {
  const api = useMemo(() => methodAskApi(call), [call]), [turn, setTurn] = useState(0), { got } = useLoaded<AskForm>(`method-ask:${turn}`, api.get);
  if (!got) return <State kind="loading" />;
  if ('error' in got) { const e = cashierError(got.error, [], t, f); return <State kind="error" error={{ message: e.title, hint: e.hint, code: e.code }} action={<Btn tone="primary" onClick={() => setTurn((n) => n + 1)}>{t('retry')}</Btn>} />; }
  return (
    <section aria-label={t('ma_title')}>
      <p>{t('ma_intro')}</p>
      <Editor first={got.data} save={api.save} canEdit={canEdit} t={t} f={f} />
      {canEdit ? null : <p><small>{t('st_read_only')}</small></p>}
    </section>
  );
}

function Editor({ first, save, canEdit, t, f }: { first: AskForm; save: ReturnType<typeof methodAskApi>['save'] } & Pick<SectionProps, 'canEdit' | 't' | 'f'>) {
  const [now, setNow] = useState(first), [next, setNext] = useState(first), [reason, setReason] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const change = askChanges(now, next);
  const submit = async () => {
    if (!change || busy) return;
    setBusy(true); setNote(null);
    try { const got = await save(change, reason.trim()); setNow(got); setNext(got); setReason(''); setNote({ ok: true, text: t('gt_saved') }); } catch (e) { const x = cashierError(e, [], t, f); setNote({ ok: false, text: [x.title, x.hint].filter(Boolean).join('. ') }); } finally { setBusy(false); }
  };
  return (
    <form className="ks-form" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      {ASK_METHODS.map((m) => <label key={m}>{t(`method.${m}`)}<input value={next[m]} maxLength={300} autoComplete="off" readOnly={!canEdit} placeholder={t('ma_ph')} onChange={(e) => { setNext({ ...next, [m]: e.target.value }); setNote(null); }} /></label>)}
      {canEdit && change ? <label>{t('ei_issuer_reason')}<input value={reason} maxLength={500} autoComplete="off" onChange={(e) => setReason(e.target.value)} /></label> : null}
      {note ? <p role={note.ok ? 'status' : 'alert'}>{note.text}</p> : null}
      {canEdit ? <Btn type="submit" tone="primary" disabled={busy || !change || reason.trim().length < 3}>{t('dc_save')}</Btn> : null}
    </form>
  );
}
