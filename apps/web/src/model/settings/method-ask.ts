// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:24 PM Johnny Chu - Chu Hoàng Anh] L1-HOI-HINH-THUC — MODEL câu hỏi lại trước khi chọn hình thức thu; giá trị nằm ở cài đặt cửa hàng trên máy chủ.
import { newId, type KeyedCall } from '../http';
import type { MethodAsk } from '../sale/api';

export const ASK_METHODS = ['CK', 'QR', 'POS'] as const;
export type AskForm = Record<(typeof ASK_METHODS)[number], string>;
export const askForm = (a: MethodAsk | undefined): AskForm => ({ CK: a?.CK ?? '', QR: a?.QR ?? '', POS: a?.POS ?? '' });
/** Chỉ gửi câu vừa đổi; không đổi gì ⇒ null. */
export function askChanges(now: AskForm, next: AskForm): MethodAsk | null {
  const x = ASK_METHODS.filter((m) => next[m].trim() !== now[m]).map((m) => [m, next[m].trim()]);
  return x.length ? Object.fromEntries(x) : null;
}
export const methodAskApi = (call: KeyedCall) => {
  const of = (x: unknown) => askForm((x as { method_ask?: MethodAsk }).method_ask);
  return {
    get: async (): Promise<AskForm> => of(await call('kiot.sale-rule.get', {}, { timeoutMs: 10_000 })),
    save: async (method_ask: MethodAsk, reason: string): Promise<AskForm> => of(await call('kiot.sale-rule.set', { method_ask, reason }, { key: newId(), timeoutMs: 20_000 })),
  };
};
