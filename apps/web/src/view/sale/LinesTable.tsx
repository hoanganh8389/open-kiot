// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 11:16 AM Johnny Chu - Chu Hoàng Anh] P3-2 — VIEW bảng hàng của hoá đơn. ADAPT open-pos@104b3075:react/src/features/sale/legacy/LegacyCartTable.tsx (thứ tự cột, dòng tổng hợp, không bớt dưới 1).
//   Đơn giá, thuế, chiết khấu, thành tiền là số máy chủ báo giá; chưa có báo giá của đúng giỏ này thì hiện mờ số cũ hoặc "…".
// [2026-12-28 01:26 AM Johnny Chu - Chu Hoàng Anh] L1-TON-GIO — bấm số tồn mở hộp Tồn cửa hàng cùng vùng (LegacyCartTable.tsx:165 của OpenPOS).
// [2026-12-28 02:09 AM Johnny Chu - Chu Hoàng Anh] L1-SO-LE — ĐVT bán số lẻ gõ tới 3 chữ số lẻ, bớt được khi còn hơn 1; đổi ĐVT làm số lượng đổi thì báo (LegacyCartTable.tsx:99-137 của OpenPOS).
// [2026-12-28 07:05 PM Johnny Chu - Chu Hoàng Anh] L4-TON-Z — tồn có hoá đơn và phần Z: "4 (+6 Z)" (LegacyCartTable.tsx:170 của OpenPOS).
// [2026-12-28 02:23 AM Johnny Chu - Chu Hoàng Anh] L1-DONG-GIO — nêu rõ dòng chưa khai giá, chưa khai thuế (LegacyCartTable.tsx:155-180 của OpenPOS).
// [2026-12-28 06:34 PM Johnny Chu - Chu Hoàng Anh] L1-BANG-HANG — đủ 13 cột như LegacyCartTable.tsx:411 của OpenPOS: HSD luôn "—", Ghi chú là lý do quà tay, tên chương trình và lý do hạ quà; nút xoá dòng nằm trong ô Ghi chú.
import { useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { State } from '@bizcity/web-shell/ui-kit';
import type { CartHandle } from '../../controller/sale/useCart';
import type { Sale } from '../../controller/sale/useSale';
import { canLess, decimalsOf, isLocked, qtyIn, removeLine, setQty, setUnit, stepQty, type CartLine } from '../../model/sale/cart';
import { errorCode, errorLine } from '../../model/sale/attempt';
import { goodsAndDiscount } from '../../model/sale/extras';
import { validDiscount, type ManualDiscount } from '../../model/sale/manual';
import { plainQty, readMoney, readSaleQty, showMoney, showQty, sign, sumQty, type Fmt } from '../../model/sale/money';
import { RedeemRows } from './PointsPanel';
import { GiftRows } from './PromoPanel';
import { StockElsewhere } from '../stock/StockElsewhere';
import '../stock/stock.css';
import type { KeyedCall } from '../../model/http';
import { useInvoicedStock } from '../../controller/sale/useInvoicedStock';
import { sellableInvoiced, zUnits } from '../../model/sale/invoiced-stock';

interface Props { call: KeyedCall; quay: string; s: Sale; bad: string[]; t: ShellT; f: Fmt }

export function LinesTable({ call, quay, s, bad, t, f }: Props) {
  const { tab, quote } = s;
  const { apply } = s.cart, [rounded, setRounded] = useState<{ key: string; unit: string; text: string } | null>(null);
  const invoiced = useInvoicedStock(call, quay, tab.lines.map((l) => l.itemId));
  if (tab.lines.length === 0) return <div className="ks-empty"><State kind="empty" title={t('empty')} desc={t('empty_hint')} /></div>;
  const q = quote.status === 'ok' ? quote.quote : quote.status === 'loading' ? quote.last : undefined;
  const byKey = new Map(q?.lines.map((l) => [l.line_key, l]));
  const locked = isLocked(tab), gifts = (s.promo.got?.gifts ?? []).filter((g) => sign(g.entitled) > 0 && !g.key.startsWith('cheapest:')); // quà lấy từ hàng trong giỏ đã đếm ở dòng của nó
  /** ĐVT chưa có giá: biết từ lúc thêm hàng, hoặc máy chủ vừa từ chối báo giá đúng dòng này. */
  const unpriced = (l: CartLine) => !l.gift && (l.units.find((u) => u.unit === l.unit)?.price_gross === null || (quote.status === 'error' && errorCode(quote.error) === 'PRICE_MISSING' && errorLine(quote.error) === l.key));
  const toUnit = (l: CartLine, unit: string) => {
    const n = qtyIn(l, unit);
    if (apply((c, env) => setUnit(c, l.key, unit, env))) setRounded(n === l.qty ? null : { key: l.key, unit, text: t('unit_rounded', { unit, from: showQty(l.qty, f), to: showQty(n, f) }) });
  };
  return (
    <div className="ks-lines" data-cart>
      {rounded && tab.lines.some((l) => l.key === rounded.key && l.unit === rounded.unit) ? <p className="ks-warn" role="status">{rounded.text}</p> : null}
      <table>
        <thead><tr>
          <th>{t('stt')}</th><th>{t('sku')}</th><th>{t('item')}</th><th>{t('qty')}</th><th>{t('unit')}</th><th className="ks-num">{t('price')}</th><th className="ks-num" title={t('stock_hint')}>{t('stock_col')}</th>
          <th className="ks-num">{t('tax_col')}</th><th className="ks-num">{t('discount_pct')}</th><th className="ks-num">{t('discount')}</th><th className="ks-num">{t('amount')}</th><th>{t('expiry_col')}</th><th>{t('note')}</th>
        </tr></thead>
        <tbody data-stale={quote.status !== 'ok' || undefined}>
          {tab.lines.map((l, i) => {
            const p = byKey.get(l.key);
            const inv = l.gift ? undefined : invoiced.get(l.itemId), stock = sellableInvoiced(s.cart.state, tab.id, l, inv), z = inv ? zUnits(l, inv.z) : '0';
            return (
              <tr key={l.key} data-bad={bad.includes(l.key) || stock.over || undefined}>
                <td>{i + 1}</td>
                <td>{l.sku}</td>
                <td>{l.gift ? <span className="ks-tag" title={l.reason}>{t('tag_gift')}</span> : l.discount ? <span className="ks-tag" title={l.reason}>{t('tag_manual')}{p ? ` −${showMoney(p.discount_gross, f)}` : ''}</span> : p && sign(p.discount_gross) > 0 ? <span className="ks-tag">{t('tag_promo')} −{showMoney(p.discount_gross, f)}</span> : null}<b>{l.name}</b></td>
                <td><Qty line={l} locked={locked} apply={apply} t={t} f={f} /></td>
                <td>{l.units.length > 1
                  ? <select aria-label={t('unit_of', { name: l.name })} value={l.unit} disabled={locked} onChange={(e) => toUnit(l, e.target.value)}>{l.units.map((u) => <option key={u.unit}>{u.unit}</option>)}</select>
                  : l.unit}</td>
                <td className="ks-num">{p ? showMoney(p.unit_price_gross, f) : unpriced(l) ? <em className="ks-missing" title={t('line_no_price_hint')}>{t('line_no_price')}</em> : '…'}</td>
                <td className="ks-num" data-out={stock.over || undefined} title={sign(stock.heldElsewhere) > 0 ? t('held_elsewhere', { qty: showQty(stock.heldElsewhere, f) }) : undefined}>
                  <StockElsewhere call={call} quay={quay} item={{ item_id: l.itemId, sku: l.sku, name: l.name, unit: baseUnit(l) }}>{showQty(stock.qty, f)}</StockElsewhere>{sign(stock.heldElsewhere) > 0 ? <small>(−{showQty(stock.heldElsewhere, f)})</small> : null}
                  {z !== '0' ? <small title={t('tz_hint', { at: new Date(inv!.at).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }) })}> (+{showQty(z, f)} Z)</small> : null}
                </td>
                <td className="ks-num">{p ? taxLabel(p.tax_code) : s.untaxed.has(l.itemId) ? <em className="ks-missing" title={t('line_no_tax_hint')}>{t('line_no_tax')}</em> : '…'}</td>
                {l.gift ? <><td /><td /></> : (['percent', 'amount'] as const).map((kind) => (
                  <td key={kind} className="ks-num"><Discount kind={kind} line={l} shown={kind === 'amount' ? (p && sign(p.discount_gross) > 0 ? showMoney(p.discount_gross, f) : '') : l.discount?.kind === 'percent' ? showQty(l.discount.value, f) : ''} s={s} locked={locked} t={t} f={f} /></td>
                ))}
                <td className="ks-num"><b>{p ? showMoney(p.gross, f) : quote.status === 'ok' ? '0' : '…'}</b></td>
                <td>—</td>
                <td className="ks-note"><span>{l.gift ? t('gift_why', { reason: l.reason ?? '' }) : null}</span><button type="button" className="ks-x" disabled={locked} title={t('remove_line')} aria-label={t('remove', { name: l.name })} onClick={() => apply((c, e) => removeLine(c, l.key, e))}>×</button></td>
              </tr>
            );
          })}
          <GiftRows s={s} t={t} f={f} />
          <RedeemRows s={s} t={t} f={f} />
        </tbody>
        <tfoot><tr>
          <td colSpan={2}>{t('sum_row')}</td><td data-testid="item-total">{t('sum_items', { n: new Set([...tab.lines.map((l) => l.sku), ...gifts.map((g) => g.sku), ...s.redeemLines.map((l) => l.sku)]).size })}</td><td className="ks-mid" data-testid="qty-total">{showQty(sumQty([...tab.lines.map((l) => l.qty), ...gifts.map((g) => g.qty), ...s.redeemLines.map((l) => l.qty)]), f)}</td><td colSpan={5} />
          <td className="ks-num">{q ? showMoney(goodsAndDiscount(q.lines).discount, f) : '…'}</td>
          <td className="ks-num">{q ? showMoney(q.totals.total, f) : '…'}</td><td colSpan={2} />
        </tr></tfoot>
      </table>
    </div>
  );
}

/** ĐVT nhỏ nhất của mặt hàng: máy chủ trả tồn theo ĐVT này. */
export const baseUnit = (l: Pick<CartLine, 'unit' | 'units'>): string => l.units.find((u) => Number(u.ratio) === 1)?.unit ?? l.unit;
/** R08 ⇒ 8%; mã không phải thuế suất (không chịu thuế…) ⇒ giữ mã. */
export const taxLabel = (code: string) => { const m = /^R0*(\d+)$/.exec(code); return m ? `${m[1]}%` : code; };

/** Ô chiết khấu tay: gõ rồi Enter hoặc rời ô ⇒ hỏi lý do; để trống ⇒ bỏ giảm. Không có quyền ⇒ chỉ đọc. */
function Discount({ kind, line: l, shown, s, locked, t, f }: { kind: ManualDiscount['kind']; line: CartLine; shown: string; s: Sale; locked: boolean } & Pick<Props, 't' | 'f'>) {
  const [text, setText] = useState<string | null>(null), [bad, setBad] = useState(false);
  if (!s.canManual || locked) return <span title={s.canManual ? undefined : t('manual_denied')}>{shown}</span>;
  const commit = () => {
    if (text === null) return;
    const v = readMoney(kind === 'percent' ? text.replace(/%\s*$/, '') : text, f);
    if (text.trim() !== '' && text.trim() !== shown && v === null) return setBad(true); // [2027-01-02 05:32 PM Johnny Chu - Chu Hoàng Anh] GIA-GO-TAY — giữ chữ đang gõ và báo, không lặng lẽ trả số cũ
    setText(null);
    if (text.trim() === shown) return;
    if (text.trim() === '' || (v !== null && sign(v) === 0)) { if (l.discount?.kind === kind) s.discount(l.key, null); } else if (v !== null && validDiscount(l, { kind, value: v })) s.discount(l.key, { kind, value: v });
  };
  return (<>
    <input className="ks-discount" aria-invalid={bad || undefined} data-kind={kind} inputMode="decimal" aria-label={t(kind === 'percent' ? 'discount_pct_of' : 'discount_of', { name: l.name })} title={l.reason} value={text ?? shown}
      onFocus={(e) => e.target.select()} onChange={(e) => { setText(e.target.value); setBad(false); }} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }} />
    {bad ? <small role="alert" className="ks-warn">{t('bad_amount')}</small> : null}
  </>);
}

function Qty({ line: l, locked, apply, t, f }: { line: CartLine; locked: boolean; apply: CartHandle['apply'] } & Pick<Props, 't' | 'f'>) {
  const decimals = decimalsOf(l), shown = decimals ? plainQty(l.qty, f) : showQty(l.qty, f);
  /** null = không gõ dở: ô mất con trỏ lúc kiểm giỏ vừa sửa số lượng thì không được ghi đè lại số cũ. */
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text === null) return;
    const v = readSaleQty(text, decimals, f);
    setText(null);
    if (v && v !== l.qty) apply((s, e) => setQty(s, l.key, v, e));
  };
  return (
    <span className="ks-qty">
      <button type="button" disabled={locked || !canLess(l)} aria-label={t('less', { name: l.name })} onClick={() => apply((s, e) => stepQty(s, l.key, '-1', e))}>−</button>
      <input inputMode={decimals ? 'decimal' : 'numeric'} aria-label={t('qty_of', { name: l.name })} value={text ?? shown} disabled={locked} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)}
        onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }} />
      <button type="button" disabled={locked} aria-label={t('more', { name: l.name })} onClick={() => apply((s, e) => stepQty(s, l.key, '1', e))}>+</button>
    </span>
  );
}
