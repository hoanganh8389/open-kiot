# Bản đồ năng lực — open-kiot

<!-- [2026-12-13 02:51 AM Johnny Chu - Chu Hoàng Anh] BAS-12 — bản nền của bản đồ năng lực: rút từ import thật trong mã, chưa có run_id -->

> Mỗi dòng một năng lực: dùng của lõi Open Silk hay tự viết, vì sao. Khuôn `bizcity:skeleton@1` (bizcity-platform, APP-SKELETON §2b). Đây là bảng tài liệu, không phải registry lúc chạy. PR thêm hay đổi năng lực thì sửa đúng dòng đó.

**Phạm vi bản nền:** các năng lực app **đang dùng**, rút từ import khi retrofit. Chỗ app tự viết mà lõi đã có **chưa** được rà hết. `REUSE` chưa có `run_id` nghĩa là *có dùng trong mã, chưa có lượt nghiệm thu kèm bằng chứng*: bộ đo tính là chưa chứng minh.

<!-- [2026-12-14 08:43 PM Johnny Chu - Chu Hoàng Anh] CLL-06 — bản ghim lên lõi 0.8.1 -->
Chỉ mục thư viện hiện có tới 0.8.0-beta.22, chưa có bản 0.8.1: các hàng ghi `INDEX_STALE`, đã đối chiếu bằng import trong mã của repo.

**Quyết định:** `REUSE` (dùng thẳng API công khai) · `ADAPT` (lớp nối mỏng) · `A` (đề xuất lên lõi) · `B` (ứng viên lõi, `src/core-candidate/`) · `C` (nghiệp vụ riêng) · `NOT_APPLICABLE` (phải có lý do). `chưa quyết` = chờ chủ dự án.

| Năng lực | Yêu cầu (BUSINESS-SPEC §) | Câu tra VI / EN | Bản ghim | Chỉ mục | Tìm thấy (symbol / hợp đồng / đường dẫn) | Quyết định | Lý do | PR | Bằng chứng (run_id) |
|---|---|---|---|---|---|---|---|---|---|
| Khởi động app (app-runner) | — | "create server" | 0.8.1 | INDEX_STALE | `createServer`, `migrate`, `installModules` · `@bizcity/server`; lắp ở `apps/api/src/server.ts` <!-- [2026-12-14 09:37 PM Johnny Chu - Chu Hoàng Anh] P1-10 --> | REUSE | chủ dự án đồng ý 2026-12-14; bỏ `Fastify()` tự dựng, health riêng, thứ tự đóng riêng | P1-10 | `apps/api/test/runner.test.ts` |
| Khai module qua cửa công khai (module-sdk) | — | "define module" | 0.8.1 | INDEX_STALE | `defineModule` · `@bizcity/module-sdk`; khai ở `apps/api/src/modules.ts` + `modules/bizcity.module.json` <!-- [2026-12-14 09:37 PM Johnny Chu - Chu Hoàng Anh] P1-10 --> | REUSE (một phần) | module đã khai và cài qua runner; `modules/*` còn import `@bizcity/platform` vì SDK chưa mở `defineEntity` / `defineScreen` / `defineDocumentType` (0.8.1 và 0.8.2) ⇒ đề xuất lên lõi (đường A), SC-STD-7 còn cảnh báo | P1-10 | `apps/api/test/runner.test.ts` |
| Đăng nhập, quyền, vai (auth-permission) | — | "permission" | 0.8.1 | INDEX_STALE | `core/auth`, `core/roles`, `core/authz-manifest` | REUSE |  | | |
| Tách dữ liệu theo đơn vị (tenant-isolation) | — | "tenant transaction" | 0.8.1 | INDEX_STALE | `db/client`, `core/request-context`, `db/runtime-role` | REUSE |  | | |
| Chạy action (action-runtime) | — | "run action" | 0.8.1 | INDEX_STALE | `core/actions`, `core/http` | REUSE |  | | |
| Chạy migration (db-migrate) | — | "migrate" | 0.8.1 | INDEX_STALE | `db/migrate`, `db/paths` | REUSE |  | | |
| Trục chứng từ (document-spine) | — | "document type" | 0.8.1 | INDEX_STALE | `defineDocumentType` · `core/document-spine` | REUSE |  | | |
| Thực thể và màn khai báo (entity-screen) | — | "define screen" | 0.8.1 | INDEX_STALE | `defineEntity`, `defineScreen` · `entity/*` | REUSE |  | | |
| Danh mục hàng, đơn vị tính (master-catalog) | §danh mục | "catalog module" | 0.8.1 | INDEX_STALE | `catalogModule` · `@bizcity/catalog` | REUSE | [ADR-0005](adr/ADR-0005-tham-quyen-danh-muc.md) | | |
| Trang giới thiệu hệ thống (about-inspector) | — | "about" | 0.8.1 | INDEX_STALE | `core/about` | REUSE |  | | |
| Khung giao diện (web-shell) | — | "web shell" | 0.8.1 | INDEX_STALE | `@bizcity/web-shell` (`components`, `model`, `footer`, `action-client`) | REUSE |  | | |
| Tiền và giá bán lẻ (retail-kernel) | §tiền |  |  | — | [ADR-0011](adr/ADR-0011-dong-co-tien.md), gói retail-kernel | C | nghiệp vụ bán lẻ của app | | |
| Giá bán, thuế suất của mặt hàng (price-tax) <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> | §danh mục | "price list" / "tax rate" | 0.8.1 | INDEX_STALE | không có ở lõi: `@bizcity/catalog` README "không có thuế, giá bán" ⇒ `kiot_gia`, `kiot_hang_ban` (0203), màn + API `kiot.gia` / `kiot.hang-ban` (0204, P2-6) <!-- [2026-12-15 02:29 PM Johnny Chu - Chu Hoàng Anh] P2-6 --> | C | trục price / tax của ADR-0005 §7 | | |
| Đơn bán một giao dịch (sale-confirm) <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> | §bán | "document mirror" / "emit event" | 0.8.1 | INDEX_STALE | `documentSpine.mirror`, `ctx.documents.{nextNumber,saveVersion}`, `ctx.events.emit`, chống trùng `idempotency: required` · `core/*`; mã ở `apps/api/src/actions/ban-hang.ts` | REUSE | ADR-0001 | | `apps/api/test/ban-hang.test.ts` |
| Cài đặt theo đơn vị (module-settings) <!-- [2026-12-15 02:46 PM Johnny Chu - Chu Hoàng Anh] P3-1b --> | ADR-0009 §2 | "module settings" | 0.8.1 | INDEX_STALE | `registerModuleSettings`, `getSetting`, `setSetting` · `core/settings`; `ctx.settings.get`; khai ở `apps/api/src/ban-hang/cai-dat.ts` | REUSE | khoá `bizcity.kiot.stock_policy`; action riêng của Kiot gọi `setSetting` để không phải cấp `settings:write` (sửa mọi khoá của lõi) cho quản lý cửa hàng | | |

## Thêm bằng chứng

Chạy `npx bizcity-evidence run --kind acceptance -- <lệnh test>` trên cây sạch, commit tệp ở `evidence/runs/`, dán `run_id` vào dòng tương ứng. Đo: `node ../bizcity-platform/tools/capability-check.mjs --utilization --repo .`

## Làm mới 26/12/2026 — năng lực cho P3–P5 nhắm lõi 0.9.15

<!-- [2026-12-26 09:41 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — thêm bảy năng lực sắp làm, nhắm lõi 0.9.15; chưa chạy câu tra nào nên Chỉ mục và run_id là UNKNOWN -->

Các dòng dưới là **kế hoạch**, chưa có mã ở Kiot. Câu tra là lệnh chính thức sẽ chạy khi nhận việc (`bizcity tool run …` ở lõi 0.9.15, tooling ghim `bizcity-platform@70f8f376`); lượt R0 **chưa chạy** câu tra nào trên Kiot ⇒ cột Chỉ mục và Bằng chứng ghi `UNKNOWN`. "Tìm thấy" lấy từ đọc nguồn 26/12 ([research/00 §5](research/00-SOURCE-INDEX.md)). Quyết định là đề xuất cho tới khi chủ dự án duyệt ([research/06](research/06-blocker-disposition.md)).

| Năng lực | Yêu cầu (BUSINESS-SPEC §) | Câu tra VI / EN | Bản ghim | Chỉ mục | Tìm thấy (symbol / hợp đồng / đường dẫn) | Quyết định | Lý do | PR | Bằng chứng (run_id) |
|---|---|---|---|---|---|---|---|---|---|
| Giao chứng từ kế toán (accounting-delivery: AccountingPort / KetoanApiAdapter) | ADR-0008 | `bizcity tool run library.search "ledger intake batch"`; `bizcity tool run silk.find "giao chứng từ kế toán"` | 0.9.15 (đích; nay 0.9.0, lock 0.8.1) | UNKNOWN | lõi không có tên `AccountingPort`; mẫu `definePort` (`core/ports.ts`, `masterdata-port.ts`); hàng đợi `event_deliveries` + `registerOutboundChannel` (`peer-delivery.ts`); `ingestDocumentSchema`, `ingestBatchSchema` ≤ 200, `collectionId` (contracts 0.9.15); Ketoan `POST /api/v1/documents/batch`, `/intake/preflight`, `GET /api/v1/tenant`; **không** có tra theo docKey | ADAPT (port + hàng đợi của lõi) + C (mapper, máy trạng thái giao) + B (máy trạng thái giao làm ứng viên lõi) | tránh worker riêng nếu `event_deliveries` đủ; từ vựng trạng thái là phía adapter | P4-1, P4-2 | UNKNOWN |
| Tiền dòng và tiền hoàn (money-line / refund) | §tiền, ADR-0011 | `bizcity tool run silk.find "tiền dòng bán lẻ"`; `bizcity tool run library.search "allocate roundMoney"` | 0.9.15 | UNKNOWN | lõi `roundMoney`, `allocate` (`@bizcity/module-sdk`); Silk `open-ketoan:sales.pos-line-money@0.1.1` (R01–R04); Kiot `retail-kernel` `priceLine`, `cumulativeRefunds` lệch Ketoan hai ca | C (giữ `retail-kernel` bigint) — EVOLVE theo luật Ketoan khi chốt Q-R0-2 / Q-R0-3 | Kiot lệch net 1005/1004 và hoàn 33/34/33 vs 33/33/34 (CONFLICTS C-16, C-17) | P4-1, P5 | UNKNOWN |
| Hoá đơn in 80 mm (receipt / bill) | §bán | `bizcity tool run silk.find "hoá đơn bán lẻ combo thuế suất"` | 0.9.15 | UNKNOWN | lõi: không thấy năng lực in bill (UNKNOWN); POS `core/receipt.ts` (`comboGroups`, `taxRows`) chỉ đặc tả; Silk `open-ketoan:catalog.combo-identity@0.1.0` (spec-only) | C (trình bày) — luật phần dư thành vector | bill là nghiệp vụ bán lẻ; combo DEFERRED tới P5 | P3-3 | UNKNOWN |
| Ca và két (shift / cash) | ADR-0002 | `bizcity tool run silk.find "mở chốt ca đếm két"`; `bizcity tool run library.search "workspace seats calendar"` | 0.9.15 | UNKNOWN | lõi: Workspace (ADR-0024, `core/workspace/{seats,calendar}.ts`, lõi ≥ 0.9.9) — chưa rõ có hợp ca bán lẻ; POS `ShiftPage.tsx`, `cashCount.ts` chỉ đặc tả | C (`kiot_shift`, `kiot_cash_move`); xét REUSE Workspace cho chỗ ngồi thu ngân — chưa quyết | lõi không có khái niệm ca bán lẻ đã thấy | P5 | UNKNOWN |
| Khuyến mại (promo) | CAU-HOI-P0 Q8 | `bizcity tool run silk.find "khuyến mại combo hạn mức"`; `bizcity tool run library.search "policies evaluate"` | 0.9.15 | UNKNOWN | Ketoan `/api/v1/policies/evaluate`, hợp đồng `sale.promo.combo@2`, `sale.promo.pool_combo@3`; `policyRefs` trong `ingestDocumentSchema`; POS `promoLimits.ts` chỉ đặc tả | C cho MVP (giảm tay + quà, Q8 = A); khuyến mại tự động: chưa quyết | phép tính tiền khuyến mại không tin máy khách (S2) | P5 | UNKNOWN |
| Tham gia Store Day (store-day participation) | ADR-0008 §6 | `bizcity tool run silk.find "chốt ngày cửa hàng"` | 0.9.15 | UNKNOWN | Ketoan `packages/kernel/src/modules/store-day/gate.ts` (một khe resolver, `['pos:']`, chưa đăng ký); Silk `open-ketoan:sales.pos-store-day-realtime@0.8.0` (proposed, partial) | ADAPT (hiểu `pending` + `SD-HOLD`, không tự chốt ngày) — cần lane 1 mở resolver | Kiot không giữ ngày kế toán; chỉ là nguồn chứng từ (C-19) | P4-2, P8 | UNKNOWN |
| Nâng lõi (upgrade) | ADR-0003 | `bizcity upgrade plan --to 0.9.15`; `bizcity tool run release.check` | 0.9.15 | UNKNOWN | `bizcity upgrade plan` / `apply` / `rollback` (không có `verify`); apply chỉ sửa ghim trong `package.json` / catalog, không biết `opensilk.lock.json`; migration lõi tới `0035` ngoài apply | REUSE (CLI lõi) + sửa tay `opensilk.lock.json` | không viết công cụ nâng riêng; báo lane R về lock (C-21) | — | UNKNOWN (test CLI lõi 30/30 chạy ở open-silk, không phải lượt của Kiot) |
