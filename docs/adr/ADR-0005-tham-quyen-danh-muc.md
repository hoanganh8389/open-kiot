# ADR-0005 — Thẩm quyền danh mục: `local` hoặc `ketoan` theo từng tenant

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 A05 — đề xuất. -->

| | |
|---|---|
| Trạng thái | **Chấp nhận** — 2026-12-01 (chủ dự án chốt theo [CAU-HOI-P0](../phases/CAU-HOI-P0.md)) |
| Brief | A05, R07, R08, R16 |

<!-- [2027-01-01 01:29 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — mục 7, giá gốc lưu trước thuế -->
> **Thay một phần ngày 01/01/2027:** mục 7, giá gốc lưu trước thuế, xem [ADR-0013](ADR-0013-gia-goc-truoc-thue.md). Mã hiện tại vẫn theo bản cũ tới khi xong GIA-3.

## Bối cảnh

- Hệ cũ: `tgs_catalog_source` (local | ketoan) mỗi blog; khi `ketoan` thì khoá trường hàng / ĐVT / mã vạch / giá / thuế (403) ở mọi trạng thái kết nối; đổi chủ có điều kiện (C R-A04, R-A05, R-A05b).
- Bridge kéo danh mục ghi vào bảng toàn mạng, trong khi site mới mặc định đọc bảng của blog. Vì vậy blog `local` không bao giờ nhận dữ liệu Kế toán (C R-X2). Đây là lỗi thiết kế, không chép.
- Lõi: `@bizcity/catalog` (danh mục trung lập, lớp `master`), `syncReceiver` (bản sao có cursor + quarantine), `data_authority` (một chủ cho mỗi trục).

## Quyết định

1. Trục `item`, `uom`, `price`, `tax` của mỗi tenant có **một** chủ ghi trong `data_authority`: `local` hoặc `ketoan`.
2. `local`: dùng bảng của `@bizcity/catalog` (không tự tạo bảng hàng hoá).
3. `ketoan`: bảng bản sao nạp bằng `syncReceiver` từ `GET /api/v1/sync/items|partners|branches` + `/catalog/feed/prices`. Cột của chủ là chỉ đọc. Action ghi các trường đó bị từ chối ở máy chủ.
4. Trường vận hành của shop (bật bán, tên hiển thị, thứ tự, min / max) nằm ở lớp ghi đè `entity_meta "kiot.*"`, luôn sửa được, không đè trường của chủ.
5. Kế toán mất kết nối **không** tự chuyển sang `local`. Đổi chủ là thao tác có duyệt, có nhật ký và epoch, dùng luồng handover của lõi khi bản pin có hợp đồng ổn định.
6. Đơn bán chụp lại giá, thuế, ĐVT, tên **trên từng dòng** tại lúc bán.
7. <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> Trục `price`, `tax` khi chủ là `local`: bảng của Kiot `kiot_gia` (giá gồm VAT theo ĐVT; `kho = ''` là giá công ty, mã kho là giá chi nhánh, giải theo DM14) và `kiot_hang_ban` (mã thuế, cờ hàng chính) — migration 0203. Lý do: `@bizcity/catalog` cố ý không giữ thuế và giá bán (README của gói). Khi đổi chủ sang Kế toán, hai bảng thành bản sao nạp bằng `syncReceiver`, giữ nguyên cột.

## Hệ quả

- G17, G18 trong golden.
- Luồng đổi chủ có PIN chỉ ổn định trên `main` của lõi (D §6). Với v0.7.7 chỉ ghi cờ, chưa làm luồng đổi chủ tự động.
