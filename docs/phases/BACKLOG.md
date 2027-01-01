# BACKLOG — từng PR

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 — backlog PR-by-PR; mọi mục "unverified" cho tới khi có lệnh test và bằng chứng. -->

Cột **Trạng thái**: `☐` chưa làm · `◐` đang làm · `☑ verified` (có commit + lệnh + exit code) · `☑ unverified` (có tệp, chưa chạy kiểm). Ước lượng tương đối: S (≤ ½ ngày), M (1 ngày), L (2–3 ngày). Mỗi PR ≤ 1 ngày theo nếp R-FLOW; L phải tách nhỏ trước khi nhận.

## Việc sẵn nhận (bộ nền đã xong — 2026-12-02)

<!-- [2026-12-02 12:10 AM Johnny Chu - Chu Hoàng Anh] P1-5 — bảng việc cho anh em: mỗi việc ≤ 1 ngày, chỉ rõ công thức trong docs/HUONG-DAN-DEV.md và tiêu chí đạt. Nhận việc = thêm dòng vào CLAIMS.md bằng PR chỉ tài liệu. -->

| Việc | Công thức (HUONG-DAN-DEV) | Đạt khi | Phụ thuộc |
|---|---|---|---|
| ~~**P2-2a**~~ Danh mục cục bộ qua `@bizcity/catalog` (phân loại, mặt hàng, ĐVT, cây đơn vị, kho, đối tác) — ☑ xong | §3.1 | ☑ 6 test: `item_id` ULID, ĐVT Lốc_6, `data_authority` = local (S-2), thu ngân chỉ xem, cách ly 2 cửa hàng | — |
| **P2-2b** Lớp ghi đè theo cửa hàng (bật bán, tên hiển thị, thứ tự, min / max) trong `entity_meta "kiot.*"` | §3.1 + ADR-0005 §4 | sửa được khi danh mục do Kế toán làm chủ; không đè trường chủ | P2-2a |
| ~~**P2-3**~~ Bộ giải giá DM14 trong `retail-kernel` — ☑ xong (bảng giá theo cửa hàng làm cùng P2-2a) | §3.3 | ☑ 10/10 ca G-L05 + 2 ca biên | — |
| ~~**P2-5**~~ Lược đồ bán `0202` (đơn, dòng, thanh toán, chuyển động kho chỉ thêm, số dư kho) + `kiot.sale` phản chiếu — ☑ xong | §3.1 + ADR-0002 | ☑ 11 test: ràng buộc tiền / SL ở CSDL, chỉ thêm, chống trừ kho hai lần, RLS vai `kiot_app` | — |
| **P1-9** Đăng nhập thật (người dùng của lõi / SSO theo `BIZCITY-IDENTITY`), bỏ khoá dev ở web | §3.2 | web đăng nhập bằng tài khoản; test vai | — |
| **P1-6b** Biên dịch API ra JS trong ảnh Docker (bỏ tsx khi chạy) | — | ảnh chạy `node dist/main.js`; kích thước ảnh giảm | ☑ verified 2026-12-15 — ảnh 440 → 349 MB, không có tsx / typescript; migrate + API chạy từ JS; nâng từ ảnh cũ: module `kiot` 0.1.0 → 0.1.1 <!-- [2026-12-15 01:49 PM Johnny Chu - Chu Hoàng Anh] P1-6b --> |
| **P0-R2** Đọc module `pos` của open-ketoan (giá / khuyến mại phía máy chủ, ca, cách tắt theo tenant) | — | bổ sung research 01 / 04 + CONFLICTS | — |
| ~~**P3-1**~~ `kiot.sale.quote` + `kiot.sale.confirm` (một transaction: đơn + dòng + thanh toán + chuyển động + outbox) — ☑ xong <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> | §3.2 + ADR-0001 | ☑ G01, G06, G08, G09 trên PG thật | P2-2a, P2-5 |
| ~~**P2-6**~~ — ☑ xong <!-- [2026-12-15 02:29 PM Johnny Chu - Chu Hoàng Anh] P2-6 -->: `/api/v1/kiot/hang-ban` + `/api/v1/kiot/gia` (entity + màn của lõi), máy chủ kiểm mặt hàng + ĐVT; 8 test HTTP + PG. Nội dung gốc: Màn giá bán + thuế suất (`kiot_gia`, `kiot_hang_ban` của 0203) bằng `defineEntity` / `defineScreen` như quầy; hiện chỉ ghi được bằng SQL <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> | §3.1 + ADR-0005 | quản lý khai thuế + giá công ty / chi nhánh trên web; thu ngân chỉ xem | P3-1 |
| ~~**P3-1b**~~ — ☑ xong <!-- [2026-12-15 02:46 PM Johnny Chu - Chu Hoàng Anh] P3-1b -->: khoá `bizcity.kiot.stock_policy` (registry cài đặt của lõi, mặc định `block`), `GET`/`PUT /api/v1/kiot/cai-dat/chinh-sach-ton` (đổi cần `kiot:ton-kho-sua`), action bán đọc bằng `ctx.settings.get`; 4 test HTTP + PG. Nội dung gốc: Chính sách tồn theo cửa hàng (`block` / `allow_negative`, ADR-0009 §2) bằng cài đặt module của lõi; hiện cố định `block` <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> | ADR-0009 | đổi cài đặt ⇒ bán âm được / bị chặn; test cả hai | P3-1 |
| ~~**P3-1c**~~ — ☑ xong <!-- [2026-12-15 02:20 PM Johnny Chu - Chu Hoàng Anh] P3-1c -->: `kiot.stock.count` (`POST /api/v1/kiot/ton-kho/kiem-ke`, quyền `kiot:ton-kho-sua`) nhận số đếm, máy chủ tính chênh; 5 test HTTP + PG, số dư = tổng chuyển động. Nội dung gốc: Nhập tồn đầu kỳ + điều chỉnh tồn (chuyển động `opening` / `adjust`); chưa có thì chính sách `block` chặn mọi lần bán <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> | ADR-0009 §1 | số dư = tổng chuyển động; test dựng lại số dư | P3-1 |
| **NO-TEST-1** (nợ) Test chập chờn chưa rõ: ngày 2026-12-15, lúc làm P3-1b, một lần chạy cả bộ có 1 test đỏ (1 / 101), các lần sau qua 6 lần liền; chưa bắt được tên test <!-- [2026-12-15 02:51 PM Johnny Chu - Chu Hoàng Anh] NO-TEST-1 — ghi nợ theo yêu cầu chủ dự án, làm sau -->. Nghi: tranh chấp giữa các tệp test chạy song song trên cùng CSDL (G09, khoá `Idempotency-Key`, dữ liệu sót từ lần chạy trước) | §3 "Test" | chạy cả bộ ≥ 20 lần liền, ghi tên test nếu đỏ (`vitest run --reporter=verbose`); tìm ra nguyên nhân và sửa, hoặc ghi rõ vì sao an toàn | — |

## P9 — Quản trị cửa hàng và chuỗi

<!-- [2027-01-01 11:21 AM Johnny Chu - Chu Hoàng Anh] P9-0 -->

Danh sách PR nằm ở trang từng lane, thứ tự chung ở [kế hoạch P9](P9-QUAN-TRI-CUA-HANG/00-KE-HOACH.md). Nhóm B đã duyệt 01/01/2027. Ngày 01/01/2027 chủ dự án mở C7 **cho đợt nền**: BC-1, BC-2, KT-0.4, một lượt test trọn bộ, GIA-1, GIA-2 <!-- [2027-01-01 04:56 PM Johnny Chu - Chu Hoàng Anh] P9-C7 -->. Việc khác của P9 chưa mở; xem [trang câu hỏi](P9-QUAN-TRI-CUA-HANG/70-CAU-HOI-CHU-DU-AN.md).

## P0 — Kiểm kê nguồn & chốt canon

| PR | Nội dung | Phụ thuộc | Tiêu chí đạt | Lệnh kiểm | Trạng thái |
|---|---|---|---|---|---|
| P0-1 | Khởi tạo repo, tài liệu research 00–04, CONFLICTS, 11 ADR, golden G-L01…05 + ví dụ Ketoan, selfcheck | — | selfcheck PASS; `standard-check` không lỗi chặn | `node tests/conformance/selfcheck.mjs` | ☑ verified — 14928b3, public 2026-12-01 |
| P0-R1 | **Review của chủ dự án**: duyệt / sửa ADR-0001…0011; trả lời 15 câu ở [CAU-HOI-P0.md](CAU-HOI-P0.md) (gồm Q-01…Q-06, C-01, C-03, C-04, C-06) | P0-1 | ADR sang "Chấp nhận" hoặc ghi lý do | — | ☑ verified — 2026-12-01 theo đề xuất cả 15 câu; ưu tiên standalone, sẵn sàng đồng bộ (ROADMAP §Định hướng) |
| P0-R2 | Đọc module `pos` của open-ketoan (`/api/v1/m/pos/*`): máy chủ có tính lại giá / khuyến mại / đối trừ không, có ca không, tắt theo tenant được không | — | Bổ sung 01 / 04 + CONFLICTS | — | ☐ |
| P0-R3 | Trích thêm golden: A G-7, G-8, G-11, G-12, G-13; C G-9, G-11, G-18; vector `@tgs/pos-core` `*.legacy.test.ts` | P0-1 | Fixture có nguồn; selfcheck PASS | selfcheck | ☐ |
| P0-R4 | Chụp màn React POS chạy với API giả (`VITE_API_MODE=fake`) cho ma trận tái dùng | — | Ảnh trong `docs/evidence/p0/` | — | ☐ |
| P0-R5 | Xác nhận giấy phép tái dùng mã open-pos (L-1) | — | Ghi quyết định vào ADR-0006 | — | ☑ 26/12 — ADR-0006 mục 5; open-pos PR #304 (LICENSE) <!-- [2026-12-26 10:55 PM Johnny Chu - Chu Hoàng Anh] R0 Q-R0-1 --> |
| P0-R6 | Đăng ký repo ở opensilk-growth (`registry/repositories.json`), sinh khối README, `opensilk-seo.yml`, `npm run audit` 0 lỗi | tạo repo GitHub | audit 0 lỗi | `npm run audit` (ở opensilk-growth) | ☐ |
| P0-R7 | Giữ chỗ dải migration `02xx` ở `open-silk/docs/phases/CLAIMS.md` | — | PR chỉ tài liệu merged | — | ☐ |

## P1 — Khởi tạo trên OpenSilk (sau P0-R1)

| PR | Nội dung | Phụ thuộc | Tiêu chí đạt | Lệnh kiểm | Trạng thái |
|---|---|---|---|---|---|
| P1-1 | Workspace pnpm (`apps/*`, `packages/*`, `modules/*`), pin `@bizcity/*` **v0.7.7** + `opensilk.lock.json` sha256 | P0-R1 | `pnpm install --frozen-lockfile`; kiểm sha256 | `pnpm typecheck`; `pnpm kiem-loi` | ☑ verified — nhánh `p1/khoi-tao`; kiem-loi PASS (sha256 contracts, platform). `apps/web`, `packages/*` thêm khi có mã (P1-4, P2-1). P0-R7 (giữ dải 02xx ở open-silk) còn mở |
| P1-2 | `apps/api`: Fastify + `registerRequestContext` + `registerErrorHandler` + `authPlugin` + `mountActions`; `migrate.ts` (lõi trước, app sau); vai `kiot_app`; docker compose (db + `kiot_test`) | P1-1 | `/health/ready` 200 sau migrate, 503 khi thiếu migration | `pnpm test` trên `kiot_test` | ☑ verified — 6/6 test trên PG 16 thật; API dev :8130 trả ready 200, about = Open Silk 0.7.7. Ảnh docker cho API + job db-migrate dời sang P1-6 |
| P1-3 | Quyền & vai `kiot:*` (`registerModulePermissions`, `registerRoles`), `bizcity.authz.json` sinh bằng `authzManifest()` của lõi; action `kiot.system.info`; ADR-0003 §Nâng lõi; selfcheck ZOD-34 | P1-2 | Test 401 / 403 / 200; manifest khớp sổ | `pnpm test`; `users-check --repo .` | ☑ verified — nhánh `p1/quyen-zod`; 11/11 test; users-check ĐẠT; ZOD-34 bắt 3/3 mẫu thử |
| P1-4 | **Mẫu màn quản trị đầu-cuối:** `kiot.quay` (quầy bán, lớp `record`) — migration `0201` có RLS → `modules/quay` (`defineEntity` + `defineScreen`) → `apps/web` (Vite + React 18.3.1 + web-shell `ScreenRenderer`, MVC, token `bizcity_ux@1`); đăng nhập dev `KIOT_DEV_AUTH` (mặc định tắt); `pnpm api:seed` | P1-3 | CRUD trên DB thật, RLS chặn tenant khác, ảnh màn | `pnpm test`; ảnh `docs/evidence/p1-4/` | ☑ verified — 9 test HTTP dưới vai `kiot_app` (tạo, chống gửi lặp, 400 thiếu khoá / sai mã, 403 thu ngân, cách ly 2 cửa hàng, menu theo quyền); chạy thật qua web :5180 → API :8130 |
| P1-9 | Đăng nhập thật thay khoá dev (SSO / người dùng của lõi theo `BIZCITY-IDENTITY`) | P1-4 | web không cần `VITE_KIOT_DEV_KEY` | `pnpm test` + E2E | ◐ <!-- [2026-12-27 12:01 AM Johnny Chu - Chu Hoàng Anh] SR-K1B --> người dùng của lõi xong (SR-K1, SR-K1B); SSO chờ C-SR-1; E2E trình duyệt chưa có |
| LOI-2 | Báo open-silk: gói `@bizcity/catalog` dùng tên quyền kiểu cũ `catalog:read` / `catalog:write` (users-check SC-USER-4 ghi chú) | — | issue ở open-silk | — | ☐ |
| LOI-1 | Báo open-silk: `GET /…/:id` với id không phải số trả **500** (nên 400 / 404); ô bool trong form web-shell bị canh giữa. Test ghi nhận ở `apps/api/test/quay.test.ts` | — | issue / PR ở open-silk | — | ☐ (cần đồng ý mở issue) |
| P1-10 | API chạy trên Universal App Runner của lõi: `createServer`, module `kiot` khai bằng `defineModule`, job migrate cài module <!-- [2026-12-14 09:37 PM Johnny Chu - Chu Hoàng Anh] P1-10 --> | P1-2, lõi ≥ 0.8.1 | bản thật chưa cài module ⇒ không khởi động; đã cài ⇒ ready 200; đóng êm | `pnpm test` (`runner.test.ts`) + diễn tập ảnh Docker | ☑ verified — 69 / 69; nâng từ ảnh cũ giữ dữ liệu, dừng ảnh thoát 0 |
| P1-11 | Đề xuất lõi: `@bizcity/module-sdk` mở `defineEntity` / `field` / `defineScreen` / `defineDocumentType` để `modules/*` thôi import `@bizcity/platform` (SC-STD-7) | P1-10 | `standard-check` 0 cảnh báo | ở open-silk | ☐ chờ open-silk #723 (đã mở 2026-12-15); `StatusGroup` SDK đã có, đổi cùng lúc <!-- [2026-12-15 01:39 PM Johnny Chu - Chu Hoàng Anh] P1-11 — chủ đồng ý mở issue --> |
| P1-7 | Đưa open-kiot vào ma trận app của lõi (`open-silk/tools/ma-tran-app.mjs`) | P1-3 | `pnpm run ma-tran -- --kiot …` ở open-silk chạy được | ở open-silk | ☐ (PR sang open-silk, cần đồng ý) |
| P1-8 | Lên `0.8.0-beta.1` (zod 4) khi lõi phát hành **và** open-ketoan đã lên (ADR-0003 §Nâng lõi) | lõi phát hành beta.1; open-ketoan #831 merge | chỉ đổi phiên bản + `opensilk.lock.json`, test đủ | `pnpm kiem-loi && pnpm test` | ☐ chờ lõi |
| P1-6 | Ảnh docker API (`docker/api.Dockerfile`) + job `db-migrate` (profile `api`), API chạy `DB_SET_ROLE=kiot_app` | P1-2 | `docker compose up` → ready 200 | `COMPOSE_PROFILES=api docker compose up -d --build && curl 127.0.0.1:8131/api/v1/system/health/ready` | ☑ verified — nhánh `p1/nen-cho-dev`: migrate exit 0, ready 200, không khoá ⇒ 401. Nợ N-6: chạy bằng tsx, chưa biên dịch JS |
| P1-5 | Selfcheck nâng cấp (`tests/conformance/luat-ma.mjs`): RLS-1 bảng theo đơn vị bật RLS ép buộc; SO-1 bảng sổ có trigger chặn UPDATE / DELETE; TIEN-1 cấm `parseFloat` / `toFixed` / `Math.round` trong mã nghiệp vụ; HDR-1 bản quyền + `@bizcity-layer`; DAI-1 ≤ 200 dòng; ZOD-34; `tools/so-migration.mjs` | P1-2 | 0 nợ mới | `node tests/conformance/selfcheck.mjs` | ☑ verified — mỗi luật bắt đúng mẫu thử sai (5/5), mã hiện tại đạt |

## P2 — Danh mục & mô hình bán lẻ

| PR | Nội dung | Phụ thuộc | Tiêu chí đạt | Lệnh kiểm | Trạng thái |
|---|---|---|---|---|---|
| P2-1 | `retail-kernel`: `priceLine`, `sumLines`, `cumulativeRefunds` (26/12 → `partialRefunds`, luật A, R0-MONEY <!-- [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY -->), `taxCodeOf`, số thập phân chuỗi ↔ bigint (ADR-0011) | P1-1 | Mọi `G-L*` + `ketoan/*` chạy bằng Vitest | `pnpm test` | ☑ verified — 12 test (golden tự nạp mọi fixture, biên: KCT/0%, mũ/hex, CK > tiền, 3,5%, trả vượt, > 2^53); G-L05 để `todo` cho P2-3 |
| P2-2 | Danh mục `local` qua `@bizcity/catalog` (item, mã, ĐVT, kho) + lớp ghi đè `kiot.*` | P1-4 | Bán được không cần Ketoan (dữ liệu mẫu) | `pnpm test` | ☐ |
| P2-3 | Bộ giải giá DM14 + bảng giá theo shop | P2-1, P2-2 | 10 ca G-L05 | `pnpm test` | ☐ |
| P2-4 | Chế độ `ketoan`: bản sao bằng `syncReceiver` từ `/api/v1/sync/:axis` + feed giá; cờ `data_authority`; từ chối ghi trường chủ | P2-2 | G17, G18 | `pnpm test` (Ketoan giả có chủ đích + một lần với Ketoan thật) | ☐ |
| P2-5 | Lược đồ bán: `kiot_sale*`, `kiot_stock_move` (chỉ thêm), `kiot_shift`, `defineDocumentType kiot.sale` | P1-5 | Trigger chỉ thêm; RLS | `pnpm test` | ☐ |

## P3 — Checkout một cửa hàng (nửa đầu lát dọc)

| PR | Nội dung | Phụ thuộc | Tiêu chí đạt | Lệnh kiểm | Trạng thái |
|---|---|---|---|---|---|
| P3-1 | Action `kiot.sale.quote` (máy chủ tính tổng) + `kiot.sale.confirm` (một transaction: sale + dòng + thanh toán + chuyển động + chứng từ + outbox) | P2-1, P2-5 | G01, G06, G08, G09 trên PG thật | `pnpm test` | ☑ verified 2026-12-15 — 9 test HTTP + CSDL thật (G01, G06, G08, G09 hai tầng), 6 test thuần; đột biến: bỏ cả 3 lớp chống tranh chấp ⇒ 2 test G09 đỏ <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> |
| P3-2 | Màn bán React (tái dùng theo ma trận 03): tìm / quét, giỏ nhiều tab IndexedDB, tiền mặt / chia tiền, **khoá ý định** truyền vào `createHttpCall` | P3-1, P0-R5 | E2E: bấm đôi → một đơn; reload giữa chừng → gửi lại cùng khoá | Playwright | ◐ một phần — phần máy chủ xong (tìm hàng, danh sách, xem đơn, quầy của tôi: #71); màn bán chạy trên API thật, E2E 14/14 (#79) <!-- [2026-12-27 11:59 AM Johnny Chu - Chu Hoàng Anh] TICH-HOP-2 -->; còn khách, ghi nợ, giảm tay, nguồn bán, ghi chú <!-- [2026-12-27 11:51 AM Johnny Chu - Chu Hoàng Anh] TICH-HOP-1 --> |
| P3-3 | In hoá đơn 80 mm + trang tra một mã (biên nhận → sale → chuyển động → trạng thái kế toán) | P3-1 | Ảnh + test | Playwright | ◐ một phần — bill 80 mm, in lại, danh sách và xem đơn chạy trên API thật (#82); còn trang tra một mã tới trạng thái kế toán <!-- [2026-12-27 12:35 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-3 --> |
| P3-4 | Quyền thu ngân (sửa giá, giảm giá, huỷ) kiểm ở máy chủ | P3-1 | G25 | `pnpm test` | ☑ xong — giảm tay, quà tay, đổi giá (#74) và huỷ đơn (#84) đều kiểm quyền ở máy chủ <!-- [2026-12-27 12:35 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-3 --> |

<!-- [2026-12-26 09:45 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — cổng chặn từ lượt nghiên cứu R0 (26/12/2026); không đổi trạng thái hàng nào -->

**Cổng (R0, 26/12/2026):** P3-2 ← B01 (React 18.3.1 / peer web-shell), B02 (Q-R0-4), B03 (Q-R0-1) — B02, B03 đã mở 26/12; B01 đã đo (3 chỗ phải sửa, [10](../research/10-r0-2-react18-spike.md)) <!-- [2026-12-26 11:11 PM Johnny Chu - Chu Hoàng Anh] R0 --> · P3-3 ← B02, B04 (dòng thuế trên bill, Q-R0-2) · P3-4 ← B02. Chi tiết: mục "R0 — làm mới nghiên cứu 26/12/2026" cuối tệp.

## P4 — Cổng kế toán (nửa sau lát dọc)

| PR | Nội dung | Phụ thuộc | Tiêu chí đạt | Lệnh kiểm | Trạng thái |
|---|---|---|---|---|---|
| P4-1 | `AccountingPort` + mapper `kiot.sale` → `sale` (payments trong sale, `offsets`), kiểm trước khi gửi; máy trạng thái giao thuần có vector | P3-1 | Đơn mẫu ra đúng `ban-hang.json` (trừ khoá / số phiếu) | `pnpm test` | ☑ xong phần thuần (#72) — đối chứng với module pos; khoá phiếu trả là `kiot.return:`, ADR-0008 bổ sung ở P4-2 <!-- [2026-12-27 11:51 AM Johnny Chu - Chu Hoàng Anh] TICH-HOP-1 --> |
| P4-2 | `KetoanApiAdapter` (`/documents/batch`, preflight, status, tenant) + worker subscriber, lùi luỹ thừa + ngắt mạch theo shop | P4-1 | G10–G14 với Ketoan thật cục bộ (docker) | `pnpm test:it` | ☑ xong — hàng đợi riêng, gửi đúng một lần, ngắt mạch theo cửa hàng (#86, #104); thử với Kế toán thật dựng riêng 7/7, chạy tay, không có run_id <!-- [2026-12-27 03:40 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-4 --> |
| P4-3 | Màn hàng đợi gửi (`defineScreen`): lọc theo trạng thái, gửi lại, tạm dừng shop | P4-2 | Ảnh + test | Playwright | ◐ một phần — hàng đợi có lọc, gửi lại, tạm dừng (#109); gửi chuyển tiền, chuyển kho (#124), thu nợ (#136), đổi hình thức thu (#143), xuất điều chỉnh, kiểm kê, lô chuyển kho (#151); form nhập khoá API (#129); kéo danh mục, xác nhận chuyển tiền (#148). Chưa gửi: chênh lệch két, hàng mất, lô của dòng bán <!-- [2026-12-27 08:55 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-7 --> |
| P4-4 | Selfcheck kết nối (cấu hình, `/tenant`, quyền khoá, ánh xạ, preflight 5 đơn, tuổi hàng đợi, lệch giờ) | P4-2 | G15, G16, G29 | `pnpm kiot:selfcheck` | ☑ xong — `pnpm kiot:selfcheck` và đối soát một ngày (#109); biên nhận với Kế toán thật dựng riêng 8/8, phạm vi một phần, còn ở máy phát triển <!-- [2026-12-27 03:40 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-4 --> |

<!-- [2026-12-26 09:45 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — cổng chặn từ lượt nghiên cứu R0 (26/12/2026); không đổi trạng thái hàng nào -->

**Cổng (R0, 26/12/2026):** P4-1 ← B04 (Q-R0-2, Q-R0-3), B05 (Q-R0-6), C-04, B02 · P4-2 ← Q-R0-7 (tra trạng thái theo docKey), B06 (Q-R0-5, chỉ để hiểu `SD-HOLD`), B02 · P4-3 ← P4-2, B02 · P4-4 ← Q-R0-7, C-04. Hợp đồng nháp: [docs/contracts/ACCOUNTING-PORT-v0-DRAFT.md](../contracts/ACCOUNTING-PORT-v0-DRAFT.md).

## P5–P8 (chia PR khi tới lượt)

| Phase | Hạng mục chính | Chặn bởi |
|---|---|---|
| P5 | `kiot.return.*` (hoàn từng phần luật A + tách thuế tiền hoàn, hạn 3 ngày làm việc, quyền), đổi hàng = `offsets`; ca có đếm tiền; quỹ két | Lát dọc | <!-- [2026-12-27 10:12 AM Johnny Chu - Chu Hoàng Anh] POS-CA --> Ca: ◐ POS-CA — mở ca, chốt ca đếm két theo mệnh giá, bắt buộc mở ca trước khi bán (`kiot.ca.*`, migration 0207, Silk `retail.shift-cash`). <!-- [2026-12-27 10:44 AM Johnny Chu - Chu Hoàng Anh] POS-TR --> Trả: ◐ POS-TR — phiếu trả hàng (`kiot.return.prepare|create|list`, migration 0208, Silk `retail.sale-return`): trả từng phần luật A + tách thuế, hạn trả ngày lịch (`bizcity.kiot.return_days`, mặc định 3), trả quá hạn cần `kiot:tra-hang-duyet` + ghi chú, quà tay, hàng về kho quầy nhận trả, tiền hoàn vào số liệu ca. Chưa: đổi hàng (đối trừ), hàng lỗi ⇒ kho hàng trả lại, yêu cầu duyệt quá hạn hai bước, khác cửa hàng cùng MST, chặn đơn có MST, quà theo khuyến mại, hoá đơn điều chỉnh, phiếu chi, xuất Excel. Chưa: thu nợ trong ca, thu hộ giao hàng, chuyển quỹ trong ca, chặn/ép chốt ca, cảnh báo, bút toán chênh lệch két, sổ ca, in báo cáo ca |
| P6 | Nơi nhận `order_request` (pending → confirmed → sale), sự kiện trạng thái về Cake | ORDER-FLOW Chấp nhận + đường trung lập (C-10) |
| P7 | Cấp phát instance qua Open-Setup, 2 instance + 2 shop, sao lưu / phục hồi, số đo | API cấp phát ở open-setup (C-12) |
| P8 | Trích dữ liệu cũ, bóng, đối soát, chuyển từng shop, rollback, thí điểm 10 ngày | P5 + ADR-0010 Chấp nhận + cách tắt module `pos` theo tenant |
| P-OFF | Máy bán ngoại tuyến | Số đo nhu cầu (ADR-0007) |

<!-- [2026-12-26 09:45 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — cổng chặn từ lượt nghiên cứu R0 (26/12/2026); không đổi trạng thái hàng nào -->

**Cổng (R0):** P8 ← B07 (Q-R0-10: công tắc "shop đã chuyển sang Kiot" ở Kế toán).

## Tài liệu thiết kế còn nợ (brief §13 "Nhóm thiết kế")

`docs/architecture/10…60`, `docs/contracts/` (Zod / JSON schema `kiot.sale`, `kiot.sale_return`, biên nhận kế toán): viết trong P1-1 / P2-5 / P4-1, khi ADR đã Chấp nhận. Không viết trước để tránh tài liệu lệch mã.

## R0 — làm mới nghiên cứu 26/12/2026

<!-- [2026-12-26 09:45 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — cổng chặn từ lượt nghiên cứu R0 (26/12/2026); không đổi trạng thái hàng nào -->

Nguồn chung: tổng hợp R0 (mốc open-pos `4fe8adb`, open-kiot `49cdb73`, open-ketoan `f17bb61`, open-silk `1fd75d9` / v0.9.15). Không mục nào dưới đây đã xong; ☐ tới khi có commit + lệnh + exit code. Ngày 26/12 xong R0-1…R0-5 và P1-R (cột trạng thái ghi PR + commit). <!-- [2026-12-26 11:11 PM Johnny Chu - Chu Hoàng Anh] R0 -->

| Mục | Nội dung | Chờ | Đạt khi | Trạng thái |
|---|---|---|---|---|
| R0-1 | Làm mới tài liệu nghiên cứu (nhánh `docs/r0-open-pos-inheritance`): research 00–08, CONFLICTS, CAPABILITY-MAP, `docs/contracts/`, `docs/dac-ta-nghiep-vu/`, catalog 07 | chủ duyệt PR | PR merge | ☑ merge #52 (c16a9b8) <!-- [2026-12-26 11:11 PM Johnny Chu - Chu Hoàng Anh] R0 --> |
| R0-2 | Cổng B01 React: spike `tsc` trên bản chép model `@tgs/pos-core` với React 18.3.1; thay `useEffectEvent` (`SaleScreen.tsx:1,256`) | Q-R0-1 (chép mã) | `tsc` exit 0, ghi số lỗi | ☑ đo 26/12: pos-core 512/512 test, typecheck 0 lỗi khi có lib DOM; UI trên React 18.3.1 còn 3 lỗi typecheck + 3 test hỏng — [10-r0-2-react18-spike](../research/10-r0-2-react18-spike.md). Cổng mở khi P3-2 sửa 3 chỗ <!-- [2026-12-26 11:11 PM Johnny Chu - Chu Hoàng Anh] R0 --> |
| R0-3 | Cổng B02 ghim lõi: xem P1-R | Q-R0-4 | `pnpm kiem-loi` PASS | ☑ xem P1-R <!-- [2026-12-26 11:11 PM Johnny Chu - Chu Hoàng Anh] R0 --> |
| R0-4 | Cổng B03 giấy phép: ghi CAU-HOI-P0 Q11 = A vào ADR-0006; LICENSE + NOTICE ở open-pos (thay P0-R5) | Q-R0-1 | ADR-0006 sửa; LICENSE có ở open-pos | ☑ ADR-0006 mục 5 (#55, 92c8ccd); open-pos LICENSE (open-pos #304, f02cc3a) <!-- [2026-12-26 11:11 PM Johnny Chu - Chu Hoàng Anh] R0 --> |
| R0-5 | Cổng B04 tiền: vector vàng hai ca (1.104,6 @10%; hoàn 100 / 3) ghi `ketoan_differs`; sửa ADR-0011 §2 + `money.ts:4` | Q-R0-2, Q-R0-3 | fixture + test có, kỳ vọng theo quyết định | ☑ #54 (91359f4): G-R01…G-R03, G-L03 legacy_differs, ADR-0011 Bổ sung; Kiot theo hẳn Kế toán nên không cần nhãn ketoan_differs <!-- [2026-12-26 11:11 PM Johnny Chu - Chu Hoàng Anh] R0 --> |
| R0-6 | Cổng B05 thanh toán: thiết kế cột mã lần thu `collection_id` cho `kiot_sale_payment` | Q-R0-6 | migration nháp + ADR-0008 ghi | ☐ |
| R0-7 | Cổng B06 Store Day: resolver gộp `pos:` + `kiot.sale:` ở open-ketoan (Lane 1) | Q-R0-5, L1-H4 | test KI-09 qua ở Kế toán | ☐ |
| R0-8 | Cổng B07 một người ghi: công tắc shop đã chuyển sang Kiot ở Kế toán | Q-R0-10 | có cờ + test ở open-ketoan | ☐ |
| R0-9 | Cổng B08 khung tri thức open-pos: vào Open BA (`library/repos.json`, SOURCE_REPOS, daily-scoreboard), retrofit `.github/`, `AGENTS.md`, `docs/silk/` chế độ shadow | Q-R0-8, Q-R0-9 | open-pos có trong Open BA | ☐ |
| R0-10 | Route tra trạng thái theo danh sách docKey ở open-ketoan (hoặc đối soát theo ngày) | Q-R0-7 | route + test ở Kế toán, hoặc ADR-0008 ghi phương án B | ☐ |
| R0-11 | NT-BH-144 (combo) → Kiot: chỉ vector, hoãn tới P3-3 (bill) + P5 (khuyến mại) | — | vector LUẬT I-0 có ở `tests/golden/` | ☐ |
| R0-12 | Ca native đầu tiên (phiếu kế tiếp, dự kiến NT-BH-150) + một ca đối chứng NO-OP | chủ / Lane 2 mở phiếu | intake receipt + PASS run | ☐ |
| P1-R | Nâng lõi **0.9.15** bằng `upgrade plan` / `apply` của CLI + **đồng bộ `opensilk.lock.json`** (hiện 0.8.1 ≠ package 0.9.0) cùng PR; sửa AGENTS.md / ADR-0003 / CAPABILITY-MAP ghi phiên bản cũ | Q-R0-4 | `pnpm kiem-loi` + `pnpm test` + selfcheck PASS (lệnh + exit) | ☑ #53 (3a3ef12): kiem-loi PASS, test 101/101, selfcheck PASS <!-- [2026-12-26 11:11 PM Johnny Chu - Chu Hoàng Anh] R0 --> |

## SR — Thay Open POS liền mạch, chạy song song (brief 26/12/2026)

<!-- [2026-12-26 11:23 PM Johnny Chu - Chu Hoàng Anh] SR-0 — khối việc từ [11-seamless-replacement](../research/11-seamless-replacement.md); nghiệm thu máy đọc ở docs/nghiem-thu/SR-ACCEPTANCE.json -->

Chủ dự án chốt SR-Q1…Q9 ngày 26/12 (SR-Q1: chờ lõi làm cửa WP-SSO dùng chung, ưu tiên sớm). Không mục nào đã xong. Việc ở lane khác (lõi C-SR-*, open-ketoan K*, open-pos) chỉ ghi để biết chặn; Kiot không sửa repo đó.

| Mục | Nội dung | Chờ | Đạt khi | Trạng thái |
|---|---|---|---|---|
| SR-0 | Rà hiện trạng, ma trận ánh xạ, gap analysis, nghiệm thu máy đọc | — | PR merge | ☐ PR này |
| SR-K1 | Gắn `AUTH_ACTIONS` / `USER_ACTIONS` / `ROLE_ACTIONS`, bỏ `KIOT_DEV_AUTH` ở production (gộp P1-9) | — | test đăng nhập / 401 / đổi mật khẩu | ◐ <!-- [2026-12-26 11:56 PM Johnny Chu - Chu Hoàng Anh] SR-K1 --> d11c4e0: `AUTH_ACTIONS` + `USER_ACTIONS` + `ROLE_ACTIONS` của lõi gắn vào `createKiotServer`; `dang-nhap.test.ts` 5/5 (đăng nhập, me, quyền theo vai, đổi mật khẩu, tách tenant), cả bộ 177/177 máy dev. **Còn thiếu:** chưa đăng ký cổng thư (`registerMailer`) và gốc liên kết (`registerAuthLinkBase`) nên quên mật khẩu / mời chưa gửi thư; lịch dọn `AUTH_JOBS` chưa đăng ký. <!-- [2026-12-27 12:01 AM Johnny Chu - Chu Hoàng Anh] SR-K1B --> Màn đăng nhập web đã nối (SR-K1B): `SignInScreen` / `ChangePasswordScreen` / `SignOutButton` của lõi, phiên trong bộ nhớ + làm mới bằng cookie; build web đạt; chưa chạy thử trên trình duyệt |
| SR-K2 | Lô nhập người dùng Open POS: `users.external_sub = wp:<id>` + gán vai theo bảng ánh xạ được duyệt, có bằng chứng | SR-Q2, C-SR-1 | lô chạy lại không tạo trùng; người dùng đăng nhập không cần tài khoản mới | ☐ |
| SR-K2A | <!-- [2026-12-27 09:47 AM Johnny Chu - Chu Hoàng Anh] SR-K2A --> Một app, hai cách cài (bizcity-platform ADR-0009): mặc định Kiot cài một mình tự quản người dùng / vai; bật theo trục (`bizcity.kiot.authority.users` · `.roles` = app \| erp) thì Open Kế toán cấp quyền qua `kiot.lien-thong.cap-quyen` (khoá máy `kiot:lien-thong-nhan`), áp theo (sub, version), ghi tay ở Kiot bị chặn `AXIS_MANAGED_BY_ERP` | ADR-0009 | test `lien-thong.test.ts` 8/8 + đối chứng (bỏ lớp chặn ⇒ 2 đỏ) | ◐ thiếu: phía Open Kế toán gửi lệnh (CO-4); đăng nhập WordPress cần handler lõi (#1007) — khi có, phiên lấy trần quyền từ `erpSessionPerms`; vai theo chi nhánh chờ lõi điền `branchScope` (CO-2) nên chưa nhận vai có phạm vi; chuyển sang bộ nghe sự kiện của lõi khi có (CO-3) |
| SR-K3 | `kiot_quay` có chi nhánh + kho + người được đứng quầy; `branchOf` + kiểm quầy trên `kiot.sale.*` | C-SR-3, C-SR-4, SR-Q7 | test: thu ngân cửa hàng / quầy khác bị 403 | ◐ <!-- [2026-12-26 11:46 PM Johnny Chu - Chu Hoàng Anh] SR-K3 --> 35a3cf9: `kiot_quay.chi_nhanh`, bảng `kiot_quay_nguoi` (entity `kiot.quay-nguoi`), `branchOf` trên `kiot.sale.quote/confirm` (lõi trả 403 BRANCH_OUT_OF_SCOPE), 403 QUAY_NOT_ASSIGNED; 6 test HTTP, cả bộ 168/168 máy dev. **Còn thiếu:** lõi chưa điền `auth.branchScope` từ gán vai (C-SR-4) nên ở bản thật phạm vi luôn null — test đặt thẳng trong khoá; kho của quầy chưa nối mã kho Kế toán; cắt chuyển SR-K4 chưa theo chi nhánh |
| SR-K4 | `kiot_cutover(shop, state, writer, effective_from)` theo ADR-0010; outbox không gửi khi cửa hàng chưa ở `kiot` | SR-Q3, SR-Q9 | test: shadow không gửi; rollback dừng gửi, không phát lại | ◐ <!-- [2026-12-26 11:38 PM Johnny Chu - Chu Hoàng Anh] SR-K4 --> e89023d: bảng trạng thái + 3 điều kiện vào kiot (`retail-kernel/cutover.ts`, 50 test), cài đặt `bizcity.kiot.cutover` có phiên bản + lý do, `kiot.cutover.get/set`, `kiot.sale.confirm` chặn `CUTOVER_NO_SELL` và gắn `ledger: post\|hold` (7 test HTTP; cả bộ 162/162 máy dev, CI repo bị khoá). <!-- [2026-12-26 11:52 PM Johnny Chu - Chu Hoàng Anh] SR-K4B --> e94acf4: đặt riêng được từng **quầy** (bậc cài đặt `kiot_quay` khai với lõi; quầy không đặt theo cửa hàng), 4 test HTTP. **Còn thiếu:** bậc chi nhánh (`branch`) cần nhà cấp danh mục chi nhánh của lõi; chưa có bộ gửi sổ đọc `ledger`; `effective_from` chưa dùng; người có `settings:write` vẫn ghi thẳng khoá qua `core.settings.set`, bỏ qua bảng chuyển |
| SR-K5 | Khoá API Kế toán chỉ chi nhánh đã chuyển; preflight; `collectionId` cho thu QR / ngân hàng | K4 (C-04) | cửa nạp từ chối chi nhánh chưa chuyển; preflight PASS | ☐ |
| SR-K6 | Đối soát ngày × cửa hàng (doanh thu, thu theo phương thức, trả, công nợ, tồn) trước / sau cắt chuyển | K7, K8 | bảng PASS/FAIL có `run_id` | ☐ |
| SR-K7 | So quyền POS ↔ Kiot trên người dùng thật bằng `authz.shadow` | SR-K2 | báo cáo lệch = 0 hoặc được duyệt | ☐ |
| SR-K8 | Test thuộc tính SI-01 / SI-02 / DI-02 / TS-03 gắn vào nghiệm thu | SR-Q10 | test chạy, mã thuộc tính trong tên | ☐ |
| SR-K9 | Tồn bán được = tồn Kế toán (`inventory/items`, `asOf`) − chuyển động Kiot chưa ghi sổ; `kiot_stock_balance` thành bộ đệm (ADR-0009 Bổ sung 26/12) <!-- [2026-12-26 11:28 PM Johnny Chu - Chu Hoàng Anh] SR-0 — chủ dự án chốt SR-Q1…Q9 ngày 26/12 --> | SR-K5 | test: tồn hiển thị = tồn Kế toán − hàng chờ; đối soát ngày PASS | ☐ |

**Chặn ở lane khác:** lõi C-SR-1…C-SR-7 · open-ketoan K1, K2, K3, K5–K11 · open-silk K4 (C-04) · open-pos `tgs_pos_source_mode` lên main, siết `current_user_can_use_pos()` (SR-Q8, chạm I-0).

## TD — Việc dở khi tạm dừng 28/12/2026

<!-- [2026-12-29 01:12 AM Johnny Chu - Chu Hoàng Anh] TICH-HOP-12 -->

Danh sách nhánh, kết quả test và bước tiếp theo: [TAM-DUNG-2026-12-28](TAM-DUNG-2026-12-28.md). Từng mục còn nợ (98): [NO-PORT-POS](NO-PORT-POS.md).

| Mục | Nội dung | Nhánh | Trạng thái |
|---|---|---|---|
| TD-1 | Ba ca soát chéo: khoá nút Thanh toán khi hoá đơn chờ, ngày Việt Nam, gõ tay mã voucher (POS-UIA-083, 221, 431) | `feat/lane1-soat-cheo-3` | ◐ |
| TD-2 | Hỏi một lần kiểu bày màn bán (POS-SRV-304, 341) | `feat/lane2-kieu-bay` | ◐ |
| TD-3 | Mã phiếu thu, chi nối tiếp theo cửa hàng (POS-SRV-351, 350) | `feat/lane3-ma-thu-chi` | ◐ |
| TD-4 | Ẩn menu Quỹ, logo, menu theo cột (POS-UIB-089, POS-UIA-055, 059) | `lane4/menu-quy` | ◐ |
| TD-5 | Màn chạm (POS-SRV-302, 303, 340), sau TD-4 | `lane4/man-cham` | ◐ |
| TD-6 | Gợi ý giao diện theo dịp (POS-SRV-339); ca lưu mã chi nhánh của quầy (POS-SRV-345) | chưa có | ☐ |
| TD-7 | Thử phần nối Kế toán với Open Kế toán thật | chưa có | ☐ |
