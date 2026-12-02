// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-01 11:05 PM Johnny Chu - Chu Hoàng Anh] P2-1 — mặt tiền của @open-kiot/retail-kernel. Gói thuần: không import lõi, không HTTP, không SQL.
export { SCALE, DecimalError, toScaled, fromScaled, divRound } from './decimal.js';
export { priceLine, sumLines, sumAmounts, cumulativeRefunds, taxCodeOf } from './money.js';
export type { LineInput, LineResult, Totals, TaxRate } from './money.js';
// [2026-12-02 12:30 AM Johnny Chu - Chu Hoàng Anh] P2-3 — bộ giải giá DM14
export { resolveUnitPrices } from './price-list.js';
export type { UnitDef, PriceMap, ResolveInput } from './price-list.js';
