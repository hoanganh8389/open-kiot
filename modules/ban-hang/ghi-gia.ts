// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer module
// [2027-01-01 05:02 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — GIA-1 (ADR-0013 mục 4): đường ghi giá phải nói rõ số gõ vào là trước thuế hay đã gồm thuế; lưu cả hai.
//   Số bán không đổi: đơn vẫn lấy cột gia (gồm thuế). Đường ghi cũ /api/v1/kiot/gia còn tới GIA-5.
import { z } from 'zod';
import { sql, type Transaction } from 'kysely';
import { grossPriceOf, netPriceOf, rateOfTaxCode, taxRateOn, vnDate } from '@open-kiot/retail-kernel';
import { defineAction } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Tx = Transaction<any>;

// [2027-01-01 06:39 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — dời từ apps/api/src/ban-hang/kiem-gia.ts về khoang hàng và giá; validator của màn giá và đường ghi giá dùng chung
/** ĐVT bán được của một mặt hàng (ĐVT gốc đứng đầu); mặt hàng không có hoặc đã ngừng ⇒ null. */
export async function itemUnits(tx: Tx, tenantId: string, itemId: string): Promise<string[] | null> {
  const { rows } = await sql<{ uom: string }>`SELECT uom FROM cc_items
    WHERE tenant_id = ${tenantId}::bigint AND id = ${itemId} AND status <> 'retired'`.execute(tx);
  if (!rows[0]) return null;
  const { rows: u } = await sql<{ unit: string }>`SELECT unit FROM cc_item_units
    WHERE tenant_id = ${tenantId}::bigint AND item_id = ${itemId} AND retired_at IS NULL`.execute(tx);
  return [rows[0].uom, ...u.map((x) => x.unit)];
}

const KIND = z.enum(['truoc_thue', 'gom_thue']);

export const priceSetAction = defineAction({
  id: 'kiot.price.set', title: 'Đặt giá bán, nói rõ trước thuế hay đã gồm thuế', permission: 'kiot:danh-muc-sua', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: z.object({
    item_id: z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/, 'item_id là ULID của danh mục'),
    unit: z.string().regex(/^\S{1,20}$/, 'ĐVT không có khoảng trắng, tối đa 20 ký tự'),
    kho: z.string().regex(/^$|^[A-Z0-9_.-]{1,20}$/, 'Mã kho hoặc để trống').default('').describe('Trống = giá công ty'),
    loai_gia: KIND.describe('truoc_thue: gia chưa có thuế, tối đa 6 số lẻ. gom_thue: gia khách trả, tối đa 4 số lẻ. Không có mặc định'),
    gia: z.string().regex(/^\d{1,12}(\.\d{1,6})?$/, 'Giá ≥ 0, tối đa 12 chữ số và 6 số lẻ'),
  }),
  output: z.object({ id: z.string(), item_id: z.string(), unit: z.string(), kho: z.string(), loai_gia: KIND, gia_truoc_thue: z.string(), gia_gom_thue: z.string(), tax_code: z.string(),
    muc_thue: z.string().describe('Mức đường bán đang dùng, đã dùng để quy đổi; KCT = không chịu thuế'), muc_thue_hom_nay: z.string().describe('Mức theo quy định ở ngày ghi giá; khác muc_thue thì loại thuế của mặt hàng đã hết hạn mức cũ') }),
  expose: { http: { method: 'POST', path: '/api/v1/kiot/bang-gia' }, mcp: false, ai: 'deny' },
  branchOf: async () => null, evidence: { objectType: 'kiot.gia', objectId: (_i, o) => o.id },
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id;
    if (i.loai_gia === 'gom_thue' && !/^\d+(\.\d{1,4})?$/.test(i.gia)) throw Errors.validation('Giá đã gồm thuế tối đa 4 số lẻ', { code: 'PRICE_INVALID', field: 'gia' });
    const units = await itemUnits(tx, t, i.item_id);
    if (!units) throw Errors.validation('Mặt hàng không có hoặc đã ngừng', { code: 'ITEM_UNKNOWN', field: 'item_id' });
    if (!units.includes(i.unit)) throw Errors.validation(`ĐVT "${i.unit}" không thuộc mặt hàng (có: ${units.join(', ')})`, { code: 'UNIT_INVALID', field: 'unit' });
    // khoá dòng thuế: loại thuế không đổi giữa lúc quy đổi và lúc ghi
    const tax = (await sql<{ tax_code: string }>`SELECT tax_code FROM kiot_hang_ban WHERE tenant_id = ${t}::bigint AND item_id = ${i.item_id} FOR SHARE`.execute(tx)).rows[0]?.tax_code;
    if (!tax) throw Errors.validation('Mặt hàng chưa khai loại thuế nên không quy đổi được giá; khai thuế trước', { code: 'TAX_CODE_MISSING', field: 'item_id' });
    // Quy đổi theo đúng mức mà đường bán đang tách thuế, để hai số trên đơn khớp với hai số ở bảng giá. GIA-3 đổi cả hai nơi sang taxRateOn cùng lúc.
    const rate = rateOfTaxCode(tax), net = i.loai_gia === 'truoc_thue' ? i.gia : netPriceOf(i.gia, rate), gross = i.loai_gia === 'truoc_thue' ? grossPriceOf(i.gia, rate) : i.gia;
    const row = (await sql<{ id: string; net: string; gross: string }>`INSERT INTO kiot_gia (tenant_id, item_id, unit, kho, gia, gia_truoc_thue, loai_gia, muc_thue, created_by, updated_by)
      VALUES (${t}::bigint, ${i.item_id}, ${i.unit}, ${i.kho}, ${gross}::numeric, ${net}::numeric, ${i.loai_gia}, ${rate === 'KCT' ? '0' : rate}::numeric, ${ctx.actor.id}, ${ctx.actor.id})
      ON CONFLICT (tenant_id, item_id, unit, kho) DO UPDATE SET gia = excluded.gia, gia_truoc_thue = excluded.gia_truoc_thue, loai_gia = excluded.loai_gia, muc_thue = excluded.muc_thue, updated_by = excluded.updated_by, updated_at = now()
      RETURNING id::text, trim_scale(gia_truoc_thue)::text AS net, trim_scale(gia)::text AS gross`.execute(tx)).rows[0]!;
    return { id: row.id, item_id: i.item_id, unit: i.unit, kho: i.kho, loai_gia: i.loai_gia, gia_truoc_thue: row.net, gia_gom_thue: row.gross, tax_code: tax, muc_thue: rate, muc_thue_hom_nay: taxRateOn(tax, vnDate(Math.floor(Date.now() / 1000))) };
  },
});
