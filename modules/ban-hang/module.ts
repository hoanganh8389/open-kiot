// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer module
// [2026-12-02 12:45 AM Johnny Chu - Chu Hoàng Anh] P2-5 — module bán hàng: loại chứng từ kiot.sale theo chế độ PHẢN CHIẾU (mirror) của lõi.
//   Kiot giữ trạng thái trong kiot_sale (db/migrations/0202); sau mỗi lần ghi gọi documentSpine.mirror() để lõi giữ đầu phiếu, phiên bản, hoạt động (ADR-0002).
//   Quyền theo loại chứng từ: xem / lập / huỷ / xuất ⇒ quyền kiot:* (KB-QUYEN-01). Action bán (quote / confirm) đến ở P3-1.
import { defineDocumentType } from '@bizcity/platform/core/document-spine';
import { registerDocumentType } from '@bizcity/platform/core/auth';
import type { StatusGroup } from '@bizcity/platform/core/workflow';

export const SALE_DOC_TYPE = 'kiot.sale';

/** Trạng thái bán của Kiot → sáu nhóm chuẩn của lõi (STD-DOC-4). Trả hàng là chứng từ riêng; đơn đã trả vẫn là "xong". */
export const SALE_STATUS_GROUPS = {
  confirmed: 'done',
  partially_returned: 'done',
  returned: 'done',
  voided: 'cancelled',
} as const satisfies Record<string, StatusGroup>;

export type SaleStatus = keyof typeof SALE_STATUS_GROUPS;

export const SaleDocument = defineDocumentType({
  type: SALE_DOC_TYPE,
  label: 'Đơn bán lẻ',
  mirror: { statuses: SALE_STATUS_GROUPS },
});

registerDocumentType(SALE_DOC_TYPE, {
  read: 'kiot:ban-hang-xem',
  create: 'kiot:ban-hang-lap',
  cancel: 'kiot:don-huy',
  export: 'kiot:ban-hang-xem',
});

/** doc_ref của một đơn bán: kiot.sale:<ULID> — cũng là docKey gửi kế toán (ADR-0008 §3, CONFLICTS C-04). */
export function saleDocRef(ulid: string): string {
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(ulid)) throw new Error(`ULID không hợp lệ: ${ulid}`);
  return `${SALE_DOC_TYPE}:${ulid}`;
}
