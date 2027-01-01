// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 08:09 PM Johnny Chu - Chu Hoàng Anh] L2-KIEU-BAY — VIEW mục Kiểu bày màn bán: bật tắt câu hỏi, xem cửa hàng chọn gì lúc đầu và đang dùng gì.
import { useMemo, useState } from 'react';
import { Btn, State } from '@bizcity/web-shell/ui-kit';
import { useLoaded } from '../../controller/useLoaded';
import { shortTime } from '../../model/online/text';
import { cashierError } from '../../model/sale/errors';
import { saleLayoutApi, type LayoutState } from '../../model/settings/sale-layout';
import type { SectionProps } from './SettingsPage';

export function LayoutSection({ call, canEdit, t, f }: SectionProps) {
  const api = useMemo(() => saleLayoutApi(call), [call]), [turn, setTurn] = useState(0), { got } = useLoaded<LayoutState>(`kieu-bay:${turn}`, api.get);
  const [next, setNext] = useState<boolean | null>(null), [reason, setReason] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  if (!got) return <State kind="loading" />;
  const say = (e: unknown) => cashierError(e, [], t, f);
  if ('error' in got) { const e = say(got.error); return <State kind="error" error={{ message: e.title, hint: e.hint, code: e.code }} action={<Btn tone="primary" onClick={() => setTurn((n) => n + 1)}>{t('retry')}</Btn>} />; }
  const d = got.data, want = next ?? d.ask;
  const submit = async () => {
    setBusy(true); setNote(null);
    try { await api.ask(want, reason); setNext(null); setReason(''); setNote({ ok: true, text: t(want ? 'lo_saved_on' : 'lo_saved_off') }); setTurn((n) => n + 1); } catch (e) { const x = say(e); setNote({ ok: false, text: [x.title, x.hint].filter(Boolean).join('. ') }); } finally { setBusy(false); }
  };
  return (
    <section aria-label={t('lo_title')}>
      <p>{t('lo_intro')}</p>
      <dl data-testid="lo-state"><dt>{t('lo_using')}</dt><dd>{t(`lo_n.${d.touch_on_pc ? 'simple' : 'detail'}`)}</dd>
        <dt>{t('lo_first')}</dt><dd>{d.choice ? t('lo_first_by', { choice: t(`lo_n.${d.choice}`), name: d.by_name, at: d.at ? shortTime(d.at) : '' }) : t('lo_first_none')}</dd></dl>
      <form className="ks-form" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {[false, true].map((on) => <label key={String(on)}><input type="radio" name="hoi-kieu-bay" checked={want === on} disabled={!canEdit || busy} onChange={() => { setNext(on); setNote(null); }} /> {t(on ? 'lo_on' : 'lo_off')}</label>)}
        {canEdit && want !== d.ask ? <label>{t('ei_issuer_reason')}<input value={reason} maxLength={500} autoComplete="off" onChange={(e) => setReason(e.target.value)} /></label> : null}
        {canEdit ? <Btn type="submit" tone="primary" disabled={busy || want === d.ask || reason.trim().length < 3}>{t('dc_save')}</Btn> : <p><small>{t('st_read_only')}</small></p>}
      </form>
      {note ? <p role={note.ok ? 'status' : 'alert'}>{note.text}</p> : null}
    </section>
  );
}
