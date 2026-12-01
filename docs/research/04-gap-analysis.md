# 04 — Phân tích khoảng trống: ai đáp ứng việc gì

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 — phân tích khoảng trống OpenSilk / Ketoan / Cake / Setup ↔ Open-Kiot; trạng thái theo bằng chứng D, E. -->

Trạng thái: **IT** = có mã và có test · **IU** = có mã, chưa có test ở lõi · **DC** = hợp đồng nháp / mới một phần · **P** = mới là đề xuất · **—** = không có.

## 1. Năng lực nền — dùng của lõi, không viết lại

Pin: **open-silk v0.7.7** (release mới nhất, dòng 0.7, zod 3). `main` (zod 4, kysely 0.28) chưa phát hành, nên không dựng trên `main` (D §0.2).

| Nhu cầu | Lõi (v0.7.7) | Trạng thái | Open-Kiot làm gì |
|---|---|---|---|
| Ghi qua một cửa, kiểm quyền, chống gửi trùng, bằng chứng | `defineAction` + `action_requests` cùng transaction (`actions.ts:463-510`) | IT | Mọi ghi là `defineAction`, `idempotency:'required'` |
| Danh sách / lọc / xuất | `defineListAction` (`bizcity_list@1`) | IT | Dùng cho đơn, ca, hàng đợi gửi |
| Màn quản trị | `defineEntity` (tự ghi chỉ cho lớp `config` / `record`), `defineScreen`, web-shell `ListScreen` / `FormSheet` / `DetailScreen` / `ScreenRenderer` | IT (API "đang hình thành") | Cấu hình shop, quầy, ca, ánh xạ mã, xem đơn |
| Chứng từ | `defineDocumentType` (workflow hoặc mirror), `business_documents` / `document_versions` / `document_links`, `doc_ref` | IT | `kiot.sale`, `kiot.sale_return` — [ADR-0003](../adr/ADR-0003-loi-va-ung-dung.md) |
| Outbox trong transaction | `emitEvent(trx)` → `event_outbox` + `event_deliveries`; `startEventRuntime` là bộ hẹn giờ duy nhất | IT | Ghi sự kiện "sale.confirmed" cùng transaction bán |
| Gửi xuyên app (peer, inbox, quarantine) | `registerPeer`, `mountSyncInbound` (S002-4a…4e) | **DC** (chạy trong fixture 2–3 tiến trình; ADR-0003 lõi còn Proposed; S002-7b chưa có) | **Không** dùng làm đường tới Ketoan trong MVP; dùng `KetoanApiAdapter` gọi API thật, sau đổi transport — [ADR-0008](../adr/ADR-0008-cong-ke-toan.md) |
| Auth, vai, quyền, RLS | `authPlugin`, `registerModulePermissions`, `requirePermission`, `bizcity_tenant_visible` + `FORCE RLS`, `DB_SET_ROLE` | IT | Bảng app đều `ENABLE` + `FORCE RLS`; API chạy vai `kiot_app` |
| Nhiều site theo Host | `request-context` | IT / IU | Một bản mã, mỗi instance một DB |
| Migration nhiều nguồn | `runMigrations({sources})`, sắp theo tên tệp | IT | Giữ dải số riêng, không trùng `00xx` (lõi), `01xx` (cake), `09xx` (catalog) — đề xuất `02xx`, phải đăng ký ở CLAIMS của open-silk |
| Danh mục chạy một mình | `@bizcity/catalog` (item + mã + ĐVT, kho, đối tác; lớp `master`) | IT | Chế độ `local` |
| Bản sao danh mục từ chủ | `syncReceiver` (cursor + quarantine, `onApply`) | IT | Chế độ `ketoan`: kéo `/api/v1/sync/:axis` |
| Đổi chủ dữ liệu có PIN, epoch | `data_authority` + handover | IT trên `main` **nhưng hợp đồng đổi sau 0.7.4** → DC với bản pin | Ghi cờ `local|ketoan` bằng `data_authority`; luồng đổi chủ chờ bản lõi kế tiếp |
| Feed sinh ra / đối soát bằng băm | `registerSyncFeed`, digest | P | Không cần trong MVP |
| Tiền | `toCents`, `roundDong`, `allocate`, `assertLinesTotal`, `checkDecimal`; web `field-kinds` giữ chuỗi | IT, nhưng **tiền trên dây vẫn là JS number** (ADR-0009 của lõi chỉ đang Proposed) | Cột `numeric(18,2)`; tính bằng số nguyên nhỏ nhất (bigint) trong gói `retail-kernel` — [ADR-0011](../adr/ADR-0011-dong-co-tien.md) |
| Bí mật (khoá API Ketoan) | `secrets` AES-256-GCM theo tenant | IU | Dùng; thêm test ở phía app |
| Việc định kỳ chung (`registerJob`) | — | P | Dùng subscriber + đồng hồ `tickClock` |
| Máy chủ MCP, `/api/v1/setup/*`, `@bizcity/server`, CLI tạo app | — | P | Tự dựng Fastify theo `examples/app.mjs` + cách đóng gói của open-cake |

## 2. Open-Ketoan — chủ sổ

| Nhu cầu của Open-Kiot | Ketoan có | Trạng thái | Khoảng trống |
|---|---|---|---|
| Nhận `sale` / `sale_return` | `POST /api/v1/documents`, `/documents/batch` (1–200) | IT | — |
| Thử trước không ghi | `POST /api/v1/intake/preflight {save:false}` | CODE | — |
| Kết quả `pending` / `posted` / `unchanged` / `error` | Có; chế độ mặc định `approve` → thường ra `pending` | IT | UI Kiot phải hiển thị `pending` là chuyện thường |
| Xác thực khoá theo tenant | `X-Api-Key: kt_…` (một khoá một tenant) | IT | Khoá cài đặt `okti_` + `X-OKT-Blog` **gắn blog id WordPress**, không dành cho app TS (E §1.12) |
| Khoá app (`ADR-0011` của Ketoan) | docKey phải bắt đầu `<appId>:` | CODE | Xung đột với dạng `doc_ref` của SPINE — [CONFLICTS C-04](CONFLICTS.md) |
| Đổi hàng bằng `offsets` | Có trong schema, **không có trong docs/api** | CODE | Cần tài liệu + test phía Ketoan |
| Danh mục cho bản sao | `/api/v1/sync/:axis` (items, partners, branches) + `/catalog/feed/*` | IT / CODE | Feed cần scope `catalog:read`, docs không ghi (M4) |
| Tồn kho khả dụng (cho Cake) | `GET /inventory/availability` | **—** | Chưa có ở đâu |
| Module `pos` đang nhận đơn React | `/api/v1/m/pos/*` | CODE | Khi chuyển shop sang Kiot, đường này phải dừng cho shop đó — [ADR-0010](../adr/ADR-0010-chuyen-doi-tung-shop.md) |

## 3. Open-Cake — đơn yêu cầu

| Nhu cầu | Cake có | Trạng thái | Khoảng trống |
|---|---|---|---|
| Gửi `order_request` sang POS | `POST <baseUrl>/wp-json/open-pos/v1/order-requests` (đường **WP cứng** trong mã), `opb_` bearer, `Idempotency-Key`, chữ ký HMAC | IT với cửa hàng giả | Nơi nhận phía POS **chưa có ở đâu** (LD-OPB ☐). Kiot cần (a) mở đúng đường WP-dạng đó, hoặc (b) đổi chuẩn ORDER-FLOW (đang **nháp**) và mã của cake |
| Nhận trạng thái từ POS | `POST /ingress/v1/pos-events` (HMAC, dedupe) | IT với giả | — |
| `contact_id` | ULID, Cake là chủ; **không gửi** sang POS; POS nhận `partner.code` | CONTRACT | Kiot không lưu `contact_id` tự sinh |

## 4. Open-Setup — cấp instance

| Nhu cầu | Có | Trạng thái | Khoảng trống |
|---|---|---|---|
| Tạo site / DB cho app TS | Site Manager (Python/Frappe) chỉ gọi `/_sites/v1` của **Ketoan** | IT cho Ketoan | **Không có API cấp phát cho app khác.** P7 phải mở việc ở open-setup + chuẩn `bizcity_site_provisioning@1`, không tự chế endpoint |

## 5. Chuẩn bizcity-platform phải đạt

| Chuẩn | Trạng thái chuẩn | Lệnh kiểm |
|---|---|---|
| SPINE 1.2 | Chấp nhận | `node ../bizcity-platform/tools/spine-check.mjs --manifest bizcity.app.json` |
| APP-SKELETON 1.1 | Chấp nhận | `node ../bizcity-platform/tools/standard-check.mjs --repo .` |
| WEB 1.0 | Chấp nhận | (đọc + selfcheck của repo) |
| TESTING 1.0 | Chấp nhận | `node tests/conformance/selfcheck.mjs`; test trên PostgreSQL thật, tên DB chứa `test` |
| DELIVERY 1.0 | Chấp nhận | `node ../bizcity-platform/tools/delivery-check.mjs --repo .` |
| DOCUMENT 1.5 | **Nháp** | — |
| ORDER-FLOW 1.0 | **Nháp** | `order-flow-check.mjs` (khi làm P6) |

## 6. Phần Open-Kiot phải tự viết (đường C — nghiệp vụ riêng)

1. Mô hình bán: `kiot_sale`, `kiot_sale_line`, `kiot_sale_payment`, `kiot_stock_move` (chỉ thêm), `kiot_shift`, `kiot_return*`.
2. Động cơ tiền bán lẻ (bóc VAT, làm tròn từng dòng, hoàn luỹ kế) trong `packages/retail-kernel`, thuần, có vector test.
3. Bộ giải giá DM14 (chi nhánh / công ty / hàng chính).
4. `AccountingPort` + `KetoanApiAdapter` + trạng thái giao (máy trạng thái tường minh, R-PLAT-6).
5. Selfcheck kết nối theo tinh thần SC-0…12, nhưng theo cặp `tenant Kiot ↔ tenant Ketoan`, không theo blog.
6. Màn bán chuyên dụng (tái dùng React POS theo [03](03-react-reuse-matrix.md)).

Ứng viên lõi (đường B, `src/core-candidate/`): bộ máy trạng thái giao chứng từ có biên nhận nhiều trạng thái; khoá chống trùng gắn với ý định người dùng cho web-shell.
