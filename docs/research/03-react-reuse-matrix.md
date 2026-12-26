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

## 5. Làm mới 26/12/2026 (nguồn `open-pos@4fe8adbd`)

<!-- [2026-12-26 09:40 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — làm mới ma trận tái dùng theo open-pos@4fe8adbd; bảng §1–§4 giữ nguyên làm mốc 01/12 -->

Mốc nguồn và cách tái lập: [00 §5](00-SOURCE-INDEX.md), [05](05-open-pos-delta-2026-12-26.md). Cổng chặn: [06](06-blocker-disposition.md). Không test nào của open-pos được chạy (TEST-EXISTS).

**Điều kiện §1 cập nhật:**
- **L-1:** chủ dự án đã chốt CAU-HOI-P0 Q11 = A (01/12, `docs/phases/CAU-HOI-P0.md:21`), nhưng nguồn open-pos vẫn **không có LICENSE / NOTICE** ⇒ giữ **chỉ đặc tả** tới khi xong Q-R0-1 ([CONFLICTS](CONFLICTS.md) C-20). Mọi ô REUSE dưới đây hiểu là "REUSE sau Q-R0-1; nay SPEC-ONLY".
- **L-2:** chỗ `useEffectEvent` đã dời sang `react/src/features/sale/SaleScreen.tsx:256` (import ở `:1`); đây là **API chỉ-React-19 duy nhất** đang dùng. Ghi chú "zod 4 → 3" ở L-2 lỗi thời: Kiot (`apps/api/package.json:28`) và POS (`react/package.json`, `zod ^4.6.7`) đều đã zod 4.
- **L-4:** POS có **7 store Zustand**: `api/session.ts`, `core/clockSkew.ts`, `features/cart/store.ts`, `features/fallback/codePool.ts`, `features/fallback/store.ts`, `features/sale/hieuUng.ts`, `features/shift/shiftDialogStore.ts` — đều thay bằng reducer + context / React Query khi viết lại.

Chiến lược: **REUSE** (chép mẫu / hàm thuần, sửa nhẹ) · **ADAPT** (giữ UX / luật, nối lại API Kiot) · **UPSTREAM** (đưa phép tính lên máy chủ Kiot hoặc lõi) · **SPEC-ONLY** (chỉ đọc làm đặc tả) · **KIOT-C** (nghiệp vụ riêng Kiot, đường C) · **NOT-APPLICABLE** (không đưa vào, kèm lý do).

| Nhóm | File nguồn @4fe8adbd | Có logic nghiệp vụ? | Thay bằng gì | Chiến lược | Test mang theo | Rủi ro |
|---|---|---|---|---|---|---|
| **Ý định thanh toán bền (checkoutAttempt)** — quan trọng nhất | `features/cart/cartLogic.ts:123,180,531-537` (`checkoutAttempt {idempotencyKey, draft, startedAt, priced}`); `features/checkout/useCheckout.ts:44-47` (ghi IndexedDB **trước** khi gửi), `:120` (`uuidv7()` một lần mỗi lần bấm), `:173-182` (gửi lại dùng khoá cũ), `:87` (chỉ xoá khi bị từ chối dứt khoát) | Có: vòng đời khoá chống trùng | Reducer giỏ + IndexedDB của Kiot; khoá truyền vào `createHttpCall(…, { idempotencyKey })` gọi `kiot.sale.confirm` (`idempotency:'required'`) | REUSE mẫu (sau Q-R0-1) | `useCheckout`, `cartLogic` (TEST-EXISTS) | Thấp; mặc định web-shell sinh khoá mới mỗi lần gọi |
| Header máy khách + thử lại cùng khoá | `api/client.ts:168-172` (`X-Device-Id`, `Authorization`, `Idempotency-Key`), `:38-42` (`retryable` = mạng / `IN_PROGRESS` / ≥ 500), `:197` (`Idempotent-Replayed`); `api/orders.ts` (lùi 500/1000/2000 ms, tối đa 4 lần, **cùng khoá**) | Có: phân loại lỗi chắc / không chắc | Lớp gọi action của web-shell + phân loại lỗi `Errors.*` của lõi | REUSE mẫu; bỏ `X-Branch` / `withModuleBranch` (đặc thù module pos, D-MP-8) | `client`, `orders` (TEST-EXISTS) | Thấp |
| Bill gom bộ combo + thuế theo thuế suất | `core/receipt.ts:74` `comboGroups` (dư dòng dồn phần bộ cuối `:98`), `:106` `taxRows` (chênh thuế dồn thuế suất lớn nhất `:110-114`) | Có: ba quy ước phần dư khác nhau | Bill 80 mm của Kiot (P3-3); số liệu lấy từ biên nhận máy chủ | ADAPT (chỉ phần trình bày); luật phần dư thành vector | `receipt.test.ts:167-199`, `comboBill.test.ts:79,175,186` | Vừa: phụ thuộc P5 (combo) — DEFERRED |
| Hạn mức khuyến mại theo bộ | `features/promotions/promoLimits.ts:13-15,124-150` (`comboWhole`), `:152-183` (`keepBundles`) | Có: giữ trọn bộ, không nửa bộ | Kiểm hạn mức phía máy chủ Kiot (P5), không tin số máy khách (S2) | UPSTREAM | `comboLimits.test.ts:43,58,68` | Cao (tiền); chờ P5 + Q8 |
| Mở / chốt ca, đếm két theo mệnh giá, chặn chốt khi còn đơn chưa gửi | `features/shift/ShiftPage.tsx:205-233,354`, `cashCount.ts:6,10-21`, `ShiftDialog.tsx`, `shiftDialogStore.ts` | Có: lệch két ⇒ `POS_CASH_COUNT_MISMATCH` (máy chủ từ chối) | `kiot.shift.open/close` + `kiot_shift`, `kiot_cash_move` (ADR-0002); điều kiện chặn đổi thành "còn chứng từ chưa giao" (không có fallback) | ADAPT (UX, mệnh giá) + KIOT-C (luật chốt ca) | `ShiftPage.test.tsx`, `cashCount.test.ts`, `shiftReceipt.test.ts` | Vừa |
| Kho mã dự phòng / ảnh khởi động | `features/fallback/codePool.ts`, `bootSnapshot.ts`, `localOrder.ts` (mang `combo`) | Có: tiền máy khách ghi sổ WP (S1) | — | NOT-APPLICABLE (ADR-0007; chỉ đọc lại khi mở P-OFF) | — | Cao nếu port |
| Bán ghi nợ (NT-BH-108/119) | `features/checkout/useCheckout.ts`, `CashDialog.tsx`, `api/hooks/debt.ts`, `features/orders/CollectOrderDebtDialog.tsx`; `pos.yaml` `Order.debt` | Có: `payments` < tổng ⇒ nợ 131 | `kiot_sale` nợ + thu sau bằng `customer_payment` có `invoiceDocKey` (B05); luôn ghi ngay, ngoài Store Day | KIOT-C (mô hình) + ADAPT (UX) | `exchangeDebt.test.ts`, `CashDialog.test.tsx`, `CollectOrderDebtDialog.test.tsx` | Vừa; ngoài MVP P3 |
| Ship thu hộ (NT-BH-111) | `features/checkout/checkout.ts:24-25`, `cartLogic.ts` `shipCollectAmount`; `pos.yaml` `Order.shipCollect` | Có: tách khỏi phần thu của phiếu bán | `customer_payment` riêng (như module pos, `order.ts:141-142` Ketoan) | SPEC-ONLY (sau MVP) | `checkout.test.ts` | Vừa |
| Treo hoá đơn điện tử (NT-BH-110/118) | `features/einvoice/invoiceDraft.ts`, `cartLogic.ts:130`, `useCheckout.ts:134` (`invoiceHold`) | Có: thông tin người mua nháp, kế toán chốt | Ngoài MVP (CAU-HOI-P0 Q9); MVP chỉ ghi người mua | SPEC-ONLY | `invoiceDraft.test.tsx` | Thấp |
| Đơn online (NT-BH-145…148) | `features/online/online.ts:107-123`, `OnlineOrdersPage.tsx`, `api/hooks/online.ts` | Có: chia / chuyển cửa hàng, tự chia | Nơi nhận `order_request` của Kiot (P6, C-10) | SPEC-ONLY — phụ thuộc P6 | `online.test.ts` | Vừa; chuẩn ORDER-FLOW còn nháp |
| Đọc lại phiếu do kế toán lập | `api/ketoanOrders.ts:68` (đọc `GET tgs-pos/v1/ketoan-orders`), `includes/class-tgs-pos-ketoan-orders-rest.php:153-173` (`paid = min(total, Σ)`) | Ít: chỉ đọc, gộp vào danh sách đơn | Trạng thái giao + đối soát của adapter (P4); khoảng trống tra theo docKey (C-18) | SPEC-ONLY | `orders/ketoanOrders.test.ts`, `tests/test-ketoan-orders-rest.php` | Thấp |
| Lý do giảm tay / quà ngoài CTKM (NT-BH-087) | `packages/pos-core/src/*` (`7d234658`), `features/cart/*` | Có: bắt lý do | Trường lý do trong `kiot.sale.confirm` (quyền `kiot:chiet-khau-sua`) | ADAPT | `manualPromo.test.ts` | Thấp |
| Số lẻ theo ĐVT (NT-DM-033) | `packages/pos-core/src/units.ts`, `money.ts` (`formatQty`) | Có: làm tròn SL 3 số lẻ | `retail-kernel` SL 4 số lẻ (ADR-0011) | SPEC-ONLY (đối chiếu vector) | `units.legacy.test.ts` | Thấp |

Thứ tự §4 giữ nguyên; thêm: P3 lấy **checkoutAttempt** + header / thử lại cùng khoá trước tiên; P3-3 lấy luật bill gom bộ thành vector; P5 nhận ca / két, hạn mức, bán nợ; P6 nhận đơn online.

Đo React 18.3.1 (R0-2, 26/12/2026): `pos-core` 512/512 test không sửa mã; UI còn 3 lỗi typecheck (`useEffectEvent`, ref làm prop ở `components/ui/*`, `useRef` chỉ đọc) và 3 test hỏng. Chi tiết: [10-r0-2-react18-spike](10-r0-2-react18-spike.md). <!-- [2026-12-26 11:11 PM Johnny Chu - Chu Hoàng Anh] R0 -->
