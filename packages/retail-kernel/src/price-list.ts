// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-02 12:30 AM Johnny Chu - Chu Hoàng Anh] P2-3 — bộ giải giá DM14 (KB-GIA-01/02) theo đúng TGS_POS_Price_List::resolve_unit_prices
//   (open-pos@38c0e824 functions/class-tgs-pos-price-list.php:310-385), tính bằng bigint thay float:
//   - HÀNG CHÍNH: CHỈ bảng giá công ty — đúng ĐVT → quy đổi từ ĐVT công ty có tỉ lệ LỚN nhất đã khai > 0 → không có giá. Không về chi nhánh.
//   - HÀNG THƯỜNG: chi nhánh đúng ĐVT → quy đổi chi nhánh → công ty đúng ĐVT → quy đổi công ty.
//   - "Có giá" = khai > 0. Không suy được: lấy giá đã khai (kể cả 0) ở nguồn ưu tiên đầu tiên có khai; không khai gì → null.
//   - Quy đổi = round(giá ĐVT gốc × tỉ lệ cần / tỉ lệ ĐVT gốc, 4 số lẻ); hai ĐVT cùng tỉ lệ ⇒ ĐVT khai sau làm gốc (như mã cũ: r >= best).
import { SCALE, DecimalError, divRound, fromScaled, toScaled } from './decimal.js';

const PRICE_SCALE = 4; // giá quy đổi giữ 4 số lẻ như hệ cũ

export interface UnitDef {
  unit: string;
  /** Số ĐVT nhỏ nhất trong ĐVT này (chuỗi thập phân > 0). */
  ratio: string;
}

/** ĐVT → giá gồm VAT của cả ĐVT đó (chuỗi thập phân); ĐVT không khai thì không có khoá. */
export type PriceMap = Readonly<Record<string, string>>;

export interface ResolveInput {
  isMain: boolean;
  units: readonly UnitDef[];
  shop: PriceMap;
  company: PriceMap;
}

interface Base { price: bigint; ratio: bigint }

function baseOf(units: readonly { unit: string; ratio: bigint }[], src: PriceMap): Base | null {
  let best: Base | null = null;
  for (const u of units) {
    const raw = src[u.unit];
    if (raw === undefined) continue;
    const p = toScaled(raw, PRICE_SCALE);
    if (p > 0n && (best === null || u.ratio >= best.ratio)) best = { price: p, ratio: u.ratio };
  }
  return best;
}

/** Giá của mọi ĐVT của một mã theo bảng giá chi nhánh + công ty. Kết quả: ĐVT → chuỗi giá hoặc null (không bán được). */
export function resolveUnitPrices(input: ResolveInput): Record<string, string | null> {
  const units = input.units.map((u) => {
    const ratio = toScaled(u.ratio, SCALE.ratio);
    if (ratio <= 0n) throw new DecimalError(`Tỉ lệ ĐVT "${u.unit}" phải > 0`);
    return { unit: u.unit, ratio };
  });
  const sources: PriceMap[] = input.isMain ? [input.company] : [input.shop, input.company];
  const bases = sources.map((s) => baseOf(units, s));

  const out: Record<string, string | null> = {};
  for (const u of units) {
    let price: bigint | null = null;
    for (let i = 0; i < sources.length && price === null; i++) {
      const raw = sources[i]![u.unit];
      const exact = raw === undefined ? null : toScaled(raw, PRICE_SCALE);
      const base = bases[i];
      if (exact !== null && exact > 0n) price = exact;
      else if (base) price = divRound(base.price * u.ratio, base.ratio);
    }
    if (price === null) {
      const declared = sources.map((s) => s[u.unit]).find((v) => v !== undefined);
      if (declared !== undefined) price = toScaled(declared, PRICE_SCALE);
    }
    out[u.unit] = price === null ? null : fromScaled(price, PRICE_SCALE);
  }
  return out;
}
