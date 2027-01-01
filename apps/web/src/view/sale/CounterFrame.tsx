// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:24 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-2 — đầu trang hai hàng theo mockup kiểu OpenPOS: năm nhóm menu, quầy, chuông, ca, thẻ nhân viên; danh mục màn chuyển sang model/menu.ts.
// [2027-01-01 10:13 AM Johnny Chu - Chu Hoàng Anh] L1-MENU-QUY — logo và tên cửa hàng của chi nhánh ở đầu trang; ẩn mục quỹ theo công tắc.
// [2026-12-31 09:29 PM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN — nạp kiểu bảng bz-table của lõi; bỏ lớp không có nơi khai.
// [2026-12-27 11:55 AM Johnny Chu - Chu Hoàng Anh] L1-BILL — VIEW khung chung của các màn quầy: đầu trang (chọn quầy, chuyển màn, thu ngân) và các trạng thái trước khi có quầy (tách từ SalePage).
import type { ReactNode } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn, State } from '@bizcity/web-shell/ui-kit';
import { fundShown, onlineShown, shopAt } from '../../model/print/shop';
import { useShopInfo } from '../../controller/print/shop-info'; // P5-GD
import type { CounterState } from '../../controller/sale/useCounter';
import { useTabShown } from '../../controller/shell/usePageTabs';
import { tabKey } from '../../model/page-tabs';
import type { KeyedCall } from '../../model/http';
import { accentAt, accentCss, themeAt, themeCss } from '../../model/settings/theme';
import { canApprove } from '../../model/offline-review/api'; // P-OFF-DUYET-MAN
import { cashierError } from '../../model/sale/errors';
import type { Fmt } from '../../model/sale/money';
import { AccountCard, type ShiftButton } from '../shell/AccountCard';
import { GroupMenu } from '../shell/GroupMenu';
import { MENU, type Screen } from '../../model/menu';
import { ShopLogo } from '../shell/ShopLogo';
import { TabStrip } from '../shell/TabStrip';
import { VersionFooter } from '../shell/VersionFooter'; // L1-CHAN-TRANG
import { TABLE_CSS } from '../shell/table-css';
import { CounterBell } from '../CounterBell'; // P5-NHAC
import './sale.css';
import './giao-dien.css';

export interface CounterPageProps { call: KeyedCall; onSignedOut?: () => void }
interface Props extends CounterPageProps { c: CounterState; here: Screen; lockCounter?: boolean; /** Nút Mở ca / Chốt ca (chỉ màn bán). */ shift?: ShiftButton; t: ShellT; f: Fmt; /** P5-NQ: màn không cần quầy, mở được cả khi không đứng được quầy nào; children nhận ''. */ anyCounter?: boolean; /** Hiện cả khi chưa chọn quầy. */ overlay?: ReactNode; children: (quay: string) => ReactNode }

export function CounterFrame({ c, here, lockCounter, shift, call, onSignedOut, t, f, overlay, anyCounter, children }: Props) {
  const shop = useShopInfo(), theme = themeAt(shop, c.quay);
  const hidden = new Set<Screen>([...(shop?.einvoice_issuer === 'accounting' ? ['einvoices' as const] : []), ...(onlineShown(shop) === false ? ['online' as const] : []), ...(canApprove(c.who?.permissions) ? [] : ['offline-review' as const]), ...(fundShown(shop, c.quay) ? [] : ['fund' as const])]), name = shopAt(shop, c.quay ?? undefined)?.name || c.who?.tenantName || 'Open-Kiot'; // P5-HDDT-CT
  const shown = useTabShown();
  return (
    <div className="ks" data-giao-dien={theme}>
      <style>{TABLE_CSS}{themeCss(theme)}{accentCss(accentAt(shop, c.quay))}</style>
      <header className="ks-top">
        <b title={name}><ShopLogo info={shop} quay={c.quay ?? undefined} name={name} t={t} /><span>{name}</span></b>
        <GroupMenu here={here} hidden={hidden} money={shop?.money_section} call={call} t={t} />
        <span className="ks-gap" />
        {c.counters && c.counters.length > 0 ? (
          <label className="ks-counter"><span>{t('counter')}</span>
            <select value={c.quay ?? ''} disabled={lockCounter} onChange={(e) => c.chooseCounter(e.target.value)}>
              {c.quay ? null : <option value="" disabled>{t('pick_counter')}</option>}
              {c.counters.map((x) => <option key={x.code} value={x.code}>{x.name} ({x.code})</option>)}
            </select>
          </label>
        ) : null}
        {c.who && shown ? <CounterBell call={call} /> : null}{/* tab ẩn không hỏi máy chủ */}
        {c.who ? <AccountCard who={c.who} call={call} shift={shift} onSignedOut={onSignedOut} t={t} /> : null}
      </header>
      <TabStrip t={t} labelOf={(key) => t(MENU.find(([, href]) => tabKey(href) === key)?.[2] ?? key)} />
      <Gate c={c} anyCounter={anyCounter} t={t} f={f}>{children}</Gate>
      <VersionFooter call={call} />
      {overlay}
    </div>
  );
}

function Gate({ c, anyCounter, t, f, children }: Pick<Props, 'c' | 'anyCounter' | 't' | 'f' | 'children'>) {
  if (c.bootError) {
    const e = cashierError(c.bootError, [], t, f);
    return <State kind="error" error={{ message: e.title, hint: e.hint, code: e.code }} action={<Btn tone="primary" onClick={c.reload}>{t('retry')}</Btn>} />;
  }
  if (!c.counters) return <State kind="loading" />;
  if (anyCounter && !c.quay) return <>{children('')}</>;
  if (c.counters.length === 0) return <State kind="empty" title={t('no_counter')} desc={t('no_counter_hint')} action={<Btn onClick={c.reload}>{t('retry')}</Btn>} />;
  if (!c.quay) {
    return <State kind="empty" title={t('pick_counter')} action={<span className="ks-pick">{c.counters.map((x) => <Btn key={x.code} tone="primary" onClick={() => c.chooseCounter(x.code)}>{x.name}</Btn>)}</span>} />;
  }
  return <>{children(c.quay)}</>;
}
