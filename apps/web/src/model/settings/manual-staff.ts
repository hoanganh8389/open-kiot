// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:45 PM Johnny Chu - Chu Hoàng Anh] L2-GIAM-TAY — MODEL ai được giảm tay, tặng quà ngoài chương trình: hợp đồng API.
import { newId, type KeyedCall } from '../http';

export interface ManualUser { id: string; name: string; email: string; active: boolean; allowed: boolean; granted_by: string; granted_at: string | null }
export interface ManualStaff { allowed: number; users: ManualUser[]; total: number; page: number; size: number }
export const STAFF_PER_PAGE = 50;
export const manualStaffApi = (call: KeyedCall) => ({
  list: (q: string, page: number): Promise<ManualStaff> => call('kiot.manual-staff.list', { q: q.trim(), page, size: STAFF_PER_PAGE }, { timeoutMs: 15_000 }) as Promise<ManualStaff>,
  set: (user_id: string, allow: boolean): Promise<{ allowed: number }> => call('kiot.manual-staff.set', { user_id, allow }, { key: newId(), timeoutMs: 20_000 }) as Promise<{ allowed: number }>,
});
