// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 07:10 PM Johnny Chu - Chu Hoàng Anh] PT-NO — số phiếu thu, phiếu chi lớn nhất trong sổ bán hàng; nối vào khoang cửa hàng qua cổng.
import { sql } from 'kysely';
import { cashSeqOf, type CashKind } from '@open-kiot/retail-kernel';
import type { Tx } from './nap.js';

/** Số chạy lớn nhất của mã thu hoặc mã chi đã có trong sổ. Chữ xếp theo A…Y nên dài nhất, rồi chữ lớn nhất, rồi số lớn nhất. */
export async function highestCash(tx: Tx, t: string, shop: string, kind: CashKind): Promise<number> {
  const all = kind === 'receipt' ? sql`SELECT receipt_no AS no FROM kiot_sale_payment WHERE tenant_id = ${t}::bigint UNION ALL SELECT receipt_no FROM kiot_debt_receipt WHERE tenant_id = ${t}::bigint` : sql`SELECT payment_no AS no FROM kiot_return WHERE tenant_id = ${t}::bigint`;
  const r = (await sql<{ no: string }>`SELECT no FROM (${all}) x WHERE no ~ ${`^${shop}${kind === 'receipt' ? 'T' : 'C'}[0-9]+[A-Z][0-9]+$`}
    ORDER BY length(no) DESC, regexp_replace(substr(no, ${shop.length + 2}::int), '[0-9]', '', 'g') COLLATE "C" DESC, regexp_replace(substr(no, ${shop.length + 2}::int), '[A-Z]', '', 'g') COLLATE "C" DESC LIMIT 1`.execute(tx)).rows[0];
  return r ? cashSeqOf(r.no, shop, kind) : 0;
}
