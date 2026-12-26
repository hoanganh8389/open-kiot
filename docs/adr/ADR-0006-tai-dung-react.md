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
   - <!-- [2026-12-26 11:16 PM Johnny Chu - Chu Hoàng Anh] R0-2 — chủ dự án chốt 26/12: một động cơ tiền --> **Một động cơ tiền.** Kiot chỉ có `retail-kernel` tính tiền, thuế, hoàn. Từ `@tgs/pos-core` chỉ được lấy phần không tính tiền (giỏ, mã, id, chữ, phím tắt, phân loại lỗi); `money`, `tax`, `split`, `returns`, `promo`, `loyalty`, `einvoice` **không** chép. Màn bán xem trước tổng bằng `retail-kernel` (gói thuần, chạy được ở trình duyệt) hoặc gọi `kiot.sale.quote`. Đo React 18: [10-r0-2-react18-spike](../research/10-r0-2-react18-spike.md).
5. **Cổng giấy phép:** chưa có xác nhận của chủ dự án thì không chép mã từ open-pos; chỉ dùng làm đặc tả.
   - <!-- [2026-12-26 10:55 PM Johnny Chu - Chu Hoàng Anh] R0 Q-R0-1 --> **Đã mở.** Chủ dự án cho phép chép mã open-pos sang open-kiot theo GPL-2.0-or-later ([CAU-HOI-P0](../phases/CAU-HOI-P0.md) câu 11, chọn A, 01/12/2026). Ngày 26/12/2026 duyệt thêm `LICENSE` GPL-2.0-or-later và `NOTICE.md` vào open-pos (Q-R0-1, open-pos PR #304).
   - Khi chép: giữ dòng bản quyền và SPDX của tệp gốc, ghi `nguồn: open-pos@<commit>:<tệp>` ở đầu tệp; chỉ chép phần React (`react/`), không chép mã PHP thuộc đường bán. Phụ thuộc bên thứ ba chưa kiểm bằng SBOM: gói nào mang sang phải kiểm giấy phép riêng.

## Phải xác minh

- ~~L-1 giấy phép~~ (xong 26/12, xem mục 5); ảnh màn hình đối chiếu UX (P0-R4).
