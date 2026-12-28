// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 10:42 AM Johnny Chu - Chu Hoàng Anh] POS-TR — nạp đơn gốc, dòng đã bán, phần đã trả và hạn trả cho phiếu trả hàng (tách khỏi actions/tra-hang.ts).
import { sql } from 'kysely';
import { Errors } from '@bizcity/platform/core/errors';
import { rateOfTaxCode, type ReturnedSoFar, type SoldLine } from '@open-kiot/retail-kernel';
import type { Tx } from './nap.js';

export interface SaleRow { id: string; doc_ref: string; sale_no: string; sale_status: string; business_date: string; partner_code: string; partner_name: string; partner_phone: string; /** Chi nhánh đã bán. */ branch: string; /** Quầy đã bán. */ quay: string }
export async function loadSale(tx: Tx, tenantId: string, saleNo: string, lock: boolean): Promise<SaleRow> {
  const r = await sql<SaleRow>`SELECT id::text, doc_ref, sale_no, sale_status, to_char(business_date, 'YYYY-MM-DD') AS business_date, partner_code, partner_name, partner_phone,
      (SELECT q.chi_nhanh FROM kiot_quay q WHERE q.tenant_id = kiot_sale.tenant_id AND q.id = kiot_sale.quay_id) AS branch,
      (SELECT q.code FROM kiot_quay q WHERE q.tenant_id = kiot_sale.tenant_id AND q.id = kiot_sale.quay_id) AS quay
    FROM kiot_sale WHERE tenant_id = ${tenantId}::bigint AND sale_no = ${saleNo} ${lock ? sql`FOR UPDATE` : sql``}`.execute(tx);
  if (!r.rows[0]) throw Errors.notFound(`đơn bán ${saleNo}`);
  return r.rows[0];
}

export interface LineRow { line_key: string; item_id: string; sku: string; name: string; unit: string; unit_qty: string; unit_ratio: string; gross: string; net: string; tax: string; tax_code: string; is_gift: boolean; reward_key: string }
export async function loadLines(tx: Tx, tenantId: string, saleId: string): Promise<{ rows: LineRow[]; gifts: Map<string, { program_name: string }>; sold: SoldLine[]; done: Map<string, ReturnedSoFar> }> {
  const rows = (await sql<LineRow>`SELECT line_key, item_id, sku, name, unit, unit_qty::text, unit_ratio::text, gross::text, net::text, tax::text, tax_code, is_gift, reward_key
    FROM kiot_sale_line WHERE tenant_id = ${tenantId}::bigint AND sale_id = ${saleId}::bigint ORDER BY id`.execute(tx)).rows;
  // [2026-12-27 02:18 PM Johnny Chu - Chu Hoàng Anh] L2-TQ — quà nào do chương trình nào, theo hàng mua nào: đã chụp lúc bán
  const gifts = new Map((await sql<{ line_key: string; program_id: string; program_name: string; main_items: string[] }>`SELECT line_key, program_id, program_name, main_items FROM kiot_sale_khuyen_mai
    WHERE tenant_id = ${tenantId}::bigint AND sale_id = ${saleId}::bigint AND gift_key <> ''`.execute(tx)).rows.map((g) => [g.line_key, g]));
  const prior = (await sql<{ line_key: string; qty: string; refund: string; net: string }>`
    SELECT l.line_key, sum(l.unit_qty)::text AS qty, sum(l.gross)::text AS refund, sum(l.net)::text AS net
      FROM kiot_return_line l JOIN kiot_return r ON r.id = l.return_id AND r.tenant_id = l.tenant_id
     WHERE r.tenant_id = ${tenantId}::bigint AND r.sale_id = ${saleId}::bigint GROUP BY l.line_key`.execute(tx)).rows;
  const rate = (c: string) => { const x = rateOfTaxCode(c); return x === 'KCT' ? '0' : x; };
  return {
    rows, gifts,
    sold: rows.map((l) => ({ lineKey: l.line_key, itemId: l.item_id, qty: l.unit_qty, gross: l.gross, net: l.net, tax: l.tax, taxRate: rate(l.tax_code), isGift: l.is_gift, unitRatio: l.unit_ratio, ...(l.reward_key === '' ? {} : { kept: true }),
      ...(gifts.has(l.line_key) ? { gift: { programId: gifts.get(l.line_key)!.program_id, mainItems: gifts.get(l.line_key)!.main_items } } : {}) })),
    done: new Map(prior.map((p) => [p.line_key, { qty: p.qty, refund: p.refund, net: p.net }])),
  };
}

