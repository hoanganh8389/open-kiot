// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 11:19 AM Johnny Chu - Chu Hoàng Anh] L2-NO — hai cửa của một lần bán kiểm ở máy chủ: ai được giảm tay / tặng quà (kèm lý do) và ai được nợ.
import type { ActionContext } from '@bizcity/platform/core/actions';
import { AppError, Errors } from '@bizcity/platform/core/errors';
import { DecimalError, resolveBuyer, SaleRuleError, toScaled, WALK_IN, type Buyer } from '@open-kiot/retail-kernel';
import { mayManual } from '../cua-hang/nguoi-giam-tay.js';
import { SELL_ON_CREDIT_KEY, switchOn } from './cai-dat.js';
import { buyerByCode } from './ho-so-khach.js';
import type { Tx } from './nap.js';

type ManualLine = { line_key: string; discount_gross?: string; is_gift?: boolean; manual_reason?: string };

/** Lỗi luật bán của kernel ⇒ lỗi chuẩn của lõi (400 có mã + dòng); lỗi khác giữ nguyên. */
export function saleRuleError(e: unknown): unknown {
  if (e instanceof SaleRuleError) return Errors.validation(e.message, { code: e.code, ...(e.lineKey === undefined ? {} : { line_key: e.lineKey }) });
  return e instanceof DecimalError ? Errors.validation(e.message, { code: 'NUMBER_INVALID' }) : e;
}

/** Dòng giảm tay / quà tay: Kiot chưa có chương trình khuyến mại nên mọi dòng quà đều là quà tay. */
const manualLines = (lines: readonly ManualLine[]) => lines.filter((l) => l.is_gift || /[1-9]/.test(l.discount_gross ?? '0'));

/** Được giảm tay / tặng quà: có quyền kiot:chiet-khau-sua, có tên trong danh sách cửa hàng chọn (L2-GIAM-TAY), hoặc cửa hàng bật cho mọi nhân viên (open-ketoan manual-promo.ts:18-21). */
export async function assertManualRight(ctx: ActionContext, lines: readonly ManualLine[]): Promise<void> {
  if (manualLines(lines).length && !(await mayManual(ctx))) throw new AppError('FORBIDDEN', 'Tài khoản này chưa được chọn để giảm tay, tặng quà ngoài chương trình', 403, { code: 'MANUAL_DENIED' });
}

/** Mỗi dòng giảm tay / quà tay phải có lý do 1–200 ký tự (open-ketoan domain/manual-promo.ts:62-73, C5). */
export function assertManualReasons(lines: readonly ManualLine[]): void {
  const missing = manualLines(lines).filter((l) => !l.manual_reason?.trim()).map((l) => l.line_key);
  if (missing.length) throw Errors.validation(`Thiếu lý do (gõ 1–200 ký tự) cho dòng giảm tay / quà tay: ${missing.join(', ')}`, { code: 'MANUAL_REASON_REQUIRED', line_keys: missing });
}

/** Khách của đơn. Có nợ ⇒ cửa hàng phải bật bán ghi nợ và khách đủ tên + SĐT; không cần quyền riêng (POS: pos:sell). */
export async function buyerOf(ctx: ActionContext, input: { partner_code?: string; partner_name?: string; partner_phone?: string; debt?: string }, original?: Buyer): Promise<Buyer> {
  const tx = ctx.data.tx as unknown as Tx, debt = input.debt ?? '0';
  try {
    if (toScaled(debt, 2) > 0n && !(await switchOn(tx as never, ctx.tenant.id, SELL_ON_CREDIT_KEY))) {
      throw new SaleRuleError('DEBT_OFF', 'Cửa hàng chưa bật bán ghi nợ tại máy bán — khách phải trả đủ');
    }
    let known: Buyer | null = original ?? null; // đổi hàng: khách của đơn gốc, kể cả khách lẻ có SĐT chưa vào danh mục
    if (input.partner_code !== undefined && input.partner_code !== WALK_IN) {
      const c = await buyerByCode(tx, ctx.tenant.id, input.partner_code);
      known = c ? { code: c.code, name: c.name, phone: c.phone } : known;
    }
    return resolveBuyer({ code: input.partner_code, name: input.partner_name, phone: input.partner_phone, debt }, known);
  } catch (e) { throw saleRuleError(e); }
}
