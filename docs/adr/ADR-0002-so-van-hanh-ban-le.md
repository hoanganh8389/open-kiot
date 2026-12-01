# ADR-0002 — Sổ vận hành bán lẻ: chỉ thêm, không phải sổ cái kế toán

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 A02 — đề xuất. -->

| | |
|---|---|
| Trạng thái | **Chấp nhận** — 2026-12-01 (chủ dự án chốt theo [CAU-HOI-P0](../phases/CAU-HOI-P0.md)) |
| Brief | A02, §4.3 |

## Bối cảnh

- Hệ cũ dùng một bảng `local_ledger` cho mọi loại phiếu (10, 2, 7, 11, 8…), tồn kho là tổng dòng đã duyệt, không có bảng số dư (C §3.7, R-A11).
- Chuẩn APP-SKELETON: mỗi app một sổ chỉ thêm, có **một hàm nhập duy nhất**; R-CORE-8: lõi giữ hạ tầng chứng từ, app giữ loại chứng từ.

## Quyết định

1. Bảng của app (tiền tố `kiot_`, dải migration xin cấp, đề xuất `02xx`):
   - `kiot_sale`, `kiot_sale_line`, `kiot_sale_payment` — đầu phiếu gắn `doc_ref` của lõi.
   - `kiot_return`, `kiot_return_line`, `kiot_refund`.
   - `kiot_stock_move` — **chỉ thêm** (trigger chặn UPDATE / DELETE), mỗi dòng: `item_id`, `qty_base numeric(18,4)` có dấu, kho, `source_doc_ref`, `source_line_key`.
   - `kiot_shift`, `kiot_cash_move`.
   - `kiot_accounting_delivery` — trạng thái giao theo `(doc_ref, version, destination)` UNIQUE.
2. Một hàm nhập duy nhất `postRetailEntries(trx, …)` trong `packages/retail-kernel`; mọi action ghi sổ đi qua nó.
3. Ngữ nghĩa thay mã loại phiếu: "bán", "xuất do bán", "thu", "trả", "nhập do trả", "chi hoàn" là **loại tường minh**; ánh xạ sang mã cũ (10/2/7/11/8) chỉ có trong bộ chuyển đổi migration.
4. Đây **không phải** sổ cái kế toán: không có tài khoản Nợ / Có, không giá vốn.

## Hệ quả

- Tồn kho vận hành = tổng `kiot_stock_move` (+ bảng đệm số dư có thể dựng lại, xem [ADR-0009](ADR-0009-tham-quyen-ton-kho.md)).
- Sửa sau khi đã xác nhận: chỉ bằng chứng từ đảo / trả, không UPDATE dòng cũ.

## Phải xác minh

- Danh sách bảng của lõi có trùng vai không (`document_*`, `event_outbox`) — không tạo bảng trùng. Cần ADR riêng nếu thêm bảng hàng đợi.
