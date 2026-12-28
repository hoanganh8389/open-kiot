// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 03:27 AM Johnny Chu - Chu Hoàng Anh] L2-KM-MAN — VIEW một luật của chương trình khuyến mại, ô hiện theo loại luật.
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn } from '@bizcity/web-shell/ui-kit';
import { useItems } from '../../controller/promo-admin/useItems';
import type { KeyedCall } from '../../model/http';
import { hasLots, newTier, type RuleForm } from '../../model/promo-admin/rules';
import { PickItems } from '../voucher/PickItems';
import { ItemRows, UnitPick } from './ItemRows';

type Text = 'value' | 'min_qty' | 'max_discount' | 'required' | 'choose' | 'gift_qty' | 'combo_pct' | 'min_distinct' | 'code' | 'name' | 'max_times' | 'min_order' | 'total_qty' | 'per_customer' | 'days' | 'year';
export function RuleFields({ call, quay, n, rule: r, onChange, onDrop, t }: { call: KeyedCall; quay: string; n: number; rule: RuleForm; onChange: (p: Partial<RuleForm>) => void; onDrop: (() => void) | null; t: ShellT }) {
  const k = r.type, one = k === 'percent' || k === 'fixed_price', known = useItems(call, quay, one ? r.item : []);
  const text = (f: Text, label: string, max = 15) => <label>{label}<input value={r[f]} maxLength={max} autoComplete="off" onChange={(e) => onChange({ [f]: e.target.value })} /></label>;
  const by = <label>{t('pa_by')}<select value={r.by} onChange={(e) => onChange({ by: e.target.value as RuleForm['by'] })}><option value="pct">{t('pa_by.pct')}</option><option value="amount">{t(k === 'voucher' ? 'pa_by.order' : 'pa_by.amount')}</option></select></label>;
  const many = (label: string) => <PickItems call={call} quay={quay} label={label} ids={r.items} onChange={(items) => onChange({ items })} t={t} />;
  return (
    <fieldset aria-label={t('pa_rule', { n })}>
      <legend>{t('pa_rule', { n })} · {t(`pa_rule.${k}`)}</legend>
      {one ? <>
        <PickItems call={call} quay={quay} label={t('pa_item')} ids={r.item} onChange={(ids) => onChange({ item: ids.slice(-1), ...(ids.at(-1) === r.item[0] ? {} : { unit: '' }) })} t={t} />
        <UnitPick label={t('pa_unit')} value={r.unit} units={r.item[0] ? known[r.item[0]]?.units ?? [] : []} onChange={(unit) => onChange({ unit })} t={t} />
        {k === 'percent' ? by : null}{text('value', t(k === 'fixed_price' ? 'pa_price' : r.by === 'pct' ? 'pa_pct' : 'pa_amount'))}{text('min_qty', t('pa_min_qty'), 6)}
        {k === 'percent' ? <>{text('max_discount', t('pa_max'))}<label>{t('pa_max_mode')}<select value={r.max_mode} onChange={(e) => onChange({ max_mode: e.target.value as RuleForm['max_mode'] })}><option value="">{t('pa_max_mode.none')}</option><option value="line">{t('pa_max_mode.line')}</option><option value="unit">{t('pa_max_mode.unit')}</option></select></label></> : null}
      </> : null}
      {k === 'buy_get' ? <ItemRows call={call} quay={quay} label={t('pa_buy')} rows={r.buy} onChange={(buy) => onChange({ buy })} t={t} /> : null}
      {k === 'buy_get' || k === 'order_gift' ? <><ItemRows call={call} quay={quay} label={t('pa_gifts')} rows={r.gifts} onChange={(gifts) => onChange({ gifts })} t={t} />{r.gifts.length > 2 || r.choose ? text('choose', t('pa_choose'), 2) : null}</> : null}
      {k === 'cheapest_free' ? <>{many(t('pa_items'))}{text('required', t('pa_required'), 6)}{text('gift_qty', t('pa_free'), 6)}</> : null}
      {k === 'pool_combo' ? <>
        {many(t('pa_items'))}
        {r.tiers.map((x, i) => <div key={x.id} className="ks-filters">{(['min_qty', 'pct'] as const).map((c) => <label key={c}>{t(`pa_tier.${c}`, { n: i + 1 })}<input value={x[c]} maxLength={10} onChange={(e) => onChange({ tiers: r.tiers.map((v) => (v.id === x.id ? { ...v, [c]: e.target.value } : v)) })} /></label>)}
          <Btn size="sm" aria-label={t('pa_tier_drop', { n: i + 1 })} onClick={() => onChange({ tiers: r.tiers.filter((v) => v.id !== x.id) })}>{t('pa_drop')}</Btn></div>)}
        <Btn disabled={r.tiers.length >= 20} onClick={() => onChange({ tiers: [...r.tiers, newTier()] })}>{t('pa_tier_add')}</Btn>
        {text('combo_pct', t('pa_combo_pct'))}{text('min_distinct', t('pa_distinct'), 6)}
      </> : null}
      {k === 'bundle' ? <>{text('code', t('pa_set_code'), 32)}{text('name', t('pa_set_name'), 120)}<ItemRows call={call} quay={quay} label={t('pa_set_items')} rows={r.buy} onChange={(buy) => onChange({ buy })} t={t} />{text('value', t('pa_set_price'))}{text('max_times', t('pa_set_times'), 6)}</> : null}
      {k === 'voucher' ? <><p>{t('pa_voucher_hint')}</p>{by}{text('value', t(r.by === 'pct' ? 'pa_pct' : 'pa_amount'))}{text('max_discount', t('pa_max'))}{text('min_order', t('pa_voucher_min'))}{text('total_qty', t('pa_uses'), 10)}{text('per_customer', t('pa_uses_each'), 6)}</> : null}
      {hasLots(k) ? <details>
        <summary>{t('pa_lots')}</summary>
        <p>{t('pa_lots_hint')}</p>
        {text('days', t('pa_lot_days'), 4)}<label>{t('pa_lot_month')}<input type="month" value={r.month} onChange={(e) => onChange({ month: e.target.value })} /></label>{text('year', t('pa_lot_year'), 4)}
        <label>{t('pa_lot_nos')}<textarea rows={2} maxLength={3500} value={r.nos} onChange={(e) => onChange({ nos: e.target.value })} /></label>
      </details> : null}
      {onDrop ? <Btn size="sm" aria-label={t('pa_rule_drop', { n })} onClick={onDrop}>{t('pa_drop')}</Btn> : null}
    </fieldset>
  );
}
