// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 01:50 PM Johnny Chu - Chu Hoàng Anh] L2-Z — bill Z của đơn: kiểm lúc chốt, đọc lại từ dòng đơn, chuyển dòng 0đ sang bill Z sau khi bán (open-ketoan modules/pos/api/actions/order-move-to-z.ts).
import { sql, type RawBuilder } from 'kysely';
import { Errors } from '@bizcity/platform/core/errors';
import { assertReviewed } from '../ban-mat-mang/cho-duyet.js';
import { assertBillZ, billZCode, giftTaxMessage, giftTaxOffenders, SCALE, splitBillZ, toScaled, type Quote } from '@open-kiot/retail-kernel';
import { GIFT_TAX_BLOCK_KEY, switchOn } from './cai-dat.js';
import { ageOf, type GiftParents } from '../hoa-don/duoi-24.js';
import type { PromoResult } from './khuyen-mai.js';
import type { Tx } from './nap.js';

/** Dòng đã chuyển sang bill Z sau khi bán. Dùng trong câu lệnh đọc kiot_sale_line đặt tên l. */
const moved: RawBuilder<boolean> = sql`EXISTS (SELECT 1 FROM kiot_sale_chuyen_z z WHERE z.tenant_id = l.tenant_id AND z.sale_id = l.sale_id AND z.line_key = l.line_key)`;
export const Z_COLS = sql`(l.send_tax AND NOT ${moved}) AS send_tax, (l.bill_z OR ${moved}) AS bill_z`;
export const hasZ = sql`(EXISTS (SELECT 1 FROM kiot_sale_line l WHERE l.tenant_id = kiot_sale.tenant_id AND l.sale_id = kiot_sale.id AND l.bill_z)
  OR EXISTS (SELECT 1 FROM kiot_sale_chuyen_z z WHERE z.tenant_id = kiot_sale.tenant_id AND z.sale_id = kiot_sale.id))`;

// [2027-01-01 07:10 PM Johnny Chu - Chu Hoàng Anh] PT-NO — khoang hoá đơn hỏi qua đây, không đọc thẳng bảng
/** Trong các dòng này của đơn có dòng nào đã chuyển sang bill Z sau khi bán không. */
export const anyMovedToZ = async (tx: Tx, t: string, saleId: string, keys: readonly string[]): Promise<boolean> =>
  (await sql`SELECT 1 FROM kiot_sale_chuyen_z WHERE tenant_id = ${t}::bigint AND sale_id = ${saleId}::bigint AND line_key = ANY(${[...keys]}::text[]) LIMIT 1`.execute(tx)).rows.length > 0;

const NONE: ReadonlySet<string> = new Set();
/** Mã bill Z nếu đơn có dòng đi bill Z, không thì chuỗi rỗng. */
export const zCodeOf = (saleNo: string, lines: readonly { bill_z: boolean }[]) => (lines.some((l) => l.bill_z) ? billZCode(saleNo) : '');
export const zKeys = (q: Quote) => splitBillZ(q.lines);
export const giftTaxWarnings = (lines: readonly { line_key: string; sku: string; name: string; qty: string; is_gift: boolean; send_tax: boolean }[], young: ReadonlySet<string> = NONE) =>
  giftTaxOffenders(lines.map((l) => ({ sku: l.sku, name: l.name, unitQty: l.qty, isGift: l.is_gift, sendTax: l.send_tax || young.has(l.line_key) })));

// [2026-12-27 11:40 PM Johnny Chu - Chu Hoàng Anh] L2-Z24 — PORT open-pos@104b3075:functions/class-tgs-pos-order-handler.php:49-96,148-213
/**
 * Quà 0đ gắn với một mặt hàng dưới 24 tháng thì bỏ cờ gửi thuế ngay lúc chốt, nên sang bill Z như mã không gửi thuế.
 * Quà cả đơn, quà tay, quà đổi điểm ở lại bill chính (như POS). Đơn toàn 0đ thì không tách: bill chính sẽ không còn dòng có tiền.
 * `young` là các dòng vừa bỏ cờ: mã của chúng vẫn là mã gửi thuế, nên vẫn báo hoặc chặn "tặng mã gửi thuế" như POS.
 */
export async function splitYoungGifts(tx: Tx, tenantId: string, q: Quote, promo: Pick<PromoResult, 'uses' | 'loaded'> | null): Promise<{ quote: Quote; young: ReadonlySet<string> }> {
  const parents: GiftParents = new Map((promo?.uses ?? []).filter((u) => u.giftKey !== '').map((u) => [u.lineKey, promo!.loaded.mainItems(u.programId)] as const).filter(([, items]) => items.length > 0));
  if (parents.size === 0 || toScaled(q.totals.total, SCALE.money) === 0n) return { quote: q, young: NONE };
  const rows = q.lines.map((l) => ({ line_key: l.lineKey, item_id: l.itemId, sku: l.sku, is_gift: l.isGift })), age = await ageOf(tx, tenantId, rows, parents);
  const young = new Set(q.lines.filter((l, i) => l.sendTax && age.giftOf(rows[i]!)?.parentUnder24).map((l) => l.lineKey));
  return { quote: { ...q, lines: q.lines.map((l) => (young.has(l.lineKey) ? { ...l, sendTax: false } : l)) }, young };
}

/** Trước khi chốt: luật bill Z; quà dùng mã còn gửi thuế thì chặn khi cửa hàng bật chế độ chặn (mặc định chỉ cảnh báo). */
export async function checkBillZ(tx: Tx, tenantId: string, q: Quote, flagged: ReadonlySet<string>, young: ReadonlySet<string> = NONE): Promise<void> {
  assertBillZ(q.lines, flagged);
  const bad = giftTaxOffenders(q.lines.map((l) => ({ ...l, sendTax: l.sendTax || young.has(l.lineKey) })));
  if (bad.length && await switchOn(tx as never, tenantId, GIFT_TAX_BLOCK_KEY)) throw Errors.validation(giftTaxMessage(bad), { code: 'GIFT_TAX_SKU', items: bad });
}

// [2026-12-27 02:40 PM Johnny Chu - Chu Hoàng Anh] L2-ZSK — trả ngày bán khi dòng vừa được chuyển, để báo cho bên gửi Kế toán
/** Chuyển một dòng 0đ của đơn đã hoàn tất sang bill Z. Dòng đã ở bill Z thì không làm gì và trả null. */
export async function moveLineToZ(tx: Tx, tenantId: string, docRef: string, lineKey: string, by: { id: string; name: string }): Promise<{ businessDate: string } | null> {
  const s = (await sql<{ id: string; sale_no: string; sale_status: string; business_date: string }>`SELECT id::text, sale_no, sale_status, to_char(business_date, 'YYYY-MM-DD') AS business_date FROM kiot_sale WHERE tenant_id = ${tenantId}::bigint AND doc_ref = ${docRef} FOR UPDATE`.execute(tx)).rows[0];
  if (!s) throw Errors.notFound(`đơn bán ${docRef}`);
  await assertReviewed(tx, tenantId, s.id); // P-OFF
  if (s.sale_status === 'voided' || s.sale_status === 'awaiting_payment') {
    throw Errors.conflict(s.sale_status === 'voided' ? `Đơn ${s.sale_no} đã huỷ` : `Đơn ${s.sale_no} đang chờ tiền: xong rồi mới chuyển sang bill Z`, { code: 'SALE_NOT_COMPLETED', status: s.sale_status });
  }
  const l = (await sql<{ gross: string; bill_z: boolean }>`SELECT l.gross::text, ${Z_COLS} FROM kiot_sale_line l
    WHERE l.tenant_id = ${tenantId}::bigint AND l.sale_id = ${s.id}::bigint AND l.line_key = ${lineKey}`.execute(tx)).rows[0];
  if (!l) throw Errors.notFound(`dòng ${lineKey} của đơn ${s.sale_no}`);
  if (l.bill_z) return null;
  if (toScaled(l.gross, SCALE.money) !== 0n) throw Errors.conflict('Chỉ chuyển được dòng 0đ sang bill Z: dòng đã thu tiền phải lên hoá đơn', { code: 'BILLZ_ONLY_FREE', line_key: lineKey });
  await sql`INSERT INTO kiot_sale_chuyen_z (tenant_id, sale_id, line_key, created_by, created_by_name)
    VALUES (${tenantId}::bigint, ${s.id}::bigint, ${lineKey}, ${by.id}, ${by.name.slice(0, 200)})`.execute(tx);
  return { businessDate: s.business_date };
}
