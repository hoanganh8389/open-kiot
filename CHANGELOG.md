# Changelog

## [Unreleased]

### Thêm (P1-1, P1-2 — khởi tạo trên OpenSilk)
- 2026-12-01 — <!-- [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P0-R1 / P1-1 / P1-2 --> Chốt P0: 15 câu theo đề xuất, 11 ADR Chấp nhận; định hướng standalone trước, sẵn sàng đồng bộ Open-Ketoan (ROADMAP S-1…S-6). ADR-0004 dùng `entity_links` của lõi thay cho bảng `kiot_external_ref` (lõi trước).
  - Workspace pnpm 9.15.9; lõi open-silk **v0.7.7** ghim bằng `opensilk.lock.json` (sha256 sáu tgz) + `pnpm kiem-loi`.
  - `apps/api`: Fastify trên lõi (request context, lỗi chuẩn, `authPlugin`, `mountActions`, `core.meta.about`), `/api/v1/system/health` + `/health/ready` (503 `SCHEMA_NOT_READY` khi thiếu migration), `migrate.ts` (lõi rồi app, vai `kiot_app` NOLOGIN, không vượt RLS).
  - `docker-compose.yml` (PostgreSQL 16, CSDL `kiot` + `kiot_test`), test HTTP 6/6 trên PostgreSQL thật.

### Thêm (P0 — kiểm kê nguồn & chốt canon)
- 2026-12-01 — <!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] INIT / P0 --> Khởi tạo repo Open-Kiot 2.0 (TypeScript trên OpenSilk). Kiểm kê nguồn `open-pos@38c0e824`, `open-pos-backend@0db92873`, `open-ketoan-bridge@928fc58`, `open-silk@74cc12d` (+ release v0.7.7), `open-ketoan@bc8fa950`, `bizcity-platform@9db07f6`, `bizcity-open-setup@f6eb063`, `open-cake@89cf459`.
  - `docs/research/` 00–04 + CONFLICTS + năm báo cáo bằng chứng (`sources/`).
  - `docs/adr/` ADR-0001…0011 (Đề xuất).
  - `docs/phases/ROADMAP.md`, `BACKLOG.md`.
  - `tests/golden/`: ví dụ vàng của open-ketoan (chép nguyên văn) + G-L01…05 trích từ hệ cũ; `tests/conformance/selfcheck.mjs` kiểm thuật toán tiền ADR-0011 bằng bigint.
