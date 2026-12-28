// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 08:33 PM Johnny Chu - Chu Hoàng Anh] L4-BCB-3 — VIEW Chính sách bán hàng: thẻ chương trình đang chạy hôm nay cho thu ngân đọc và tư vấn, hộp chi tiết, tìm, Excel. ADAPT open-pos@104b3075:react/src/features/backoffice/SellingPoliciesPage.tsx.
import { useEffect, useState } from 'react';
import { Badge, Btn, Sheet, State } from '@bizcity/web-shell/ui-kit';
import type { ReportsView } from '../../controller/report/useReport';
import { useFresh } from '../../controller/useFresh';
import { branchesToPick } from '../../model/fund/rules';
import type { Words } from '../../model/report/grid';
import { channelsOf, datesOf, expiryOf, kindLabel, minOrder, namesOf, policySheet, scopeOf, searchPolicies, viewOf, whenOf, whoOf, type Item, type Names, type Policy } from '../../model/report/policy';
import { showMoney, sign } from '../../model/sale/money';
import { fileStamp, sheetFile } from '../../model/stock/sheet';
import { BranchPick, BranchSelect } from '../fund/FundPage';
import { saveFile } from '../save-file';
import { Stale, Waiting } from '../stock/parts';

export function PoliciesTab({ v, w }: { v: ReportsView; w: Words }) {
  const { t, f } = w, r = useFresh(`chinh-sach:${v.branch}`, () => v.api.policies(v.branch)), { learn } = v;
  const [q, setQ] = useState(''), [open, setOpen] = useState<string | null>(null), [none, setNone] = useState(false);
  useEffect(() => { if (r.error) learn(r.error); }, [r.error, learn]);
  if (r.error && branchesToPick(r.error)) return <BranchPick v={v} t={t} />;
  if (!r.data) return <Waiting error={r.error} title="cs_failed" retry={r.again} t={t} f={f} />;
  const names = namesOf(r.data), at = r.data.at, rows = searchPolicies(r.data.items, q, names, w), of = r.data.items.find((p) => p.id === open);
  const save = () => { setNone(rows.length === 0); if (rows.length) saveFile(sheetFile(`chinh-sach-ban-hang-${at}-${fileStamp()}`, policySheet(rows, names, w))); };
  return (
    <>
      <div className="ks-filters">
        <BranchSelect v={v} t={t} />
        <input type="search" autoComplete="off" aria-label={t('cs_search')} placeholder={t('cs_search_ph')} value={q} onChange={(e) => setQ(e.target.value)} />
        <b data-testid="cs-count">{t('cs_count', { n: rows.length })}</b><span className="ks-gap" />
        <Btn disabled={r.busy} onClick={r.again}>{t(r.busy ? 'o_refreshing' : 'o_refresh')}</Btn><Btn onClick={save}>{t('fund_excel')}</Btn>
      </div>
      <Stale error={r.error} t={t} f={f} />
      {none && rows.length === 0 ? <p className="st-note" role="status">{t('cs_nothing')}</p> : null}
      {rows.length === 0 ? <State kind="empty" title={t('cs_empty')} /> : <div className="bc-cards">{rows.map((p) => (
        <article key={p.id} className="ks-card" role="button" tabIndex={0} aria-label={t('cs_open', { name: p.name })} onClick={() => setOpen(p.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(p.id); } }}>
          <h2>{p.name} <Badge tone="info">{kindLabel(p, t)}</Badge></h2><small>{p.code}</small><Body p={p} names={names} w={w} /><Facts p={p} at={at} w={w} />
        </article>
      ))}</div>}
      {of ? <Sheet open title={of.name} onClose={() => setOpen(null)} footer={<Btn onClick={() => setOpen(null)}>{t('st_close')}</Btn>}><p><Badge tone="info">{kindLabel(of, t)}</Badge> {of.code} · {datesOf(of, t)}</p><Body p={of} names={names} w={w} full /><Facts p={of} at={at} w={w} /><p>{scopeOf(of, t)}</p></Sheet> : null}
    </>
  );
}
function Facts({ p, at, w: { t, f } }: { p: Policy; at: string; w: Words }) {
  const e = expiryOf(p.to, at, t), when = whenOf(p, t), who = whoOf(p, t), channel = channelsOf(p, t);
  return <ul className="bc-facts"><li>{e.text} {e.soon ? <Badge tone="danger">{t('cs_soon')}</Badge> : null}</li>{sign(minOrder(p)) > 0 ? <li>{t('cs_order_from', { min: showMoney(minOrder(p), f) })}</li> : null}{when ? <li>{when}</li> : null}{who ? <li>{who}</li> : null}{channel ? <li>{channel}</li> : null}<li>{t(p.allow_stack ? 'cs_together' : 'cs_alone')}</li></ul>;
}
const Items = ({ xs, sep }: { xs: readonly Item[]; sep: string }) => <>{xs.map((x, i) => <span key={x.item_id}>{i ? sep : ''}<b>{x.qty}{x.unit ? ` ${x.unit}` : ''} × </b>{x.name || x.sku} {x.name ? <small>{x.sku}</small> : null}</span>)}</>;
function Body({ p, names, w, full }: { p: Policy; names: Names; w: Words; full?: boolean }) {
  const { t } = w;
  if (p.problem === 'RULES') return <p className="ks-warn">{t('cs_problem_RULES')}</p>;
  const v = viewOf(p, names, w);
  return (
    <div className="bc-body" data-full={full || undefined}>
      {p.problem ? <p className="ks-warn">{t(`cs_problem_${p.problem}`)}</p> : null}<b>{v.headline}</b>{v.summary.map((s) => <p key={s}>{s}</p>)}
      {v.lines.length ? <ul>{v.lines.map((x, i) => <li key={i}>{x.when || <>{t('cs_buy', { what: '' })}<Items xs={x.buy} sep={x.get.length ? ' / ' : ' + '} /></>} → {x.then || <>{t(x.choose ? 'cs_give_one' : 'cs_give', { n: x.choose, what: '' })}<Items xs={x.get} sep={x.choose ? ' / ' : ' + '} /></>}</li>)}</ul> : null}
      {v.products.length ? <table><tbody>{v.products.map((x) => <tr key={x.item.item_id}><td>{x.item.name || x.item.sku} {x.item.name ? <small>{x.item.sku}</small> : null}</td><td className="ks-num">{x.value}</td></tr>)}</tbody></table> : null}
    </div>
  );
}
