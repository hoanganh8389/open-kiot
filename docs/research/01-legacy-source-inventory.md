# 01 — Kiểm kê nguồn hệ cũ (open-pos · open-pos-backend · open-ketoan-bridge)

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0A — kiểm kê nguồn hệ cũ; bảng đủ cột nằm ở sources/A, B, C. -->

Bảng đầy đủ `file → trách nhiệm → điểm vào → bảng DB → sự kiện → luật → độ tin → test` nằm ở [sources/A §2](sources/A-open-pos-php.md), [sources/B §2–4](sources/B-open-pos-react.md) và [sources/C §2](sources/C-open-pos-backend-bridge.md). Tài liệu này chỉ chốt những điều quyết định thiết kế.

## 1. Sự thật quan trọng nhất: hệ đang chạy khác hẳn mô tả trong brief

| # | Sự thật | Bằng chứng | Loại |
|---|---|---|---|
| F1 | **Đường checkout PHP đã tắt từ 2026-11-26.** `engine()` luôn trả `react`, hàng rào ghi trả 409 `moved_to_api` cho `tgs_pos_save_order` và 21 action ghi khác, đồng thời xoá trắng câu SQL ghi phiếu 10/7/11/8 | A: `includes/class-tgs-pos-react-shell.php:64-67`, `includes/class-tgs-pos-write-fence.php:28-78,204-215` | CODE+TEST (`test-mac-dinh-react.php`, `test-hang-rao-co-dong.php`) |
| F2 | **React POS ghi đơn thẳng vào open-ketoan** (module `pos`, `POST /api/v1/m/pos/orders`), không qua sổ WordPress. WP chỉ nhận bản sao một chiều (`ketoan-events`, `ledger-mirror`) | B §4.3; A: `includes/class-tgs-pos-ketoan-events.php`, `class-tgs-pos-ledger-mirror.php` | CODE+TEST |
| F3 | **Shop không có kết nối Kế toán thì không bán được**: trang 503 "chưa kết nối" | A: `class-tgs-pos-react-shell.php:120-146` | CODE |
| F4 | Dự phòng (fallback) của React chỉ chạy trong tab đã mở; sau 3 lần lỗi "không chắc" thì dựng đơn bằng tiền tính ở trình duyệt và ghi thẳng `local_ledger` qua `POST tgs-pos/v1/fallback-orders` | B §5, §7 S1; A: `includes/class-tgs-pos-fallback.php:31-65` | CODE+TEST (`test-fallback-mapper.php`) |
| F5 | Đường PHP cũ (giờ là ngữ nghĩa tham chiếu) ghi `local_ledger*` trong **một transaction MySQL**; bridge bắt chứng từ bằng cách **ngửi SQL** qua filter `query` của WP, hàng đợi là **tệp JSONL**, không cùng transaction | A BR-01, BR-04; C R-B13, R-X6, R-X7 | CODE |

**Hệ quả:** F1–F3 cho thấy production hiện vi phạm chính luật P-0 ý 4 / I-3 ("Kế toán tắt quầy vẫn bán") của `LUAT-TOI-THUONG.md` và ADR-OKT-1. Open-Kiot không "giữ lại" một quầy độc lập đang có, mà **khôi phục** điều đó trên nền mới. Xem [CONFLICTS C-01](CONFLICTS.md).

## 2. Bản đồ nguồn theo nhóm brief §3.1

| Nhóm (brief) | Đường thật ở repo | Trạng thái | Báo cáo |
|---|---|---|---|
| Giao dịch PHP | `functions/class-tgs-pos-order-handler.php` (2246 dòng) — `create_order()` :288 | Tham chiếu, không chạy | A §2, §4 |
| API PHP | `functions/ajax/class-tgs-pos-ajax-order.php` (10242 dòng) — `save_order()` :165 | Bị chặn 409 | A §2 |
| JS bán cũ | `assets/js/pos-order.js` (2522), `pos-cart.js`, `pos-barcode.js`, `pos-keyboard.js` | Tham chiếu | A §2, §5 F-1 |
| Bảng giá | `functions/class-tgs-pos-price-list.php` — `resolve_unit_prices` :333 | Dùng chung luật DM14 | A BR-30…33 |
| React checkout | `react/src/features/checkout/*` (`checkout.ts`, `useCheckout.ts`, `CashDialog`, `SplitDialog`, `QrDialog`…) | **Đang chạy** | B §2–3 |
| React API | `react/src/api/orders.ts`, `client.ts` | Đang chạy | B §4 |
| React fallback | `react/src/features/fallback/*` | Đang chạy (dự phòng) | B §5 |
| PHP fallback | `includes/class-tgs-pos-fallback.php` (79 dòng) | Đang chạy | A §2 |
| Mirror | `includes/class-tgs-pos-ledger-mirror.php` (514) | Đang chạy | A BR-20 |
| Mapper / event | `includes/class-tgs-pos-order-mapper.php`, `class-tgs-pos-ketoan-events.php` | Đang chạy | A §5 F-5 |
| Danh mục | `functions/class-tgs-pos-global-products.php` + `includes/class-tgs-pos-catalog-table.php` | Đang chạy (đọc) | A BR-50 |
| Lõi tiền dùng chung | `react/packages/pos-core` (`money`, `tax`, `cart`, `promo/*`, `returns`, `split`, `units`, `verify`, `id`, `hash`) | Đang chạy, có test đối chiếu PHP | B §2, §6 |
| Backend danh mục | open-pos-backend: `database/class-tgs-database.php` (~80 CREATE), `functions/class-tgs-catalog-{store,source}.php`, `class-tgs-price-list.php`, `class-tgs-item-variant.php` | Đang chạy | C §2(a), §3 |
| Bridge | open-ketoan-bridge: `class-tgs-acc-{mapper,source,source-pos,pusher,push-log,events,selfcheck,catalog-sync,install}.php` | Đang chạy cho đường PHP / sổ WP | C §2(b), §5 |

## 3. Bảng và sổ hệ cũ (tóm tắt ERD)

Chi tiết cột: [sources/C §3](sources/C-open-pos-backend-bridge.md).

- **Hai phạm vi bảng:** `wp_global_*` (toàn mạng) và `{prefix}…` (mỗi blog). Cờ `tgs_catalog_store` (global|local) chọn bộ bảng; cờ `tgs_catalog_source` (local|ketoan) chọn **ai làm chủ**. Hai cờ độc lập (C R-A02…R-A05).
- **Sổ chứng từ mỗi blog** `local_ledger` + `_item` + `_meta` + `_person`. Loại phiếu: 10 bán, 2 xuất (con của 10), 7 thu, 11 khách trả, 8 chi; dòng loại 3 là dòng trên phiếu 11, không phải phiếu riêng (A BR-02; C §3.7).
- **Tồn kho không có bảng số dư**: tính bằng tổng dòng sổ đã duyệt (C R-A11).
- **Hàng hoá:** `global_product_name` (SKU duy nhất, `item_id` ULID, `variant`, `send_tax`, `is_kct`, `is_main`); ĐVT `global_htsoft_unit_base` (tỉ lệ về ĐVT nhỏ nhất); giá `global_htsoft_stock_convert` (bảng giá × SKU × ĐVT, **giá gồm VAT**); mỗi blog đúng một bảng giá (`price_list_blog` UNIQUE blog_id).
- **Lô / HSD** thuộc Kế toán (`item_lots`); WP chỉ ghi số lô trên dòng (C R-A12).
- **Khách:** `local_ledger_person` theo blog + `wp_global_customer_directory` theo SĐT chuẩn hoá (C §3.6).
- **Bridge:** `tgs_acc_push_log` (docKey UNIQUE, version, content_hash, status) + hàng đợi thử lại dạng tệp JSONL (C §3.8).

## 4. Những gì brief nêu nhưng không có trong nguồn

| Brief nêu | Thực tế | Bằng chứng |
|---|---|---|
| `tgs_catalog_source` trong open-pos | Có ở **open-pos-backend** (chủ dữ liệu). open-pos chỉ đọc `tgs_catalog_store` | A BR-50; C R-A04 |
| PHASE-002-LAT-DOC-MOT-DON-BAN trong open-pos | Nằm ở **open-pos-backend** `docs/phases/PHASE-002-…` (trạng thái "tài liệu S0") | A §1; C §1 |
| ADR, `docs/nghiep-vu` trong open-pos | Không có; ADR nằm ở bizcity-open-setup (ADR-OKT-1) | A §1 |
| `class-tgs-pos-htsoft-price-guard.php` | Không tồn tại (chỉ JS còn xử lý `htsoft_price_mismatch`) | A §1 |
| `doc_ref` / `txn_id` mà `bizcity.app.json` của open-pos hứa | Không có trong mã PHP | A §7.3 |
| Huỷ / void đơn POS, ca có đếm tiền, đơn giữ phía máy chủ ở PHP | Không có ở PHP. React có ca (`/pos/shifts/open|close`) và huỷ QR (`/pos/orders/:id/cancel`) — phía module `pos` của Ketoan | A BR-41…43; B §4.3 |
| Lớp ghi đè theo shop (bật bán, tên hiển thị, thứ tự) trên hàng do Kế toán làm chủ | Không tìm thấy; chỉ có `global_sku_stock_config` (min/max) và bảng cũ `local_product_name` không còn đọc | C §5.8 |
| Luật khuyến mại 3+1, quà rẻ nhất | Ở plugin ngoài `tgs_selling_policy`; POS chỉ áp kết quả. React gọi `POST {Core}/policies/evaluate` của Ketoan | A BR-34; B §3 → **TBD—SOURCE** |

## 5. Test hiện có ở hệ cũ

- **PHP checkout / tiền / trả hàng: không có unit test** (A §7.13). Test thuần chạy được: `tests/test-price-rules.php` (10 ca giá).
- **React:** 109 test Vitest + Playwright 3 bộ + script đối chiếu với PHP (`scripts/spike-thue`, `scripts/doi-chieu-*`) (B §1). Đây là nguồn golden tốt nhất cho phần tiền ở trình duyệt.
- **Bridge:** `tests/source-pos-test.php` (công thức dòng + đơn mẫu 193.920), `status-test.php`, `breaker-test.php`, `code-map-test.php` (C §6).
- **Backend:** `tools/golden/*` G1–G4, G17 (C §6 G-17).
