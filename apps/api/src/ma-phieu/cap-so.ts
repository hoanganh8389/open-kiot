// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 06:13 PM Johnny Chu - Chu Hoàng Anh] P5-MP — cấp mã phiếu trong đúng giao dịch lập phiếu: đơn hỏng thì số lùi theo, hai đơn cùng lúc xếp hàng ở dòng bộ đếm nên không trùng, không thủng.
import { sql } from 'kysely';
import type { ActionContext } from '@bizcity/platform/core/actions';
import { cashCode, returnCode, saleCode, type CashKind, type CodeStyle } from '@open-kiot/retail-kernel';
import type { Tx } from '../ban-hang/nap.js';

/** Mã kế tiếp theo kiểu của chi nhánh; null = chi nhánh dùng số thường của Kiot. */
async function nextOf(tx: Tx, tenantId: string, chiNhanh: string, kind: 'sale' | 'return'): Promise<string | null> {
  const bt = sql.ref(`${kind}_bt`), ht = sql.ref(`${kind}_htsoft`);
  const r = (await sql<{ style: CodeStyle; shop_code: string; n: number }>`
    UPDATE kiot_ma_phieu SET ${bt} = ${bt} + (style = 'bt')::int, ${ht} = ${ht} + (style = 'htsoft')::int
     WHERE tenant_id = ${tenantId}::bigint AND chi_nhanh = ${chiNhanh} AND style <> 'kiot'
    RETURNING style, shop_code, CASE style WHEN 'bt' THEN ${bt} ELSE ${ht} END AS n`.execute(tx)).rows[0];
  return r ? (kind === 'sale' ? saleCode : returnCode)(r.shop_code, r.style, r.n) : null;
}
type Ctx = Pick<ActionContext, 'data' | 'tenant' | 'documents'>;
export const nextSaleNo = async (ctx: Ctx, quay: { chiNhanh: string }, date: string): Promise<string> =>
  (await nextOf(ctx.data.tx as unknown as Tx, ctx.tenant.id, quay.chiNhanh, 'sale')) ?? ctx.documents.nextNumber('HD', { date });
export const nextReturnNo = async (ctx: Ctx, quay: { chiNhanh: string }, date: string): Promise<string> =>
  (await nextOf(ctx.data.tx as unknown as Tx, ctx.tenant.id, quay.chiNhanh, 'return')) ?? ctx.documents.nextNumber('TH', { date });

/** [2027-01-01 11:50 AM Johnny Chu - Chu Hoàng Anh] L2-MA-THU-CHI — cấp `count` mã phiếu thu hoặc phiếu chi liền nhau, cùng dòng bộ đếm với phiếu bán; chi nhánh đánh số theo năm ⇒ mảng rỗng. */
export async function nextCashNos(ctx: Pick<ActionContext, 'data' | 'tenant'>, quay: { chiNhanh: string }, kind: CashKind, count: number): Promise<string[]> {
  if (count < 1) return [];
  const tx = ctx.data.tx as unknown as Tx, seq = sql.ref(`${kind}_seq`);
  const r = (await sql<{ shop_code: string; n: string }>`UPDATE kiot_ma_phieu SET ${seq} = ${seq} + ${count}::int
     WHERE tenant_id = ${ctx.tenant.id}::bigint AND chi_nhanh = ${quay.chiNhanh} AND style <> 'kiot' RETURNING shop_code, ${seq}::text AS n`.execute(tx)).rows[0];
  return r ? Array.from({ length: count }, (_, i) => cashCode(r.shop_code, kind, Number(r.n) - count + 1 + i)) : [];
}
