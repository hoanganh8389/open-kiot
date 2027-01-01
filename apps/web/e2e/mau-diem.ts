// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 08:12 PM Johnny Chu - Chu Hoàng Anh] L1-SOAT-CHEO-3 — chương trình điểm dùng chung cho các ca E2E, tách từ doi-diem.e2e.ts.
import type { APIRequestContext } from '@playwright/test';
import { query } from './csdl';
import { HANG, client, itemId } from './mau';

const TAT = { earn: false, redeem: false, tier_multiplier: false, label: 'điểm' };
/** Bật chương trình điểm dùng chung; `tat` tắt lại. Chính sách đã lưu thì phải gửi lại đủ, nên mọi ca dùng một bộ này. */
export async function chuongTrinh(request: APIRequestContext, them: object = {}) {
  const post = await client(request), gau = await itemId(HANG.mu.sku);
  const luu = async (settings: object, on = true) => {
    const v = Number((await query('SELECT coalesce(max(version), 0)::int AS v FROM kiot_point_program'))[0]!.v);
    await post('/api/v1/kiot/diem/chuong-trinh', { base_version: v, settings, tiers: [{ key: 'moi', name: 'Mới', min_points: 0 }, { key: 'vang', name: 'Vàng', min_points: 400, multiplier: '2' }],
      policies: [{ code: 'TIEN', title: 'Tích', kind: 'amount', active: on, keep_days: 20 },
        { code: 'DOI', title: 'Đổi quà', kind: 'gift', active: on, rewards: [{ code: 'MU', name: 'Mũ len tặng', points: 150, item_id: gau, qty: 2 }, { code: 'MU2', name: 'Mũ len lẻ', points: 100, item_id: gau, qty: 1 }] },
        { code: 'PV', title: 'Đổi voucher', kind: 'voucher', active: on, rewards: [{ code: 'V30', name: 'Giảm 30.000', points: 200, qty: 1, discount_type: 'amount', discount_value: '30000', min_order: '100000', use_days: 30 }] }] });
  };
  await luu({ ...TAT, earn: true, redeem: true, tier_multiplier: true, ...them });
  return { post, tat: () => luu(TAT, false) };
}
