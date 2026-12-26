# 03 — Ma trận tái dùng React POS

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 — ma trận tái dùng React POS (open-pos/react @ 38c0e824) cho màn bán chuyên dụng của Open-Kiot. -->

Nguồn: [sources/B](sources/B-open-pos-react.md). Đường dẫn tính từ `open-pos/react/`.

## 1. Điều kiện trước khi chép bất kỳ dòng nào

| # | Điều kiện | Trạng thái |
|---|---|---|
| L-1 | **Giấy phép:** repo `open-pos` không có LICENSE, header plugin không có dòng `License:`, `react/package.json` không khai `license` (B §1) | ☑ Chủ dự án cho phép chép theo GPL-2.0-or-later (CAU-HOI-P0 câu 11, 01/12); open-pos thêm `LICENSE` + `NOTICE.md` (Q-R0-1, open-pos PR #304, 26/12). Cách chép: ADR-0006 mục 5 <!-- [2026-12-26 10:55 PM Johnny Chu - Chu Hoàng Anh] R0 Q-R0-1 --> |
| L-2 | Phiên bản: nguồn chạy React **19.2** / RR 7 / Vite 8 / TS 6 / zod 4; `@bizcity/web-shell` v0.7.7 đòi React **18.3.1** + zod 3 (D §1) | Hạ về React 18: thay `useEffectEvent` (`SaleScreen.tsx:228`) bằng ref; zod 4 → 3 |
| L-3 | Thư viện bên thứ ba đều MIT / Apache-2.0 / ISC. `xlsx@0.18.5` từ npm không còn cập nhật | Không mang `xlsx`; xuất Excel đi qua `bizcity_list@1` của lõi |
| L-4 | Chuẩn WEB (Chấp nhận): React Query + router; **không Zustand**, không Redux (E §2.5) | Thay `zustand` của giỏ hàng bằng reducer + context. Reducer `cartLogic.ts` vốn thuần nên đổi rẻ |

## 2. Ma trận

Chiến lược: **reuse** = chép, sửa nhẹ · **adapt** = giữ UX / logic, nối lại dữ liệu, API, kiểu · **rewrite** = chỉ giữ làm đặc tả · **upstream** = đưa lên máy chủ Open-Kiot hoặc lõi.

| Nhóm | File nguồn | Có logic nghiệp vụ bên trong? | Thay bằng gì của OpenSilk / Kiot | Chiến lược | Test mang theo | Rủi ro |
|---|---|---|---|---|---|---|
| Tìm hàng | `features/sale/legacy/LegacyProductSearch.tsx`, `features/catalog/searchCatalog.ts`, `catalogCache.ts` | Không có tiền; tách mã vạch theo `/` | Ảnh chụp danh mục từ action đọc của Kiot | adapt (chỉ mục: reuse; component: viết lại phần trình bày) | test `searchCatalog` | Thấp; nạp lại cả danh mục, chưa có delta |
| Ô quét mã vạch | `LegacyProductSearch.tsx:40-56` | Không | — | reuse logic, viết lại UI | — | Thấp |
| Dòng giỏ, nhiều tab | `features/cart/cartLogic.ts`, `cartPersistence.ts` (Dexie), `stockGuard.ts`, `LegacyCartTable.tsx`, `LegacyInvoiceTabs.tsx` | Bảng có `Math.round(unitPrice*qty)` để hiển thị (`LegacyCartTable.tsx:43,153`) | Reducer thuần + IndexedDB; tiền hiển thị lấy từ báo giá của máy chủ | reuse `cartLogic` + lưu IndexedDB; viết lại bảng | test `cartLogic` | Vừa: kiểu `InvoiceTab` dính khuyến mại, tích điểm, voucher, đổi hàng, giao hàng. Cần làm gọn |
| Tóm tắt tiền | `sale/parts/SalePaymentSummary.tsx`, `promotions/pricing.ts`, `packages/pos-core/src/tax.ts`, `cart.ts` | **Có**: bóc VAT bằng phép chia float (`tax.ts:23-32`), % chiết khấu float (`cart.ts:24`) | Action `kiot.sale.quote` (máy chủ, thập phân) trả tổng chuẩn; client chỉ hiện | adapt: `pos-core` chỉ làm **xem trước**; chuyển test đối chiếu thành golden của máy chủ | `*.legacy.test.ts`, `scripts/spike-thue` | Vừa |
| Khuyến mại | `features/promotions/*`, `pos-core/src/promo/*` | **Có**: chia phần, phần dư; máy khách gửi `promoDiscount`, `promoLots` (`pricing.ts:210-214`) | Máy chủ tính (MVP: chỉ giảm giá tay + quà) | upstream; UX hộp chọn quà: adapt (phase sau) | `promo/ruleContract.golden.test.ts` | Cao |
| Chọn khách | `LegacyCustomerSearch.tsx`, `SaleCustomerBlock.tsx`, `customer/AddCustomerDialog.tsx` | Tra MST gọi thẳng `api.vietqr.io` từ trình duyệt | `partner` của Kiot (bản sao từ Ketoan hoặc cục bộ); tra MST qua máy chủ | adapt | — | Thấp–vừa (PII ra bên thứ ba) |
| Tiền mặt / chia tiền | `checkout/CashDialog.tsx`, `SplitDialog.tsx`, `pos-core/src/split.ts`, `checkout.ts:98-102` | Số nguyên, ổn | — | reuse logic chia tiền / tiền nhanh; adapt hộp thoại | test `split` | Thấp |
| Xác nhận QR | `checkout/QrDialog.tsx`, `api/qrGateway.ts`, `useQrReady.ts` | Gọi cổng QR của WP + Ketoan | Cổng thanh toán của Kiot (adapter) | adapt (phase sau MVP) | — | Vừa: hai hệ phải khớp trạng thái "đã trả" |
| In hoá đơn | `core/receipt.ts`, `features/receipt/printReceipt.ts`, `ReceiptPreview.tsx`, `core/zBill.ts` | Chỉ định dạng; hotline / website cứng | — | reuse (tham số hoá thương hiệu) | test `receipt` | Thấp |
| Ca | `features/shift/ShiftPage.tsx`, `shiftReceipt.ts` | `diff = counted − expected` chỉ để hiển thị | Action `kiot.shift.open/close` | adapt | — | Thấp |
| Tra đơn | `features/orders/*`, `customers/CustomerLookupPage.tsx` | Cộng chân bảng ở trình duyệt | `defineScreen` + `ListScreen` (`bizcity_list@1`) | rewrite thành màn quản trị | — | Thấp |
| Trả / đổi hàng | `features/returns/ReturnDialog.tsx`, `refund.ts`, `pos-core/src/returns.ts`, `useCheckout.ts:48-57,248` | **Có**: chia tiền hoàn `Math.round(lineTotal*qty/soldQty)`; khoản đối trừ tính ở máy khách | Action `kiot.return.*` tính hoàn luỹ kế phía máy chủ | adapt UI, upstream tính tiền | test `refund` | Vừa–cao |
| Dự phòng ngoại tuyến | `features/fallback/*` | **Điểm dừng S1**: tiền máy khách ghi thẳng sổ WP | Không port. MVP không hỗ trợ trình duyệt mất kết nối máy chủ — [ADR-0007](../adr/ADR-0007-pham-vi-ngoai-tuyen.md) | rewrite (phase P-offline) | — | Cao |
| Cài đặt | `backoffice/SettingsPage.tsx`, `qrConfig/*`, `thietLap/*` | Dính WP | `defineEntity` lớp `config` + màn của lõi | rewrite (metadata) | — | Thấp |
| Phím tắt | `SaleScreen.tsx:229-244` | Không | — | reuse bảng phím, viết lại hook cho React 18 | — | Thấp |
| Kiểm giỏ trước khi trả | `checkout/verifyCart.ts`, `pos-core/src/verify.ts` | Thuần, có test | Gọi action đọc tồn / giá của Kiot | reuse | test `verify` | Thấp |
| Phân loại lỗi | `checkout/checkout.ts:111-143`, `core/messages/vi.ts` | Không | Lỗi `Errors.*` của lõi + `details.reason` | reuse mẫu | — | Thấp |
| Khoá chống trùng | `useCheckout.ts:44-46,107`, `api/orders.ts:8-35` | Một khoá UUIDv7 cho mỗi lần bấm Trả, lưu IndexedDB **trước khi gửi**, gửi lại y nguyên khi lỗi "không chắc" | Truyền khoá này vào `createHttpCall(…, { idempotencyKey })` — mặc định của web-shell sinh khoá mới mỗi lần gọi (D §4) | **reuse** (quan trọng nhất) | test `useCheckout` | Thấp |

## 3. Điểm dừng (không chép dù tiện)

| # | Điều kiện | Ở đâu |
|---|---|---|
| S1 | Ghi sổ từ tiền tính ở máy khách | `fallback/localOrder.ts` → `fallback/store.ts:46-58` |
| S2 | Tin số giảm giá / đối trừ do máy khách gửi | `promotions/pricing.ts:210-214`; `useCheckout.ts:248` |
| S3 | Tiền float | B §6 |
| S4 | `blog_id` toàn cục, gọi `admin-ajax` | `app/boot.ts:24`; `api/einvoice.ts:103` |
| S5 | Gọi cứng WP REST | `api/wpRest.ts`, `qrGateway.ts`, `customerGateway.ts`, `features/quy/api.ts:31-33` |
| S7 | Mật khẩu gửi trong thân JSON cho thao tác phá huỷ | `api/khoChuyen.ts:80`, `api/einvoiceThaoTac.ts:44,46` |

## 4. Thứ tự đưa vào Open-Kiot

1. **P3 (checkout tối thiểu):** `cartLogic` + IndexedDB, tìm hàng / mã vạch, chia tiền / tiền nhanh, khoá chống trùng, in hoá đơn, phím tắt, phân loại lỗi.
2. **P5:** ca, trả / đổi hàng (UI).
3. **Sau MVP:** QR, khuyến mại tự động, ngoại tuyến.

Ảnh màn hình đối chiếu UX (brief yêu cầu cột "screenshots") → **chưa chụp**, việc P0-R4 trong [BACKLOG](../phases/BACKLOG.md); cần môi trường React POS chạy với API giả (`VITE_API_MODE=fake`, có sẵn MSW).
