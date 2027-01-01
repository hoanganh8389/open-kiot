// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-01 11:05 PM Johnny Chu - Chu Hoàng Anh] P2-1 — mặt tiền của @open-kiot/retail-kernel. Gói thuần: không import lõi, không HTTP, không SQL.
export { SCALE, DecimalError, toScaled, fromScaled, divRound } from './decimal.js';
export { priceLine, sumLines, sumAmounts, partialRefunds, taxCodeOf } from './money.js';
export type { LineInput, LineResult, Totals, TaxRate } from './money.js';
// [2027-01-01 05:02 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — giá trước thuế và mức thuế theo ngày
export { grossPriceOf, netPriceOf } from './money.js';
export { TAX_SCHEDULE, taxCodeOn, taxRateOn } from './tax-rate.js';
export type { TaxPeriod } from './tax-rate.js';
// [2026-12-02 12:30 AM Johnny Chu - Chu Hoàng Anh] P2-3 — bộ giải giá DM14
export { findUnit, resolveUnitPrices } from './price-list.js';
export type { UnitDef, PriceMap, ResolveInput } from './price-list.js';
// [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — báo giá + khớp thanh toán + nhu cầu kho của một đơn bán (thuần)
export { quoteSale, unitPriceOf, normalizePhone, resolveBuyer, WALK_IN, settlePayments, stockNeeds, rateOfTaxCode, SaleRuleError } from './quote.js';
export { sellPriceOf, counterPriceOf } from './sell-price.js';
export type { SaleItem, QuoteLineInput, QuotedLine, Quote, PaymentInput, PaymentStatus, Settlement, Buyer } from './quote.js';
// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — một người ghi theo cửa hàng (máy trạng thái cắt chuyển)
export { CUTOVER_STATES, capabilitiesOf, checkTransition, allowedNext, isCutoverState } from './cutover.js';
export type { CutoverState, CutoverCapabilities, CutoverFacts, CutoverDecision, CutoverRefusal } from './cutover.js';
// [2026-12-27 10:00 AM Johnny Chu - Chu Hoàng Anh] POS-CA — ca bán, đếm két
export { DENOMS, cashCountTotal, shiftNumbers, cashDifference, ShiftRuleError } from './shift.js';
export type { CashCountLine, ShiftSale, ShiftNumbers, MethodAmount } from './shift.js';
// [2026-12-27 10:34 AM Johnny Chu - Chu Hoàng Anh] POS-TR — phiếu trả hàng
export type { ProgramGift } from './returns.js';
export { computeReturn, returnableLines, refundFor, splitRefund, daysSince, returnDeadline, requiredGiftReturns, ReturnRuleError } from './returns.js';
export type { SoldLine, ReturnedSoFar, ReturnableLine, ReturnRequestLine, ReturnLineResult, ReturnResult, ReturnInput } from './returns.js';
export { conditionsOf, otherShopBlock, sameReturnLines, sameTaxCode } from './return-gate.js';
export type { ConditionLine, OtherShopCause, OtherShopInput, ReturnCondition } from './return-gate.js';
// [2026-12-27 11:05 AM Johnny Chu - Chu Hoàng Anh] L4-QUY — sổ quỹ két (Lane 4)
export { FUND_ENTRY_TYPES, CASH_STEP, DEFAULT_ALERT_AMOUNT, DEFAULT_ALERT_DAYS, FundRuleError, isFundEntryType, checkFundEntry, fundRange, cashBook, fundStatus, TRANSFER_SHIFTS, DEFAULT_REASON, DEFAULT_RECV_REASON, transferShift, defaultTransferNote, checkCashTransfer } from './quy.js';
export type { FundDirection, FundEntryType, ManualEntry, CashBookInput, CashBookRow, FundStatus, FundStatusCode } from './quy.js';
// [2026-12-27 11:39 AM Johnny Chu - Chu Hoàng Anh] L2-DH — đổi hàng: đối trừ tiền hàng trả vào đơn mới
export { settleExchange } from './exchange.js';
export type { ExchangeSettlement } from './exchange.js';
// [2026-12-27 11:48 AM Johnny Chu - Chu Hoàng Anh] L4-CHUYEN-KHO — phiếu chuyển kho (Lane 4)
export { TransferRuleError, canStep, assertStep, previousRoundKey, roundKey, shipBlockedFor, pendingQty, statusOf, planReceipt, transferLabel } from './chuyen-kho.js';
export type { TransferStatus, TransferStep, QtyLine } from './chuyen-kho.js';
// [2026-12-27 12:00 PM Johnny Chu - Chu Hoàng Anh] L2-HUY — đơn chờ tiền QR, huỷ đơn chờ
export { QR_HOLD_MS, QR_METHOD, splitWaiting, refuseReceived, refuseRenew, refuseCancel } from './awaiting.js';
export type { WaitingSplit, AwaitingRefusal } from './awaiting.js';
// [2026-12-27 12:28 PM Johnny Chu - Chu Hoàng Anh] L4-TON — sổ kho, thẻ kho, tồn theo ĐVT bán (Lane 4)
export { ledgerLine, moveLabel, movedSummary, viNumber, stockUnitOf, wholeDong, saleQty, runningStock } from './bao-cao-ton.js';
export type { MoveReason, MoveSum, LedgerColumn, LedgerLine, SaleQty } from './bao-cao-ton.js';
export { dailyRows, expandGroups, groupPath, groupTree, REPORT_MAX_DAYS, reportRangeProblem } from './bao-cao-ban.js';
export type { DayRow, DaySales, GroupNode, ItemGroup, RangeProblem } from './bao-cao-ban.js';
// [2026-12-27 12:44 PM Johnny Chu - Chu Hoàng Anh] L4-DINH-MUC — định mức tồn (Lane 4)
export { DEFAULT_WINDOW_DAYS, DEFAULT_COVER_DAYS, avgPerDay, suggestMax, needQty, sameQty, MAX_STATUS_LABEL, maxStepBlocked } from './dinh-muc-ton.js';
export type { MaxStatus, MaxStep } from './dinh-muc-ton.js';
// [2026-12-27 01:00 PM Johnny Chu - Chu Hoàng Anh] L4-DE-NGHI — đề nghị điều chuyển
export { REQUEST_STATUS_LABEL, requestStepBlocked, requestDayBlocked, keepLines, overStock, stockFirst } from './de-nghi-chuyen.js';
export type { RequestStatus, RequestStep, AskedLine } from './de-nghi-chuyen.js';
// [2026-12-27 02:18 PM Johnny Chu - Chu Hoàng Anh] L4-XUAT-DC — phiếu xuất điều chỉnh
export { boDau, EXPORT_REASONS, exportReasonLabel, reasonsMatching, toBaseQty } from './xuat-dieu-chinh.js';
export type { ExportReason, BaseQty } from './xuat-dieu-chinh.js';
// [2026-12-27 02:31 PM Johnny Chu - Chu Hoàng Anh] L4-KE — cấu hình kệ kiểm kho
export { cleanShelves, shelfSkuCount, MAX_SHELF_SKUS } from './ke-kiem.js';
export type { Shelf } from './ke-kiem.js';
// [2026-12-27 03:07 PM Johnny Chu - Chu Hoàng Anh] L4-LO — luật chọn lô
export { checkLotCount, chooseLots, fillLots, lotCountDiff, lotOrder, noLotQty, pickLots } from './chon-lo.js';
export type { ChosenLot, CountedLot, LotCountError, LotHow, LotOnHand, LotPart, LotQty, LotWish, LotWishError } from './chon-lo.js';
export { daysLeft, expiryEntries, expirySummary } from './han-dung.js';
export type { ExpiryEntry, ExpiryFilter, ExpiryLot } from './han-dung.js';
// [2026-12-27 01:26 PM Johnny Chu - Chu Hoàng Anh] L4-TRA-THIEU — phiếu trả, biên bản chênh lệch của chuyển kho
export { SETTLE_LABEL, backToSender, planReturn, planSettle } from './chuyen-kho.js';
export type { SettleCause } from './chuyen-kho.js';
// [2026-12-27 02:08 PM Johnny Chu - Chu Hoàng Anh] L4-NHAT-KY — nhật ký phiếu chuyển kho
export { transferDiff, transferEvent, diffSummary } from './nhat-ky-chuyen.js';
export type { TransferShot, TransferChange, TransferChangeKind, TransferLogEvent, TransferLogTone } from './nhat-ky-chuyen.js';
// [2026-12-27 12:31 PM Johnny Chu - Chu Hoàng Anh] L2-KM1 — khuyến mại tự động, mã giảm giá, quà (thuần)
export { computePromotions } from './promo/compute.js';
export { promoOrderLines } from './promo/lines.js';
export { CUSTOMER_FIELDS, CUSTOMER_FIELD_LABEL, lotMatches, matchedQty, missingCustomer, projectLots, shareLots } from './promo/lots.js';
export type { CustomerField, LineLot, LotFilter } from './promo/lots.js';
export type { PromoUse, PromoLineBase } from './promo/lines.js';
export { applyPromoLimits, budgetLevel, countsAsGift, limitNote, remainingOf, type LimitCut, type PromoLimits, type Remaining } from './promo/limits.js';
export { giftShortfalls, GIFT_REASON_MAX, type GiftShortfall } from './promo/shortfall.js';
export { limitedOutcome, promoteOrder, type LimitHit, type PromoOrder, type PromoOrderInput } from './promo/order.js'; // L1-MAT-MANG-2
export { bundleGroups, type BundleGroup, type BillPart, type UseBundle } from './promo/bundle-bill.js';
export type { BundleRule, MemberTierRule, PromoProgram, PromoRule, PromoKind, PromoLine, PromoInput, PromoOutcome, PromoLookups, PromoRow, PromoGift, LineDiscount, CouponError, CouponErrorCode } from './promo/types.js';
// [2026-12-27 03:30 PM Johnny Chu - Chu Hoàng Anh] L2-TNO — thu nợ khách tại quầy
export { collectDebt, DEBT_METHODS } from './collect-debt.js';
export type { DebtOrder, DebtReceipt } from './collect-debt.js';
// [2026-12-27 04:02 PM Johnny Chu - Chu Hoàng Anh] L2-HTT — sửa hình thức của khoản đã thu
export { checkPaymentFix } from './payment-fix.js';
export type { MethodLine } from './payment-fix.js';
// [2026-12-27 04:36 PM Johnny Chu - Chu Hoàng Anh] L2-DIEM — điểm thành viên
export { earnPoints, runningPolicies, tierOf, tiersOf } from './points.js';
// [2026-12-27 05:21 PM Johnny Chu - Chu Hoàng Anh] L2-DOI-DIEM — đổi điểm, voucher đổi điểm
export { quoteRedeem, rewardChoices } from './rewards.js';
export type { PointReward, RedeemProblem, RedeemQuote, RewardChoice, RewardInput, RewardPolicy } from './rewards.js';
export { addDiscount, voucherBlock, voucherFace, voucherOnLines } from './voucher.js';
export type { VoucherBlock, VoucherLine, VoucherState, VoucherValue } from './voucher.js';
export type { EarnInput, EarnKind, EarnResult, PointPolicy, PointProgram, PointTier } from './points.js';
export { availablePoints, expiredPointLots, pointExpiry, reversePoints, takePoints, usablePointLots } from './point-ledger.js';
export type { PointLot, PointTake, ReversePlan } from './point-ledger.js';
// [2026-12-27 01:40 PM Johnny Chu - Chu Hoàng Anh] L2-NB — nguồn bán của đơn
export { DEFAULT_SALE_WINDOW, inSaleWindow, normTime, type SaleWindow } from './sale-window.js'; // P5-KG
export { DEFAULT_SALE_SOURCE, SEED_SALE_SOURCES, matchSaleSource } from './sale-source.js';
export type { SaleSource, SaleSourceKind, SaleSourceMatch } from './sale-source.js';
// [2026-12-27 01:50 PM Johnny Chu - Chu Hoàng Anh] L2-Z — bill Z, quà mã không gửi thuế
export { assertBillZ, billZCode, giftTaxMessage, giftTaxOffenders, splitBillZ } from './bill-z.js';
export type { BillZLine, GiftTaxItem } from './bill-z.js';
export { cashCode, cashSeqOf, CODE_START, CodeRangeError, returnCode, returnSeqOf, saleCode, saleSeqMax, saleSeqOf, SHOP_CODE_FALLBACK, shopCode, type CashKind, type CodeStyle } from './ma-phieu.js'; // P5-MP
// L2-QR-CH
export { findQrBank, qrAccountNumber, qrGroups, QR_BANKS, qrImageProblem, QR_IMAGE_MAX, qrImageType, qrMissing, QR_REQUIRED, QR_REQUIRED_LABEL } from './qr-config.js';
export type { QrBank, QrGroup, QrImageType, QrRequired, QrStatus } from './qr-config.js';
// L2-QR-GD
export { qrMatrix } from './qr-matrix.js';
export { hasToken, isCredit, matchTransfer, transferContent, transferToken, vietQr } from './vietqr.js';
export type { BankMatch, BankTxn } from './vietqr.js';
// [2026-12-27 05:08 PM Johnny Chu - Chu Hoàng Anh] P5-HDDT — số khai hoá đơn, người mua, dòng gửi thuế
export { RETAIL_BUYER_LABEL, buyerProblem, invoiceBuyerName, invoiceLine, isBuyerError, isPlaceholderBuyer, reviewLine, taxDigits, validEmail } from './hoa-don.js';
export { invoiceReductions } from './hoa-don-dieu-chinh.js';
export type { AdjustedLine, Declared } from './hoa-don-dieu-chinh.js';
export type { BuyerField, BuyerProblem, InvoiceBuyer, InvoiceLine, LineLock, LineReview, ReviewLine } from './hoa-don.js';
// [2026-12-27 07:02 PM Johnny Chu - Chu Hoàng Anh] P5-NK — số liệu nhật ký hoạt động
export { ACTIVITY, activityBand, activityBoard, type HourBucket, dayGoal, daysBetween, hourBuckets, placeActivity, rankBranches, sessionMinutes, summarizeActivity, summarizeBuckets, vnDate, type ActivityBand, type ActivityEvent, type BranchActivity, type DayActivity, type Device } from './activity.js';
export { SHIP_MAX, splitShip, type ShipPart, type ShipSplit } from './ship.js';
export { checkPaper, paperFill, paperIssue, type PaperIssue, type PaperVoucherType } from './paper-voucher.js';
export { autoCampaigns, keepsVoucher, planShopVouchers, qualifyingQty, shopVoucherBlock, voucherExpiry } from './shop-voucher.js';
export type { AutoRule, ShopLine, ShopVoucherBlock, VoucherCampaign, VoucherCode, VoucherOrder, VoucherPlan, VoucherUse } from './shop-voucher.js';
// [2026-12-27 11:12 PM Johnny Chu - Chu Hoàng Anh] L2-ONLINE — vòng đời đơn online
export { ONLINE_CANCEL_LABEL, ONLINE_FEEDBACK, ONLINE_MANUAL, ONLINE_STATUS_LABEL, onlineAcceptedCancel, onlineBotActions, onlineCancelKinds, onlineCode, onlineEditable, onlineMayGo, onlineOpen, onlineSaleSource, onlineStep } from './online.js';
export type { OnlineBotAction, OnlineCancelKind, OnlineSide, OnlineStatus, OnlineStep, OnlineStepAction } from './online.js';
// [2026-12-28 02:05 AM Johnny Chu - Chu Hoàng Anh] L3-DANH-MUC-BAN — duyệt hàng theo nhóm ở màn bán
export { backDays, BEST_SELLING_DAYS, bestSellingPeriod, BROWSE_MAX, browseTree, IDLE_CANDIDATES, IDLE_DAYS, IDLE_LOOKBACK_DAYS, idleItems, idlePeriod } from './browse.js';
export type { BrowseNode, IdleItem, StockedItem } from './browse.js';
export { QTY_DECIMALS, floorQty, isWholeQty, qtyDecimalsOf, qtyFits, qtyForUnit } from './so-le.js'; // L1-SO-LE
