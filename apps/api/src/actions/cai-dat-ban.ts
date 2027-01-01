// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 11:19 AM Johnny Chu - Chu Hoàng Anh] L2-NO — hai công tắc bán hàng của cửa hàng: bán ghi nợ (NT-BH-108) và giảm tay / quà tay cho mọi nhân viên (NT-BH-106), mặc định tắt.
//   Thu ngân đọc được (màn bán cần biết có hiện nút ghi nợ); chỉ quyền kiot:cau-hinh-sua đổi được, kèm lý do.
import { z } from 'zod';
import { defineAction, type ActionContext } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { setSetting } from '@bizcity/platform/core/settings';
import { mayManual } from '../cua-hang/nguoi-giam-tay.js';
import { ASK_METHODS, CUSTOMER_EDIT_KEY, GIFT_TAX_BLOCK_KEY, MANUAL_PROMO_ALL_KEY, METHOD_ASK_KEY, ONLINE_ORDERS_KEY, REQUIRE_SHIFT_KEY, SELL_ON_CREDIT_KEY, SHIP_COLLECT_KEY, methodAsks, switchOn, TOUCH_ON_PC_KEY, TOUCH_SALE_KEY } from '../ban-hang/cai-dat.js';

type Db = Parameters<typeof switchOn>[0];
const PATH = '/api/v1/kiot/cai-dat/ban-hang';
// [2026-12-28 07:24 PM Johnny Chu - Chu Hoàng Anh] L1-HOI-HINH-THUC — câu hỏi lại theo hình thức thu; không khai câu nào thì câu trả lời không có trường này
const cau = z.string().trim().max(300).optional(), asks = z.object({ CK: cau, QR: cau, POS: cau });
const out = z.object({ sell_on_credit: z.boolean(), manual_promo_all: z.boolean(), gift_tax_block: z.boolean(), customer_edit: z.boolean(), /** Thu hộ tiền ship cùng đơn (L2-SHIP). */ ship_collect: z.boolean(), /** Dùng đơn online (L2-ONLINE-TAB). */ online_orders: z.boolean(),
  /** Bắt buộc mở ca trước khi bán: chỉ đọc ở đây cho màn bán, đổi bằng kiot.ca.rule.set. */
  require_shift: z.boolean(),
  /** Màn chạm trên màn hẹp, và trên máy tính (L1-CACH-BAY). */ touch_sale: z.boolean(), touch_on_pc: z.boolean(),
  /** Người đang hỏi được giảm tay, tặng quà ngoài chương trình (L2-GIAM-TAY). */ manual_promo_me: z.boolean(), method_ask: asks.optional() });
const read = async (ctx: ActionContext, db = ctx.data.tx as unknown as Db, tenantId = ctx.tenant.id) => ({ manual_promo_me: await mayManual(ctx), sell_on_credit: await switchOn(db, tenantId, SELL_ON_CREDIT_KEY), manual_promo_all: await switchOn(db, tenantId, MANUAL_PROMO_ALL_KEY), gift_tax_block: await switchOn(db, tenantId, GIFT_TAX_BLOCK_KEY), customer_edit: await switchOn(db, tenantId, CUSTOMER_EDIT_KEY), ship_collect: await switchOn(db, tenantId, SHIP_COLLECT_KEY),
  online_orders: await switchOn(db, tenantId, ONLINE_ORDERS_KEY), require_shift: await switchOn(db, tenantId, REQUIRE_SHIFT_KEY), method_ask: await methodAsks(db, tenantId),
  touch_sale: await switchOn(db, tenantId, TOUCH_SALE_KEY), touch_on_pc: await switchOn(db, tenantId, TOUCH_ON_PC_KEY) });

export const saleRuleGetAction = defineAction({
  id: 'kiot.sale-rule.get', title: 'Xem công tắc bán ghi nợ, giảm tay, quà gửi thuế, sửa khách',
  permission: 'kiot:ban-hang-xem', effect: 'read', idempotency: 'natural', input: z.object({}), output: out,
  expose: { http: { method: 'GET', path: PATH }, mcp: false, ai: 'read' },
  handler: (ctx) => read(ctx),
});

export const saleRuleSetAction = defineAction({
  id: 'kiot.sale-rule.set', title: 'Đổi công tắc bán ghi nợ, giảm tay, quà gửi thuế, sửa khách',
  permission: 'kiot:cau-hinh-sua', effect: 'write', idempotency: 'required', sideEffects: ['settings'],
  input: z.object({ sell_on_credit: z.boolean().optional(), manual_promo_all: z.boolean().optional(), gift_tax_block: z.boolean().optional(), customer_edit: z.boolean().optional(), ship_collect: z.boolean().optional(), online_orders: z.boolean().optional(), method_ask: asks.optional(),
    touch_sale: z.boolean().optional(), touch_on_pc: z.boolean().optional(), reason: z.string().trim().min(3).max(500) }), output: out,
  expose: { http: { method: 'PUT', path: PATH }, mcp: false, ai: 'deny' },
  async handler(ctx, input) {
    const db = ctx.data.tx as unknown as Db;
    const changes = [[SELL_ON_CREDIT_KEY, input.sell_on_credit], [MANUAL_PROMO_ALL_KEY, input.manual_promo_all], [GIFT_TAX_BLOCK_KEY, input.gift_tax_block], [CUSTOMER_EDIT_KEY, input.customer_edit], [SHIP_COLLECT_KEY, input.ship_collect], [ONLINE_ORDERS_KEY, input.online_orders],
      [TOUCH_SALE_KEY, input.touch_sale], [TOUCH_ON_PC_KEY, input.touch_on_pc]] as const;
    const cauHoi = ASK_METHODS.flatMap((m) => (input.method_ask?.[m] === undefined ? [] : [[METHOD_ASK_KEY(m), input.method_ask[m]] as const])), who = { tenantId: ctx.tenant.id, actor: ctx.actor.id, can: (p: string) => ctx.can(p as `${string}:${string}`) };
    if (cauHoi.length === 0 && changes.every(([, v]) => v === undefined)) throw Errors.validation('Chưa chọn công tắc nào để đổi', { code: 'NOTHING_TO_CHANGE' });
    for (const [key, v] of changes) if (v !== undefined) await setSetting(db, who, key, { value: v ? 'on' : 'off', reason: input.reason });
    for (const [key, value] of cauHoi) await setSetting(db, who, key, { value, reason: input.reason });
    return read(ctx);
  },
});
