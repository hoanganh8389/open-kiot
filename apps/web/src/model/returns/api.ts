// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:50 PM Johnny Chu - Chu Hoàng Anh] L1-TRA — hợp đồng trả hàng của quầy: kiot.return.prepare / create / list. Đơn gốc (kiot.sale.get) chỉ để hiện khách và tổng đơn.
import type { KeyedCall } from '../http';
import { ordersApi, type OrderDetail } from '../orders/api';
import type { Block, Condition, ReturnRequest } from '../return-approval/api';
import type { ReturnLine } from './draft';

export interface Returnable { saleNo: string; status: string; deadline: string; late: boolean; /** null = đơn của quầy không thuộc người này: không hiện khách và tổng đơn. */ order: OrderDetail | null; lines: ReturnLine[]; blocks: Block[]; /** Kho nhận hàng lỗi của chi nhánh; trống = chưa nhận hàng lỗi được. */ badKho: string; requests: ReturnRequest[] }
// [2026-12-28 12:55 AM Johnny Chu - Chu Hoàng Anh] L3-TRA-QL — phiếu có khách, hàng, điểm còn thiếu; chi tiết phiếu có tình trạng, kho nhận, tiền đã trả khách
export interface ReturnRow { return_no: string; sale_id: string; sale_no: string; quay: string; created_at: string; created_by_name: string; partner_name: string; partner_phone: string; total: string; refund_method: string; reason: string; late: boolean; /** Tổng số lượng, gồm quà. */ items: string; /** Điểm chưa trừ được vì khách không còn đủ; trống = đã trừ đủ. */ points_short: string; goods: { name: string; unit: string; qty: string; condition: Condition }[] }
export interface ReturnsFound { items: ReturnRow[]; /** Số phiếu khớp, kể cả phần chưa tải về. */ count: number }
export interface ReturnDoc extends Omit<ReturnRow, 'goods'> { note: string; approval_note: string; branch: string; sale_branch: string; exchange_sale_no: string; refund: { paid: string; offset: string; collection_id: string; payment_no: string };
  lines: { line_key: string; sku: string; name: string; unit: string; qty: string; refund: string; is_gift: boolean; condition: Condition; kho: string }[] }
export interface ReturnBody { quay: string; sale_no: string; lines: { line_key: string; qty: string; condition: Condition }[]; reason: string; note?: string; refund_method: 'TM' | 'CK'; approval_id?: string }
export interface ReturnDone { return_no: string; total: string; refund_method: string; sale_status: string }

interface Prepared { sale_no: string; sale_status: string; deadline: string; late: boolean; blocks: Block[]; bad_kho: string; requests: ReturnRequest[];
  lines: { line_key: string; item_id: string; sku: string; name: string; unit: string; is_gift: boolean; sold_qty: string; returned_qty: string; returnable_qty: string; line_total: string; refunded_amount: string; unit_ratio: string; gift: { program_id: string; program_name: string; main_items: string[] } | null; point_gift: boolean }[] }
const READ = { timeoutMs: 10_000 };

export const returnsApi = (call: KeyedCall) => {
  const orders = ordersApi(call);
  /** Đơn gõ tay: tìm ở quầy đang đứng trước, rồi các quầy khác của người này. */
  async function saleIdOf(saleNo: string, quays: readonly string[]): Promise<string | null> {
    const at = (quay: string) => orders.find(quay, saleNo).catch(() => null);
    const here = quays[0] ? await at(quays[0]) : null;
    return here ?? (await Promise.all(quays.slice(1).map(at))).find((x) => x !== null) ?? null;
  }
  return {
    async load(saleNo: string, saleId: string | null, quays: readonly string[]): Promise<Returnable> {
      const p = (await call('kiot.return.prepare', { sale_no: saleNo, ...(quays[0] ? { quay: quays[0] } : {}) }, READ)) as Prepared;
      const id = saleId ?? (await saleIdOf(p.sale_no, quays));
      const order = id ? await orders.detail(id) : null;
      return { saleNo: p.sale_no, status: p.sale_status, deadline: p.deadline, late: p.late, order, blocks: p.blocks, badKho: p.bad_kho, requests: p.requests, lines: p.lines.map((l) => ({
        key: l.line_key, itemId: l.item_id, name: l.name, sku: l.sku, unit: l.unit,
        gift: l.is_gift, sold: l.sold_qty, returned: l.returned_qty, left: l.returnable_qty, total: l.line_total, refunded: l.refunded_amount, ratio: l.unit_ratio, ...(l.point_gift ? { pointGift: true } : {}), ...(l.gift ? { program: { programId: l.gift.program_id, mainItems: l.gift.main_items } } : {}) })) };
    },
    create: (body: ReturnBody, key: string): Promise<ReturnDone> => call('kiot.return.create', { ...body }, { key, timeoutMs: 20_000 }),
    list: (from: string, to: string): Promise<ReturnsFound> => call('kiot.return.list', { from, to }, READ),
    get: (returnNo: string): Promise<ReturnDoc> => call('kiot.return.get', { return_no: returnNo }, READ),
  };
};
