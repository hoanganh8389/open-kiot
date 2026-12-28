// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 08:13 PM Johnny Chu - Chu Hoàng Anh] L4-BCB-2 — VIEW nhóm màn Báo cáo: menu theo cột Kho, Bán hàng, Khách hàng, Thuế và năm báo cáo bán hàng của chi nhánh. ADAPT open-pos@104b3075:react/src/features/reports trên web-shell.
import { useState, type ReactNode } from 'react';
import { FilterKitStyles } from '@bizcity/web-shell/filter-kit';
import { Btn } from '@bizcity/web-shell/ui-kit';
import { REPORT_MAX_DAYS } from '@open-kiot/retail-kernel';
import { useReport, useReports, type Report, type ReportsView } from '../../controller/report/useReport';
import { useSaleT } from '../../i18n/sale';
import type { Got } from '../../model/report/api';
import { CARE_COLS, collectCols, DAY_COLS, DISPLAYS, DOC_COLS, groupCols, lineCols, type Display } from '../../model/report/columns';
import { EXPORT_MAX, show, type Col, type Words } from '../../model/report/grid';
import { quickRange, type ReportRange } from '../../model/report/range';
import { REPORT_MENU } from '../../model/header-menu';
import { queryHash, reportHash, reportOf, type ReportId, type ReportQuery } from '../../model/report/route';
import { orderHash } from '../../model/route';
import type { Identity } from '../../model/sale/api';
import type { Filters } from '../../model/stock/rows';
import { BranchPick, BranchSelect } from '../fund/FundPage';
import { saveFile } from '../save-file';
import { CounterFrame, type CounterPageProps } from '../sale/CounterFrame';
import { Stale, vnToday, Waiting } from '../stock/parts';
import '../stock/stock.css';
import { GroupTree, KindPick, MethodPick, RangePick, SearchBox } from './ReportFilters';
import { Pager, ReportGrid } from './ReportGrid';
import { PoliciesTab } from './PoliciesTab';
import './report.css';

const startOf = (id: ReportId): ReportRange => quickRange(id === 'ngay' ? 'this_month' : 'today', vnToday());
interface TabProps { v: ReportsView; x: ReportQuery; set: (p: Partial<ReportQuery>) => void; w: Words }

export function ReportsPage({ call, identity, hash, onSignedOut }: CounterPageProps & { identity?: Identity; hash: string }) {
  const v = useReports(call, identity), w = useSaleT(), { t, f } = w, { id, query } = reportOf(hash, startOf);
  // đổi ô lọc thì về trang 1 và thay địa chỉ, không thêm bước cho nút quay lại
  const p: TabProps = { v, x: query, w, set: (c) => location.replace(queryHash(id, { ...query, page: 1, ...c })) };
  return (
    <CounterFrame c={v} here="reports" call={call} onSignedOut={onSignedOut} t={t} f={f}>
      {() => (
        <main className="ks-orders st">
          <FilterKitStyles />
          <nav className="bc-menu" aria-label={t('rp_menu')}>{REPORT_MENU.map(([title, items]) => <div key={title} role="group" aria-label={t(title)}><b>{t(title)}</b>{items.map(([href, label]) => <a key={href} href={href} aria-current={href === reportHash(id) ? 'page' : undefined}>{t(label)}</a>)}</div>)}</nav>
          {id === 'phieu' ? <Docs key={id} {...p} /> : id === 'thu' ? <Collections key={id} {...p} /> : id === 'nhom' ? <Groups key={id} {...p} /> : id === 'ngay' ? <Days key={id} {...p} /> : id === 'cskh' ? <Care key={id} {...p} /> : id === 'cs' ? <PoliciesTab key={id} v={v} w={w} /> : <Lines key="dong" {...p} />}
        </main>
      )}
    </CounterFrame>
  );
}

interface FrameProps<R> extends TabProps { id: ReportId; r: Report<R>; file: string; unit: string; cols: readonly Col<R>[]; keyOf: (r: R) => string; order?: (r: R) => string; filters?: ReactNode; above?: ReactNode; side?: ReactNode }
/** Khung chung: ô lọc, câu báo khoảng ngày sai, bảng, chuyển trang, Làm mới, Xuất Excel. */
function Frame<R>({ id, r, file, unit, cols, keyOf, order, filters, above, side, v, x, set, w }: FrameProps<R>) {
  const { t, f } = w, [typed, setTyped] = useState<Filters>({}), got: Got<R> | null = r.data;
  if (r.mustPick) return <BranchPick v={v} t={t} />;
  const said = r.problem ? t(`rp_${r.problem.code}`, r.problem.code === 'RANGE_TOO_LONG' ? { days: r.problem.days, max: REPORT_MAX_DAYS } : undefined) : null;
  const body = said ? <p className="ks-warn" role="alert">{said}</p> : !got ? <Waiting error={r.error} title="rp_load_failed" retry={r.again} t={t} f={f} /> : (
    <>
      <Stale error={r.error} t={t} f={f} />{above}
      <ReportGrid title={t(`rp_tab_${id}`)} got={got} cols={cols} unit={unit} filters={typed} setFilters={setTyped} keyOf={keyOf} open={order ? (y) => { const s = order(y); return s ? () => { location.hash = orderHash(s); } : null; } : undefined} w={w} />
      <Pager got={got} busy={r.busy} go={(page) => set({ page })} w={w} />
    </>
  );
  return (
    <>
      <div className="ks-filters">
        <BranchSelect v={v} t={t} />{v.branches.length < 2 && got ? <span title={t('rp_branch_hint')}>{t('fund_branch')}: <b data-testid="bc-branch">{got.branch || t('fund_branch_none')}</b></span> : null}
        <RangePick value={x} onChange={(y) => set({ ...y, method: '' })} quick={id === 'ngay'} w={w} />{filters}<span className="ks-gap" />
        <Btn disabled={r.busy || r.problem !== null} onClick={r.again}>{t(r.busy ? 'o_refreshing' : 'o_refresh')}</Btn>
        <Btn disabled={!got || r.saving} onClick={() => void r.save(`${file}-${x.from}-${x.to}`, cols, typed, unit, w, saveFile)}>{t(r.saving ? 'rp_saving' : 'fund_excel')}</Btn>
      </div>
      {r.note ? <p className={r.note.text === 'rp_nothing' ? 'st-note' : 'ks-warn'} role={r.note.text === 'rp_nothing' ? 'status' : 'alert'}>{t(r.note.text, 'total' in r.note ? { total: show('qty', String(r.note.total), f), max: show('qty', String(EXPORT_MAX), f) } : undefined)}</p> : null}
      {side ? <div className="st-split">{side}<div className="bc-main">{body}</div></div> : body}
    </>
  );
}
function Lines(p: TabProps) {
  const r = useReport(p.v, 'dong', p.x, p.v.api.dong);
  return <Frame {...p} id="dong" r={r} file="bao-cao-ban-hang" unit="rp_u_lines" cols={lineCols(p.x.kind)} keyOf={(y) => y.key} order={(y) => y.sale_id} filters={<><KindPick value={p.x.kind} onChange={(kind) => p.set({ kind })} w={p.w} /><SearchBox value={p.x.q} onChange={(q) => p.set({ q })} hint="rp_search_lines" w={p.w} /></>} />;
}
function Docs(p: TabProps) {
  const r = useReport(p.v, 'phieu', p.x, p.v.api.phieu);
  return <Frame {...p} id="phieu" r={r} file="tong-hop-ban-hang" unit="rp_u_docs" cols={DOC_COLS} keyOf={(y) => y.key} order={(y) => y.sale_id} filters={<><KindPick value={p.x.kind} onChange={(kind) => p.set({ kind })} w={p.w} /><SearchBox value={p.x.q} onChange={(q) => p.set({ q })} hint="rp_search_docs" w={p.w} /></>} />;
}
function Collections(p: TabProps) {
  const r = useReport(p.v, 'thu', p.x, p.v.api.thu);
  return <Frame {...p} id="thu" r={r} file="bao-cao-thu-tien-ban-hang" unit="rp_u_collects" cols={collectCols(r.data?.branch ?? '')} keyOf={(y) => y.key} order={(y) => y.sale_id} above={<MethodPick all={r.data?.methods ?? []} value={p.x.method} onChange={(method) => p.set({ method })} w={p.w} />} />;
}
function Groups(p: TabProps) {
  const r = useReport(p.v, 'nhom', p.x, p.v.api.nhom), [d, setD] = useState<Display>('all'), { t } = p.w;
  return <Frame {...p} id="nhom" r={r} file="bao-cao-ban-hang-theo-danh-muc" unit="rp_u_items" cols={groupCols(d)} keyOf={(y) => y.sku} side={<GroupTree all={r.groups} value={p.x.groups} onChange={(groups) => p.set({ groups })} w={p.w} />}
    filters={<label className="bz-field">{t('rp_display')}<select value={d} onChange={(e) => setD(e.target.value as Display)}>{DISPLAYS.map((k) => <option key={k} value={k}>{t(`rp_display_${k}`)}</option>)}</select></label>} />;
}
function Days(p: TabProps) {
  const r = useReport(p.v, 'ngay', p.x, p.v.api.ngay);
  return <Frame {...p} id="ngay" r={r} file="bao-cao-doanh-so-theo-ngay" unit="rp_u_days" cols={DAY_COLS} keyOf={(y) => y.date} side={<GroupTree all={r.groups} value={p.x.groups} onChange={(groups) => p.set({ groups })} w={p.w} />} />;
}
function Care(p: TabProps) {
  const r = useReport(p.v, 'cskh', p.x, p.v.api.cskh);
  return <Frame {...p} id="cskh" r={r} file="so-cham-soc-khach-hang" unit="rp_u_lines" cols={CARE_COLS} keyOf={(y) => y.key} order={(y) => y.sale_id} above={<p className="st-note" data-testid="bc-people">{p.w.t('rp_people', { n: show('qty', String(r.data?.customers ?? 0), p.w.f) })}</p>} />;
}
