// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 11:06 AM Johnny Chu - Chu Hoàng Anh] P3-2 — bộ dịch màn bán: dùng makeT + ngôn ngữ của I18nProvider (lõi), chữ nằm sẵn trong gói web nên mất mạng vẫn đủ chữ.
import { useMemo } from 'react';
import { useFormat, useT } from '@bizcity/web-shell/i18n';
import { makeT, type ShellLocale, type ShellT } from '@bizcity/web-shell/i18n-core';
import { saleVi } from './sale-vi';
import { saleEn } from './sale-en';
import { manualVi } from './manual-vi';
import { manualEn } from './manual-en';
import { ordersVi } from './orders-vi';
import { ordersEn } from './orders-en';
import { qrVi } from './qr-vi';
import { onlineVi } from './online-vi';
import { onlineEn } from './online-en';
import { bankTxnVi } from './bank-txn-vi';
import { bankTxnEn } from './bank-txn-en';
import { qrConfigVi } from './qr-config-vi';
import { qrEn } from './qr-en';
import { qrConfigEn } from './qr-config-en';
import { shiftVi } from './shift-vi';
import { shiftEn } from './shift-en';
import { promoVi } from './promo-vi';
import { promoEn } from './promo-en';
import { returnsVi } from './returns-vi';
import { returnsEn } from './returns-en';
import { exchangeVi } from './exchange-vi';
import { exchangeEn } from './exchange-en';
import { fundVi } from './fund-vi';
import { fundEn } from './fund-en';
import { transferVi } from './transfer-vi';
import { transferEn } from './transfer-en';
import { stockVi } from './stock-vi';
import { stockEn } from './stock-en';
import { requestVi } from './request-vi';
import { requestEn } from './request-en';
import { maxVi } from './max-vi';
import { maxEn } from './max-en';
import { stockLogVi } from './stock-log-vi';
import { stockLogEn } from './stock-log-en';
import { shelfVi } from './shelf-vi';
import { shelfEn } from './shelf-en';
import { expiryVi } from './expiry-vi';
import { expiryEn } from './expiry-en';
import { stockMoveVi } from './stock-move-vi';
import { stockMoveEn } from './stock-move-en';
import { browseEn } from './browse-en';
import { browseVi } from './browse-vi';
import { extrasVi } from './extras-vi';
import { extrasEn } from './extras-en';
import { billZVi } from './billz-vi';
import { billZEn } from './billz-en';
import { verifyVi } from './verify-vi';
import { verifyEn } from './verify-en';
import { customerVi } from './customer-vi';
import { customerEn } from './customer-en';
import { pointsVi } from './points-vi';
import { pointsEn } from './points-en';
import { voucherVi } from './voucher-vi';
import { voucherAdminVi } from './voucher-admin-vi';
import { voucherAdminEn } from './voucher-admin-en';
import { zaloBillVi } from './zalo-bill-vi';
import { zaloBillEn } from './zalo-bill-en';
import { paperAdminVi } from './paper-admin-vi';
import { paperAdminEn } from './paper-admin-en';
import { loyaltyAdminVi } from './loyalty-admin-vi';
import { loyaltyAdminEn } from './loyalty-admin-en';
import { promoAdminVi } from './promo-admin-vi';
import { promoAdminEn } from './promo-admin-en';
import { saleSourceVi } from './sale-source-vi';
import { saleSourceEn } from './sale-source-en';
import { voucherEn } from './voucher-en';
import { debtVi } from './debt-vi';
import { debtEn } from './debt-en';
import { settingsVi } from './settings-vi';
import { settingsEn } from './settings-en';
import { activityVi } from './activity-vi';
import { activityEn } from './activity-en';
import { policyVi } from './policy-vi';
import { policyEn } from './policy-en';
import { reportVi } from './report-vi';
import { reportEn } from './report-en';
import { overviewVi } from './overview-vi';
import { overviewEn } from './overview-en';
import { nearbyVi } from './nearby-vi';
import { nearbyEn } from './nearby-en';
import { stockDiffVi } from './stock-diff-vi';
import { invoicedVi } from './invoiced-vi';
import { invoicedEn } from './invoiced-en';
import { stockDiffEn } from './stock-diff-en';
import { fundOffVi } from './fund-off-vi';
import { fundOffEn } from './fund-off-en';
import { trainingEditVi } from './training-edit-vi';
import { trainingEditEn } from './training-edit-en';
import { undoVi } from './undo-vi';
import { undoEn } from './undo-en';
import { trainingVi } from './training-vi';
import { trainingEn } from './training-en';
import { returnApprovalVi } from './return-approval-vi';
import { returnApprovalEn } from './return-approval-en';
import { einvoiceVi } from './einvoice-vi';
import { einvoiceEn } from './einvoice-en';
import { orderListVi } from './order-list-vi';
import { orderListEn } from './order-list-en';
import { lookupVi } from './lookup-vi';
import { lookupEn } from './lookup-en';
import { decimalVi } from './decimal-vi';
import { decimalEn } from './decimal-en';
import { offlineReviewVi } from './offline-review-vi'; // P-OFF-DUYET-MAN
import { offlineReviewEn } from './offline-review-en';
import { touchVi } from './touch-vi';
import { touchEn } from './touch-en';
import { layoutVi } from './layout-vi';
import { layoutEn } from './layout-en';
import { shellVi } from './shell-vi';
import { shellEn } from './shell-en';
import { offlineVi } from './offline-vi';
import { offlineEn } from './offline-en';

export const SALE_NS = 'kiot-sale';
// [2026-12-28 10:08 PM Johnny Chu - Chu Hoàng Anh] SILK-I18N-R01 — xuất đúng bộ chữ mà saleT dùng lúc chạy, để test kiểm nó bằng bộ kiểm của lõi (Silk hoanganh8389/open-silk:platform.i18n-locale-invariants, luật R01) thay vì gộp lại tệp chữ theo cách riêng
export const CATALOGS = { vi: { [SALE_NS]: { ...saleVi, ...ordersVi, ...orderListVi, ...manualVi, ...qrVi, ...shiftVi, ...promoVi, ...returnsVi, ...exchangeVi, ...fundVi, ...transferVi, ...stockVi, ...stockMoveVi, ...extrasVi, ...browseVi, ...billZVi, ...debtVi, ...customerVi, ...verifyVi, ...pointsVi, ...voucherVi, ...voucherAdminVi, ...paperAdminVi, ...loyaltyAdminVi, ...promoAdminVi, ...saleSourceVi, ...einvoiceVi, ...shelfVi, ...shellVi, ...touchVi, ...layoutVi, ...offlineVi, ...lookupVi, ...decimalVi, ...expiryVi, ...requestVi, ...stockLogVi, ...maxVi, ...settingsVi, ...activityVi, ...qrConfigVi, ...reportVi, ...policyVi, ...overviewVi, ...trainingVi, ...nearbyVi, ...bankTxnVi, ...onlineVi, ...returnApprovalVi, ...stockDiffVi, ...invoicedVi, ...undoVi, ...fundOffVi, ...trainingEditVi, ...zaloBillVi, ...offlineReviewVi } }, en: { [SALE_NS]: { ...saleEn, ...ordersEn, ...orderListEn, ...manualEn, ...qrEn, ...shiftEn, ...promoEn, ...returnsEn, ...exchangeEn, ...fundEn, ...transferEn, ...stockEn, ...stockMoveEn, ...extrasEn, ...browseEn, ...billZEn, ...debtEn, ...customerEn, ...verifyEn, ...pointsEn, ...voucherEn, ...voucherAdminEn, ...paperAdminEn, ...loyaltyAdminEn, ...promoAdminEn, ...saleSourceEn, ...einvoiceEn, ...shelfEn, ...shellEn, ...touchEn, ...layoutEn, ...offlineEn, ...lookupEn, ...decimalEn, ...expiryEn, ...requestEn, ...stockLogEn, ...maxEn, ...settingsEn, ...activityEn, ...qrConfigEn, ...reportEn, ...policyEn, ...overviewEn, ...trainingEn, ...nearbyEn, ...bankTxnEn, ...onlineEn, ...returnApprovalEn, ...stockDiffEn, ...invoicedEn, ...undoEn, ...fundOffEn, ...trainingEditEn, ...zaloBillEn, ...offlineReviewEn } } };

/** Bộ dịch vùng kiot-sale; khoá không có ⇒ trả lại chính khoá (không kèm tên vùng). */
export function saleT(locale: ShellLocale): ShellT {
  const t = makeT(locale, CATALOGS);
  return (key, p) => {
    const s = t(`${SALE_NS}:${key}`, p);
    return s === `${SALE_NS}:${key}` ? key : s;
  };
}

export function useSaleT() {
  const { locale } = useT();
  const f = useFormat();
  return { t: useMemo(() => saleT(locale), [locale]), f, locale };
}
