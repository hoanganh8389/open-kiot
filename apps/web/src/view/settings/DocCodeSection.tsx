// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 06:25 PM Johnny Chu - Chu Hoàng Anh] P5-MP — VIEW mục Mã phiếu: kiểu mã của từng chi nhánh, mã kế tiếp, nối tiếp số của phần mềm cũ.
import { useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Badge, Btn, Sheet, State } from '@bizcity/web-shell/ui-kit';
import { useDocCodes } from '../../controller/settings/useDocCodes';
import { cashierError } from '../../model/sale/errors';
import { formOf, problemOf, STYLES, type DocCode, type DocCodeForm, type Field, type Style } from '../../model/settings/doc-code';
import type { SectionProps } from './SettingsPage';

const nameOf = (branch: string, t: ShellT) => branch || t('dc_no_branch');

export function DocCodeSection({ call, canEdit, t, f }: SectionProps) {
  const v = useDocCodes(call), [edit, setEdit] = useState<DocCode | null>(null);
  if (!v.got) return <State kind="loading" />;
  if ('error' in v.got) { const e = cashierError(v.got.error, [], t, f); return <State kind="error" error={{ message: e.title, hint: e.hint, code: e.code }} action={<Btn tone="primary" onClick={v.reload}>{t('retry')}</Btn>} />; }
  return (
    <section aria-label={t('dc_title')}>
      <p>{t('dc_intro')}</p>
      <div className="ks-lines">
        <table>
          <thead><tr><th>{t('dc_branch')}</th><th>{t('dc_style')}</th><th>{t('dc_next_sale')}</th><th>{t('dc_next_return')}</th><th>{t('dc_next_receipt')}</th><th>{t('dc_next_payment')}</th><th /></tr></thead>
          <tbody>
            {v.got.data.map((x) => (
              <tr key={x.branch}>
                <td>{nameOf(x.branch, t)}</td><td><Badge tone={x.style === 'kiot' ? undefined : 'info'}>{t(`dc_style.${x.style}`)}</Badge></td>
                <td>{x.next_sale || t('dc_by_year', { series: 'HD' })}</td><td>{x.next_return || t('dc_by_year', { series: 'TH' })}</td><td>{x.next_receipt || t('dc_by_year', { series: 'TN' })}</td><td>{x.next_payment || t('dc_no_number')}</td>
                <td>{canEdit ? <Btn size="sm" onClick={() => setEdit(x)}>{t('dc_edit')}</Btn> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canEdit ? null : <p><small>{t('st_read_only')}</small></p>}
      {edit ? <Editor x={edit} save={v.save} onClose={() => setEdit(null)} t={t} f={f} /> : null}
    </section>
  );
}

function Editor({ x, save, onClose, t, f }: { x: DocCode; save: (branch: string, v: DocCodeForm) => Promise<void>; onClose: () => void } & Pick<SectionProps, 't' | 'f'>) {
  const [v, setV] = useState(() => formOf(x)), [busy, setBusy] = useState(false), [error, setError] = useState<unknown>(null);
  const bad = problemOf(v), err = error ? cashierError(error, [], t, f) : null;
  const submit = async () => { if (bad || busy) return; setBusy(true); setError(null); try { await save(x.branch, v); onClose(); } catch (e) { setError(e); } finally { setBusy(false); } };
  const field = (k: Field, max: number) => <label>{t(`dc_f.${k}`)}<input value={v[k]} maxLength={max} inputMode={k === 'last_sale' || k === 'last_return' ? 'numeric' : undefined} autoComplete="off" aria-invalid={bad === k || undefined} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>;
  return (
    <Sheet open title={t('dc_edit_title', { branch: nameOf(x.branch, t) })} onClose={onClose} error={err ? [err.title, err.hint].filter(Boolean).join('. ') : null}
      footer={<><Btn onClick={onClose}>{t('o_close')}</Btn><Btn tone="primary" disabled={busy || bad !== null} onClick={() => void submit()}>{t('dc_save')}</Btn></>}>
      <form className="ks-form ks-return" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <fieldset>
          <legend>{t('dc_style')}</legend>
          {STYLES.map((s: Style) => <label key={s} style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}><input type="radio" style={{ width: 'auto', minHeight: 0 }} name="style" checked={v.style === s} onChange={() => setV({ ...v, style: s })} /> {t(`dc_style.${s}`)} <small>{t(`dc_hint.${s}`)}</small></label>)}
        </fieldset>
        {v.style === 'kiot' ? null : <>{field('shop_code', 5)}{field('last_sale', 8)}{field('last_return', 8)}{field('last_receipt', 24)}{field('last_payment', 24)}<p><small>{t('dc_start_hint')}</small></p></>}
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
