// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 12:58 PM Johnny Chu - Chu Hoàng Anh] L1-CA — hợp đồng ca bán: kiot.ca.current / open / close. Số liệu ca, két phải có, chênh lệch là của máy chủ (retail.shift-cash).
import type { KeyedCall } from '../http';

export interface MethodAmount { method: string; amount: string }
export interface ShiftSummary {
  ca_id: string; quay: string; /** Chi nhánh của quầy; phiếu chốt cũ không có. */ chi_nhanh?: string; opened_at: string; opened_by: string; opening_cash: string; order_count: number; total: string; by_payment: MethodAmount[];
  cash_sales: string; return_count: number; cash_refunds: string; expected_cash: string; debt_sales: string; debt_order_count: number;
  /** Thu nợ cũ trong ca theo hình thức; phần tiền mặt nằm trong két phải có. */
  debt_collected: MethodAmount[]; cash_debt_collected: string; /** Tiền ship thu hộ, đã nằm trong by_payment (L2-SHIP). */ ship_collected?: string;
  /** Tiền mặt chuyển khỏi két trong ca, đã trừ ở expected_cash (L3-CA-CHUYEN-TIEN); phiếu chốt cũ không có. */ cash_transfer_out?: string; cash_transfers?: { transfer_ref: string; transfer_no: string; amount: string }[];
  /** Việc dở chặn chốt ca (đơn còn chờ tiền QR). */
  blockers: { kind: string; ref: string; message: string }[];
}
export interface CashLine { denom: number; qty: number }
export interface ShiftReport extends ShiftSummary {
  closed_at: string; closed_by: string; counted_cash: string; difference: string; note: string; forced: boolean; cash_count: CashLine[] | null; cash_other: string | null;
}
export interface CloseBody { ca_id: string; counted_cash: string; cash_count: CashLine[]; cash_other: string; note?: string; force?: true; /** Đơn lập lúc mất mạng chưa gửi được: máy khai, biên bản ca lưu lại. */ offline_pending?: { count: number; total: string; reason: string } }

export const shiftApi = (call: KeyedCall) => ({
  /** null = quầy chưa mở ca (máy chủ trả 404). */
  async current(quay: string): Promise<ShiftSummary | null> {
    try { return (await call('kiot.ca.current', { quay }, { timeoutMs: 10_000 })) as ShiftSummary; } catch (e) {
      if ((e as { status?: number }).status === 404) return null;
      throw e;
    }
  },
  open: (quay: string, openingCash: string, key: string): Promise<ShiftSummary> => call('kiot.ca.open', { quay, opening_cash: openingCash }, { key, timeoutMs: 20_000 }),
  close: (body: CloseBody, key: string): Promise<ShiftReport> => call('kiot.ca.close', { ...body }, { key, timeoutMs: 20_000 }),
});
export type ShiftApi = ReturnType<typeof shiftApi>;
