// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 02:50 AM Johnny Chu - Chu Hoàng Anh] L2-DIEM-MAN — VIEW cài đặt điểm và các hạng khách; lưu riêng với từng chương trình.
import { useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn } from '@bizcity/web-shell/ui-kit';
import { newId } from '../../model/http';
import { settingsBody, settingsForm, type Content, type TierForm } from '../../model/loyalty/program';
import type { Fmt } from '../../model/sale/money';
import './loyalty.css';

export function LoyaltySettings({ content, canEdit, busy, onSave, t, f }: { content: Content; canEdit: boolean; busy: boolean; onSave: (c: Content) => void; t: ShellT; f: Fmt }) {
  const [x, setX] = useState(() => settingsForm(content, f)), [say, setSay] = useState('');
  const set = (p: Partial<typeof x>) => { setX((v) => ({ ...v, ...p })); setSay(''); }, tier = (id: string, p: Partial<TierForm>) => set({ tiers: x.tiers.map((r) => (r.id === id ? { ...r, ...p } : r)) });
  const save = () => { const r = settingsBody(x, f); if ('bad' in r) return setSay(t(`la_bad.${r.bad}`)); onSave({ ...content, ...r }); };
  const check = (k: 'earn' | 'redeem' | 'tier_multiplier') => <label><span><input type="checkbox" checked={x[k]} onChange={(e) => set({ [k]: e.target.checked })} /> {t(`la_${k}`)}</span></label>;
  return (
    <form className="ks-form" aria-label={t('la_settings')} onSubmit={(e) => { e.preventDefault(); save(); }}>
      <fieldset className="ks-la" disabled={!canEdit}>
        <legend>{t('la_settings')}</legend>
        {check('earn')}{check('redeem')}{check('tier_multiplier')}
        <label>{t('la_min_redeem')}<input inputMode="numeric" maxLength={15} value={x.min_redeem} onChange={(e) => set({ min_redeem: e.target.value })} /></label>
        <label>{t('la_label')}<input maxLength={50} value={x.label} onChange={(e) => set({ label: e.target.value })} /></label>
      </fieldset>
      <fieldset className="ks-la" disabled={!canEdit}>
        <legend>{t('la_tiers')}</legend>
        <p>{t('la_tiers_hint')}</p>
        <div className="ks-lines"><table aria-label={t('la_tiers')}><thead><tr><th>{t('la_tier_key')}</th><th>{t('la_tier_name')}</th><th>{t('la_tier_min')}</th><th>{t('la_tier_by')}</th><th /></tr></thead>
          <tbody>{x.tiers.map((r, i) => { const cell = (k: 'key' | 'name' | 'min_points' | 'multiplier', label: string, max: number) => <td><input aria-label={t('la_row', { what: label, n: i + 1 })} maxLength={max} value={r[k]} onChange={(e) => tier(r.id, { [k]: e.target.value })} /></td>; return (
            <tr key={r.id}>{cell('key', t('la_tier_key'), 50)}{cell('name', t('la_tier_name'), 100)}{cell('min_points', t('la_tier_min'), 15)}{cell('multiplier', t('la_tier_by'), 10)}
              <td><Btn size="sm" aria-label={t('la_tier_drop', { n: i + 1 })} onClick={() => set({ tiers: x.tiers.filter((v) => v.id !== r.id) })}>{t('la_drop')}</Btn></td></tr>
          ); })}</tbody></table></div>
        <Btn disabled={x.tiers.length >= 50} onClick={() => set({ tiers: [...x.tiers, { id: newId(), key: '', name: '', min_points: '', multiplier: '1' }] })}>{t('la_tier_add')}</Btn>
      </fieldset>
      {say ? <p role="alert">{say}</p> : null}
      {canEdit ? <Btn tone="primary" type="submit" disabled={busy}>{t('la_settings_save')}</Btn> : null}
    </form>
  );
}
