# ADR-0006 — Tái dùng React POS cho màn bán; quản trị bằng View Framework

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 A06 — đề xuất. -->

| | |
|---|---|
| Trạng thái | **Chấp nhận** — 2026-12-01 (chủ dự án chốt theo [CAU-HOI-P0](../phases/CAU-HOI-P0.md)) |
| Brief | A06, §5, ràng buộc 6 |
| Chi tiết | [03-react-reuse-matrix](../research/03-react-reuse-matrix.md) |

## Quyết định

1. **Màn bán** là màn React chuyên dụng: model thuần, controller hook một màn một hook, view chỉ nhận props (chuẩn WEB R-WEBARCH-1…6). Tái dùng `cartLogic` + IndexedDB, tìm hàng / mã vạch, chia tiền, in hoá đơn, phím tắt, phân loại lỗi, và cách giữ **một khoá chống trùng cho mỗi lần bấm trả tiền**.
2. **Màn quản trị** (danh mục, bảng giá, thuế, kho, thu ngân, ca, đơn, báo cáo, cấu hình, hàng đợi gửi) dùng `defineEntity` / `defineScreen` / `defineDocumentScreen` + `ScreenRenderer`. Không chép bảng / lọc / form riêng.
3. Đích kỹ thuật: React 18.3.1, zod 3, React Query, không Zustand (theo lõi đã pin và chuẩn WEB).
4. `@tgs/pos-core` chỉ dùng làm **xem trước** ở trình duyệt; tổng chuẩn do máy chủ tính (`kiot.sale.quote`).
5. **Cổng giấy phép:** chưa có xác nhận của chủ dự án thì không chép mã từ open-pos; chỉ dùng làm đặc tả.

## Phải xác minh

- L-1 giấy phép; ảnh màn hình đối chiếu UX (P0-R4).
