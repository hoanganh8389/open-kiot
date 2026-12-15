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
