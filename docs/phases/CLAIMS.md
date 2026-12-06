# CLAIMS

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] INIT — giữ chỗ việc; một phạm vi một người, nhánh ≤ 1 ngày, trả claim trong cùng PR. -->

| Đợt | Việc | Phạm vi | Người nhận | Nhánh | Trạng thái | Từ ngày |
|---|---|---|---|---|---|---|
| CLL-06 | CLL-06 — lên lõi 0.8.0-beta.8, xoá `ensureAppRole`, dùng `ensureRuntimeRole` của lõi (ca `cll:0001`, open-silk ADR-0013) <!-- [2026-12-07 12:45 AM Johnny Chu - Chu Hoàng Anh] CLL-06 --> | `apps/*/package.json`, `packages/*/package.json` (phiên bản lõi / zod / kysely), `pnpm-lock.yaml`, `apps/api/src/migrate.ts`, `apps/api/test/fresh-db.ts`, sửa kiểu zod 4, `CHANGELOG.md`, `docs/phases/CLAIMS.md` | nhóm Lõi | `feat/loi-0-8-beta-8-runtime-role` | mở PR | 2026-12-07 |
| P2 | P2-1 retail-kernel (PR #4) | `packages/retail-kernel/**` | chủ dự án | `p2/retail-kernel` | PR mở, chờ merge | 2026-12-01 |
| P1 | P1-4 mẫu màn quản trị (PR #5, chồng trên #4) | `modules/quay/**`, `apps/web/**`, `apps/api/**`, `db/migrations/0201*` | chủ dự án | `p1/man-cau-hinh` | PR mở, chờ merge | 2026-12-01 |
| P1 | P1-5 + P1-6 + sổ tay dev (PR #6, chồng trên #5) | `tests/conformance/**`, `tools/**`, `docker/**`, `docker-compose.yml`, `docs/**` | chủ dự án | `p1/nen-cho-dev` | PR mở, chờ merge | 2026-12-02 |
