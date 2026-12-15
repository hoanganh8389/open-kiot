// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — nạp dữ liệu cho một lần báo giá / bán: quầy (kho xuất) + mặt hàng (danh mục lõi cc_items / cc_item_units,
//   thuế + giá của Kiot kiot_hang_ban / kiot_gia). Chỉ đọc, trong giao dịch của action ⇒ RLS theo đơn vị của người gọi.
import { sql, type Transaction } from 'kysely';
import type { SaleItem } from '@open-kiot/retail-kernel';
import { Errors } from '@bizcity/platform/core/errors';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- kiểu Database của lõi không biết bảng kiot_* / cc_*
export type Tx = Transaction<any>;

export interface QuayBan { id: string; code: string; kho: string }

/** Quầy đang bán được, có kho xuất. */
export async function loadQuay(tx: Tx, tenantId: string, code: string): Promise<QuayBan> {
  const { rows } = await sql<{ id: string; code: string; kho: string; cho_phep_ban: boolean }>`
    SELECT id::text, code, kho, cho_phep_ban FROM kiot_quay
     WHERE tenant_id = ${tenantId}::bigint AND code = ${code} AND archived_at IS NULL`.execute(tx);
  const q = rows[0];
  if (!q) throw Errors.notFound(`quầy ${code}`);
  if (!q.cho_phep_ban) throw Errors.validation(`Quầy ${code} đang tắt bán`, { code: 'QUAY_OFF' });
  if (!q.kho) throw Errors.validation(`Quầy ${code} chưa khai kho xuất`, { code: 'QUAY_NO_KHO' });
  return { id: q.id, code: q.code, kho: q.kho };
}

/** Mặt hàng bán được tại kho: còn dùng, có mã thuế. Thiếu thì không có trong Map (báo đúng dòng ở quoteSale). */
export async function loadItems(tx: Tx, tenantId: string, ids: readonly string[], kho: string): Promise<Map<string, SaleItem>> {
  const uniq = [...new Set(ids)];
  if (uniq.length === 0) return new Map();
  const { rows: heads } = await sql<{ id: string; code: string; name: string; uom: string; tax_code: string; la_hang_chinh: boolean }>`
    SELECT i.id, i.code, i.name, i.uom, h.tax_code, h.la_hang_chinh
      FROM cc_items i JOIN kiot_hang_ban h ON h.tenant_id = i.tenant_id AND h.item_id = i.id
     WHERE i.tenant_id = ${tenantId}::bigint AND i.id = ANY(${uniq}::text[]) AND i.status <> 'retired'`.execute(tx);
  const { rows: units } = await sql<{ item_id: string; unit: string; ratio: string }>`
    SELECT item_id, unit, ratio::text FROM cc_item_units
     WHERE tenant_id = ${tenantId}::bigint AND item_id = ANY(${uniq}::text[]) AND retired_at IS NULL ORDER BY id`.execute(tx);
  const { rows: prices } = await sql<{ item_id: string; unit: string; kho: string; gia: string }>`
    SELECT item_id, unit, kho, gia::text FROM kiot_gia
     WHERE tenant_id = ${tenantId}::bigint AND item_id = ANY(${uniq}::text[]) AND kho IN ('', ${kho})`.execute(tx);

  const out = new Map<string, SaleItem>();
  for (const h of heads) {
    const shopPrices: Record<string, string> = {};
    const companyPrices: Record<string, string> = {};
    for (const p of prices) if (p.item_id === h.id) (p.kho === '' ? companyPrices : shopPrices)[p.unit] = p.gia;
    out.set(h.id, {
      itemId: h.id, sku: h.code, name: h.name, taxCode: h.tax_code, isMain: h.la_hang_chinh,
      units: [{ unit: h.uom, ratio: '1' }, ...units.filter((u) => u.item_id === h.id).map((u) => ({ unit: u.unit, ratio: u.ratio }))],
      shopPrices, companyPrices,
    });
  }
  return out;
}
