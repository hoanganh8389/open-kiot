// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 02:50 AM Johnny Chu - Chu Hoàng Anh] L2-DIEM-MAN — VIEW một phần thưởng khách đổi được: quà hoặc voucher, điểm cần đổi theo hạng, thời hạn.
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn } from '@bizcity/web-shell/ui-kit';
import type { KeyedCall } from '../../model/http';
import type { RewardForm, Tier } from '../../model/loyalty/program';
import { PickItems } from '../voucher/PickItems';
import './loyalty.css';

type Text = 'code' | 'name' | 'points' | 'qty' | 'discount_value' | 'max_discount' | 'min_order' | 'use_days';
export function RewardFields({ call, quay, n, row: r, kind, tiers, onChange, onDrop, t }: { call: KeyedCall; quay: string; n: number; row: RewardForm; kind: 'gift' | 'voucher'; tiers: readonly Tier[]; onChange: (p: Partial<RewardForm>) => void; onDrop: () => void; t: ShellT }) {
  const text = (k: Text, label: string, max = 15) => <label>{label}<input value={r[k]} maxLength={max} autoComplete="off" onChange={(e) => onChange({ [k]: e.target.value })} /></label>;
  const day = (k: 'from' | 'to', label: string) => <label>{label}<input type="date" value={r[k]} onChange={(e) => onChange({ [k]: e.target.value })} /></label>;
  return (
    <fieldset className="ks-la">
      <legend>{t('la_reward_n', { n })}</legend>
      {text('code', t('la_reward_code'), 40)}{text('name', t(kind === 'gift' ? 'la_gift_name' : 'la_voucher_name'), 200)}
      {text('points', t('la_reward_points'))}
      {tiers.map((x) => <label key={x.key}>{t('la_reward_tier_points', { tier: x.name })}<input value={r.tier_points[x.key] ?? ''} maxLength={15} onChange={(e) => onChange({ tier_points: { ...r.tier_points, [x.key]: e.target.value } })} /></label>)}
      <label>{t('la_reward_tier')}<select value={r.min_tier} onChange={(e) => onChange({ min_tier: e.target.value })}><option value="">{t('la_any_tier')}</option>{tiers.map((x) => <option key={x.key} value={x.key}>{x.name}</option>)}</select></label>
      {kind === 'gift' ? <PickItems call={call} quay={quay} label={t('la_gift_item')} ids={r.item_id ? [r.item_id] : []} onChange={(ids) => onChange({ item_id: ids.at(-1) ?? '' })} t={t} /> : (
        <>
          <label>{t('la_discount_type')}<select value={r.discount_type} onChange={(e) => onChange({ discount_type: e.target.value as RewardForm['discount_type'] })}><option value="amount">{t('la_by_amount')}</option><option value="percent">{t('la_by_percent')}</option></select></label>
          {text('discount_value', t('la_discount'))}{r.discount_type === 'percent' ? text('max_discount', t('la_discount_max')) : null}{text('min_order', t('la_voucher_min'))}{text('use_days', t('la_use_days'), 5)}
        </>
      )}
      {text('qty', t(kind === 'gift' ? 'la_gift_qty' : 'la_voucher_qty'), 4)}{day('from', t('la_from'))}{day('to', t('la_to'))}
      <label><span><input type="checkbox" checked={r.active} onChange={(e) => onChange({ active: e.target.checked })} /> {t('la_reward_on')}</span></label>
      <Btn size="sm" aria-label={t('la_reward_drop', { n })} onClick={onDrop}>{t('la_drop')}</Btn>
    </fieldset>
  );
}
