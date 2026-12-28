// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:45 PM Johnny Chu - Chu Hoàng Anh] L2-GIAM-TAY — VIEW mục Giảm tay, tặng quà ở Thiết lập: mở cho mọi nhân viên hay chỉ người được chọn, và danh sách người được chọn.
import { useMemo, useState } from 'react';
import { dateTime } from '@bizcity/web-shell/format';
import { Badge, Btn, State } from '@bizcity/web-shell/ui-kit';
import { useLoaded } from '../../controller/useLoaded';
import { cashierError } from '../../model/sale/errors';
import { manualStaffApi, STAFF_PER_PAGE, type ManualStaff, type ManualUser } from '../../model/settings/manual-staff';
import { ManualAllSwitch } from './SaleSwitchSection';
import type { SectionProps } from './SettingsPage';

export function ManualStaffSection(p: SectionProps) {
  const { call, canEdit, t, f } = p, api = useMemo(() => manualStaffApi(call), [call]), [text, setText] = useState(''), [find, setFind] = useState({ q: '', page: 1 }), [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [last, setLast] = useState<ManualStaff | null>(null);
  const { got } = useLoaded<ManualStaff>(JSON.stringify(['giam-tay', find, turn]), async (stopped) => { const d = await api.list(find.q, find.page); if (!stopped()) setLast(d); return d; });
  if (got && 'error' in got) { const e = cashierError(got.error, [], t, f); return <State kind="error" error={{ message: e.title, hint: e.hint, code: e.code }} action={<Btn tone="primary" onClick={() => setTurn((n) => n + 1)}>{t('retry')}</Btn>} />; }
  const d = got?.data ?? last; // đang đọc lại thì giữ bảng cũ, không nháy
  const change = async (u: ManualUser) => {
    if (busy) return;
    setBusy(true); setError('');
    try { await api.set(u.id, !u.allowed); } catch (e) { setError(cashierError(e, [], t, f).title); } finally { setBusy(false); setTurn((n) => n + 1); }
  };
  const pages = d ? Math.max(1, Math.ceil(d.total / STAFF_PER_PAGE)) : 1, name = (u: ManualUser) => u.name || u.email;
  return (
    <>
      <ManualAllSwitch {...p} />
      <section aria-label={t('ms_list')}>
        <p>{t('ms_list_intro')} {d ? t('ms_count', { n: d.allowed }) : ''}</p>
        <form className="ks-filters" onSubmit={(e) => { e.preventDefault(); setFind({ q: text, page: 1 }); }}>
          <input type="search" aria-label={t('nq_find')} placeholder={t('nq_find')} maxLength={100} value={text} onChange={(e) => setText(e.target.value)} /><Btn type="submit">{t('nq_go')}</Btn>
        </form>
        {error ? <p role="alert">{error}</p> : null}
        {!d ? <State kind="loading" /> : <div className="ks-lines"><table aria-label={t('ms_list')} aria-busy={!got || undefined}><thead><tr><th>{t('nq_user')}</th><th>{t('ms_granted')}</th><th>{t('ms_can')}</th></tr></thead>
          <tbody>{d.users.length ? d.users.map((u) => (
            <tr key={u.id}><td><b>{name(u)}</b> {u.active ? null : <Badge>{t('nq_inactive')}</Badge>}<br /><small>{u.email}</small></td><td>{u.granted_at ? `${u.granted_by} · ${dateTime(u.granted_at, f)}` : '—'}</td>
              <td><input type="checkbox" role="switch" aria-label={t('ms_allow', { name: name(u) })} checked={u.allowed} disabled={!canEdit || busy || !got || (!u.active && !u.allowed)} onChange={() => void change(u)} /></td></tr>
          )) : <tr><td colSpan={3}>{t('nq_none')}</td></tr>}</tbody></table></div>}
        {d && pages > 1 ? <nav aria-label={t('nq_pages')}><Btn size="sm" disabled={d.page <= 1} onClick={() => setFind({ ...find, page: d.page - 1 })}>{t('nq_prev')}</Btn> {t('nq_page', { page: d.page, pages, total: d.total })} <Btn size="sm" disabled={d.page >= pages} onClick={() => setFind({ ...find, page: d.page + 1 })}>{t('nq_next')}</Btn></nav> : null}
      </section>
    </>
  );
}
