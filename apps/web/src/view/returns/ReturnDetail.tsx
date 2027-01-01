// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 12:55 AM Johnny Chu - Chu Hoàng Anh] L3-TRA-QL — VIEW chi tiết một phiếu hoàn: đơn gốc, khách, nơi bán, hàng kèm tình trạng và kho nhận hàng lỗi, tiền đã trả khách, hoá đơn điều chỉnh. ADAPT open-pos@104b3075:react/src/features/returns/ReturnDetailDialog.tsx.
import type { ReactNode } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { dateTime } from '@bizcity/web-shell/format';
import { Badge, Btn, Sheet, State } from '@bizcity/web-shell/ui-kit';
import type { Returns } from '../../controller/returns/useReturns';
import { useLoaded } from '../../controller/useLoaded';
import type { ReturnDoc } from '../../model/returns/api';
import { returnLoadError } from '../../model/returns/errors';
import { customerName, methodText, tagsOf } from '../../model/returns/list';
import { orderHash } from '../../model/route';
import { showMoney, showQty, sign, type Fmt } from '../../model/sale/money';
import { ReturnTax } from '../einvoice/ReturnTax';

interface Props { r: Returns; returnNo: string; onClose: () => void; t: ShellT; f: Fmt }

export function ReturnDetail({ r, returnNo, onClose, t, f }: Props) {
  const { got } = useLoaded<ReturnDoc>(returnNo, () => r.api.get(returnNo)), d = got && 'data' in got ? got.data : null;
  const failed = got && 'error' in got ? returnLoadError(got.error, t, f) : null;
  return (
    <Sheet open title={t('return_doc', { no: returnNo })} onClose={onClose}
      footer={<>{d ? <ReturnTax call={r.call} returnNo={d.return_no} t={t} /> : null}{d ? <Btn onClick={() => { location.hash = orderHash(d.sale_id); }}>{t('return_open_sale')}</Btn> : null}<Btn tone="primary" autoFocus onClick={onClose}>{t('o_close')}</Btn></>}>
      {d ? <Body d={d} t={t} f={f} /> : failed ? <State kind="error" error={{ message: t('return_doc_failed'), hint: failed.title, code: failed.code }} /> : <State kind="loading" />}
    </Sheet>
  );
}

function Body({ d, t, f }: { d: ReturnDoc; t: ShellT; f: Fmt }) {
  const facts: [string, ReactNode][] = [
    [t('return_date'), dateTime(d.created_at, f)], [t('return_who'), d.created_by_name], [t('return_sale'), d.sale_no], [t('return_by'), methodText(d, t)],
    [t('return_customer'), customerName(d, t)], [t('return_phone'), d.partner_phone || '-'], [t('return_reason'), d.reason],
    ...(d.sale_branch !== d.branch ? [[t('return_sold_at'), d.sale_branch || t('ra_common')] as [string, ReactNode]] : []),
    ...(d.note ? [[t('shift_note'), d.note] as [string, ReactNode]] : []), ...(d.approval_note ? [[t('return_approval'), d.approval_note] as [string, ReactNode]] : []),
  ];
  return (
    <div data-testid="return-doc">
      <dl className="ks-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <div className="ks-lines">
        <table>
          <thead><tr><th>{t('item')}</th><th className="ks-num">{t('return_now')}</th><th>{t('ra_condition')}</th><th className="ks-num">{t('return_money')}</th></tr></thead>
          <tbody>{d.lines.map((l) => (
            <tr key={l.line_key}>
              <td>{l.name} {l.is_gift ? <em>{t('o_gift')}</em> : null}<small>{l.sku}</small></td><td className="ks-num">{showQty(l.qty, f)} {l.unit}</td>
              <td>{t(l.condition === 'bad' ? 'ra_bad' : 'ra_good')}{l.condition === 'bad' && l.kho ? <small>{t('return_to_kho', { kho: l.kho })}</small> : null}</td><td className="ks-num">{showMoney(l.refund, f)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p>{t('return_items')}: {showQty(d.items, f)}{tagsOf(d, t, f).map((g) => <Badge key={g} tone="warning">{g}</Badge>)}</p>
      <p className="ks-due"><span>{t('o_total')}</span><b data-testid="return-doc-total">{showMoney(d.total, f)}</b></p>
      {sign(d.refund.paid) > 0 ? <p data-testid="return-paid">{t('return_paid_out', { amount: showMoney(d.refund.paid, f), by: methodText(d, t), at: dateTime(d.created_at, f), ref: d.refund.payment_no || d.refund.collection_id })}</p> : null}
      {sign(d.refund.offset) > 0 ? <p data-testid="return-paid">{t('return_offset_into', { amount: showMoney(d.refund.offset, f), no: d.exchange_sale_no })}</p> : null}
    </div>
  );
}
