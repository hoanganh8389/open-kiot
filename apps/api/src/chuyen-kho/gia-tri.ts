// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-28 07:30 PM Johnny Chu - Chu Hoàng Anh] L4-PHIEU-CHUYEN-CT — giá trị phiếu chuyển theo giá bán đang dùng ở kho gửi, và chứng từ sinh ra phiếu (open-pos class-tgs-pos-internal-transfer-service.php:274,288 code_source, total_amount). Phiếu Kiot không lưu giá nên tính lúc đọc.
import { sql } from 'kysely';
import { SCALE, toScaled, unitPriceOf, wholeDong } from '@open-kiot/retail-kernel';
import { loadItemHeads, type Tx } from '../ban-hang/nap.js';
import type { Phieu } from './nap.js';

type Head = Awaited<ReturnType<typeof loadItemHeads>> extends Map<string, infer H> ? H : never;
/** Giá và tiền một dòng, tới đồng; missing = hàng hoặc đơn vị chưa có giá, khi đó tính là 0. */
export function tienDong(h: Head | undefined, unit: string, qtyBase: string) {
  const g = h ? unitPriceOf(h, unit) : null, price = wholeDong(g);
  return { price, missing: g === null, tien: (toScaled(qtyBase, SCALE.qty) * BigInt(price) + 5_000n) / 10_000n };
}
/** Tổng của phiếu; null khi có dòng chưa có giá, để không báo một tổng thiếu. */
export async function giaTri(tx: Tx, t: string, p: Phieu): Promise<string | null> {
  const heads = await loadItemHeads(tx, t, p.lines.map((l) => l.item_id), p.from_kho), ds = p.lines.map((l) => tienDong(heads.get(l.item_id), l.unit, l.qty_base));
  return ds.some((d) => d.missing) ? null : String(ds.reduce((a, d) => a + d.tien, 0n));
}
export async function chungTuGoc(tx: Tx, t: string, p: Phieu): Promise<{ kind: 'request' | 'return' | 'direct'; no: string }> {
  const { rows } = await sql<{ kind: 'request' | 'return'; no: string }>`SELECT 'request' AS kind, request_no AS no FROM kiot_de_nghi_chuyen WHERE tenant_id = ${t}::bigint AND transfer_ref = ${p.transfer_ref}
    UNION ALL SELECT 'return', transfer_no FROM kiot_chuyen_kho WHERE tenant_id = ${t}::bigint AND transfer_ref = ${p.return_of}`.execute(tx);
  return rows[0] ?? { kind: 'direct', no: '' };
}
