// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-27 12:29 PM Johnny Chu - Chu Hoàng Anh] L2-KM1 — khuôn chương trình khuyến mại của Kiot. Luật lấy theo open-pos react/packages/pos-core/src/promo (engine, selection, apply); bỏ các định dạng luật cũ của PHP.
//   Tiền, giá, số lượng là chuỗi thập phân; mã hàng so nguyên văn. Lọc lô / HSD ở lots.ts.

import type { LineLot, LotFilter } from './lots.js';

export type PromoKind = 'fixed_price' | 'percent' | 'mixed' | 'buy_get' | 'order_gift' | 'cheapest_free' | 'pool_combo' | 'bundle_combo' | 'member_tier' | 'voucher';

/** Mã + ĐVT của luật; không nêu ĐVT ⇒ ĐVT mặc định của mặt hàng. */
export interface UnitRef { sku: string; unit?: string }
/** Luật theo lô / hạn dùng: chỉ phần hàng thuộc lô khớp được đếm và được giảm. */
export interface LotRule { lots?: LotFilter }
export interface FixedPriceRule extends UnitRef, LotRule { type: 'fixed_price'; price: string; minQty?: number }
export interface PercentRule extends UnitRef, LotRule {
  type: 'percent';
  pct?: string;
  /** Giảm tiền cố định cho mỗi ĐVT của luật; có thì thay cho `pct`. */
  amount?: string;
  minQty?: number;
  maxDiscount?: string;
  /** Trần áp cho cả dòng mã hàng (mặc định) hoặc cho mỗi sản phẩm. */
  maxMode?: 'line' | 'unit';
}
export interface BuyRef extends UnitRef { qty: string }
export interface GiftRef extends UnitRef { qty: number }
export interface BuyGetRule extends LotRule { type: 'buy_get'; buy: readonly BuyRef[]; gifts: readonly GiftRef[]; /** Khách chọn mấy món trong các quà; không khai = 1. */ choose?: number }
export interface OrderGiftRule extends LotRule { type: 'order_gift'; gifts: readonly GiftRef[]; choose?: number }
export interface CheapestFreeRule { type: 'cheapest_free'; skus: readonly string[]; required: number; giftQty: number }
export interface PoolComboRule { type: 'pool_combo'; skus: readonly string[]; tiers: readonly { minQty: number; pct: string }[]; comboPct?: string; minDistinct?: number }
// [2026-12-27 02:28 PM Johnny Chu - Chu Hoàng Anh] L2-KM3 — một bộ = các mã + số lượng + giá trọn bộ (gồm VAT); một chương trình có nhiều bộ, xét theo thứ tự khai
export interface BundleRule { type: 'bundle'; code: string; name: string; items: readonly BuyRef[]; price: string; maxTimes?: number }
export interface VoucherRule { type: 'voucher'; mode: 'percent' | 'amount'; value: string; maxDiscount?: string; minOrder?: string; totalQty?: number; perCustomer?: number }
// [2026-12-28 01:41 AM Johnny Chu - Chu Hoàng Anh] L3-VIP-HANG — ưu đãi theo hạng thành viên của cả đơn; `pct` không khai thì chỉ ra điểm
export interface MemberTierRule { type: 'member_tier'; tier: string; pct?: string; maxDiscount?: string; pointsMultiplier?: string }
export type PromoRule = FixedPriceRule | PercentRule | BuyGetRule | OrderGiftRule | CheapestFreeRule | PoolComboRule | BundleRule | MemberTierRule | VoucherRule;

export interface PromoProgram {
  /** So chuỗi: lớn hơn = tạo sau. */
  id: string;
  code: string;
  name: string;
  kind: PromoKind;
  active: boolean;
  autoApply: boolean;
  /** Nhỏ xét trước. */
  priority: number;
  /** Mốc thời gian (ms); null = không giới hạn. */
  startAt: number | null;
  endAt: number | null;
  /** Trống = mọi cửa hàng. */
  branches: readonly string[];
  allowStack: boolean;
  schedule?: { weekdays?: readonly number[]; timeStart?: string; timeEnd?: string };
  conditions?: { minOrderTotal?: string; orderTypes?: readonly string[]; /** Mã kênh bán, loại kênh; trống = mọi kênh. */ channels?: readonly string[]; channelKinds?: readonly string[]; birthday?: 'day' | 'week' | 'month'; /** Hạng thành viên được áp; trống = mọi khách. */ memberTiers?: readonly string[] };
  /** Giỏ phải có ít nhất một mã trong đây (trống = không xét). */
  scopeSkus?: readonly string[];
  /** Kho quà chung giữa các chương trình cùng khoá. Quà theo tổng đơn mặc định dùng chung. */
  giftPool?: { shared: boolean; key: string };
  /** Trần khuyến mại của cả bộ combo, phần trăm; không khai = 50 (NĐ81), null = miễn trần. */
  legalCapPct?: string | null;
  rules: readonly PromoRule[];
}

export interface PromoLine {
  key: string;
  sku: string;
  unit: string;
  unitRatio: string;
  /** Giá gồm VAT của một ĐVT bán. */
  unitPrice: string;
  qty: string;
  /** Dòng giảm tay / quà tay: vẫn tính vào tổng đơn nhưng không nhận khuyến mại. */
  excluded?: boolean;
  /** Lô dự kiến xuất của dòng; không có thì dòng không hưởng luật theo lô. */
  lots?: readonly LineLot[];
}

export interface PromoLookups {
  /** Tỉ lệ của ĐVT; không nêu ⇒ ĐVT mặc định; không có mã / ĐVT ⇒ null (luật bị bỏ qua). */
  unitRatio: (sku: string, unit?: string) => string | null;
  /** Tồn theo ĐVT nhỏ nhất; undefined = không biết, không kẹp. */
  stock: (sku: string) => string | undefined;
  /** Lượt đã dùng của mã giảm giá: cả chương trình và của khách trên đơn. */
  /** Tên và ĐVT gốc để viết lý do bộ chưa thành; không có thì in mã. */
  describe?: (sku: string) => { name: string; unit: string } | undefined;
  used?: (programId: string) => { total: number; byCustomer: number };
}

export interface PromoInput {
  programs: readonly PromoProgram[];
  lookups: PromoLookups;
  /** Giờ của cửa hàng: thứ 1 = thứ Hai … 7 = Chủ nhật, 'HH:MM', 'YYYY-MM-DD'. */
  now: { ms: number; weekday: number; time: string; date: string };
  branch: string;
  orderType?: string;
  /** Kênh bán của đơn. */
  channel?: { code: string; kind: string };
  customer?: { code: string; birthday?: string | null; /** Mã hạng thành viên. */ tier?: string };
  lines: readonly PromoLine[];
  /** Khoá các dòng khuyến mại đang chọn. */
  selected?: readonly string[];
  /** Tự chọn chương trình đổi giá cho mã chưa có lựa chọn (mặc định có). Tắt khi thu ngân vừa bỏ chọn, và khi chốt đơn. */
  autoSelect?: boolean;
  /** `lookups.stock` là tồn của kho quà riêng: hàng cùng mã đang bán trong giỏ không dùng chung tồn với quà. */
  giftStockSeparate?: boolean;
  coupons?: readonly string[];
  /** Số quà thu ngân hạ tay, theo khoá suất quà. */
  giftQty?: Readonly<Record<string, number>>;
}

export type CouponErrorCode = 'COUPON_EMPTY' | 'COUPON_UNKNOWN' | 'COUPON_WRONG_BRANCH' | 'COUPON_OFF_SCHEDULE' | 'COUPON_USED_UP' | 'COUPON_CUSTOMER_USED' | 'COUPON_NOT_ELIGIBLE';
export interface CouponError { code: CouponErrorCode; message: string }

export interface PromoRow {
  key: string;
  programId: string;
  code: string;
  name: string;
  type: 'discount' | 'gift' | 'cheapest' | 'bundle';
  /** Mã được giảm, hoặc mã quà; trống ở dòng "món rẻ nhất" và dòng combo theo bộ. */
  sku: string;
  unit: string;
  giftQty: string;
  /** Nhóm quà phải chọn: các dòng cùng khoá chọn đúng `choose` dòng. */
  choiceGroup?: string;
  /** Nhóm phải chọn đủ mấy món mới có quà; không có = 1. */
  choose?: number;
  selected: boolean;
  blocked: '' | 'out_of_stock' | 'conflict';
  /** Dòng quà: tồn theo ĐVT của quà; không biết tồn thì không có. */
  giftStock?: string;
  /** Dòng giảm giá: giá đang bán và giá sau khuyến mại của một ĐVT, tròn đồng. */
  listPrice?: string;
  promoPrice?: string;
}
/** Chương trình đang chạy mà giỏ này không áp được, kèm lý do. */
export interface SkippedProgram { programId: string; code: string; name: string; reason: string }
export interface PromoGift {
  key: string;
  programId: string;
  sku: string;
  unit: string;
  unitRatio: string;
  qty: string;
  /** Mức chương trình cho, trước khi hạ tay / chia kho quà / kẹp tồn. */
  entitled: string;
  /** Mã hàng mua làm phát sinh quà; trống nếu quà theo tổng đơn. */
  buySku: string;
  /** Quà "món rẻ nhất" tách từ chính dòng bán này. */
  sourceLineKey?: string;
  cut?: 'stock' | 'pool' | 'limit';
}
export interface LineDiscount { total: string; programs: { programId: string; amount: string }[] }
export interface PromoOutcome {
  rows: PromoRow[];
  selected: string[];
  /** Chương trình được áp: theo dòng chọn và theo mã đã nhập. */
  applied: { programId: string; code: string; name: string; viaCoupon: boolean; discount: string; /** Điểm chương trình theo hạng ghi nhận cho đơn; chỉ để hiện, không vào sổ điểm. */ points?: number }[];
  couponErrors: Record<string, CouponError>;
  lineDiscounts: Record<string, LineDiscount>;
  gifts: PromoGift[];
  /** Số lượng (ĐVT nhỏ nhất) của dòng được giảm theo lô; dòng giảm thường không có ở đây. */
  lotParts?: { programId: string; lineKey: string; qtyBase: string; filter: LotFilter }[];
  /** Bộ combo đã áp: dòng góp hàng, số lượng thuộc bộ (ĐVT nhỏ nhất), tiền giảm chia vào dòng. */
  bundles: { programId: string; code: string; name: string; times: number; discount: string; parts: { lineKey: string; qtyBase: string; amount: string }[] }[];
  /** Vì sao bộ combo chưa thành ("Thiếu 0,02 kg … để thành bộ …"). */
  hints: { programId: string; code: string; text: string }[];
  skipped: SkippedProgram[];
}
