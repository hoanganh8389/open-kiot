// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-31 09:29 PM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN — khối chờ dùng State của ui-kit.
// [2026-12-27 11:15 AM Johnny Chu - Chu Hoàng Anh] P3-2 — VIEW gốc sau đăng nhập: #/ban-hang (và địa chỉ trống) ⇒ màn bán, #/quan-tri và #/<mô-đun>.<màn> ⇒ khung quản trị. Bọc I18nProvider của lõi một lần cho cả hai.
import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { I18nProvider } from '@bizcity/web-shell/i18n';
import { Btn, Toast } from '@bizcity/web-shell/ui-kit';
import type { KeyedCall } from '../model/http';
import type { Identity } from '../model/sale/api';
import { isAdminHash, isCustomersHash, isEinvoicesHash, isFundHash, isHomeHash, isLookupHash, isOrdersHash, isReturnsHash, isSaleHash, isShiftHash, isStockMoveHash, isTransferHash } from '../model/route';
import { isOnlineHash } from '../model/online/api';
import { isBankTxnHash } from '../model/bank-txn/api';
import { isReviewHash } from '../model/offline-review/api';
import { useReviewLanding } from '../controller/offline-review/useLanding';
import { isQrSetupHash } from '../model/qr-config/api';
import { SalePage } from './sale/SalePage';
import { isStockHash } from '../model/stock/route';
import { isPolicyHash, isReportHash } from '../model/report/route';
import { isOverviewHash } from '../model/report/overview';
import { isTrainingHash } from '../model/training';
import { isSettingsHash } from '../model/settings/doc-code';
import { NotFound, ScreenGuard } from './shell/ScreenGuard';
import { Waiting } from './shell/Waiting';
import { TabPane } from './shell/TabPane';
import { PageTabsContext, usePageTabs } from '../controller/shell/usePageTabs';
import { AdminAllowedContext, useAdminAllowed } from '../controller/shell/admin-access';
import { PageNewsContext, usePageNews } from '../controller/shell/usePageNews';
import { useDialogTab } from '../controller/shell/useDialogTab';
import { BASE_CSS } from './shell/kiot-css'; // L1-GIAO-DIEN-2
import { SALE_TAB } from '../model/page-tabs';
import { vi } from '../i18n/vi';

// [2026-12-27 07:41 PM Johnny Chu - Chu Hoàng Anh] L1-KHUNG — màn bán nằm sẵn trong gói chính; các màn khác tải khi mở. Tệp màn không tải được thì ScreenGuard lo.
const AdminGate = lazy(() => import('./AdminGate').then((m) => ({ default: m.AdminGate })));
const CustomersPage = lazy(() => import('./customers/CustomersPage').then((m) => ({ default: m.CustomersPage })));
const EinvoicesPage = lazy(() => import('./einvoice/EinvoicesPage').then((m) => ({ default: m.EinvoicesPage })));
const FundPage = lazy(() => import('./fund/FundPage').then((m) => ({ default: m.FundPage })));
const TransferPage = lazy(() => import('./fund/TransferPage').then((m) => ({ default: m.TransferPage })));
const LookupPage = lazy(() => import('./customers/LookupPage').then((m) => ({ default: m.LookupPage })));
const OrdersPage = lazy(() => import('./orders/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const ReturnsPage = lazy(() => import('./returns/ReturnsPage').then((m) => ({ default: m.ReturnsPage })));
const ShiftPage = lazy(() => import('./shift/ShiftPage').then((m) => ({ default: m.ShiftPage })));
const StockPage = lazy(() => import('./stock/StockPage').then((m) => ({ default: m.StockPage })));
const StockTransferPage = lazy(() => import('./stock/StockTransferPage').then((m) => ({ default: m.StockTransferPage })));
const SettingsPage = lazy(() => import('./settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const QrConfigPage = lazy(() => import('./qr-config/QrConfigPage').then((m) => ({ default: m.QrConfigPage })));
const OverviewPage = lazy(() => import('./report/OverviewPage').then((m) => ({ default: m.OverviewPage })));
const ReportsPage = lazy(() => import('./report/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const PoliciesPage = lazy(() => import('./report/PoliciesPage').then((m) => ({ default: m.PoliciesPage })));
const TrainingPage = lazy(() => import('./training/TrainingPage').then((m) => ({ default: m.TrainingPage })));
const BankTxnPage = lazy(() => import('./bank-txn/BankTxnPage').then((m) => ({ default: m.BankTxnPage })));
// [2026-12-31 10:33 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — màn duyệt đơn bán lúc mất mạng; kế toán không bán hàng thì mở máy là vào thẳng màn này
const ReviewPage = lazy(() => import('./offline-review/ReviewPage').then((m) => ({ default: m.ReviewPage })));
const OnlinePage = lazy(() => import('./online/OnlinePage').then((m) => ({ default: m.OnlinePage })));

export interface ScreenProps { call: KeyedCall; identity?: Identity; hash: string; onSignedOut?: () => void }
/** Mỗi màn quầy một dòng; thêm màn thì thêm dòng ở đây, ở route.ts và ở model/menu.ts. */
const SCREENS: readonly (readonly [(hash: string) => boolean, ComponentType<ScreenProps>])[] = [
  [(hash) => isSaleHash(hash) || isHomeHash(hash), SalePage],
  [isOrdersHash, OrdersPage],
  [isCustomersHash, CustomersPage],
  [isLookupHash, LookupPage],
  [isReturnsHash, ReturnsPage],
  [isFundHash, FundPage],
  [isTransferHash, TransferPage],
  [isStockHash, StockPage],
  [isReportHash, ReportsPage],
  [isPolicyHash, PoliciesPage],
  [isOverviewHash, OverviewPage],
  [isTrainingHash, TrainingPage],
  [isStockMoveHash, StockTransferPage],
  [isShiftHash, ShiftPage],
  [isQrSetupHash, QrConfigPage],
  [isBankTxnHash, BankTxnPage],
  [isOnlineHash, OnlinePage],
  [isReviewHash, ReviewPage],
  [isEinvoicesHash, EinvoicesPage],
  [isSettingsHash, SettingsPage],
];

const screenOf = (hash: string) => SCREENS.find(([is]) => is(hash))?.[1];
const isPage = (hash: string) => screenOf(hash) !== undefined;

// [2026-12-27 07:55 PM Johnny Chu - Chu Hoàng Anh] L1-TAB — mỗi màn quầy đã mở là một tab còn sống (giữ bộ lọc); màn bán luôn dựng mới từ giỏ đã lưu, để giá, tồn, ca là số mới nhất.
export function Root({ call, identity, onSignedOut }: { call: KeyedCall; identity?: Identity; onSignedOut?: () => void }) {
  const [hash, setHash] = useState(() => location.hash), [denied, setDenied] = useState(false); // BAO-VE-MAY-BAN
  useEffect(() => {
    const on = () => setHash(location.hash);
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const tabs = usePageTabs(call, hash, isPage), allowed = useAdminAllowed(call, identity), seen = usePageNews(hash);
  useReviewLanding(call, identity);
  useDialogTab(); // L1-GIAO-DIEN-2
  const screen = (at: string, Screen = screenOf(at)) => (
    <ScreenGuard at={at}>
      <Suspense fallback={<Waiting text={vi.loadingScreen} />}>
        {Screen ? <Screen call={call} identity={identity} hash={at} onSignedOut={onSignedOut} /> : isAdminHash(at) ? <AdminGate call={call} identity={identity} onSignedOut={onSignedOut} onDenied={() => setDenied(true)} /> : <NotFound />}
      </Suspense>
    </ScreenGuard>
  );
  return (
    <I18nProvider call={call}>
      <style>{BASE_CSS}</style>
      <PageNewsContext.Provider value={seen}>
      <AdminAllowedContext.Provider value={allowed}>
      <PageTabsContext.Provider value={tabs}>
        {tabs.tabs.filter((x) => x.seen).map((x) => <TabPane key={`${x.key}:${x.gen}`} tab={x.key} shown={tabs.active === x.key}>{screen(x.hash)}</TabPane>)}
        {tabs.active === null || tabs.active === SALE_TAB ? screen(hash) : null}
        {denied && isSaleHash(hash) ? <Toast tone="err">{vi.adminDenied} <Btn size="sm" onClick={() => setDenied(false)}>{vi.adminDeniedClose}</Btn></Toast> : null}
      </PageTabsContext.Provider>
      </AdminAllowedContext.Provider>
      </PageNewsContext.Provider>
    </I18nProvider>
  );
}
