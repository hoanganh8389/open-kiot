// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:21 PM Johnny Chu - Chu Hoàng Anh] P2-6 — validator máy chủ của màn thuế / giá (registerValidator của lõi, chạy trong giao dịch của action sinh):
//   item_id phải là mặt hàng có thật, chưa ngừng, cùng đơn vị (RLS); ĐVT của giá phải là ĐVT gốc hoặc ĐVT quy đổi còn dùng của mặt hàng đó.
import { sql } from 'kysely';
import { registerValidator } from '@bizcity/platform/entity/entity';
import type { Tx } from './nap.js';

async function itemUnits(tx: Tx, tenantId: string, itemId: string): Promise<string[] | null> {
  const { rows } = await sql<{ uom: string }>`SELECT uom FROM cc_items
    WHERE tenant_id = ${tenantId}::bigint AND id = ${itemId} AND status <> 'retired'`.execute(tx);
  if (!rows[0]) return null;
  const { rows: u } = await sql<{ unit: string }>`SELECT unit FROM cc_item_units
    WHERE tenant_id = ${tenantId}::bigint AND item_id = ${itemId} AND retired_at IS NULL`.execute(tx);
  return [rows[0].uom, ...u.map((x) => x.unit)];
}

let done = false;

/** Đăng ký một lần cho mỗi tiến trình (lõi báo lỗi khi khai trùng). */
export function registerPriceValidators(): void {
  if (done) return;
  registerValidator('kiot.hang-ban', {
    app: 'kiot', id: 'kiot.hang-ban.item', on: ['create', 'update', 'import'],
    async check(v, ctx) {
      if (typeof v.item_id !== 'string') return;
      if (!(await itemUnits(ctx.tx as Tx, ctx.tenantId, v.item_id))) return { field: 'item_id', message: 'Mặt hàng không có hoặc đã ngừng' };
    },
  });
  registerValidator('kiot.gia', {
    app: 'kiot', id: 'kiot.gia.item-unit', on: ['create', 'update', 'import'],
    async check(v, ctx) {
      // lõi hiện gửi đủ giá trị đã gộp khi sửa; nếu có lúc chỉ gửi trường đổi thì từ chối thay vì bỏ kiểm
      if (typeof v.unit === 'string' && typeof v.item_id !== 'string') return { field: 'item_id', message: 'Đổi ĐVT phải gửi kèm item_id để kiểm' };
      if (typeof v.item_id !== 'string') return;
      const units = await itemUnits(ctx.tx as Tx, ctx.tenantId, v.item_id);
      if (!units) return { field: 'item_id', message: 'Mặt hàng không có hoặc đã ngừng' };
      if (typeof v.unit === 'string' && !units.includes(v.unit)) return { field: 'unit', message: `ĐVT "${v.unit}" không thuộc mặt hàng (có: ${units.join(', ')})` };
    },
  });
  done = true;
}
