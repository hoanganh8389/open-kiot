// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 08:09 PM Johnny Chu - Chu Hoàng Anh] L2-KIEU-BAY — MODEL kiểu bày màn bán: câu hỏi một lần cho cả cửa hàng và công tắc bật hỏi.
import { newId, type KeyedCall } from '../http';

export type LayoutChoice = 'simple' | 'detail';
export const LAYOUT_CHOICES: readonly LayoutChoice[] = ['simple', 'detail'];
export interface LayoutState { ask: boolean; touch_on_pc: boolean; choice: LayoutChoice | null; by_name: string; at: string | null }
/** Từ bề ngang này trở lên mới là máy bàn; hẹp hơn thì máy tự dùng màn chạm, hỏi cũng không có tác dụng. */
export const DESKTOP_QUERY = '(min-width: 1024px)';
export const saleLayoutApi = (call: KeyedCall) => ({
  get: (): Promise<LayoutState> => call('kiot.sale-layout.get', {}, { timeoutMs: 10_000 }) as Promise<LayoutState>,
  ask: (ask: boolean, reason: string): Promise<LayoutState> => call('kiot.sale-layout.ask', { ask, reason: reason.trim() }, { key: newId(), timeoutMs: 20_000 }) as Promise<LayoutState>,
  choose: (choice: LayoutChoice, key: string): Promise<LayoutState> => call('kiot.sale-layout.choose', { choice }, { key, timeoutMs: 20_000 }) as Promise<LayoutState>,
});
