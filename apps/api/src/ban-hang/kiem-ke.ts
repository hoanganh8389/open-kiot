// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:13 PM Johnny Chu - Chu Hoàng Anh] P3-1c — ghi một lần đếm tồn (ADR-0009 §1): khoá số dư theo thứ tự item_id, chênh = số đếm − số dư,
//   ghi chuyển động có dấu (lần đầu ở kho ⇒ `opening`, sau đó ⇒ `adjust`) rồi đặt số dư = số đếm. Số dư luôn = tổng chuyển động.
import { sql } from 'kysely';
import { Errors } from '@bizcity/platform/core/errors';
import { SCALE, fromScaled, toScaled } from '@open-kiot/retail-kernel';
import type { Tx } from './nap.js';

export interface CountLine { itemId: string; counted: string }
export interface CountResult { itemId: string; before: string; counted: string; delta: string; reason: 'opening' | 'adjust' | 'none' }

export async function recordCount(tx: Tx, tenantId: string, kho: string, docRef: string, actor: string, lines: readonly CountLine[]): Promise<CountResult[]> {
  const ids = lines.map((l) => l.itemId);
  if (new Set(ids).size !== ids.length) throw Errors.validation('Một mặt hàng chỉ đếm một lần trong phiếu', { code: 'ITEM_DUPLICATE' });
  const sorted = [...ids].sort();
  const { rows: known } = await sql<{ id: string }>`SELECT id FROM cc_items
    WHERE tenant_id = ${tenantId}::bigint AND id = ANY(${sorted}::text[]) AND status <> 'retired'`.execute(tx);
  const missing = sorted.filter((i) => !known.some((k) => k.id === i));
  if (missing.length) throw Errors.validation('Mặt hàng không có hoặc đã ngừng', { code: 'ITEM_UNKNOWN', items: missing });

  await sql`INSERT INTO kiot_stock_balance (tenant_id, item_id, kho, qty_base)
    SELECT ${tenantId}::bigint, x, ${kho}, 0 FROM unnest(${sorted}::text[]) AS x ORDER BY x ON CONFLICT DO NOTHING`.execute(tx);
  const { rows: bal } = await sql<{ item_id: string; qty_base: string; has_moves: boolean }>`
    SELECT b.item_id, b.qty_base::text,
           EXISTS (SELECT 1 FROM kiot_stock_move m WHERE m.tenant_id = b.tenant_id AND m.item_id = b.item_id AND m.kho = b.kho) AS has_moves
      FROM kiot_stock_balance b
     WHERE b.tenant_id = ${tenantId}::bigint AND b.kho = ${kho} AND b.item_id = ANY(${sorted}::text[]) ORDER BY b.item_id FOR UPDATE OF b`.execute(tx);

  const out: CountResult[] = [];
  for (const l of lines) {
    const b = bal.find((r) => r.item_id === l.itemId)!;
    const delta = toScaled(l.counted, SCALE.qty) - toScaled(b.qty_base, SCALE.qty);
    const reason = delta === 0n ? 'none' : b.has_moves ? 'adjust' : 'opening';
    out.push({ itemId: l.itemId, before: fromScaled(toScaled(b.qty_base, SCALE.qty), SCALE.qty), counted: l.counted, delta: fromScaled(delta, SCALE.qty), reason });
    if (delta === 0n) continue;
    await sql`INSERT INTO kiot_stock_move (tenant_id, item_id, kho, qty_base, reason, source_doc_ref, source_line_key, created_by)
      VALUES (${tenantId}::bigint, ${l.itemId}, ${kho}, ${fromScaled(delta, SCALE.qty)}::numeric, ${reason}, ${docRef}, ${l.itemId}, ${actor})`.execute(tx);
    await sql`UPDATE kiot_stock_balance SET qty_base = ${l.counted}::numeric, updated_at = now()
      WHERE tenant_id = ${tenantId}::bigint AND item_id = ${l.itemId} AND kho = ${kho}`.execute(tx);
  }
  return out;
}
