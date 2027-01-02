// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 02:50 AM Johnny Chu - Chu Hoàng Anh] L2-DIEM-MAN — VIEW hộp khai một chương trình điểm: bốn cách tích, hai cách đổi. Mã đã lưu thì khoá; lỗi nghiệp vụ do máy chủ nêu.
import { useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn, Sheet } from '@bizcity/web-shell/ui-kit';
import type { KeyedCall } from '../../model/http';
import { KINDS, newLevel, newPolicy, newReward, policyBody, policyForm, type Kind, type Policy, type PolicyForm, type Tier } from '../../model/loyalty/program';
import type { Fmt } from '../../model/sale/money';
import { PickItems } from '../voucher/PickItems';
import { RewardFields } from './RewardFields';
import './loyalty.css';

interface Props { call: KeyedCall; quay: string; tiers: readonly Tier[]; row: Policy | null; /** Trả về câu lỗi, hoặc null khi đã lưu. */ onSave: (p: Policy) => Promise<string | null>; onClose: () => void; t: ShellT; f: Fmt }
type Text = 'code' | 'title' | 'priority' | 'branches' | 'min_order' | 'max_points' | 'keep_days' | 'earn_rate' | 'earn_unit' | 'multiplier';

export function PolicySheet({ call, quay, tiers, row, onSave, onClose, t, f }: Props) {
  const [x, setX] = useState<PolicyForm>(() => (row ? policyForm(row, f) : newPolicy())), [busy, setBusy] = useState(false), [say, setSay] = useState('');
  const set = (p: Partial<PolicyForm>) => { setX((v) => ({ ...v, ...p })); setSay(''); }, k = x.kind, redeem = k === 'gift' || k === 'voucher', byMoney = k === 'amount' || k === 'multiply';
  const save = async () => {
    const r = policyBody(x, f);
    if ('bad' in r) return setSay(t(`la_bad.${r.bad}`));
    setBusy(true);
    const bad = await onSave(r.policy);
    if (bad) { setSay(bad); setBusy(false); }
  };
  const text = (key: Text, label: string, max = 15, off = false) => <label>{label}<input value={x[key]} maxLength={max} disabled={off} autoComplete="off" onChange={(e) => set({ [key]: e.target.value })} /></label>;
  const day = (key: 'from' | 'to', label: string) => <label>{label}<input type="date" value={x[key]} onChange={(e) => set({ [key]: e.target.value })} /></label>;
  return (
    <Sheet open title={row ? t('la_edit', { code: row.code }) : t('la_new')} onClose={onClose} footer={<><Btn onClick={onClose}>{t('va_close')}</Btn><Btn tone="primary" disabled={busy} onClick={() => void save()}>{t('dc_save')}</Btn></>}>
      <form className="ks-form" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <label>{t('la_kind')}<select value={k} onChange={(e) => set({ kind: e.target.value as Kind })}>{KINDS.map((o) => <option key={o} value={o}>{t(`la_kind.${o}`)}</option>)}</select></label>
        <p>{t(`la_hint.${k}`)}</p>
        {text('code', t('la_code'), 40, row !== null)}{text('title', t('la_name'), 200)}
        <label><span><input type="checkbox" checked={x.active} onChange={(e) => set({ active: e.target.checked })} /> {t('la_active')}</span></label>
        {day('from', t('la_from'))}{day('to', t('la_to'))}{text('branches', t('la_branches'), 2000)}{text('min_order', t('la_min'))}
        {byMoney ? <>{text('earn_rate', t('la_rate'))}{text('earn_unit', t('la_unit'))}</> : null}
        {k === 'multiply' ? text('multiplier', t('la_by'), 10) : null}
        {k === 'item' ? <>
          <PickItems call={call} quay={quay} label={t('la_items')} ids={x.items.map((r) => r.item_id)} onChange={(ids) => set({ items: ids.map((id) => x.items.find((r) => r.item_id === id) ?? { item_id: id, points: '1' }) })} t={t} />
          {x.items.map((r, i) => <label key={r.item_id}>{t('la_item_points', { n: i + 1 })}<input value={r.points} maxLength={15} onChange={(e) => set({ items: x.items.map((v) => (v.item_id === r.item_id ? { ...v, points: e.target.value } : v)) })} /></label>)}
        </> : null}
        {k === 'bonus' ? <fieldset className="ks-la">
          <legend>{t('la_levels')}</legend>
          {x.levels.map((r, i) => <div key={r.id} className="ks-filters">{(['min_amount', 'points'] as const).map((c) => <label key={c}>{t(`la_level.${c}`, { n: i + 1 })}<input value={r[c]} maxLength={15} onChange={(e) => set({ levels: x.levels.map((v) => (v.id === r.id ? { ...v, [c]: e.target.value } : v)) })} /></label>)}
            <Btn size="sm" aria-label={t('la_level_drop', { n: i + 1 })} onClick={() => set({ levels: x.levels.filter((v) => v.id !== r.id) })}>{t('la_drop')}</Btn></div>)}
          <Btn onClick={() => set({ levels: [...x.levels, newLevel()] })}>{t('la_level_add')}</Btn>
        </fieldset> : null}
        {redeem ? <>
          {x.rewards.map((r, i) => <RewardFields key={r.id} call={call} quay={quay} n={i + 1} row={r} kind={k} tiers={tiers} onChange={(p) => set({ rewards: x.rewards.map((v) => (v.id === r.id ? { ...v, ...p } : v)) })} onDrop={() => set({ rewards: x.rewards.filter((v) => v.id !== r.id) })} t={t} />)}
          <Btn onClick={() => set({ rewards: [...x.rewards, newReward()] })}>{t('la_reward_add')}</Btn>
        </> : <>{text('max_points', t('la_max'))}{text('keep_days', t('la_keep'), 5)}</>}
        {text('priority', t('la_priority'), 6)}
        {say ? <p role="alert">{say}</p> : null}
      </form>
    </Sheet>
  );
}
