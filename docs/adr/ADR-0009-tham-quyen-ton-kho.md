# ADR-0009 — Thẩm quyền tồn kho

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 A09 — đề xuất. -->

| | |
|---|---|
| Trạng thái | **Chấp nhận** — 2026-12-01 (chủ dự án chốt theo [CAU-HOI-P0](../phases/CAU-HOI-P0.md)) |
| Brief | A09 |

## Quyết định

1. Open-Kiot giữ **chuyển động kho vận hành** (`kiot_stock_move`, chỉ thêm) cho bán / trả / điều chỉnh tại shop. Tồn vận hành = tổng chuyển động + bảng đệm số dư `kiot_stock_balance(tenant, item_id, warehouse)` cập nhật **trong cùng transaction**, dựng lại được từ chuyển động.
2. Kiểm tồn khi bán theo chính sách shop: `block` (mặc định, giống KB-SALE-04) hoặc `allow_negative`. Khoá dòng số dư bằng `SELECT … FOR UPDATE` theo thứ tự `item_id` để tránh khoá chéo (G09).
3. **Giá vốn, lô / HSD chính thức, tồn kế toán** thuộc Open-Ketoan (C R-A12). Kiot gửi số lô đã quét; để trống thì Kế toán chọn.
4. Đối soát tồn Kiot ↔ Ketoan (top-N SKU) là cảnh báo, không tự sửa (tinh thần SC-12).
5. Tồn cho Open-Cake: read-model có `asOf`, không giữ hàng ngầm; chỉ mở khi hợp đồng `bizcity_stock_read@1` có chủ.

## Phải xác minh

- Chuyển kho giữa shop, nhập mua: ngoài MVP; chủ là Ketoan hay Kiot cần ADR riêng.
