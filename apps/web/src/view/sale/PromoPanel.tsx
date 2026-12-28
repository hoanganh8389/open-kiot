// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:59 PM Johnny Chu - Chu Hoàng Anh] L1-KM — VIEW khuyến mại ở màn bán: khung nhanh trong khung thanh toán (không chặn màn), mã giảm giá, dòng quà trong bảng hàng. ADAPT open-pos@104b3075:react/src/features/promotions/PromotionPanel.tsx, sale/legacy/LegacyCartTable.tsx (dòng TẶNG).
import { useEffect, useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn } from '@bizcity/web-shell/ui-kit';
import type { Sale } from '../../controller/sale/useSale';
import { isLocked } from '../../model/sale/cart';
import { showMoney, showQty, sign, type Fmt } from '../../model/sale/money';
import { offPct, type PromoGift, type PromoRow } from '../../model/sale/promo';

interface Props { s: Sale; t: ShellT; f: Fmt }

export const rowTitle = (r: PromoRow, t: ShellT): string => (r.type === 'cheapest' ? t('promo_cheapest') : r.item_name || r.sku || r.name);
export const rowKind = (r: PromoRow, t: ShellT, f: Fmt): string => (r.blocked === 'out_of_stock' ? t('promo_out') : offPct(r) > 0 ? t('promo_off', { pct: offPct(r) }) : r.type === 'discount' || r.type === 'bundle' ? t('promo_discount') : t('promo_gift', { qty: showQty(r.gift_qty, f) }));

export function PromoPanel({ s, t, f }: Props) {
  const p = s.promo, locked = isLocked(s.tab);
  return (
    <section className="ks-promo" aria-label={t('promo')}>
      <header><b>{t('promo')}</b><Btn size="sm" onClick={() => p.openSheet()}>{t('promo_table')}</Btn></header>
      {p.rows.length === 0 ? <small>{t(p.ready ? 'promo_none' : 'quoting')}</small> : (
        <ul>
          {p.rows.map((r) => ({ ...r, on: r.selected || p.isGone(r.key) })).map((r) => (
            <li key={r.key} data-on={r.on || undefined}>
              <label><input type="checkbox" checked={r.on} disabled={locked || !p.ready || (r.blocked !== '' && !r.on)} onChange={() => p.toggle(r.key)} aria-label={`${r.name}, ${rowTitle(r, t)}`} />
                <span><b>{r.name}</b><small>{rowKind(r, t, f)} · {rowTitle(r, t)}{r.choose ? ` · ${t('promo_n_of', { n: r.choose })}` : ''}</small>{r.blocked && !r.selected ? <small className="ks-owed">{t(`promo_block_${r.blocked}`)}</small> : null}</span></label>
            </li>
          ))}
        </ul>
      )}
      {p.got?.applied.filter((a) => sign(a.discount) > 0).map((a) => <p key={a.program_id} className="ks-applied"><span>{a.name}</span><b>−{showMoney(a.discount, f)}</b></p>)}
      <Coupons s={s} t={t} f={f} />
    </section>
  );
}

function Coupons({ s, t, f }: Props) {
  const p = s.promo, locked = isLocked(s.tab);
  const [text, setText] = useState('');
  return (
    <div className="ks-coupons">
      <form onSubmit={(e) => { e.preventDefault(); p.addCoupon(text); setText(''); }}>
        <input aria-label={t('coupon')} placeholder={t('coupon_ph')} autoComplete="off" maxLength={40} value={text} disabled={locked} onChange={(e) => setText(e.target.value)} />
        <Btn type="submit" size="sm" disabled={locked || !text.trim()}>{t('coupon_add')}</Btn>
      </form>
      {p.coupons.map((c) => {
        const v = s.points.voucher?.code === c ? s.points.voucher : null, bad = p.got?.coupon_errors.find((e) => e.coupon === c), ok = p.got?.applied.find((a) => a.via_coupon && a.code.toUpperCase() === c);
        return <p key={c} data-testid="coupon" data-bad={bad ? true : undefined}><b>{c}</b><span>{bad ? bad.message : v ? `${v.name} −${showMoney(v.amount, f)}` : ok?.name ?? '…'}</span><button type="button" className="ks-x" disabled={locked} aria-label={t('coupon_drop', { code: c })} onClick={() => p.dropCoupon(c)}>×</button></p>;
      })}
    </div>
  );
}

// [2026-12-28 03:25 AM Johnny Chu - Chu Hoàng Anh] L1-HAN-MUC — chương trình hết hạn mức số lượng: còn tặng / còn giảm bao nhiêu (SaleScreen.tsx:418 của OpenPOS)
export function LimitNote({ s }: { s: Sale }) {
  const limits = s.promo.got?.limits ?? [], spent = s.promo.got?.spent ?? [];
  return (
    <>
      {spent.length === 0 ? null : <p className="ks-err" role="alert" data-testid="promo-spent">{spent.map((x) => x.text).join('. ')}.</p>}
      {limits.length === 0 ? null : <p className="ks-warn" role="status" data-testid="promo-limit">{limits.map((x) => x.text).join('. ')}.</p>}
    </>
  );
}

/** Các dòng quà của chương trình, nối dưới dòng hàng của hoá đơn. */
export function GiftRows({ s, t, f }: Props) {
  const gifts = (s.promo.got?.gifts ?? []).filter((g) => sign(g.entitled) > 0), locked = isLocked(s.tab);
  const nameOf = (g: PromoGift) => s.promo.rows.find((r) => r.program_id === g.program_id)?.name ?? '';
  return (
    <>
      {gifts.map((g) => {
        const own = !g.key.startsWith('cheapest:'), less = g.qty !== g.entitled, of = { qty: showQty(g.qty, f), max: showQty(g.entitled, f) }, why = s.promo.reasonOf(g.key);
        return (
          <tr key={g.key} data-testid="promo-gift">
            <td /><td>{g.sku}</td>
            <td><span className="ks-tag">{t('tag_gift')}</span><b>{g.item_name}</b></td>
            <td>{own ? <GiftQty g={g} label={t('promo_gift_qty', { name: g.item_name })} disabled={locked} f={f} onSave={(n) => s.promo.askGift(g, n)} /> : of.qty}</td>
            <td>{g.unit}</td><td className="ks-num">0</td><td /><td /><td /><td /><td className="ks-num"><b>0</b></td><td>—</td>
            <td className="ks-note"><span>{nameOf(g)}{!own ? ` · ${t('promo_from_cart')}` : less && why ? ` · ${t('promo_lowered', of)} — ${why}` : less ? ` · ${t(g.cut === 'stock' ? 'promo_cut_stock' : g.cut === 'limit' ? 'promo_cut_limit' : g.cut === 'pool' ? 'promo_cut_pool' : 'promo_lowered', of)}` : ''}</span></td>
          </tr>
        );
      })}
    </>
  );
}

function GiftQty({ g, label, disabled, f, onSave }: { g: PromoGift; label: string; disabled: boolean; f: Fmt; onSave: (n: number) => void }) {
  const shown = showQty(g.qty, f);
  const [text, setText] = useState(shown);
  useEffect(() => setText(shown), [shown]);
  const commit = () => { const n = /^\d+$/.test(text.trim()) ? Number(text) : null; setText(shown); if (n !== null && text.trim() !== shown) onSave(Math.min(n, Number(g.entitled))); };
  return <span className="ks-qty"><input inputMode="numeric" aria-label={label} title={`≤ ${showQty(g.entitled, f)}`} value={text} disabled={disabled} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }} /></span>;
}
