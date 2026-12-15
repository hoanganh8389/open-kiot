// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 02:13 PM Johnny Chu - Chu Hoàng Anh] P3-1c — `kiot.stock.count`: nhập số đếm thực tế ở một kho (tồn đầu kỳ hoặc kiểm kê).
//   Người nhập đưa SỐ ĐẾM, không đưa chênh lệch: máy chủ tính chênh dưới khoá ⇒ gửi lại / hai người cùng nhập không cộng dồn sai.
//   Thiếu bước này thì chính sách chặn bán âm (P3-1) chặn mọi lần bán ở bản cài mới.
import { z } from 'zod';
import { ulidFrom } from '@bizcity/contracts';
import { defineAction } from '@bizcity/platform/core/actions';
import { recordCount } from '../ban-hang/kiem-ke.js';
import type { Tx } from '../ban-hang/nap.js';

const QTY = z.string().regex(/^\d{1,14}(\.\d{1,4})?$/, 'Số lượng ≥ 0, tối đa 4 số lẻ, theo ĐVT nhỏ nhất');

export const stockCountAction = defineAction({
  id: 'kiot.stock.count',
  title: 'Nhập tồn đầu kỳ / kiểm kê kho',
  permission: 'kiot:ton-kho-sua',
  effect: 'write',
  idempotency: 'required',
  sideEffects: ['documents'],
  input: z.object({
    kho: z.string().regex(/^[A-Z0-9_.-]{1,20}$/),
    lines: z.array(z.object({ item_id: z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/), counted: QTY })).min(1).max(500),
    note: z.string().max(500).optional(),
  }),
  output: z.object({
    count_id: z.string(),
    kho: z.string(),
    lines: z.array(z.object({ item_id: z.string(), before: z.string(), counted: z.string(), delta: z.string(), reason: z.enum(['opening', 'adjust', 'none']) })),
  }),
  expose: { http: { method: 'POST', path: '/api/v1/kiot/ton-kho/kiem-ke', status: 201 }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'kiot.kiem-ke', objectId: (_i, o) => o.count_id },
  async handler(ctx, input) {
    const countId = `kiot.kiem-ke:${ulidFrom(Date.now(), crypto.getRandomValues(new Uint8Array(10)))}`;
    const res = await recordCount(ctx.data.tx as unknown as Tx, ctx.tenant.id, input.kho, countId, ctx.actor.id,
      input.lines.map((l) => ({ itemId: l.item_id, counted: l.counted })));
    const changed = res.filter((r) => r.reason !== 'none');
    if (changed.length) {
      await ctx.events.emit('kiot.stock.counted', { count_id: countId, kho: input.kho, changed: changed.length }, { subject: countId, dedupeKey: countId });
    }
    return {
      count_id: countId,
      kho: input.kho,
      lines: res.map((r) => ({ item_id: r.itemId, before: r.before, counted: r.counted, delta: r.delta, reason: r.reason })),
    };
  },
});
