// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 05:55 PM Johnny Chu - Chu Hoàng Anh] L1-DUYET-NHOM — VIEW hộp Duyệt hàng theo nhóm. PORT open-pos@104b3075:assets/js/pos-category.js (cây nhóm, bộ lọc mặc định Chiến lược) và pos-mobile-flow.js:505. Bấm một món thì vào giỏ, hộp vẫn mở để chọn tiếp.
import { useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn, Chip, Sheet, State } from '@bizcity/web-shell/ui-kit';
import { useBrowse } from '../../controller/sale/useBrowse';
import type { Sale } from '../../controller/sale/useSale';
import type { KeyedCall } from '../../model/http';
import { browseNote, FILTERS, lastPage, PERIODS } from '../../model/sale/browse';
import { activeTab, defaultUnit } from '../../model/sale/cart';
import { cashierError } from '../../model/sale/errors';
import { showMoney, showQty, sign, type Fmt } from '../../model/sale/money';
import { whyNot } from './SearchBox';
import './browse.css';

interface BodyProps { call: KeyedCall; quay: string; s: Sale; onAdd?: () => void; t: ShellT; f: Fmt }

export function BrowseSheet({ onClose, ...p }: BodyProps & { onClose: () => void }) {
  const [added, setAdded] = useState(false), { s, t, f } = p;
  return (
    <Sheet open title={t('bw_title')} onClose={onClose} error={added && s.notAdded ? whyNot(s.notAdded, t, f) : null} footer={<Btn tone="primary" onClick={onClose}>{t('bw_done')}</Btn>}>
      <div data-shell-sheet><BrowseBody {...p} onAdd={() => setAdded(true)} /></div>
    </Sheet>
  );
}

/** Nhóm hàng, bộ lọc và lưới hàng: hộp duyệt nhóm và màn chạm dùng chung. [2027-01-01 10:37 AM Johnny Chu - Chu Hoàng Anh] L1-CACH-BAY — dấu data-shell-sheet chỉ ở hộp: để ở lưới thì màn chạm mất mọi phím tắt. */
export function BrowseBody({ call, quay, s, onAdd, t, f }: BodyProps) {
  const b = useBrowse(call, quay);
  const { ask, page } = b, last = page ? lastPage(page) : 1, periods = PERIODS[ask.filter];
  const inCart = (id: string) => activeTab(s.cart.state).lines.some((l) => l.itemId === id);
  return (
    <div className="ks-browse">
      <nav aria-label={t('bw_groups')}>
        <button type="button" aria-pressed={ask.group === ''} onClick={() => b.go({ group: '' })}>{t('bw_all_groups')}</button>
        {b.groups.map((g) => <button key={g.code} type="button" aria-pressed={ask.group === g.code} style={{ paddingInlineStart: `calc(var(--space-3) * ${g.depth + 1})` }} onClick={() => b.go({ group: g.code })}><span>{g.name}</span><small>{g.total}</small></button>)}
      </nav>
      <section>
        <div className="ks-chips" role="group" aria-label={t('bw_filter')}>{FILTERS.map((x) => <Chip key={x} on={ask.filter === x} onClick={() => b.go({ filter: x })}>{t(`bw_f_${x}`)}</Chip>)}</div>
        {periods ? <div className="ks-chips" role="group" aria-label={t('bw_period')}>{periods.map((x) => <Chip key={x} on={ask.period === x} onClick={() => b.go({ period: x })}>{t(`bw_p_${x}`)}</Chip>)}</div> : null}
        {b.error ? <State kind="error" title={cashierError(b.error, [], t, f).title} action={<Btn onClick={b.retry}>{t('bw_retry')}</Btn>} />
          : !page ? <State kind="loading" />
            : page.items.length === 0 ? <State kind="empty" title={t(ask.filter === 'strategic' ? 'bw_none_strategic' : 'bw_none')} />
              : (
                <ul aria-label={t('bw_items')}>
                  {page.items.map((it) => {
                    const unit = defaultUnit(it.units), price = it.units.find((u) => u.unit === unit)?.price_gross ?? null, note = browseNote(it, t, f);
                    return (
                      <li key={it.item_id}>
                        <button type="button" data-in-cart={inCart(it.item_id) || undefined} onClick={() => { onAdd?.(); s.search.add([it], true); }}>
                          <b>{it.name}</b><small>{it.sku}</small>
                          <span>{price === null ? t('no_price') : `${showMoney(price, f)} / ${unit}`}</span>
                          <small data-out={sign(it.qty_available) <= 0 || undefined}>{t('bw_stock', { qty: showQty(it.qty_available, f) })}{note ? ` · ${note}` : ''}</small>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
        {page && last > 1 ? <p className="ks-browse-pages"><Btn size="sm" disabled={ask.page <= 1} onClick={() => b.go({ page: ask.page - 1 })}>{t('bw_prev')}</Btn><span>{t('bw_page', { n: ask.page, of: last, total: page.total })}</span><Btn size="sm" disabled={ask.page >= last} onClick={() => b.go({ page: ask.page + 1 })}>{t('bw_next')}</Btn></p> : null}
      </section>
    </div>
  );
}
