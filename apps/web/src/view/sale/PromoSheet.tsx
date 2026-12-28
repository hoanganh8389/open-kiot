// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:59 PM Johnny Chu - Chu Hoàng Anh] L1-KM — VIEW bảng Chọn quà tặng / giá khuyến mãi: lọc, chọn, hoàn tác, Enter để thanh toán. ADAPT open-pos@104b3075:react/src/features/promotions/PromotionDialog.tsx trên Sheet của lõi.
import { useRef, useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn, Sheet } from '@bizcity/web-shell/ui-kit';
import { useGiftStock } from '../../controller/sale/useGiftStock';
import type { Sale } from '../../controller/sale/useSale';
import type { KeyedCall } from '../../model/http';
import { giftShort } from '../../model/sale/gift-stock';
import { isLocked } from '../../model/sale/cart';
import { showMoney, showQty, sumQty, type Fmt } from '../../model/sale/money';
import { filterRows, filterSkips, type PromoRow } from '../../model/sale/promo';
import { GiftTransferSheet, type GiftTarget } from './GiftTransferSheet'; // L2-KHO-QUA-BAN
import { rowKind, rowTitle } from './PromoPanel';

/** Enter vừa mở bảng không được bấm luôn "Tiến hành thanh toán". */
const HOLD_ENTER_MS = 500;
type Notice = { kind: 'on' | 'off' | 'no'; title: string; detail: string; undo?: string };

export function PromoSheet({ call, quay, s, t, f }: { call: KeyedCall; quay: string; s: Sale; t: ShellT; f: Fmt }) {
  const p = s.promo, locked = isLocked(s.tab);
  const [text, setText] = useState('');
  const [note, setNote] = useState<Notice | null>(null);
  const [showSkipped, setShowSkipped] = useState(false); // mặc định ẩn chương trình không áp (PromotionDialog.tsx:90 của OpenPOS)
  const [moving, setMoving] = useState<GiftTarget | null>(null), [moved, setMoved] = useState('');
  const canMove = Boolean(useGiftStock(call, quay, p.rows.some((r) => giftShort(r)) ? [] : null).data?.gift_kho); // chi nhánh không có kho quà riêng thì không có nút
  const openedAt = useRef(Date.now());
  const visible = filterRows(p.rows, text), skips = showSkipped ? filterSkips(p.skipped, text) : [], shown = visible.length + skips.length;
  const isOn = (r: PromoRow) => r.selected || p.isGone(r.key), money = (v: string | null | undefined) => (v == null ? '' : showMoney(v, f));
  const picked = (r: PromoRow) => (!isOn(r) || r.type === 'cheapest' || r.type === 'bundle' ? '' : r.type === 'gift' ? showQty(r.gift_qty, f) : showQty(sumQty(s.tab.lines.filter((l) => l.sku === r.sku && !l.gift).map((l) => l.qty)), f));
  const ok = p.ready && !locked && s.tab.lines.length > 0 && p.pending === 0;
  const proceed = () => { if (ok) s.payReviewed(); };
  const press = (r: PromoRow) => {
    const detail = `${r.name}, ${rowTitle(r, t)}`;
    if (locked) return setNote({ kind: 'no', title: t('promo_locked'), detail: '' });
    if (r.blocked && !isOn(r)) return setNote({ kind: 'no', title: t('promo_cannot'), detail: t(`promo_block_${r.blocked}`) });
    if (!p.ready) return;
    p.toggle(r.key);
    setNote(isOn(r) ? { kind: 'off', title: t('promo_removed'), detail, ...(r.selected ? { undo: r.key } : {}) } : { kind: 'on', title: t('promo_applied'), detail });
  };
  const undo = note?.undo;
  return (
    <>
    <Sheet open title={t('promo_title')} onClose={p.closeSheet}
      footer={<><Btn onClick={() => { p.closeSheet(); if (!p.panel) p.togglePanel(); }}>{t('promo_extras')}</Btn><Btn onClick={p.closeSheet}>{t('o_close')}</Btn><Btn tone="primary" disabled={!ok} onClick={proceed}>{t('promo_go')}</Btn></>}>
      <div className="ks-form" data-testid="promo-table" onKeyDown={(e) => {
        if (e.key !== 'Enter' || e.repeat || e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        if (Date.now() - openedAt.current >= HOLD_ENTER_MS) proceed();
      }}>
        {p.next ? <small role="status">{t('promo_check')}</small> : null}
        <small>{t('promo_sum', { rows: p.rows.length, on: p.rows.filter(isOn).length })}{text.trim() ? ` · ${t('promo_filtered', { n: shown })}` : ''}</small>
        {note ? <p className="ks-note" data-kind={note.kind} role="status"><b>{note.title}</b> {note.detail} {undo ? <Btn size="sm" onClick={() => { const r = p.rows.find((x) => x.key === undo); if (r) press(r); }}>{t('promo_again')}</Btn> : null}</p> : null}
        {moved ? <p className="ks-note" role="status">{moved}</p> : null}
        {p.skipped.length > 0 ? <div><Btn size="sm" aria-pressed={showSkipped} onClick={() => setShowSkipped((x) => !x)}>{t(showSkipped ? 'promo_skip_hide' : 'promo_skip_show', { n: p.skipped.length })}</Btn></div> : null}
        <input autoFocus aria-label={t('promo_filter')} placeholder={t('promo_filter_ph')} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="ks-lines">
          <table aria-label={t('promo')}>
            <thead><tr><th>{t('promo_pick')}</th><th>{t('promo_kind')}</th><th>{t('sku')}</th><th>{t('item')}</th><th>{t('unit')}</th><th className="ks-num">{t('promo_qty')}</th><th className="ks-num">{t('promo_stock')}</th><th className="ks-num">{t('promo_list')}</th><th className="ks-num">{t('promo_price')}</th><th className="ks-num">{t('promo_picked')}</th></tr></thead>
            <tbody data-stale={!p.ready || undefined}>
              {visible.map((r) => (
                <tr key={r.key} data-on={isOn(r) || undefined} title={r.blocked && !isOn(r) ? t(`promo_block_${r.blocked}`) : undefined} onClick={() => press(r)}>
                  <td><input type="checkbox" checked={isOn(r)} disabled={locked || (r.blocked !== '' && !isOn(r))} aria-label={t('promo_pick_of', { name: r.name, item: rowTitle(r, t) })} onClick={(e) => e.stopPropagation()} onChange={() => press(r)} /></td>
                  <td><span className="ks-tag">{rowKind(r, t, f)}</span></td><td>{r.sku}</td>
                  <td>{rowTitle(r, t)}<small>{r.name}{r.choice_group ? ` · ${r.choose ? t('promo_n_of', { n: r.choose }) : t('promo_one_of')}` : ''}</small>{canMove && giftShort(r) ? <Btn size="sm" onClick={(e) => { e.stopPropagation(); setMoved(''); setMoving({ item_id: r.item_id!, sku: r.sku, name: r.item_name, short: giftShort(r)! }); }}>{t('gs_title')}</Btn> : null}</td><td>{r.unit}</td>
                  <td className="ks-num">{r.type === 'discount' || r.type === 'bundle' ? '' : showQty(r.gift_qty, f)}</td>
                  <td className="ks-num">{r.gift_stock == null ? '' : showQty(r.gift_stock, f)}</td><td className="ks-num">{r.type === 'gift' ? showMoney('0', f) : money(r.list_price)}</td><td className="ks-num">{money(r.promo_price)}</td><td className="ks-num">{picked(r)}</td>
                </tr>
              ))}
              {skips.map((r) => <tr key={r.program_id} data-skipped title={r.reason}><td /><td><span className="ks-tag">{t('promo_skipped')}</span></td><td>{r.code}</td><td colSpan={7}>{r.name}<small className="ks-owed">{r.reason}</small></td></tr>)}
              {shown === 0 ? <tr><td colSpan={10}>{(showSkipped ? p.rows.length + p.skipped.length : p.rows.length) === 0 ? t('promo_nothing') : t('promo_no_match', { text: text.trim() })}</td></tr> : null}
            </tbody>
          </table>
        </div>
        {p.pending > 0 ? <p role="alert" className="ks-warn">{t('promo_pending')}</p> : null}
      </div>
    </Sheet>
    {moving ? <GiftTransferSheet key={moving.item_id} call={call} quay={quay} target={moving} onDone={(said) => { setMoving(null); setMoved(said); s.requote(); }} onClose={() => setMoving(null)} t={t} f={f} /> : null}
    </>
  );
}
