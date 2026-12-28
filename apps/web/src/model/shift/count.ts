// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 12:58 PM Johnny Chu - Chu Hoàng Anh] L1-CA — MODEL thuần: đếm két từ các ô đang gõ. Mệnh giá và phép cộng dùng của retail-kernel, cùng bản với máy chủ. ADAPT open-pos@104b3075:react/src/features/shift/cashCount.ts.
// [2026-12-28 11:31 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-4 — khai đơn mất mạng chưa gửi lúc chốt ca.
import { DENOMS, cashCountTotal } from '@open-kiot/retail-kernel';
import type { CashLine, CloseBody, ShiftSummary } from './api';
import { closeNote, type Left } from '../offline/queue';
import { readMoney, readQty, showMoney, type Fmt } from '../sale/money';

export { DENOMS };
const NO_LEFT: Left = { waiting: 0, refused: 0, total: '0' };
/** Máy chủ đòi lý do ít nhất 3 ký tự khi còn đơn mất mạng chưa gửi. */
export const reasonLacks = (note: string, off: Left): boolean => note.trim().length < (off.waiting + off.refused > 0 ? 3 : 1);
/** Chữ trong ô theo mệnh giá; `other` = tiền lẻ khác. */
export interface CountText { qty: Partial<Record<number, string>>; other: string }
export interface CashCount { /** Đã gõ ít nhất một ô (két trống thì ghi 0 ở Tiền lẻ khác). */ filled: boolean; /** Ô không đọc được. */ bad: boolean; lines: CashLine[]; other: string; total: string }

export function countOf(x: CountText, f: Fmt = {}): CashCount {
  const cells = DENOMS.map((denom) => ({ denom, text: (x.qty[denom] ?? '').trim() })).filter((c) => c.text !== '');
  const read = cells.map((c) => ({ denom: c.denom, qty: c.text === '0' ? 0 : Number(readQty(c.text, f) ?? NaN) }));
  const other = x.other.trim() === '' ? '0' : readMoney(x.other, f);
  const lines = read.filter((l) => l.qty > 0);
  return { filled: cells.length > 0 || x.other.trim() !== '', bad: other === null || read.some((l) => Number.isNaN(l.qty)), lines, other: other ?? '0', total: cashCountTotal(lines, other ?? '0') };
}

/** Nội dung chốt ca. `force` chỉ gửi khi máy chủ báo còn việc dở; đơn chưa rõ kết quả trên máy này được ghi vào ghi chú ca để người sau đối két. */
export function closeBody(s: Pick<ShiftSummary, 'ca_id' | 'blockers'>, c: CashCount, note: string, m: { unsure: number; unsureTotal: string }, off: Left = NO_LEFT): CloseBody {
  const said = note.trim(), vnd = (v: string) => showMoney(v, { locale: 'vi' }), count = off.waiting + off.refused;
  const own = count > 0 ? closeNote(off, said, vnd) : said;
  const text = (m.unsure > 0 ? `Còn ${m.unsure} đơn chưa rõ kết quả (tổng ${vnd(m.unsureTotal)}). ${count > 0 ? '' : 'Lý do: '}${own}` : own).slice(0, 500);
  return { ca_id: s.ca_id, counted_cash: c.total, cash_count: c.lines, cash_other: c.other, ...(text ? { note: text } : {}), ...(s.blockers.length > 0 ? { force: true as const } : {}), ...(count > 0 ? { offline_pending: { count, total: off.total, reason: said.slice(0, 300) } } : {}) };
}
