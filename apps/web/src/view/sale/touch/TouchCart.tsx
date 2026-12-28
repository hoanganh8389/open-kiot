// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:47 PM Johnny Chu - Chu Hoàng Anh] L4-MAN-CHAM — VIEW giỏ hàng màn chạm: mỗi mặt hàng một thẻ, nút to. Chiết khấu, quà, tồn từng cửa hàng xem ở bảng chi tiết, vẫn là bảng của màn bán. PORT open-pos@104b3075:templates/front/partials/mobile-v2/thanh-phan/dong-gio.php.
import { useState, type ReactNode } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn, State } from '@bizcity/web-shell/ui-kit';
import type { Sale } from '../../../controller/sale/useSale';
import { isLocked, removeLine, setUnit } from '../../../model/sale/cart';
import { showMoney, showQty, sign, type Fmt } from '../../../model/sale/money';
import { sellable } from '../../../model/sale/stock-guard';
import { Qty } from '../LinesTable';

export function TouchCart({ s, bad, table, t, f }: { s: Sale; bad: string[]; table: ReactNode; t: ShellT; f: Fmt }) {
  const { tab, quote } = s, { apply } = s.cart, [full, setFull] = useState(false), locked = isLocked(tab);
  if (tab.lines.length === 0) return <State kind="empty" title={t('empty')} desc={t('mc_empty_hint')} />;
  const q = quote.status === 'ok' ? quote.quote : quote.status === 'loading' ? quote.last : undefined, byKey = new Map(q?.lines.map((l) => [l.line_key, l]));
  return (
    <>
      <div className="ks-touch-full"><Btn size="sm" aria-pressed={full} onClick={() => setFull((x) => !x)}>{t(full ? 'mc_cards' : 'mc_table')}</Btn></div>
      <div hidden={!full}>{table}</div>
      {full ? null : (
        <ul className="ks-touch-cart" aria-label={t('mc_cart')}>
          {tab.lines.map((l) => {
            const p = byKey.get(l.key), stock = sellable(s.cart.state, tab.id, l);
            return (
              <li key={l.key} data-bad={bad.includes(l.key) || stock.over || undefined}>
                <header><b>{l.name}</b><button type="button" className="ks-x" disabled={locked} aria-label={t('remove', { name: l.name })} onClick={() => apply((c, e) => removeLine(c, l.key, e))}>×</button></header>
                <p><small>{l.sku}</small>{l.gift ? <span className="ks-tag">{t('tag_gift')}</span> : null}<small data-out={stock.over || undefined}>{t('bw_stock', { qty: showQty(stock.qty, f) })}</small></p>
                <div>
                  <Qty line={l} locked={locked} apply={apply} t={t} f={f} />
                  {l.units.length > 1
                    ? <select aria-label={t('unit_of', { name: l.name })} value={l.unit} disabled={locked} onChange={(e) => apply((c, env) => setUnit(c, l.key, e.target.value, env))}>{l.units.map((u) => <option key={u.unit}>{u.unit}</option>)}</select>
                    : <span>{l.unit}</span>}
                  <span className="ks-touch-money">{p && sign(p.discount_gross) > 0 ? <small>−{showMoney(p.discount_gross, f)}</small> : null}<b>{p ? showMoney(p.gross, f) : '…'}</b></span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
