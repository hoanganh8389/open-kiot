// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 10:50 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-2 — MODEL: gói dữ liệu quầy lưu trên máy (docs/contracts/BAN-MAT-MANG-v1.md mục 3). ADAPT open-pos@104b3075:react/src/features/catalog/catalogCache.ts.
import type { CustomerField, PromoProgram, Remaining, SaleItem } from '@open-kiot/retail-kernel';
import type { LocalStore } from '../../core-candidate/local-store';
import { errorCode } from '../sale/attempt';

export interface BundleItem {
  item_id: string; sku: string; name: string; barcodes: string[]; main_unit: string | null; units: { unit: string; ratio: string; decimal: boolean }[];
  shop_prices: Record<string, string>; company_prices: Record<string, string>; is_main: boolean; tax_code: string | null; send_tax: boolean; no_sale: boolean; internal: boolean;
  stock: string; /** Tồn kho quà, chỉ khi chi nhánh có kho quà riêng. */ gift_stock?: string; stock_at: string;
}
export interface BundleProgram { program: PromoProgram; version: number; hash: string; remaining: Remaining | null; offline: boolean; offline_reason: string; /** Thông tin khách chương trình đòi. */ require_customer?: CustomerField[] }
export interface BundleShift { ca_id: string; opened_at: string; opened_by_name: string }
export interface BundleHead {
  counter: { code: string; name: string; branch: string; kho: string }; shift: BundleShift | null; require_shift: boolean;
  stock_policy: 'block' | 'allow_negative'; min_total: string; sale_window: { open: string; close: string };
  sources: { code: string; name: string; kind: string; is_default: boolean }[]; gift_kho: { kho: string; separate: boolean } | null; payment_methods: string[];
  programs: BundleProgram[]; limits: { max_age_hours: number; future_minutes: number };
}
/** `live`: phần đổi mà phiên bản không đổi. */
export interface BundleReply { unchanged: boolean; version: string; server_time: string; next_cursor?: string | null; head?: BundleHead; items?: BundleItem[]; live?: { shift: BundleShift | null; remaining: Record<string, Remaining> } }
export interface BundleAsk { quay: string; have?: string; version?: string; cursor?: string }
export interface Bundle { v: 1; version: string; /** Giờ máy chủ lúc tải đủ gói: tồn đúng ở lúc này. */ loadedAt: string; /** Giờ máy chủ lần gần nhất xác nhận giá và chương trình còn đúng. */ confirmedAt: string; head: BundleHead; items: BundleItem[] }

/** Quá mức này thì tải lại cả gói dù phiên bản chưa đổi, vì tồn đổi mà phiên bản không đổi. */
export const STOCK_MAX_MS = 30 * 60_000;
const TRIES = 3;
type Mark = Pick<Bundle, 'version' | 'confirmedAt'> & { live?: BundleReply['live'] };

const refresh = (b: Bundle, m: Mark): Bundle => ({ ...b, confirmedAt: m.confirmedAt, ...(m.live ? { head: { ...b.head, shift: m.live.shift, programs: b.head.programs.map((p) => ({ ...p, remaining: m.live!.remaining[p.program.id] ?? null })) } } : {}) });

/** `scope` gồm đơn vị và quầy. Dấu xác nhận nằm riêng: hỏi lại mà gói không đổi thì không ghi lại cả danh mục. */
export function bundleStore(store: LocalStore, scope: string) {
  const at = `${scope}:goi`, markAt = `${scope}:dau`;
  let held: Bundle | null = null;
  async function load(): Promise<Bundle | null> {
    const b = held ?? ((await store.get(at)) as Bundle | undefined);
    if (!b || b.v !== 1 || !Array.isArray(b.items)) return null; // bản lưu của phiên bản cũ thiếu trường thì coi như chưa có
    const m = (await store.get(markAt)) as Mark | undefined;
    return (held = m && m.version === b.version && m.confirmedAt > b.confirmedAt ? refresh(b, m) : b);
  }
  async function pages(ask: (a: BundleAsk) => Promise<BundleReply>, quay: string, have: string | undefined): Promise<Bundle | Mark> {
    const first = await ask({ quay, ...(have ? { have } : {}) });
    if (first.unchanged) return { version: first.version, confirmedAt: first.server_time, ...(first.live ? { live: first.live } : {}) };
    const items = [...(first.items ?? [])];
    for (let cursor = first.next_cursor; cursor;) {
      const p = await ask({ quay, version: first.version, cursor });
      items.push(...(p.items ?? []));
      cursor = p.next_cursor;
    }
    return { v: 1, version: first.version, loadedAt: first.server_time, confirmedAt: first.server_time, head: first.head!, items };
  }
  return {
    load,
    /** Hỏi máy chủ; bản đang dùng chỉ bị thay khi đã nhận đủ các trang và ghi xong xuống máy. Lỗi mạng thì ném, bản cũ còn nguyên. */
    async sync(ask: (a: BundleAsk) => Promise<BundleReply>, quay: string, now: number): Promise<Bundle> {
      const old = await load(), have = old && now - Date.parse(old.loadedAt) < STOCK_MAX_MS ? old.version : undefined;
      for (let n = 1; ; n++) {
        try {
          const got = await pages(ask, quay, have);
          if ('items' in got) { await store.set(at, got); return (held = got); }
          await store.set(markAt, got);
          return (held = refresh(old!, got));
        } catch (e) { if (errorCode(e) !== 'BUNDLE_CHANGED' || n >= TRIES) throw e; }
      }
    },
  };
}

/** Hàng bán được trong gói, đúng khuôn retail-kernel; chưa khai thuế thì không có, như máy chủ. */
export function saleItems(b: Pick<Bundle, 'items'>): Map<string, SaleItem> {
  return new Map(b.items.flatMap((i): [string, SaleItem][] => (i.tax_code === null ? [] : [[i.item_id, { itemId: i.item_id, sku: i.sku, name: i.name, units: i.units, taxCode: i.tax_code, isMain: i.is_main, sendTax: i.send_tax, noSale: i.no_sale, shopPrices: i.shop_prices, companyPrices: i.company_prices }]])));
}
