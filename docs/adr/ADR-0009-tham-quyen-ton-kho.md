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

## Bổ sung 26/12/2026 — Kế toán là nguồn tồn khi Kiot thay Open POS (SR-Q4)

<!-- [2026-12-26 11:28 PM Johnny Chu - Chu Hoàng Anh] SR-0 — chủ dự án chốt SR-Q1…Q9 ngày 26/12 -->

Chủ dự án chọn đề xuất SR-Q4 ([11-seamless-replacement](../research/11-seamless-replacement.md) §5): khi Kiot thay Open POS ở một cửa hàng, **tồn có thẩm quyền là tồn sổ của Kế toán**, như module `pos` đang làm.

- Tồn bán được ở Kiot = tồn Kế toán (đọc `GET /api/v1/inventory/items`, có `asOf`) − chuyển động Kiot chưa được Kế toán ghi sổ.
- `kiot_stock_move` giữ vai **hàng chờ** chuyển động của shop (mục 1 vẫn đúng cho cách ghi: chỉ thêm, cùng transaction); `kiot_stock_balance` thành bộ đệm, không còn là số tồn có thẩm quyền.
- Mục 4 nâng lên: đối soát tồn Kiot ↔ Kế toán theo ngày × cửa hàng là một tiêu chí nghiệm thu cắt chuyển (SR-AC-6, SR-AC-7), không chỉ cảnh báo.
- Chưa làm: việc SR-K9 trong BACKLOG.
