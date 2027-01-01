// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:28 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-2 — tiêu đề màn và nút việc tách khỏi khối lọc.
// [2026-12-27 06:25 PM Johnny Chu - Chu Hoàng Anh] P5-MP — VIEW màn Thiết lập của cửa hàng; mỗi mục một thẻ, thêm mục thì thêm một dòng ở SECTIONS.
import { State } from '@bizcity/web-shell/ui-kit';
import { useEffect, useMemo, type ComponentType } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { shopInfo, useShopInfo } from '../../controller/print/shop-info';
import { useCounter } from '../../controller/sale/useCounter';
import { useSaleT } from '../../i18n/sale';
import type { KeyedCall } from '../../model/http';
import { saleApi, type Identity } from '../../model/sale/api';
import type { Fmt } from '../../model/sale/money';
import { markThemeSeen, themeUnseen } from '../../model/settings/theme';
import { shopInfoApi } from '../../model/print/shop';
import { SETTINGS_HASH, SETTINGS_READ, SETTINGS_WRITE } from '../../model/settings/doc-code';
import { CounterFrame, type CounterPageProps } from '../sale/CounterFrame';
import { ReturnRuleSection } from '../return-approval/ReturnRuleSection';
import { ActivitySection } from './ActivitySection';
import { BookCloseSection } from './BookCloseSection';
import { CounterUsersSection } from './CounterUsersSection';
import { DecimalQtySection } from './DecimalQtySection';
import { DocCodeSection } from './DocCodeSection';
import { EinvoiceSection } from './EinvoiceSection';
import { ZaloBillSection } from '../zalo/ZaloBillSection';
import { ManualStaffSection } from './ManualStaffSection';
import { MinTotalSection } from './MinTotalSection';
import { GiftTaxSection, OfflineSaleSection, OnlineSection, ShipSection } from './SaleSwitchSection';
import { VoucherSection } from '../voucher/VoucherSection';
import { PaperSection } from '../voucher/PaperSection';
import { LoyaltySection } from '../loyalty/LoyaltySection';
import { MethodAskSection } from './MethodAskSection';
import { PromoSection } from '../promo-admin/PromoSection';
import { SaleSourceSection } from '../sale-source/SaleSourceSection';
import { SaleWindowSection } from './SaleWindowSection';
import { ShopInfoSection } from './ShopInfoSection';
import { ShownGroupsSection } from './ShownGroupsSection';
import { InvoicedStockSection } from './InvoicedStockSection';
import { StockDiffSection } from './StockDiffSection';
import { ThemeSection } from './ThemeSection';
import { Under24Section } from './Under24Section';
import { PageHead } from '../shell/PageHead';

export interface SectionProps { call: KeyedCall; /** Đơn vị và người đang đăng nhập: chỗ giữ ý định gửi dở. */ scope: string; quay: string; canEdit: boolean; /** Xem được cấu hình của cả cửa hàng. */ canRead: boolean; t: ShellT; f: Fmt }
const SECTIONS: readonly (readonly [slug: string, label: string, view: ComponentType<SectionProps>, open?: boolean])[] = [
  ['ma-phieu', 'dc_title', DocCodeSection],
  ['cua-hang', 'si_title', ShopInfoSection],
  ['hoa-don', 'ei_issuer_label', EinvoiceSection],
  ['bao-zalo', 'zl_title', ZaloBillSection],
  ['qua-tang', 'gt_title', GiftTaxSection],
  ['giam-tay', 'ms_title', ManualStaffSection],
  ['khuyen-mai', 'pa_title', PromoSection],
  ['voucher', 'va_title', VoucherSection],
  ['voucher-giay', 'vg_title', PaperSection],
  ['tich-diem', 'la_title', LoyaltySection],
  ['nguon-ban', 'nb_title', SaleSourceSection],
  ['hoi-hinh-thuc', 'ma_title', MethodAskSection],
  ['tien-ship', 'sh_title', ShipSection],
  ['don-online', 'oo_title', OnlineSection],
  ['ban-mat-mang', 'mm_title', OfflineSaleSection],
  ['khung-gio', 'sw_title', SaleWindowSection],
  ['nhom-hang', 'sg_title', ShownGroupsSection],
  ['don-toi-thieu', 'mt_title', MinTotalSection],
  ['ban-so-le', 'dq_title', DecimalQtySection],
  ['nguoi-quay', 'nq_title', CounterUsersSection],
  ['nhan-tra', 'rr_title', ReturnRuleSection],
  ['hang-duoi-24', 'u24_title', Under24Section],
  ['khoa-so', 'ks_title', BookCloseSection],
  ['ton-hoa-don', 'tz_title', InvoicedStockSection],
  ['lech-ton', 'ld_title', StockDiffSection, true], // người đứng quầy phải tự giải trình được để bán tiếp
  ['giao-dien', 'th_title', ThemeSection, true], // ai bán hàng cũng chọn được, như OpenPOS
  ['nhat-ky', 'ac_title', ActivitySection, true], // ai đứng quầy cũng xem được số của chi nhánh mình
];

export function SettingsPage({ call, identity, hash, onSignedOut }: CounterPageProps & { identity?: Identity; hash: string }) {
  const c = useCounter(useMemo(() => saleApi(call), [call]), identity), { t, f } = useSaleT(), shop = useShopInfo();
  const slug = hash.split('/')[2]?.split('?')[0], [here, , Section, open] = SECTIONS.find(([s]) => s === slug) ?? SECTIONS[0]!;
  // [2027-01-01 10:40 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-XEM — mở mục Giao diện là chi nhánh của quầy đã xem; chấm trên menu và ở mục này tắt
  const fresh = here === 'giao-dien' && themeUnseen(shop, c.quay, c.who?.permissions) ? shop!.counters.find((x) => x.code === c.quay)!.branch : null;
  useEffect(() => { if (fresh !== null) void markThemeSeen(call, fresh).then(shopInfoApi(call).get).then(shopInfo.set).catch(() => { /* nuot-loi: chưa ghi được thì chấm còn đó, lần mở sau ghi lại */ }); }, [fresh, call]);
  const can = (p: string) => Boolean(c.who?.permissions?.includes(p));
  return (
    <CounterFrame c={c} here="settings" call={call} onSignedOut={onSignedOut} anyCounter={!open} t={t} f={f}>
      {(quay) => (
        <main className="ks-orders">
          <PageHead title={t('settings')} />
          <nav className="ks-chips" aria-label={t('settings')}>{SECTIONS.map(([s, label]) => <a key={s} className="bz-btn" href={`${SETTINGS_HASH}/${s}`} aria-current={s === here ? 'page' : undefined}
            {...(s === 'giao-dien' && themeUnseen(shop, quay, c.who?.permissions) ? { 'data-new': true, title: t('menu_new') } : {})}>{t(label)}</a>)}</nav>
          {open || can(SETTINGS_READ) ? <Section call={call} scope={c.scope} quay={quay} canEdit={can(SETTINGS_WRITE)} canRead={can(SETTINGS_READ)} t={t} f={f} /> : <State kind="denied" title={t('st_forbidden')} />}
        </main>
      )}
    </CounterFrame>
  );
}
