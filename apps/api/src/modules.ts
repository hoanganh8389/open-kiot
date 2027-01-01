// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-14 09:32 PM Johnny Chu - Chu Hoàng Anh] P1-10 — khai miền Kiot thành MỘT module của runner lõi (Universal App Runner) bằng defineModule.
//   Vì sao một khoá `kiot`: mã action, thực thể, quyền, loại chứng từ đang là `kiot.*` / `kiot:*` (API đã dùng) và lõi gác bật / tắt theo đoạn đầu của mã.
//   Tách khoá riêng cho quầy / bán hàng sẽ đổi mã API và quyền — việc khác, cần chủ dự án quyết.
//   `dir` = cả thư mục modules/ ⇒ băm phủ mọi mã nghiệp vụ; đổi mã trong modules/ thì NÂNG version ở modules/bizcity.module.json,
//   nếu không job cài ở bản thật từ chối (MODULE_IMMUTABLE).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineModule, type ModuleManifestLike } from '@bizcity/module-sdk';
import { KIOT_PERMISSIONS } from './authz.js'; // đứng TRƯỚC module nghiệp vụ: tự đăng ký quyền khi nạp
import { Gia, HangBan, ManGia, ManHangBan, ManMaVachLo, ManNhomChienLuoc, ManVoucherGiay, MaVachLo, NhomChienLuoc, priceSetAction, VoucherGiay } from '@open-kiot/module-ban-hang'; // loại chứng từ kiot.sale + quyền theo loại (P2-5); màn thuế / giá (P2-6)
import { ManQuay, ManQuayNguoi, ManTaiKhoanThu, ManVung, KhoQua, ManKhoQua, Quay, QuayNguoi, TaiKhoanThu, Vung } from '@open-kiot/module-quay';
// [2026-12-15 02:21 PM Johnny Chu - Chu Hoàng Anh] P2-6 — validator máy chủ của màn thuế / giá
import { registerGiftKhoValidator } from './kho-qua/kiem.js';
import { registerPriceValidators } from './ban-hang/kiem-gia.js';
import { systemInfoAction } from './actions/system-info.js';
// [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — action bán: báo giá + xác nhận đơn
// [2026-12-27 11:05 AM Johnny Chu - Chu Hoàng Anh] L2-DOC — action đọc cho màn bán
import { saleRuleGetAction, saleRuleSetAction } from './actions/cai-dat-ban.js';
import { counterMineAction, saleGetAction, saleItemsNowAction, saleListAction, saleSearchItemsAction } from './actions/ban-hang-doc.js';
import { saleConfirmAction, saleQuoteAction } from './actions/ban-hang.js';
import { qrConfirmAction, qrReceivedAction, qrRenewAction, saleCancelAction } from './actions/cho-tien.js'; // L2-HUY
// [2026-12-15 02:13 PM Johnny Chu - Chu Hoàng Anh] P3-1c — nhập tồn đầu kỳ / kiểm kê
import { stockCountAction } from './actions/ton-kho.js';
import { KIOT_SETTINGS, registerKiotSettings } from './ban-hang/cai-dat.js';
import { stockPolicyGetAction, stockPolicySetAction } from './actions/cai-dat.js';
// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — trạng thái cắt chuyển của cửa hàng
import { cutoverGetAction, cutoverSetAction } from './actions/cat-chuyen.js';
// [2026-12-27 09:39 AM Johnny Chu - Chu Hoàng Anh] SR-K2A — liên thông quyền với Open Kế toán (ADR-0009)
// [2026-12-27 10:02 AM Johnny Chu - Chu Hoàng Anh] POS-CA — ca bán, đếm két
import { caCloseAction, caCurrentAction, caOpenAction, caRuleGetAction, caRuleSetAction } from './actions/ca.js';
import { docCodeListAction, docCodeSetAction } from './ma-phieu/actions.js';
import { saleWindowListAction, saleWindowSetAction } from './khung-gio/actions.js';
import { saleBrowseAction, saleGroupsAction, shownGroupsListAction, shownGroupsSetAction } from './duyet-nhom/actions.js'; // L3-DANH-MUC-BAN
import { minTotalGetAction, minTotalSetAction } from './khung-gio/tong-toi-thieu.js';
import { branchMinListAction, branchMinSetAction, saleMinTotalAction } from './khung-gio/toi-thieu-chi-nhanh.js';
import { activityReportAction, activityTrackAction } from './nhat-ky/actions.js';
import { accentSetAction, themeReportAction, themeSetAction } from './cua-hang/giao-dien.js';
import { caClosedAction, caGetAction } from './ban-mat-mang/ca.js';
import { offlineRuleGetAction, offlineRuleSetAction } from './ban-mat-mang/cong-tac.js';
import { offlineRangeAction } from './ban-mat-mang/dai-so.js';
import { offlineFindAction, offlineSubmitAction } from './ban-mat-mang/don.js';
import { offlineApproveAction, offlineListAction } from './ban-mat-mang/duyet.js';
import { offlineBundleAction } from './ban-mat-mang/goi.js';
import { shopInfoGetAction, shopInfoSetAction } from './cua-hang/thong-tin-in.js';
import { notificationListAction, notificationReadAction } from './cua-hang/thong-bao.js'; // P5-NHAC
import { zaloListAction, zaloSetAction } from './bao-zalo/actions.js';
import { manualStaffListAction, manualStaffSetAction } from './cua-hang/nguoi-giam-tay.js';
import { counterLimitAction, counterUserSetAction, counterUsersAction } from './cua-hang/nguoi-quay.js';
// [2026-12-27 10:37 AM Johnny Chu - Chu Hoàng Anh] POS-TR — trả hàng
import { returnCreateAction, returnPrepareAction } from './actions/tra-hang.js';
import { returnRequestCreateAction, returnRequestDecideAction, returnRequestListAction } from './tra-hang/yeu-cau-actions.js';
import { returnRuleListAction, returnRuleSetAction } from './tra-hang/luat-actions.js';
import { returnGetAction, returnListAction } from './actions/phieu-tra-doc.js';
// [2026-12-27 11:41 AM Johnny Chu - Chu Hoàng Anh] L2-DH — đổi hàng
import { exchangeCreateAction } from './actions/doi-hang.js';
// [2026-12-27 12:51 PM Johnny Chu - Chu Hoàng Anh] L2-KH — khách tại quầy
import { customerCheckAction, customerOrdersAction, customerSearchAction } from './actions/khach.js';
import { customerLookupAction } from './actions/khach-tra-cuu.js';
import { customerCreateAction, customerUpdateAction } from './actions/khach-sua.js';
import { customerDebtAction, debtCollectAction } from './actions/thu-no.js'; // L2-TNO
import { ledgerSaleGetAction, ledgerSaleListAction } from './don-ke-toan/actions.js'; // L2-BH10
import { paymentFixAction } from './actions/sua-hinh-thuc.js'; // L2-HTT
import { customerPointsAction, pointProgramGetAction, pointProgramSaveAction } from './diem/actions.js'; // L2-DIEM
import { bankTxnListAction, qrReadyAction, saleQrCheckAction, saleQrCodeAction, saleQrStatusAction } from './qr/actions-tien.js'; // L2-QR-GD
import { ONLINE_BOT_ACTIONS } from './don-online/actions-bot.js'; // L2-ONLINE
import { ONLINE_SHOP_ACTIONS } from './don-online/actions.js';
import { qrConfigGetAction, qrConfigImageAction, qrConfigOverviewAction, qrConfigReviewAction, qrConfigSubmitAction } from './qr/actions.js';
import { voucherCampaignListAction, voucherCampaignSaveAction, voucherCodeListAction, voucherIssueAction, voucherReportAction, voucherRevokeAction } from './voucher/actions.js'; // L2-VOUCHER
// [2026-12-27 01:10 PM Johnny Chu - Chu Hoàng Anh] L2-KM2 — chương trình khuyến mại
import { promoArchiveAction, promoListAction, promoSaveAction } from './actions/khuyen-mai.js';
// [2026-12-27 01:40 PM Johnny Chu - Chu Hoàng Anh] L2-NB — nguồn bán, ghi chú đơn
import { saleNoteSetAction, saleSourceCreateAction, saleSourceListAction, saleSourceUpdateAction } from './actions/nguon-ban.js';
import { salePrintedAction } from './actions/in-bill.js'; // L2-DON-VIEC
import { saleMoveToZAction } from './actions/bill-z.js'; // L2-Z
import { lienThongCapQuyenAction, lienThongGetAction, lienThongQuyenCuaAction, lienThongSetAction } from './actions/lien-thong.js';
// [2026-12-27 11:07 AM Johnny Chu - Chu Hoàng Anh] L4-QUY — sổ quỹ két (Lane 4)
import { ledgerCashDiffAction, ledgerCheckAction, ledgerConnectAction, ledgerPauseAction, ledgerQueueAction, ledgerReconcileAction, ledgerResendAction, ledgerResumeAction, ledgerStateAction } from './actions/ke-toan.js'; // [2026-12-27 12:23 PM Johnny Chu - Chu Hoàng Anh] P4-3, P4-4
import { AccountingConnection, AccountingConnectionScreen, AccountingQueue, AccountingQueueScreen, ledgerResendRowAction } from './ke-toan/man-hinh.js';
import { quyCaiDatAction, quyGhiAction, quySoAction, quyXoaAction } from './quy/actions.js';
import { highestCash } from './ban-hang/ma-thu-chi.js';
import { connectHighestCash } from './ma-phieu/cong.js';
import { connectFundOff } from './cua-hang/cong.js';
import { fundOff } from './quy/nap.js';
import { quyBatTatAction } from './quy/bat-tat.js';
import { chuyenTienFormAction, chuyenTienLapAction, chuyenTienListAction, chuyenTienSuaAction } from './quy/chuyen-tien.js';
import { chuyenTienXacNhanAction, danhMucAction } from './quy/chuyen-tien-ke-toan.js';
import { chuyenKhoBoNhanAction, chuyenKhoHuyAction, chuyenKhoLapAction, chuyenKhoNhanAction, chuyenKhoSuaAction, chuyenKhoTuChoiAction, chuyenKhoXuatAction } from './chuyen-kho/actions.js';
import { chuyenKhoListAction, chuyenKhoXemAction } from './chuyen-kho/hinh.js';
import { chuyenKhoBaoCaoAction } from './chuyen-kho/bao-cao.js';
import { baoCaoTonAction, phatSinhAction, soKhoAction, theKhoAction } from './ton-kho/bao-cao.js';
import { baoCaoDanhMucAction, baoCaoDongAction, baoCaoNgayAction, baoCaoPhieuAction, baoCaoThuAction } from './bao-cao/ban-hang.js';
import { chinhSachAction } from './bao-cao/chinh-sach.js';
import { soCskhAction } from './bao-cao/cskh.js';
import { tongQuanAction } from './bao-cao/tong-quan.js';
import { paperVoucherTypesAction } from './voucher/giay.js';
import { stockDiffStateAction, stockDiffNoteAction, stockDiffSettleAction, stockDiffUploadAction, stockDiffRuleGetAction, stockDiffRuleSetAction } from './doi-chieu-ton/actions.js';
import { giftStockAction, giftTransferAction } from './kho-qua/actions.js';
import { invoicedStockAction, invoicedStockRuleGetAction, invoicedStockRuleSetAction } from './ton-hoa-don/actions.js';
import { tonCungVungAction } from './ton-kho/cung-vung.js';
import { daoTaoListAction, daoTaoSaveAction, daoTaoSoanAction } from './dao-tao/actions.js';
import { chungTuAction, timMaAction } from './ton-kho/chung-tu.js';
import { dinhMucBanNgayAction, dinhMucBoiCanhAction, dinhMucGoiYAction, dinhMucListAction, dinhMucXemAction } from './dinh-muc/doc.js';
import { dinhMucDuyetAction, dinhMucGanMaAction, dinhMucHuyAction, dinhMucLapAction, dinhMucSuaAction } from './dinh-muc/actions.js';
import { chuyenKhoGhiChuAction, chuyenKhoNhatKyAction } from './chuyen-kho/ghi-chu.js';
import { quyXuatAction } from './quy/xuat-excel.js';
import { chuyenKhoBienBanAction, chuyenKhoTraAction } from './chuyen-kho/tra-thieu.js';
import { keLayAction, keLuuAction, keNguonAction, keXemAction } from './ton-kho/ke-kiem.js';
import { tonLoAction } from './ton-kho/lo-doc.js';
import { sapHetHanAction } from './ton-kho/sap-het-han.js';
import { xuatDcHuyAction, xuatDcLapAction } from './xuat-dieu-chinh/actions.js';
import { xuatDcBoiCanhAction, xuatDcHangAction, xuatDcListAction, xuatDcXemAction } from './xuat-dieu-chinh/doc.js';
import { deNghiDanhMucAction, deNghiHangAction, deNghiListAction, deNghiXemAction } from './de-nghi-chuyen/doc.js';
import { chuyenKhoBoXuatAction, chuyenKhoKhoiPhucAction } from './chuyen-kho/lam-lai.js';
import { deNghiDuyetAction, deNghiHuyAction, deNghiHuyHetAction, deNghiLapAction, deNghiSuaAction, deNghiTuChoiAction } from './de-nghi-chuyen/actions.js';
import { einvoiceGetAction, einvoiceIssueAction, einvoiceRetryAction } from './hoa-don/actions.js'; // P5-HDDT-MC
import { einvoiceAdjustmentGetAction, einvoiceAdjustmentIssueAction } from './hoa-don/dieu-chinh.js';
import { einvoiceListAction, einvoiceLogAction, einvoiceRuleGetAction, einvoiceRuleSetAction } from './hoa-don/doc.js';
import { einvoiceEmailAction, einvoicePdfAction } from './hoa-don/giay.js'; // P5-HDDT-GK
import { taxpayerLookupAction } from './hoa-don/tra-mst.js';
import { bookCloseListAction, bookCloseSetAction } from './khoa-so/actions.js'; // P5-KSO
import { decimalQtyGetAction, decimalQtySetAction } from './ban-hang/so-le.js'; // L1-SO-LE
import { under24ListAction, under24SetAction } from './hoa-don/duoi-24.js'; // P5-HDDT-24
import { einvoiceAmendAction, einvoiceAttachAction, einvoiceLookupAction } from './hoa-don/sua-so.js';

export const MODULES_DIR = process.env.KIOT_MODULES_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../modules');
const manifest = JSON.parse(readFileSync(path.join(MODULES_DIR, 'bizcity.module.json'), 'utf8')) as ModuleManifestLike & { version: string };

registerPriceValidators();
// [2027-01-01 07:10 PM Johnny Chu - Chu Hoàng Anh] PT-NO — khoang lớp trên đưa hàm đọc vào cổng của khoang cửa hàng
connectFundOff(fundOff);
connectHighestCash(highestCash);
registerGiftKhoValidator();
// [2026-12-15 02:31 PM Johnny Chu - Chu Hoàng Anh] P3-1b — khoá cài đặt chính sách tồn, khai cả ở defineModule({ settings })
registerKiotSettings();

export const KiotModule = {
  ...defineModule({
    manifest,
    entities: [Quay, QuayNguoi, Vung, KhoQua, TaiKhoanThu, HangBan, Gia, NhomChienLuoc, MaVachLo, VoucherGiay, AccountingQueue, AccountingConnection],
    screens: [ManQuay, ManQuayNguoi, ManVung, ManKhoQua, ManTaiKhoanThu, ManHangBan, ManGia, ManNhomChienLuoc, ManMaVachLo, ManVoucherGiay, AccountingQueueScreen, AccountingConnectionScreen],
    settings: KIOT_SETTINGS,
    permissions: KIOT_PERMISSIONS.map((p) => p.key),
    actions: [ // mỗi nhóm một dòng: nhiều nhánh cùng thêm action mà không đụng nhau
      systemInfoAction, // nền
      saleQuoteAction, saleConfirmAction, saleSearchItemsAction, saleItemsNowAction, saleListAction, saleGetAction, counterMineAction, saleRuleGetAction, saleRuleSetAction, saleCancelAction, qrConfirmAction, qrReceivedAction, qrRenewAction, // bán hàng
      priceSetAction, // giá bán, nói rõ trước thuế hay đã gồm thuế
      stockCountAction, stockPolicyGetAction, stockPolicySetAction, // tồn kho
      cutoverGetAction, cutoverSetAction, lienThongGetAction, lienThongSetAction, lienThongCapQuyenAction, lienThongQuyenCuaAction, // chuyển đổi, liên thông
      promoListAction, promoSaveAction, promoArchiveAction, // khuyến mại
      pointProgramGetAction, pointProgramSaveAction, customerPointsAction, // điểm thành viên
      qrReadyAction, saleQrCodeAction, saleQrStatusAction, saleQrCheckAction, bankTxnListAction, // chuyển khoản QR, giao dịch ngân hàng
      qrConfigGetAction, qrConfigSubmitAction, qrConfigImageAction, qrConfigOverviewAction, qrConfigReviewAction,
      ...ONLINE_BOT_ACTIONS, ...ONLINE_SHOP_ACTIONS, // đơn online
      voucherCampaignListAction, voucherCampaignSaveAction, voucherIssueAction, voucherCodeListAction, voucherRevokeAction, voucherReportAction, paperVoucherTypesAction, // voucher
      saleSourceListAction, saleSourceCreateAction, saleSourceUpdateAction, saleNoteSetAction, salePrintedAction, saleMoveToZAction, // nguồn bán, ghi chú, bill Z
      caCurrentAction, caOpenAction, caCloseAction, caRuleGetAction, caRuleSetAction, docCodeListAction, docCodeSetAction, saleWindowListAction, saleWindowSetAction, minTotalGetAction, minTotalSetAction, saleMinTotalAction, branchMinListAction, branchMinSetAction, activityReportAction, activityTrackAction, shopInfoGetAction, shopInfoSetAction, themeSetAction, accentSetAction, themeReportAction, counterUsersAction, counterUserSetAction, counterLimitAction, manualStaffListAction, manualStaffSetAction, zaloListAction, zaloSetAction, // ca, mã phiếu, khung giờ, đơn tối thiểu, nhật ký, thông tin in, giao diện
  notificationListAction, notificationReadAction,
      returnRequestCreateAction, returnRequestDecideAction, returnRequestListAction, returnRuleListAction, returnRuleSetAction, // [2026-12-28 12:11 AM Johnny Chu - Chu Hoàng Anh] L2-TRA-DUYET — duyệt trả, luật nhận trả
      returnPrepareAction, returnCreateAction, returnListAction, returnGetAction, exchangeCreateAction, // trả hàng, đổi hàng
      customerSearchAction, customerCheckAction, customerOrdersAction, customerLookupAction, customerCreateAction, customerUpdateAction, customerDebtAction, debtCollectAction, paymentFixAction, // khách tại quầy
      ledgerSaleListAction, ledgerSaleGetAction, // phiếu bán kế toán lập (chỉ xem)
      quySoAction, quyGhiAction, quyXoaAction, quyCaiDatAction, quyBatTatAction, // sổ quỹ
      chuyenTienListAction, chuyenTienFormAction, chuyenTienLapAction, chuyenTienSuaAction, danhMucAction, chuyenTienXacNhanAction, // phiếu chuyển tiền
      chuyenKhoLapAction, chuyenKhoSuaAction, chuyenKhoXuatAction, chuyenKhoNhanAction, chuyenKhoBoNhanAction, chuyenKhoTuChoiAction, chuyenKhoHuyAction, chuyenKhoBoXuatAction, chuyenKhoKhoiPhucAction, chuyenKhoListAction, chuyenKhoXemAction, // chuyển kho
      ledgerStateAction, ledgerConnectAction, ledgerQueueAction, ledgerResendAction, ledgerPauseAction, ledgerResumeAction, ledgerCashDiffAction, ledgerCheckAction, ledgerReconcileAction, ledgerResendRowAction, ...Object.values(AccountingQueue.actions), ...Object.values(AccountingConnection.actions), // gửi Kế toán
      baoCaoTonAction, soKhoAction, phatSinhAction, theKhoAction, chungTuAction, timMaAction, // báo cáo tồn, thẻ kho
      dinhMucBoiCanhAction, dinhMucGoiYAction, dinhMucBanNgayAction, dinhMucListAction, dinhMucXemAction, dinhMucLapAction, dinhMucSuaAction, dinhMucDuyetAction, dinhMucHuyAction, dinhMucGanMaAction, // định mức tồn
      chuyenKhoTraAction, chuyenKhoBienBanAction, // phiếu trả, biên bản chênh lệch
      chuyenKhoGhiChuAction, chuyenKhoNhatKyAction, chuyenKhoBaoCaoAction, quyXuatAction, // ghi chú, nhật ký chuyển kho, xuất sổ quỹ
      deNghiDanhMucAction, deNghiHangAction, deNghiListAction, deNghiXemAction, deNghiLapAction, deNghiSuaAction, deNghiHuyAction, deNghiHuyHetAction, deNghiDuyetAction, deNghiTuChoiAction, // đề nghị điều chuyển
      xuatDcBoiCanhAction, xuatDcHangAction, xuatDcListAction, xuatDcXemAction, xuatDcLapAction, xuatDcHuyAction, // phiếu xuất điều chỉnh
      keXemAction, keLuuAction, keNguonAction, keLayAction, // cấu hình kệ kiểm kho
      baoCaoDongAction, baoCaoPhieuAction, baoCaoThuAction, baoCaoDanhMucAction, baoCaoNgayAction, soCskhAction, chinhSachAction, tongQuanAction, // báo cáo bán hàng
      daoTaoListAction, daoTaoSoanAction, daoTaoSaveAction, // đào tạo nhân viên
      tonLoAction, sapHetHanAction, // lô và hạn dùng
      einvoicePdfAction, einvoiceEmailAction, taxpayerLookupAction, under24ListAction, under24SetAction, bookCloseListAction, bookCloseSetAction, // bản PDF, email, tra mã số thuế
      einvoiceGetAction, einvoiceIssueAction, einvoiceRetryAction, einvoiceListAction, einvoiceLogAction, einvoiceRuleGetAction, einvoiceRuleSetAction, einvoiceAdjustmentGetAction, einvoiceAdjustmentIssueAction, einvoiceLookupAction, einvoiceAttachAction, einvoiceAmendAction, // hoá đơn điện tử
      saleGroupsAction, saleBrowseAction, shownGroupsListAction, shownGroupsSetAction, // duyệt hàng theo nhóm ở màn bán
      decimalQtyGetAction, decimalQtySetAction, // bán số lượng lẻ
      offlineRuleGetAction, offlineRuleSetAction, offlineBundleAction, offlineRangeAction, offlineSubmitAction, offlineFindAction, offlineListAction, offlineApproveAction, caGetAction, caClosedAction, // bán khi mất mạng
      stockDiffStateAction, stockDiffNoteAction, stockDiffSettleAction, stockDiffUploadAction, stockDiffRuleGetAction, stockDiffRuleSetAction, // lệch tồn
      giftStockAction, giftTransferAction, // kho quà
      invoicedStockAction, invoicedStockRuleGetAction, invoicedStockRuleSetAction, // tồn có hoá đơn, phần Z
      tonCungVungAction, // tồn chi nhánh cùng vùng
      ...Object.values(Quay.actions), ...Object.values(QuayNguoi.actions), ...Object.values(Vung.actions), ...Object.values(KhoQua.actions), ...Object.values(TaiKhoanThu.actions), ...Object.values(HangBan.actions), ...Object.values(Gia.actions), ...Object.values(NhomChienLuoc.actions), ...Object.values(MaVachLo.actions), ...Object.values(VoucherGiay.actions), // màn quản trị
    ] as Parameters<typeof defineModule>[0]['actions'],
  }),
  dir: MODULES_DIR,
  required: true, // module gốc của app: không tắt ở cửa hàng, không gỡ khỏi bản cài
};

export const MODULES = [KiotModule] as const;
