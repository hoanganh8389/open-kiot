// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — ghi một đơn bán trong giao dịch của action (ADR-0001): giữ số dư kho → đầu đơn → dòng → thanh toán
//   → chuyển động kho. Số dư khoá bằng SELECT … FOR UPDATE theo thứ tự item_id (ADR-0009 §2, G09: hai thu ngân bán món cuối ⇒ một người được).
import { sql } from 'kysely';
import { Errors } from '@bizcity/platform/core/errors';
import { splitBillZ, type Buyer, type LotQty, type PaymentInput, type Quote, type Settlement } from '@open-kiot/retail-kernel';
import type { QuayBan, Tx } from './nap.js';
import { khoCua, khoSo } from '../kho-qua/kho.js'; // L4-KHO-QUA
import { phanLo } from '../ton-kho/lo.js'; // [2026-12-27 03:07 PM Johnny Chu - Chu Hoàng Anh] L4-LO — ADR-0012: phân lô ngay sau khi ghi chuyển động kho

export type StockPolicy = 'block' | 'allow_negative';

/** Khoá số dư nhiều mặt hàng theo thứ tự item_id, tạo dòng 0 nếu chưa có. */
export async function lockStock(tx: Tx, tenantId: string, kho: string, itemIds: readonly string[]): Promise<void> {
  const ids = [...new Set(itemIds)].sort();
  await sql`INSERT INTO kiot_stock_balance (tenant_id, item_id, kho, qty_base)
    SELECT ${tenantId}::bigint, x, ${kho}, 0 FROM unnest(${ids}::text[]) AS x ORDER BY x ON CONFLICT DO NOTHING`.execute(tx);
  await sql`SELECT 1 FROM kiot_stock_balance WHERE tenant_id = ${tenantId}::bigint AND kho = ${kho} AND item_id = ANY(${ids}::text[]) ORDER BY item_id FOR UPDATE`.execute(tx);
}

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

/** Trả hàng của một đơn huỷ về đúng kho đã xuất: mỗi dòng xuất một chuyển động ngược, khoá số dư cùng thứ tự với bán. */
export async function putBackSale(tx: Tx, tenantId: string, docRef: string, actor: string): Promise<void> {
  const { rows } = await sql<{ item_id: string; kho: string }>`INSERT INTO kiot_stock_move (tenant_id, item_id, kho, qty_base, reason, source_doc_ref, source_line_key, created_by)
    SELECT tenant_id, item_id, kho, -qty_base, 'sale_void', source_doc_ref, source_line_key, ${actor} FROM kiot_stock_move
     WHERE tenant_id = ${tenantId}::bigint AND source_doc_ref = ${docRef} AND reason = 'sale' ORDER BY kiot_stock_move.id RETURNING item_id, kho`.execute(tx);
  for (const kho of [...new Set(rows.map((r) => r.kho))].sort()) await lockStock(tx, tenantId, kho, rows.filter((r) => r.kho === kho).map((r) => r.item_id));
  await sql`UPDATE kiot_stock_balance b SET qty_base = b.qty_base + m.q, updated_at = now()
    FROM (SELECT item_id, kho, sum(qty_base) AS q FROM kiot_stock_move WHERE tenant_id = ${tenantId}::bigint AND source_doc_ref = ${docRef} AND reason = 'sale_void' GROUP BY 1, 2) m
   WHERE b.tenant_id = ${tenantId}::bigint AND b.item_id = m.item_id AND b.kho = m.kho`.execute(tx);
  await phanLo(tx, tenantId, { ref: docRef, reason: 'sale_void' });
}

export interface SaleHeader {
  tenantId: string; docRef: string; saleNo: string; quay: QuayBan; businessDate: string;
  buyer: Buyer; actor: string; actorName: string; note: string; source: { code: string; name: string };
  /** Mã phiếu thu, theo thứ tự các khoản đã thu; thiếu = chi nhánh không dùng dãy mã. */ receiptNos?: readonly string[];
  /** P-OFF: khoá ý định, dùng chung với đơn gửi bù. */ intentKey?: string; /** P-OFF: giờ lập lúc mất mạng; không có = lúc ghi. */ createdAt?: Date; /** Số trên phiếu khách cầm. */ printedNo?: string;
  /** line_key ⇒ lý do giảm tay / quà tay */
  reasons: ReadonlyMap<string, string>;
  /** line_key ⇒ khoá phần thưởng của quà đổi điểm */
  rewards: ReadonlyMap<string, string>;
  /** line_key ⇒ lô đã tính khuyến mại, kho xuất đúng lô đó */
  lots?: ReadonlyMap<string, readonly LotQty[]>;
}

// [2026-12-27 11:05 AM Johnny Chu - Chu Hoàng Anh] L2-DOC — mã khoản thu: suy từ ULID của đơn + thứ tự khoản thu, không đổi khi chứng từ lên phiên bản (migration 0209 điền dòng cũ cùng công thức)
export const collectionIds = (docRef: string, count: number): string[] => Array.from({ length: count }, (_, i) => `kiot:${docRef.split(':')[1]}:${i + 1}`);

// [2026-12-27 12:03 PM Johnny Chu - Chu Hoàng Anh] L2-HUY — phần QR chưa về: ghi ở đầu đơn, tiền về mới thành dòng thu (cùng mã khoản thu đã cấp lúc bán)
export interface QrWait { index: number; amount: string; expiresAt: Date }

/** Ghi đầu đơn + dòng + thanh toán + chuyển động kho. Trả id đơn trong CSDL. */
export async function insertSale(tx: Tx, h: SaleHeader, q: Quote, pay: Settlement & { offset: string }, payments: readonly PaymentInput[], returnId?: string, qr?: QrWait): Promise<string> {
  const t = h.tenantId, ids = collectionIds(h.docRef, payments.length);
  const { rows } = await sql<{ id: string }>`
    INSERT INTO kiot_sale (tenant_id, doc_ref, sale_no, quay_id, business_date, partner_code, partner_name, partner_phone, payment_status,
                           before_tax, tax, total, paid_total, debt_total, offset_total, exchange_return_id, created_by, created_by_name,
                           sale_status, qr_status, qr_total, qr_collection_id, qr_expires_at, note, source_code, source_name, intent_key, created_at, printed_no)
    VALUES (${t}::bigint, ${h.docRef}, ${h.saleNo}, ${h.quay.id}::bigint, ${h.businessDate}::date, ${h.buyer.code}, ${h.buyer.name}, ${h.buyer.phone}, ${pay.paymentStatus},
            ${q.totals.beforeTax}::numeric, ${q.totals.tax}::numeric, ${q.totals.total}::numeric, ${pay.paidTotal}::numeric, ${pay.debt}::numeric, ${pay.offset}::numeric, ${returnId ?? null}::bigint, ${h.actor}, ${h.actorName.slice(0, 200)},
            ${qr ? 'awaiting_payment' : 'confirmed'}, ${qr ? 'waiting' : ''}, ${qr?.amount ?? '0'}::numeric, ${qr ? ids[qr.index]! : null}, ${qr?.expiresAt ?? null}, ${h.note}, ${h.source.code}, ${h.source.name}, ${h.intentKey ?? null}, coalesce(${h.createdAt ?? null}::timestamptz, now()), nullif(${h.printedNo ?? null}::text, ${h.saleNo}))
    RETURNING id::text`.execute(tx);
  const saleId = rows[0]!.id;
  const z = splitBillZ(q.lines);
  for (const l of q.lines) {
    await sql`INSERT INTO kiot_sale_line (tenant_id, sale_id, line_key, item_id, sku, name, unit, unit_qty, unit_ratio, qty_base,
                unit_price_gross, discount_gross, tax_code, gross, net, tax, is_gift, manual_reason, send_tax, bill_z, reward_key, kho_so)
      VALUES (${t}::bigint, ${saleId}::bigint, ${l.lineKey}, ${l.itemId}, ${l.sku}, ${l.name}, ${l.unit}, ${l.unitQty}::numeric, ${l.unitRatio}::numeric,
              ${l.qtyBase}::numeric, ${l.unitPriceGross}::numeric, ${l.discountGross}::numeric, ${l.taxCode}, ${l.gross}::numeric, ${l.net}::numeric,
              ${l.tax}::numeric, ${l.isGift}, ${h.reasons.get(l.lineKey) ?? ''}, ${l.sendTax}, ${z.has(l.lineKey)}, ${h.rewards.get(l.lineKey) ?? ''}, ${khoSo(h.quay, l)})`.execute(tx);
    await sql`INSERT INTO kiot_stock_move (tenant_id, item_id, kho, qty_base, reason, source_doc_ref, source_line_key, created_by)
      VALUES (${t}::bigint, ${l.itemId}, ${khoCua(h.quay, l)}, -(${l.qtyBase}::numeric), 'sale', ${h.docRef}, ${l.lineKey}, ${h.actor})`.execute(tx);
  }
  await phanLo(tx, t, { ref: h.docRef, reason: 'sale', saleDate: h.businessDate, ...(h.lots ? { uuTien: h.lots } : {}) });
  const nos = [...(h.receiptNos ?? [])];
  for (const [i, p] of payments.entries()) {
    if (i === qr?.index) continue;
    await sql`INSERT INTO kiot_sale_payment (tenant_id, sale_id, method_code, amount, tendered, reference, collection_id, created_at, receipt_no)
      VALUES (${t}::bigint, ${saleId}::bigint, ${p.method}, ${p.amount}::numeric, ${p.tendered ?? null}::numeric, ${p.reference ?? ''}, ${ids[i]}, coalesce(${h.createdAt ?? null}::timestamptz, now()), ${nos.shift() ?? null})`.execute(tx);
  }
  return saleId;
}
