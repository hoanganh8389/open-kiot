// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 03:17 PM Johnny Chu - Chu Hoàng Anh] L1-CHUYEN-KHO — hợp đồng phiếu chuyển kho và đề nghị điều chuyển mà màn Phiếu chuyển kho dùng: kiot.transfer.*, kiot.transfer-request.*.
import type { TransferStatus } from '@open-kiot/retail-kernel';
import type { KeyedCall } from '../http';

export type RequestStatus = 'pending' | 'approved' | 'converted' | 'rejected' | 'cancelled';
interface Ends { from_branch: string | null; from_kho: string; to_branch: string | null; to_kho: string }
export interface TicketRow extends Ends { transfer_ref: string; transfer_no: string; doc_date: string; status: TransferStatus; note: string; line_count: number; total_qty: string; direction: 'in' | 'out'; status_label: string; tone: string; can_receive: boolean; can_reject: boolean }
export interface TicketLine { line_key: string; item_id: string; sku: string; name: string; unit: string; qty_base: string; note: string; /** Có mặt khi dòng đã chọn lô. */ lot_no?: string; exp_date?: string | null; received: string; settled: string; returned: string; pending: string }
export interface Ticket extends Ends { transfer_ref: string; transfer_no: string; version: number; doc_date: string; status: TransferStatus; note: string; close_reason: string; created_by: string; edited_by: string; lines: TicketLine[]; total_qty: string; total_received: string; total_pending: string;
  /** Theo giá bán đang dùng ở kho gửi; null khi có dòng chưa có giá. */ total_amount: string | null; source: { kind: 'request' | 'return' | 'direct'; no: string } }
export interface RequestRow { request_ref: string; request_no: string; doc_date: string; from_branch: string; to_branch: string | null; to_kho: string; status: RequestStatus; status_label: string; note: string; line_count: number; total_qty: string;
  created_by_name: string; transfer_ref: string | null; transfer_no: string | null; editable: boolean; can_decide: boolean }
export interface RequestLine { line_key: string; item_id: string; sku: string; name: string; unit: string; qty_base: string; stock_at: string | null; note: string; lot_no?: string; exp_date?: string | null }
export interface StockRequest extends Omit<Ends, 'from_branch'> { from_branch: string; request_ref: string; request_no: string; version: number; doc_date: string; status: RequestStatus; status_label: string; partner_code: string; partner_name: string; reason_code: string; reason_label: string;
  note: string; close_reason: string; created_by_name: string; total_qty: string; transfer: { transfer_ref: string; transfer_no: string; status: string } | null; lines: RequestLine[] }

interface Paged<T> { chi_nhanh: string; total: number; page: number; pages: number; items: T[] }
export interface Days { from: string; to: string }
/** Danh sách theo luồng cần đủ hai bên để ghép: đọc hết các trang, chặn ở mức một cửa hàng không chạm tới. */
export const MAX_PAGES = 20;
export interface Rows { branch: string; tickets: TicketRow[]; requests: RequestRow[]; cut: boolean }

const READ = { timeoutMs: 15_000 }, WRITE = { timeoutMs: 20_000 };
const at = (branch: string | null) => (branch === null ? {} : { chi_nhanh: branch });

export function stockTransferApi(call: KeyedCall) {
  async function all<T>(action: string, input: object): Promise<Paged<T> & { cut: boolean }> {
    const first = await call(action, { ...input, page: 1 }, READ) as Paged<T>, items = [...first.items], last = Math.min(first.pages, MAX_PAGES);
    for (let page = 2; page <= last; page++) items.push(...(await call(action, { ...input, page }, READ) as Paged<T>).items);
    return { ...first, items, cut: first.pages > MAX_PAGES };
  }
  const act = (action: string, input: object, key: string) => call(action, { ...input }, { key, ...WRITE });
  return {
    async rows(branch: string | null, d: Days): Promise<Rows> {
      const q = { ...at(branch), ...(d.from ? { from: d.from } : {}), ...(d.to ? { to: d.to } : {}) };
      const [t, r] = await Promise.all([all<TicketRow>('kiot.transfer.list', q), all<RequestRow>('kiot.transfer-request.list', q)]);
      return { branch: t.chi_nhanh, tickets: t.items, requests: r.items, cut: t.cut || r.cut };
    },
    /** Việc đang chờ chi nhánh mình: phiếu về chờ nhận, đề nghị chờ duyệt (người không có quyền duyệt thì 0). */
    async waiting(branch: string | null): Promise<{ receipts: number; approvals: number }> {
      const [t, r] = await Promise.all([call('kiot.transfer.list', { ...at(branch), direction: 'in', status: 'pending', page: 1 }, READ) as Promise<{ summary: { in_pending: number } }>,
        call('kiot.transfer-request.list', { ...at(branch), status: 'pending', page: 1 }, READ) as Promise<Paged<RequestRow>>]);
      return { receipts: t.summary.in_pending, approvals: r.items.filter((x) => x.can_decide).length };
    },
    ticket: (transfer_ref: string): Promise<Ticket> => call('kiot.transfer.get', { transfer_ref }, READ),
    request: (request_ref: string): Promise<StockRequest> => call('kiot.transfer-request.get', { request_ref }, READ),
    receive: (transfer_ref: string, lines: { line_key: string; qty: string }[], note: string, key: string) => act('kiot.transfer.receive', { transfer_ref, lines, note }, key),
    refuse: (transfer_ref: string, reason: string, key: string) => act('kiot.transfer.reject', { transfer_ref, reason }, key),
    ship: (transfer_ref: string, key: string) => act('kiot.transfer.ship', { transfer_ref }, key),
    cancel: (transfer_ref: string, reason: string, key: string) => act('kiot.transfer.cancel', { transfer_ref, reason }, key),
    unreceive: (transfer_ref: string, key: string) => act('kiot.transfer.unreceive', { transfer_ref }, key),
    unship: (transfer_ref: string, key: string) => act('kiot.transfer.unship', { transfer_ref }, key),
    restore: (transfer_ref: string, key: string) => act('kiot.transfer.restore', { transfer_ref }, key),
    clearRequests: (chi_nhanh: string, reason: string, key: string) => act('kiot.transfer-request.cancel-all', { chi_nhanh, reason }, key) as Promise<{ cancelled: unknown[] }>,
    note: (transfer_ref: string, note: string, lines: { line_key: string; note: string }[], key: string) => act('kiot.transfer.note', { transfer_ref, note, lines }, key),
    approve: (request_ref: string, key: string) => act('kiot.transfer-request.approve', { request_ref }, key),
    rejectRequest: (request_ref: string, reason: string, key: string) => act('kiot.transfer-request.reject', { request_ref, reason }, key),
  };
}
export type StockTransferApi = ReturnType<typeof stockTransferApi>;
