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

## Runner của lõi (bổ sung 2026-12-14, chủ dự án đồng ý)

<!-- [2026-12-14 09:37 PM Johnny Chu - Chu Hoàng Anh] P1-10 -->

- API chạy bằng `createServer` của `@bizcity/server`; app không tự dựng Fastify (luật `UAR-1` ở selfcheck). Câu "Chưa có `@bizcity/server`" ở Bối cảnh là trạng thái 2026-12-01.
- Cả miền Kiot là **một** module khoá `kiot`, bắt buộc. Lý do: mã `kiot.*` / `kiot:*` đã dùng và lõi gác bật / tắt theo đoạn đầu của mã. Muốn bật / tắt riêng từng phần cho mỗi cửa hàng thì phải đổi mã action và quyền: việc riêng, cần quyết định khác.
- Migrate và cài module là job riêng; API chỉ kiểm lúc khởi động.

## Nâng lõi (bổ sung 2026-12-01, chủ dự án đồng ý)

<!-- [2026-12-01 10:40 PM Johnny Chu - Chu Hoàng Anh] P1-3 — chính sách nâng lõi: không chờ 0.8 / 1.0; viết zod trong phần chung 3 ∩ 4; lên 0.8.0-beta.1 cùng open-ketoan; Kiot vào ma trận app của lõi. -->

Bằng chứng (open-silk `main` b7a9c40, 2026-12-01):

- `@bizcity/web-shell` khai `peerDependencies.react = 18.3.1` ở cả v0.7.7 lẫn `main`; ADR-0005 của lõi chốt React 18.3.1. Kế hoạch 0.8 **không** nâng React.
- 0.8 chưa phát hành. Thứ tự (open-silk PHASE-004 · 50 §4a): open-ketoan đổi nguồn sang **0.7.x** → zod 4 ở **0.8.0-beta.1** → đợt A / B / C (beta.1…6) → 0.8.0. open-ketoan đang đổi nguồn sang 0.7.7 ở PR #831 (nháp, chưa merge): cùng bộ phụ thuộc với Kiot (tgz v0.7.7, zod 3.25.76, kysely 0.27.4, fastify 5.12.8).
- `defineEntity` / `defineScreen` / `defineDocumentScreen` "đang hình thành — có thể đổi trước **1.0**" (KERNEL.md §5). Mốc ổn định là 1.0, sau bốn việc ở KERNEL.md §7 (số chính xác, sợi chỉ nhiều CSDL, `@bizcity/server` + CLI, nhân sạch nghiệp vụ).

Chính sách:

1. **Không chờ 0.8 / 1.0.** Làm trên bản phát hành mới nhất của dòng đang dùng (hiện 0.7.7). Không dựng trên `main` chưa phát hành.
2. **zod tương thích 3 ∩ 4:** mã Kiot không dùng API zod 3 bị bỏ / đổi ở zod 4. Selfcheck `ZOD-34` chặn.
3. **Lên `0.8.0-beta.1` ngay khi lõi phát hành và open-ketoan đã lên** — một PR riêng chỉ đổi phiên bản + `opensilk.lock.json`, chạy đủ test.
4. **Kiot vào ma trận app của lõi** (`open-silk/tools/ma-tran-app.mjs`) cạnh open-cake, open-ketoan: lõi đổi API màn / thực thể thì Kiot báo ngay.
5. **Đóng góp lên lõi** đúng các mục 1.0 Kiot cần: kiểu số chính xác (động cơ tiền bigint của Kiot đã có golden), máy trạng thái giao chứng từ (đường A / B của "Lõi trước").

## Phải xác minh trước P1

- Tải và kiểm tgz v0.7.7 (sha256), chạy `examples` của lõi với Postgres thật.

## Bổ sung 26/12/2026 — lõi 0.9.15 (P1-R, R0 Q-R0-4)
<!-- [2026-12-26 10:44 PM Johnny Chu - Chu Hoàng Anh] P1-R — ghi nhận nâng lõi 0.9.15 và cách nâng; tiêu đề giữ nguyên làm lịch sử -->

- Bản ghim hiện hành: **v0.9.15** (tag v0.9.15 → 3483497a, release ký bởi hoanganh8389). Tiêu đề ADR còn ghi v0.7.7 là mốc lúc chấp nhận.
- Cách nâng chuẩn: `bizcity upgrade plan --to <ver> --release <thư mục tài sản> --core <checkout open-silk có tag>` → `upgrade apply --plan <tệp ngoài app>` (ADR-0019 open-silk). CLI chỉ sửa chuỗi ghim trong `package.json`; **`opensilk.lock.json` phải sửa tay cùng PR** (sha256 từ `SHA256SUMS`), rồi `pnpm install` và `pnpm kiem-loi`. UIU-08 (0.9.0) quên bước này nên lock còn 0.8.1 tới 26/12.
