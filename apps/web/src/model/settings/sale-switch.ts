// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 10:45 PM Johnny Chu - Chu Hoàng Anh] P5-QUATHUE — MODEL công tắc của máy chủ bán hàng: chặn tặng mã có gửi thuế (L2-Z), thu hộ tiền ship (L2-SHIP); luật nằm ở máy chủ. PORT open-pos@104b3075:functions/class-tgs-pos-gift-tax-guard.php:22-30 (chỉ nhắc là mặc định).
import { newId, type KeyedCall } from '../http';

export type SaleSwitch = 'gift_tax_block' | 'ship_collect' | 'online_orders' | 'manual_promo_all' | 'touch_sale' | 'touch_on_pc';
export interface SwitchApi { get: () => Promise<boolean>; save: (on: boolean, reason: string) => Promise<boolean> }
// [2026-12-31 10:33 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — công tắc bán khi mất mạng có hai action riêng
export const offlineSwitchApi = (call: KeyedCall): SwitchApi => ({
  get: async () => ((await call('kiot.offline.rule.get', {}, { timeoutMs: 10_000 })) as { on: boolean }).on,
  save: async (on, reason) => ((await call('kiot.offline.rule.set', { on, reason }, { key: newId(), timeoutMs: 20_000 })) as { on: boolean }).on,
});
export const saleSwitchApi = (call: KeyedCall, field: SaleSwitch) => ({
  get: async (): Promise<boolean> => ((await call('kiot.sale-rule.get', {}, { timeoutMs: 10_000 })) as Record<SaleSwitch, boolean>)[field],
  save: async (on: boolean, reason: string): Promise<boolean> => ((await call('kiot.sale-rule.set', { [field]: on, reason }, { key: newId(), timeoutMs: 20_000 })) as Record<SaleSwitch, boolean>)[field],
});
