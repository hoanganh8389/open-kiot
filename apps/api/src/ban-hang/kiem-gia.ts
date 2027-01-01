// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:21 PM Johnny Chu - Chu Hoàng Anh] P2-6 — validator máy chủ của màn thuế / giá (registerValidator của lõi, chạy trong giao dịch của action sinh):
//   item_id phải là mặt hàng có thật, chưa ngừng, cùng đơn vị (RLS); ĐVT của giá phải là ĐVT gốc hoặc ĐVT quy đổi còn dùng của mặt hàng đó.
import { sql } from 'kysely';
import { registerValidator } from '@bizcity/platform/entity/entity';
import { itemUnits } from '@open-kiot/module-ban-hang';
import type { Tx } from './nap.js';

let done = false;

/** Đăng ký một lần cho mỗi tiến trình (lõi báo lỗi khi khai trùng). */
export function registerPriceValidators(): void {
  if (done) return;
  registerValidator('kiot.hang-ban', {
    app: 'kiot', id: 'kiot.hang-ban.item', on: ['create', 'update', 'import'],
    async check(v, ctx) {
      if (typeof v.item_id !== 'string') return;
      if (!(await itemUnits(ctx.tx as Tx, ctx.tenantId, v.item_id))) return { field: 'item_id', message: 'Mặt hàng không có hoặc đã ngừng' };
      // [2026-12-27 11:30 PM Johnny Chu - Chu Hoàng Anh] L4-HCL — nhóm phải có thật; nhóm đã ngừng vẫn giữ được trên mặt hàng cũ
      if (typeof v.nhom_cl === 'string' && v.nhom_cl !== '' && !(await sql`SELECT 1 FROM kiot_nhom_chien_luoc WHERE tenant_id = ${ctx.tenantId}::bigint AND ma = ${v.nhom_cl}`.execute(ctx.tx as Tx)).rows[0]) return { field: 'nhom_cl', message: 'Chưa có nhóm này ở màn Nhóm hàng chiến lược' };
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
  // [2026-12-28 01:50 AM Johnny Chu - Chu Hoàng Anh] L3-MA-VACH-LO — mã đã là mã hàng hoặc mã vạch hàng thì quét ra hai mặt hàng: không nhận
  registerValidator('kiot.ma-vach-lo', {
    app: 'kiot', id: 'kiot.ma-vach-lo.item', on: ['create', 'update', 'import'],
    async check(v, ctx) {
      const tx = ctx.tx as Tx, t = ctx.tenantId;
      if (typeof v.item_id !== 'string' || !(await itemUnits(tx, t, v.item_id))) return { field: 'item_id', message: 'Mặt hàng không có hoặc đã ngừng' };
      if (!v.so_lo && !v.han) return { field: 'so_lo', message: 'Lô phải có số lô hoặc hạn dùng' };
      const { rows } = await sql<{ code: string }>`SELECT i.code FROM cc_items i WHERE i.tenant_id = ${t}::bigint AND (upper(i.code) = upper(${v.ma}) OR EXISTS (SELECT 1 FROM cc_item_codes c
        WHERE c.tenant_id = i.tenant_id AND c.item_id = i.id AND c.kind IN ('sku', 'barcode') AND c.valid_to IS NULL AND ${v.ma} = ANY(string_to_array(c.code, '/')))) LIMIT 1`.execute(tx);
      if (rows[0]) return { field: 'ma', message: `Mã này đang là mã của mặt hàng ${rows[0].code}` };
    },
  });
  done = true;
}
