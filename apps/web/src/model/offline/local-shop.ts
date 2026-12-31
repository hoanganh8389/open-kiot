// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 10:50 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-2 — MODEL thuần: quầy dựng từ gói lưu trên máy, trả hàng tìm được cùng hình với kiot.sale.search-items (apps/api/src/actions/ban-hang-doc.ts atCounter).
import { counterPriceOf, fromScaled, SCALE, toScaled, type SaleItem } from '@open-kiot/retail-kernel';
import type { FoundItem } from '../sale/cart';
import { saleItems, type Bundle, type BundleHead, type BundleItem } from './bundle';
import { buildIndex, type CatalogIndex } from './catalog';

export interface LocalShop { head: BundleHead; confirmedAt: string; loadedAt: string; items: Map<string, SaleItem>; bySku: Map<string, SaleItem>; raw: Map<string, BundleItem>; found: Map<string, FoundItem>; index: CatalogIndex }
/** Số lượng (ĐVT nhỏ nhất) các đơn chưa gửi đã lấy khỏi quầy. */
export type Taken = ReadonlyMap<string, string>;

const Q = (v: string) => toScaled(v, SCALE.qty);
export const stockLeft = (i: Pick<BundleItem, 'item_id' | 'stock'>, taken: Taken): string => fromScaled(Q(i.stock) - Q(taken.get(i.item_id) ?? '0'), SCALE.qty);

function foundOf(i: BundleItem): FoundItem {
  const price = { isMain: i.is_main, units: i.units, shopPrices: i.shop_prices, companyPrices: i.company_prices, sendTax: i.send_tax };
  // ĐVT bán chính đứng đầu vì máy bán chọn sẵn ĐVT đầu tiên có giá
  return { item_id: i.item_id, sku: i.sku, barcodes: i.barcodes, name: i.name, tax_code: i.tax_code, qty_available: i.stock, not_for_sale: i.no_sale,
    units: [...i.units].sort((a, b) => Number(b.unit === i.main_unit) - Number(a.unit === i.main_unit)).map((u) => ({ unit: u.unit, ratio: u.ratio, decimal: u.decimal, price_gross: counterPriceOf(price, u.unit) })) };
}
/** Dựng một lần cho mỗi gói; danh mục lớn không dựng lại theo từng phím gõ. */
export function openShop(b: Bundle): LocalShop {
  const found = b.items.map(foundOf), items = saleItems(b);
  return { head: b.head, confirmedAt: b.confirmedAt, loadedAt: b.loadedAt, items, bySku: new Map([...items.values()].map((i) => [i.sku, i])), raw: new Map(b.items.map((i) => [i.item_id, i])), found: new Map(found.map((f) => [f.item_id, f])), index: buildIndex(found) };
}
/** Tồn hiện ở quầy trừ phần các đơn chưa gửi đã bán. */
export const withStock = (s: LocalShop, hits: readonly FoundItem[], taken: Taken): FoundItem[] => hits.map((h) => ({ ...h, qty_available: stockLeft(s.raw.get(h.item_id)!, taken) }));

const VN_MS = 7 * 3600_000;
/** Giờ Việt Nam cho lịch chương trình và ngày bán, không theo múi giờ đặt trên máy. */
export function vnNow(ms: number): { ms: number; date: string; time: string; weekday: number } {
  const d = new Date(ms + VN_MS), iso = d.toISOString();
  return { ms, date: iso.slice(0, 10), time: iso.slice(11, 16), weekday: d.getUTCDay() || 7 };
}
