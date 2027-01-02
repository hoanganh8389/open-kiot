// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-02 05:32 PM Johnny Chu - Chu Hoàng Anh] MAT-HANG-HOI — CONTROLLER lệnh phải hỏi giá trị mới (đổi mã, đổi trạng thái): khung quản trị đưa danh sách lệnh và cách đọc lại màn xuống khối nút.
import { createContext, useState } from 'react';
import type { Call } from '@bizcity/web-shell/components';
import type { ActionMeta } from '@bizcity/web-shell/model';

export const AdminAsksContext = createContext<{ asks: readonly ActionMeta[]; reload: () => void }>({ asks: [], reload: () => undefined });

export function useAsk(call: Call, action: ActionMeta, id: string, onDone: () => void) {
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const send = (value: Record<string, string>) => {
    if (busy) return;
    setBusy(true); setError(null);
    call(action.id, { id, ...value }).then(onDone, (e: { message?: string; code?: string }) => { setBusy(false); setError(`${e.message ?? ''}${e.code ? ` (${e.code})` : ''}`); });
  };
  return { busy, error, send };
}
