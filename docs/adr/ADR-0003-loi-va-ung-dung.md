# ADR-0003 — Lõi và ứng dụng: pin open-silk v0.7.7, dùng của lõi trước

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 A03 — đề xuất. -->

| | |
|---|---|
| Trạng thái | **Chấp nhận** — 2026-12-01 (chủ dự án chốt theo [CAU-HOI-P0](../phases/CAU-HOI-P0.md)) |
| Brief | A03, §4.1, ràng buộc 5 |
| Bằng chứng | [sources/D](../research/sources/D-open-silk.md) |

## Bối cảnh

- Lõi phát hành bằng tệp `.tgz` trên GitHub Release, chưa có npm registry. Bản mới nhất là **v0.7.7** (zod 3.25.76 · kysely 0.27.4 · fastify 5.12.8 · fastify-type-provider-zod 4.0.2). `main` đã lên zod 4 nhưng chưa phát hành.
- Chưa có `@bizcity/server` hay CLI tạo app. Khung chuẩn là `open-silk/examples/app.mjs` cộng cách đóng gói thật của open-cake (cake pin v0.7.4).
- open-ketoan **chưa** dùng lõi phát hành (có bản `@bizcity/platform` 0.1.0 riêng).

## Quyết định

1. Pin cả sáu gói `@bizcity/*` ở **v0.7.7**, cùng các phụ thuộc chung đúng phiên bản của release. Thêm `opensilk.lock.json` ghi sha256 từng tgz (pnpm-lock không lưu integrity cho tarball URL), CI kiểm.
2. Khuôn repo theo `bizcity_app_skeleton@1`: `apps/api`, `apps/web`, `packages/contracts`, `packages/retail-kernel`, `modules/<key>/`, `db/migrations/`, `tests/conformance/`, `docker/`.
3. Dùng của lõi: `defineAction` / `defineListAction`, `defineEntity` (chỉ lớp `config` / `record` tự ghi), `defineScreen`, `defineDocumentType` + `documentSpine`, `emitEvent` / `startEventRuntime`, `authPlugin` / quyền / RLS, `secrets`, `@bizcity/catalog`, `syncReceiver`.
4. Không dùng `defineEntity` auto-CRUD cho bán / sổ (SC-ENT-1). Không `setInterval` (SC-EVT-1).
5. Thứ phổ thông mà lõi chưa có: theo bánh xe "Lõi trước" — đường A (PR vào open-silk) hoặc B (`src/core-candidate/`).

## Hệ quả

- Nâng lõi lên 0.8 (zod 4) là một PR riêng, có ma trận tương thích với cake và ketoan.
- Cần giữ chỗ dải migration ở `open-silk/docs/phases/CLAIMS.md` trước PR P1 đầu tiên.

## Phải xác minh trước P1

- Tải và kiểm tgz v0.7.7 (sha256), chạy `examples` của lõi với Postgres thật.
