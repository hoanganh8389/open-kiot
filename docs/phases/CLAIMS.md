# CLAIMS

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] INIT — giữ chỗ việc; một phạm vi một người, nhánh ≤ 1 ngày, trả claim trong cùng PR. -->

| Đợt | Việc | Phạm vi | Người nhận | Nhánh | Trạng thái | Từ ngày |
|---|---|---|---|---|---|---|
| README | README-STANDARD — viết lại README theo chuẩn tám mục của opensilk-growth (giọng anh em dev), thêm README.en.md <!-- [2026-12-08 12:05 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD --> | `README.md`, `README.en.md` (mới), `CHANGELOG.md`, `docs/phases/CLAIMS.md` (chỉ tài liệu) | chủ dự án | `docs/readme-standard-anh-em-dev` | trả trong PR này | 2026-12-08 |
| CLL-06 | CLL-06 — lên lõi 0.8.0-beta.10, dùng CLI của lõi `@bizcity/cli` (`pnpm core:link / core:unlink / core:tim`) — ca `cll:0002`, open-silk ADR-0014 <!-- [2026-12-07 05:27 PM Johnny Chu - Chu Hoàng Anh] CLL-06 (cll:0002) --> | `package.json`, `apps/*/package.json`, `modules/*/package.json` (phiên bản lõi), `pnpm-lock.yaml`, `opensilk.lock.json`, `tools/loi-dev.mjs` (mới), `apps/api/test/{loi-dev,authz,khung-api}.test.ts`, `README.md`, `CHANGELOG.md`, `docs/phases/CLAIMS.md` | nhóm Lõi | `feat/loi-0-8-beta-10-cli` | trả trong PR này | 2026-12-07 |
| CLL-06 | CLL-06 — lên lõi 0.8.0-beta.8, xoá `ensureAppRole`, dùng `ensureRuntimeRole` của lõi (ca `cll:0001`, open-silk ADR-0013) <!-- [2026-12-07 12:45 AM Johnny Chu - Chu Hoàng Anh] CLL-06 --> | `apps/*/package.json`, `packages/*/package.json` (phiên bản lõi / zod / kysely), `pnpm-lock.yaml`, `apps/api/src/migrate.ts`, `apps/api/test/fresh-db.ts`, sửa kiểu zod 4, `CHANGELOG.md`, `docs/phases/CLAIMS.md` | nhóm Lõi | `feat/loi-0-8-beta-8-runtime-role` | đã merge (#12) <!-- [2026-12-07 05:27 PM Johnny Chu - Chu Hoàng Anh] CLL-06 (cll:0002) — cập nhật trạng thái --> | 2026-12-07 |
| P2 | P2-1 retail-kernel (PR #4) | `packages/retail-kernel/**` | chủ dự án | `p2/retail-kernel` | PR mở, chờ merge | 2026-12-01 |
| P1 | P1-4 mẫu màn quản trị (PR #5, chồng trên #4) | `modules/quay/**`, `apps/web/**`, `apps/api/**`, `db/migrations/0201*` | chủ dự án | `p1/man-cau-hinh` | PR mở, chờ merge | 2026-12-01 |
| P1 | P1-5 + P1-6 + sổ tay dev (PR #6, chồng trên #5) | `tests/conformance/**`, `tools/**`, `docker/**`, `docker-compose.yml`, `docs/**` | chủ dự án | `p1/nen-cho-dev` | PR mở, chờ merge | 2026-12-02 |
