// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-01 11:05 PM Johnny Chu - Chu Hoàng Anh] P2-1 — mặt tiền của @open-kiot/retail-kernel. Gói thuần: không import lõi, không HTTP, không SQL.
export { SCALE, DecimalError, toScaled, fromScaled, divRound } from './decimal.js';
export { priceLine, sumLines, sumAmounts, partialRefunds, taxCodeOf } from './money.js';
export type { LineInput, LineResult, Totals, TaxRate } from './money.js';
// [2026-12-02 12:30 AM Johnny Chu - Chu Hoàng Anh] P2-3 — bộ giải giá DM14
export { resolveUnitPrices } from './price-list.js';
export type { UnitDef, PriceMap, ResolveInput } from './price-list.js';
// [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — báo giá + khớp thanh toán + nhu cầu kho của một đơn bán (thuần)
export { quoteSale, settlePayments, stockNeeds, rateOfTaxCode, SaleRuleError } from './quote.js';
export type { SaleItem, QuoteLineInput, QuotedLine, Quote, PaymentInput, Settlement } from './quote.js';
// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — một người ghi theo cửa hàng (máy trạng thái cắt chuyển)
export { CUTOVER_STATES, capabilitiesOf, checkTransition, allowedNext, isCutoverState } from './cutover.js';
export type { CutoverState, CutoverCapabilities, CutoverFacts, CutoverDecision, CutoverRefusal } from './cutover.js';
