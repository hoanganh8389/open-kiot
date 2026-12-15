// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — ghi một đơn bán trong giao dịch của action (ADR-0001): giữ số dư kho → đầu đơn → dòng → thanh toán
//   → chuyển động kho. Số dư khoá bằng SELECT … FOR UPDATE theo thứ tự item_id (ADR-0009 §2, G09: hai thu ngân bán món cuối ⇒ một người được).
import { sql } from 'kysely';
import { Errors } from '@bizcity/platform/core/errors';
import type { PaymentInput, Quote, Settlement } from '@open-kiot/retail-kernel';
import type { QuayBan, Tx } from './nap.js';

export type StockPolicy = 'block' | 'allow_negative';

/** Khoá số dư các mặt hàng (tạo dòng 0 nếu chưa có), kiểm đủ tồn theo chính sách, trừ số dư. */
export async function takeStock(tx: Tx, tenantId: string, kho: string, needs: ReadonlyMap<string, string>, policy: StockPolicy): Promise<void> {
  const ids = [...needs.keys()].sort();
  await sql`INSERT INTO kiot_stock_balance (tenant_id, item_id, kho, qty_base)
    SELECT ${tenantId}::bigint, x, ${kho}, 0 FROM unnest(${ids}::text[]) AS x ORDER BY x ON CONFLICT DO NOTHING`.execute(tx);
  const { rows } = await sql<{ item_id: string; enough: boolean; qty_base: string }>`
    SELECT b.item_id, b.qty_base::text, b.qty_base >= n.need AS enough
      FROM kiot_stock_balance b JOIN unnest(${ids}::text[], ${ids.map((i) => needs.get(i)!)}::numeric[]) AS n(item_id, need) ON n.item_id = b.item_id
     WHERE b.tenant_id = ${tenantId}::bigint AND b.kho = ${kho} ORDER BY b.item_id FOR UPDATE OF b`.execute(tx);
  const short = rows.filter((r) => !r.enough).map((r) => ({ item_id: r.item_id, available: r.qty_base, need: needs.get(r.item_id) }));
  if (policy === 'block' && short.length) throw Errors.conflict('Không đủ tồn kho để bán', { code: 'STOCK_INSUFFICIENT', kho, items: short });
  // [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 — lớp thứ hai: chính câu UPDATE kiểm đủ tồn (PostgreSQL xét lại WHERE sau khi chờ khoá dòng),
  //   nên kể cả khi khoá ở trên bị bỏ thì hai giao dịch cũng không cùng trừ món cuối thành âm.
  const { rows: done } = await sql<{ item_id: string }>`UPDATE kiot_stock_balance b SET qty_base = b.qty_base - n.need, updated_at = now()
      FROM unnest(${ids}::text[], ${ids.map((i) => needs.get(i)!)}::numeric[]) AS n(item_id, need)
     WHERE b.tenant_id = ${tenantId}::bigint AND b.kho = ${kho} AND b.item_id = n.item_id
       AND (${policy} = 'allow_negative' OR b.qty_base >= n.need) RETURNING b.item_id`.execute(tx);
  if (done.length !== ids.length) {
    const ok = new Set(done.map((r) => r.item_id));
    throw Errors.conflict('Không đủ tồn kho để bán', { code: 'STOCK_INSUFFICIENT', kho, items: ids.filter((i) => !ok.has(i)).map((i) => ({ item_id: i, need: needs.get(i) })) });
  }
}

export interface SaleHeader {
  tenantId: string; docRef: string; saleNo: string; quay: QuayBan; businessDate: string;
  partnerCode: string; partnerName: string; actor: string;
}

/** Ghi đầu đơn + dòng + thanh toán + chuyển động kho. Trả id đơn trong CSDL. */
export async function insertSale(tx: Tx, h: SaleHeader, q: Quote, pay: Settlement, payments: readonly PaymentInput[]): Promise<string> {
  const t = h.tenantId;
  const { rows } = await sql<{ id: string }>`
    INSERT INTO kiot_sale (tenant_id, doc_ref, sale_no, quay_id, business_date, partner_code, partner_name, payment_status,
                           before_tax, tax, total, paid_total, created_by)
    VALUES (${t}::bigint, ${h.docRef}, ${h.saleNo}, ${h.quay.id}::bigint, ${h.businessDate}::date, ${h.partnerCode}, ${h.partnerName}, ${pay.paymentStatus},
            ${q.totals.beforeTax}::numeric, ${q.totals.tax}::numeric, ${q.totals.total}::numeric, ${pay.paidTotal}::numeric, ${h.actor})
    RETURNING id::text`.execute(tx);
  const saleId = rows[0]!.id;
  for (const l of q.lines) {
    await sql`INSERT INTO kiot_sale_line (tenant_id, sale_id, line_key, item_id, sku, name, unit, unit_qty, unit_ratio, qty_base,
                unit_price_gross, discount_gross, tax_code, gross, net, tax, is_gift)
      VALUES (${t}::bigint, ${saleId}::bigint, ${l.lineKey}, ${l.itemId}, ${l.sku}, ${l.name}, ${l.unit}, ${l.unitQty}::numeric, ${l.unitRatio}::numeric,
              ${l.qtyBase}::numeric, ${l.unitPriceGross}::numeric, ${l.discountGross}::numeric, ${l.taxCode}, ${l.gross}::numeric, ${l.net}::numeric,
              ${l.tax}::numeric, ${l.isGift})`.execute(tx);
    await sql`INSERT INTO kiot_stock_move (tenant_id, item_id, kho, qty_base, reason, source_doc_ref, source_line_key, created_by)
      VALUES (${t}::bigint, ${l.itemId}, ${h.quay.kho}, -(${l.qtyBase}::numeric), 'sale', ${h.docRef}, ${l.lineKey}, ${h.actor})`.execute(tx);
  }
  for (const p of payments) {
    await sql`INSERT INTO kiot_sale_payment (tenant_id, sale_id, method_code, amount, tendered, reference)
      VALUES (${t}::bigint, ${saleId}::bigint, ${p.method}, ${p.amount}::numeric, ${p.tendered ?? null}::numeric, ${p.reference ?? ''})`.execute(tx);
  }
  return saleId;
}
