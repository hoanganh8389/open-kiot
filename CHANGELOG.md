# Changelog

## [Unreleased]

### Thêm (biên nhận lượt chạy)

- 2026-12-27 — <!-- [2026-12-27 12:05 AM Johnny Chu - Chu Hoàng Anh] VR-KIOT --> Bộ test chạy bằng `bizcity-test` của lõi (`@bizcity/testing` 0.9.15, `bizcity.test.json`): mỗi lượt có CSDL riêng và manifest máy theo `bizcity_verification_run@1`. Lượt đầu `20261226T170407447Z-736f9893e025f490` (183/183, PASS) chép vào `docs/nghiem-thu/runs/`, gắn vào các mục SR-ACCEPTANCE đang partial. Chạy: `TEST_DATABASE_URL=<máy chủ test> npx bizcity-test run --workers 1`.

### Thêm (SR-K1B — màn đăng nhập web)

- 2026-12-27 — <!-- [2026-12-27 12:01 AM Johnny Chu - Chu Hoàng Anh] SR-K1B --> Web Kiot không còn bắt buộc khoá dev: dùng màn đăng nhập, đổi mật khẩu tạm và nút đăng xuất của lõi (`@bizcity/web-shell/auth-screen`). Vé truy cập chỉ ở bộ nhớ, gặp 401 thì làm mới một lần bằng cookie, tải lại trang khôi phục phiên. Sửa luôn lỗi build có từ trước: `await` ở mức trên cùng trong `main.tsx`.

### Thêm (SR-K1 — đăng nhập thật)

- 2026-12-26 — <!-- [2026-12-26 11:56 PM Johnny Chu - Chu Hoàng Anh] SR-K1 --> API Kiot gắn bộ action đăng nhập, người dùng, vai chuẩn của lõi (`core.auth.*`, `core.users.*`, `core.roles.*`). Khoá dev `KIOT_DEV_AUTH` vẫn chỉ cho máy dev. Chưa có cổng thư nên quên mật khẩu / mời chưa gửi thư.

### Thêm (SR-K4B — cắt chuyển theo quầy)

- 2026-12-26 — <!-- [2026-12-26 11:52 PM Johnny Chu - Chu Hoàng Anh] SR-K4B --> Trạng thái chuyển đổi Open POS → Kiot đặt được riêng từng quầy: Kiot khai bậc cài đặt `kiot_quay` với lõi; `kiot.cutover.get/set` nhận `quay` và trả `scope`; đơn bán đọc ở quầy của đơn. Sợi `retail.store-cutover` 0.2.0 (R06).

### Thêm (SR-K3 — quầy theo chi nhánh và người đứng quầy)

- 2026-12-26 — <!-- [2026-12-26 11:46 PM Johnny Chu - Chu Hoàng Anh] SR-K3 --> `kiot_quay` có chi nhánh; bảng `kiot_quay_nguoi` (màn "Người đứng quầy"). `kiot.sale.quote` / `confirm` khai `branchOf` để lõi so với phạm vi chi nhánh của người gọi (403 `BRANCH_OUT_OF_SCOPE`); quầy đã gán người thì người khác bị 403 `QUAY_NOT_ASSIGNED`. Sợi Silk `retail.counter-scope` 0.1.0. Phạm vi chi nhánh do lõi điền từ gán vai chưa có (C-SR-4).

### Thêm (SR-K4 — một người ghi theo cửa hàng)

- 2026-12-26 — <!-- [2026-12-26 11:38 PM Johnny Chu - Chu Hoàng Anh] SR-K4 --> Trạng thái chuyển đổi native · legacy · shadow · frozen · kiot · rollback trong `retail-kernel` (`checkTransition`, `capabilitiesOf`); vào `kiot` phải khai ca Open POS đã đóng, 0 đơn chờ ghi sổ và mã lượt đối soát (SR-Q5). Cài đặt `bizcity.kiot.cutover` dùng `setSetting` của lõi (phiên bản + lý do). Action `kiot.cutover.get` / `kiot.cutover.set`; `kiot.sale.confirm` từ chối `CUTOVER_NO_SELL` và gắn `ledger: post|hold` vào sự kiện. Sợi Silk `retail.store-cutover` 0.1.0 (tạo bằng lệnh tạo sợi của Platform). Còn bậc tenant, chưa theo cửa hàng.

### Tài liệu (SR — thay Open POS liền mạch)

- 2026-12-26 — <!-- [2026-12-26 11:23 PM Johnny Chu - Chu Hoàng Anh] SR-0 --> Rà hiện trạng theo brief "Seamless POS Replacement & Parallel Operation": `docs/research/11-seamless-replacement.md` (ma trận ánh xạ 10 khái niệm, bốn chế độ theo cửa hàng, gap analysis theo lane, 8 tiêu chí), báo cáo nguồn F/G/H, nghiệm thu máy đọc `docs/nghiem-thu/SR-ACCEPTANCE.json`, khối BACKLOG SR. ADR-0006 ghi quyết định một động cơ tiền (chủ dự án 26/12). Chưa code.

### Tài liệu (giấy phép open-pos)

- 2026-12-26 — <!-- [2026-12-26 10:55 PM Johnny Chu - Chu Hoàng Anh] R0 Q-R0-1 --> Ghi quyết định giấy phép (câu 11 CAU-HOI-P0, 01/12) vào ADR-0006 mục 5, 03 L-1, BACKLOG P0-R5 — trước đây chỉ có ở bảng câu hỏi. open-pos thêm `LICENSE` GPL-2.0-or-later (PR #304). P3-2 không còn bị chặn bởi giấy phép.

### Đổi (tiền — cùng số với Kế toán)

- 2026-12-26 — <!-- [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — Q-R0-2 / Q-R0-3, chủ dự án duyệt 26/12 --> `priceLine` tách thuế từ thành tiền **chưa làm tròn** như `lineMoney` của open-ketoan (1.104,6 gồm 10% ⇒ net 1.004, trước 1.005). `cumulativeRefunds` (luỹ kế) thay bằng `partialRefunds` — luật A của `refundFor`: lần trả nốt nhận phần còn lại (100đ bán 3 ⇒ 33 · 33 · 34). Số lượng trả 0 nay là lỗi. Golden thêm `tests/golden/rule/` (G-R01…G-R03); G-L03 mang `legacy_differs: true`, giữ số hệ cũ ở khoá `legacy`; kind `refund_cumulative` đổi tên `refund_partial`. ADR-0011 có Bổ sung 26/12. Biên nhận intake `docs/silk/intake/R0-MONEY.json` (EVOLVE `retail.line-money`).

### Đổi (lõi 0.9.15)

- 2026-12-26 — <!-- [2026-12-26 10:44 PM Johnny Chu - Chu Hoàng Anh] P1-R — R0 Q-R0-4, chủ dự án duyệt 26/12 --> Lên lõi open-silk **0.9.15** (từ 0.9.0) bằng `bizcity upgrade plan/apply` của CLI 0.9.15: chín ghim `@bizcity/*` ở năm workspace; đồng bộ `opensilk.lock.json` (còn ghi 0.8.1 từ trước UIU-08) với sha256 của `SHA256SUMS`; `pnpm-lock.yaml` theo `pnpm install`. Phụ thuộc chung (zod 4.6.7, kysely 0.28.20, fastify 5.12.8, fastify-type-provider-zod 7.0.0, pg 8.13.1) không đổi. Hai test kỳ vọng chuỗi phiên bản lõi sửa sang 0.9.15. Từ bản này `bizcity tool run` (intake, silk.gate…) chạy được ở repo.
- Nợ **NO-TEST-1** đã có tên: `apps/api/test/ton-kho.test.ts` làm worker vitest thoát bất thường ở lần chạy cả bộ trên lõi 0.9.0 (100/101, 1 lỗi "Worker exited unexpectedly"); chạy riêng tệp này 3 lần đều 5/5. Chưa sửa.

### Đổi (lõi 0.9.0)

- 2026-12-16 — <!-- [2026-12-16 12:41 PM Johnny Chu - Chu Hoàng Anh] UIU-08 (open-silk PHASE-009) --> Lên lõi open-silk **0.9.0** (từ 0.8.1): chín ghim `@bizcity/*` ở `package.json`, `apps/api`, `apps/web`, `modules/ban-hang`, `modules/quay` + `pnpm-lock.yaml`, làm bằng `bizcity upgrade plan` → `apply`. Hai test ghim phiên bản lõi (`authz.test.ts`, `khung-api.test.ts`) đổi kỳ vọng 0.8.1 → 0.9.0 như các lần lên lõi trước. Không đổi mã sản phẩm. Test 101/101 trước và sau.

### Thêm (OpenSilk Lint)

- 2026-12-15 — <!-- [2026-12-15 06:24 PM Johnny Chu - Chu Hoàng Anh] LINT-16 --> open-kiot nhận OpenSilk Lint (`bizcity_lint@1`, bizcity-platform PHASE-010): chính sách `bizcity.lint.json`, sổ nợ `tools/lint/no.json` (rỗng), `tools/kiem-lint.mjs`. `pnpm test` chạy Lint trước vitest; quét riêng: `pnpm lint:opensilk`. Năm luật chỉ cảnh báo, không chặn; thiếu `../bizcity-platform` thì in SKIP (không phải đạt). Khối chỉ dẫn chung trong `AGENTS.md` đồng bộ lại theo mẫu. Không đổi mã sản phẩm.

### Ghi nợ

- 2026-12-15 — <!-- [2026-12-15 02:51 PM Johnny Chu - Chu Hoàng Anh] NO-TEST-1 — ghi nợ theo yêu cầu chủ dự án, làm sau --> BACKLOG thêm **NO-TEST-1**: một test đỏ một lần chưa rõ nguyên nhân khi làm P3-1b; làm sau.

### Thêm (chính sách tồn theo cửa hàng — P3-1b)

- 2026-12-15 — <!-- [2026-12-15 02:46 PM Johnny Chu - Chu Hoàng Anh] P3-1b --> Khoá cài đặt `bizcity.kiot.stock_policy` (registry cài đặt của lõi, phạm vi đơn vị): `block` (mặc định, chặn bán quá tồn) hoặc `allow_negative` (cho bán âm, ADR-0009 §2). `kiot.sale.confirm` đọc khoá này thay cho hằng cố định.
- `GET /api/v1/kiot/cai-dat/chinh-sach-ton` (`kiot.stock-policy.get`) và `PUT` cùng đường (`kiot.stock-policy.set`, quyền `kiot:ton-kho-sua`, bắt buộc lý do + `Idempotency-Key`). Ghi qua `setSetting` của lõi: có phiên bản, lý do, nhật ký. Module `kiot` 0.1.4 → **0.1.5**.
- **Khi triển khai phải chạy job migrate** (nâng module). Không có migration mới; cửa hàng chưa đặt khoá vẫn là `block` như trước.
- Kiểm: 101 / 101 test trên Postgres thật, 6 lần liền; một lần chạy trước đó có 1 test đỏ không lặp lại, chưa bắt được tên. Đột biến cố định `block` ⇒ 2 test đỏ.

### Thêm (màn giá bán + thuế suất — P2-6)

- 2026-12-15 — <!-- [2026-12-15 02:29 PM Johnny Chu - Chu Hoàng Anh] P2-6 --> Hai màn + API sinh từ `defineEntity` / `defineScreen` của lõi: `/api/v1/kiot/hang-ban` (mã thuế KCT / R00 / R05 / R08 / R10, cờ hàng chính) và `/api/v1/kiot/gia` (giá gồm VAT theo ĐVT; `kho` rỗng = giá công ty, mã kho = giá chi nhánh). Quản lý sửa (`kiot:danh-muc-sua`), thu ngân chỉ xem.
- Máy chủ kiểm: mặt hàng có thật và còn dùng; ĐVT là ĐVT gốc hoặc ĐVT quy đổi còn dùng của mặt hàng; một giá cho mỗi (mặt hàng, ĐVT, phạm vi), một dòng thuế cho mỗi mặt hàng.
- Migration **0204**: thêm `id`, `created_by` cho `kiot_hang_ban`, `kiot_gia`, khoá chính chuyển sang `id`, khoá cũ thành UNIQUE. Module `kiot` 0.1.3 → **0.1.4**.
- **Khi triển khai phải chạy job migrate** (migration 0204 + nâng module).
- Kiểm: 97 / 97 test trên Postgres thật, hai lần liên tiếp; đột biến bỏ kiểm ĐVT ⇒ 2 test đỏ.

### Thêm (nhập tồn đầu kỳ / kiểm kê — P3-1c)

- 2026-12-15 — <!-- [2026-12-15 02:20 PM Johnny Chu - Chu Hoàng Anh] P3-1c --> `POST /api/v1/kiot/ton-kho/kiem-ke` (`kiot.stock.count`, bắt buộc `Idempotency-Key`): nhập **số đếm** từng mặt hàng ở một kho; máy chủ khoá số dư, tính chênh, ghi chuyển động (lần đầu ở kho ⇒ `opening`, sau ⇒ `adjust`), đặt số dư = số đếm, phát `kiot.stock.counted`. Số dư luôn = tổng chuyển động.
- Quyền mới `kiot:ton-kho-sua` (rủi ro cao, vai quản lý); `bizcity.authz.json` sinh lại. Module `kiot` 0.1.2 → **0.1.3**.
- **Khi triển khai phải chạy job migrate** (nâng module). Không có migration mới.
- Kiểm: 89 / 89 test trên Postgres thật, hai lần liên tiếp; đột biến bỏ bước đặt số dư ⇒ 5 test đỏ.

### Thêm (bán hàng ở máy chủ — P3-1)

- 2026-12-15 — <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> `POST /api/v1/kiot/ban-hang/bao-gia` (`kiot.sale.quote`): máy chủ tính tiền từ giá DM14 + thuế, làm tròn từng dòng (ADR-0011). Máy khách không gửi tiền dòng / tổng.
- `POST /api/v1/kiot/ban-hang` (`kiot.sale.confirm`, bắt buộc `Idempotency-Key`): một giao dịch ghi đơn, dòng, thanh toán, chuyển động kho, đầu phiếu `kiot.sale`, phiên bản chứng từ và sự kiện `kiot.sale.confirmed` vào outbox. Gửi lại cùng khoá ⇒ cùng biên nhận. `expected_total` lệch ⇒ `PRICE_CHANGED`.
- Kho: chặn bán âm (`STOCK_INSUFFICIENT`), khoá số dư theo thứ tự mã hàng và câu trừ tồn tự kiểm đủ tồn. Chiết khấu / quà cần quyền `kiot:chiet-khau-sua`.
- Migration **0203** `kiot_hang_ban` (mã thuế, hàng chính) + `kiot_gia` (giá công ty / chi nhánh) — lõi `@bizcity/catalog` không giữ giá bán, thuế. Module `kiot` 0.1.1 → **0.1.2** (manifest khai thêm hai action).
- **Khi triển khai phải chạy job migrate** (migration 0203 + nâng module). Chưa có màn giá / nhập tồn: khai bằng SQL (P2-6, P3-1c).
- Kiểm: 84 / 84 test trên Postgres thật (hai lần liên tiếp); đột biến bỏ cả ba lớp chống tranh chấp ⇒ 2 test G09 đỏ.

### Đổi (ảnh API chạy JS đã biên dịch)

- 2026-12-15 — <!-- [2026-12-15 01:49 PM Johnny Chu - Chu Hoàng Anh] P1-6b --> Ảnh `docker/api.Dockerfile` hai tầng: biên dịch retail-kernel, module, API ra JS rồi chạy `node --conditions=kiot-dist dist/main.js`; tầng chạy chỉ có phụ thuộc production (bỏ tsx, typescript). Ảnh 440 → 349 MB. `tsx` chuyển sang devDependencies; thêm `pnpm build`, `start` = JS, `migrate:dist`. Job `db-migrate` chạy `dist/migrate.js`.
- Module `kiot` 0.1.0 → **0.1.1**: mã trong `modules/` đổi từ TS sang JS nên mã hash đổi, lõi chỉ nhận khi tăng phiên bản.
- **Khi triển khai phải chạy job migrate** (nâng module 0.1.0 → 0.1.1). Bỏ qua ⇒ API mới không khởi động: `UAR_MODULE_NOT_INSTALLED`.
- **Lùi về ảnh cũ:** chạy job migrate của ảnh cũ trước (ghi lại module 0.1.0), rồi mới chạy API cũ. Chạy thẳng API cũ trên CSDL đã nâng ⇒ `UAR_MODULE_NOT_INSTALLED`.
- Kiểm: 69 / 69 test trên Postgres thật; selfcheck 62 / 62; ảnh mới: migrate hai lần (lần hai không làm gì), health / ready / about 200, `/api/v1/kiot/quay` không khoá 401, CSDL chưa migrate ⇒ từ chối chạy, dừng thoát 0; diễn tập nâng từ ảnh `main` và lùi lại đều chạy.

### Đổi (API chạy trên Universal App Runner của lõi)

- 2026-12-14 — <!-- [2026-12-14 09:37 PM Johnny Chu - Chu Hoàng Anh] P1-10 --> API lắp bằng `createServer` của `@bizcity/server` thay cho Fastify tự dựng. Miền Kiot khai thành module `kiot` 0.1.0 (`modules/bizcity.module.json`). Thêm được: đóng êm khi nhận SIGTERM / SIGINT, mã yêu cầu + log chuẩn, màn Phân hệ (`core.module.*`), tự sửa (`core.repair.*`), kiểm module lúc khởi động.
- **Khi triển khai phải chạy job migrate** (không có migration mới, nhưng job nay cài module). Bỏ qua ⇒ API bản thật không khởi động: `UAR_MODULE_NOT_INSTALLED`. Lùi về ảnh cũ trên cùng CSDL vẫn chạy.
- **Đổi khuôn trả lời:** `/api/v1/system/health/ready` khi chưa sẵn sàng trả mã `NOT_READY` với `details.checks` (trước: `SCHEMA_NOT_READY` với `details.pending`); khi đạt có thêm `status`, `state`, `checks`, bỏ `schema`. `/health` vẫn có `app`, `version`.
- `/metrics` chỉ mở khi đặt `METRICS_TOKEN`.
- Còn nợ: `modules/*` vẫn import `@bizcity/platform` (SC-STD-7, 1 cảnh báo) vì SDK chưa mở `defineEntity` / `defineScreen` / `defineDocumentType`.
- Kiểm: 69 / 69 test trên Postgres thật; diễn tập ảnh Docker: CSDL từ ảnh cũ ⇒ API mới từ chối chạy trước job, chạy được sau job, dữ liệu giữ nguyên, dừng thoát 0.

<!-- [2026-12-14 08:45 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC-CORE -->
- Tài liệu nghiệp vụ từ một link: trang dẫn `AI-DOC-TRUOC-KHI-VIET-TAI-LIEU-NGHIEP-VU/` và bảng "Mở gì trước" ở README; dùng khuôn 20 mục chung ở open-silk, trang này chỉ khai nguồn riêng của repo.

### Đổi (lõi Open Silk 0.8.1 — bản chính thức)

- 2026-12-14 — <!-- [2026-12-14 08:43 PM Johnny Chu - Chu Hoàng Anh] CLL-06 — lõi 0.8.1 --> Gói lõi `@bizcity/*` 0.8.0-beta.10 → **0.8.1** (tarball của bản phát hành). Từ 0.8.0, `fastify` / `kysely` / `zod` / `pg` là peer dependency của lõi; app đã khai sẵn đúng phiên bản nên cây vẫn một bản lõi, một bản mỗi thư viện.
- **Khi triển khai phải chạy job migrate:** lõi thêm ba migration 0024 (hướng dẫn, mẫu in), 0025 (số serial mặt hàng), 0026 (quyền của phiên cấp ngoài). Chưa chạy ⇒ `/health/ready` trả 503.
- `opensilk.lock.json` ghim 0.8.1 bằng sha256 của SHA256SUMS bản phát hành. Hai test đổi số phiên bản lõi mong đợi.
- **Sửa ảnh API:** `docker/api.Dockerfile` thiếu `modules/ban-hang/package.json` ⇒ API trong ảnh dừng ngay với `ERR_MODULE_NOT_FOUND @bizcity/platform` (có từ trước, không do lõi mới).
- Kiểm: typecheck, 64 / 64 test (Postgres thật), `selfcheck` PASS, `kiem-loi` PASS, build web và ảnh API. Diễn tập nâng cấp: CSDL dựng và nạp dữ liệu mẫu bằng ảnh beta.10, migrate bằng ảnh 0.8.1 ⇒ số dòng các bảng cũ giữ nguyên, API chạy vai `kiot_app`, `health/ready` đạt. LOI-1 (id không phải số trả 500) vẫn còn ở lõi 0.8.1.

<!-- [2026-12-13 07:48 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->
- Silk Thread (MAT-11): thêm `docs/silk/` (index rỗng), luật Native Silk trong `AGENTS.md`, khối nghiệp vụ trong README; dấu bản đồ khuôn đổi sang `bizcity:skeleton@1`. Chưa trích sợi nào.

### Tài liệu (khuôn bizcity:khung@1)

- 2026-12-13 — <!-- [2026-12-13 02:51 AM Johnny Chu - Chu Hoàng Anh] BAS-12 — khuôn tài liệu --> Khuôn tài liệu chung `bizcity:khung@1`: bảng ánh xạ ở `docs/architecture/README.md`, bản đồ năng lực lõi ở `docs/CAPABILITY-MAP.md`; liên kết canon chung trỏ về bizcity-platform. Không đổi mã.

### Thêm (Lean Code — LCQ-06)

- 2026-12-11 — <!-- [2026-12-11 12:01 AM Johnny Chu - Chu Hoàng Anh] LCQ-06 --> Lean Code ở nấc chỉ báo (bizcity-platform PHASE-005 LCQ-06): `bizcity.code-quality.json` + `tools/lean-code/` (ESLint + SonarJS, jscpd, dependency-cruiser, typescript — ghim, chỉ dev, ngoài workspace) + sổ nợ ban đầu **2 mục** (chờ chủ duyệt). Chưa gắn hook / CI. Cách dùng: `tools/lean-code/README.md`.

### Tài liệu (README-STANDARD)

- 2026-12-08 — <!-- [2026-12-08 12:05 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD --> README viết lại theo chuẩn tám mục của opensilk-growth (mở đầu cho anh em dev, Dual Trust, bảng thời gian mục tiêu, chạy thử 3 lệnh, trụ cột có trạng thái, skill, repo liên quan, liên hệ); trạng thái sửa cho đúng mã (P1 + một phần P2, chưa có màn thanh toán); "Bất biến" và phần kỹ thuật dời xuống dưới. Thêm bản tiếng Anh `README.en.md`. Chỉ tài liệu.

### Đổi (lõi Open Silk 0.8.0-beta.10 — dùng CLI của lõi `@bizcity/cli`, ca `cll:0002`)

- 2026-12-07 — <!-- [2026-12-07 05:27 PM Johnny Chu - Chu Hoàng Anh] CLL-06 (cll:0002) --> Gói lõi `@bizcity/*` 0.8.0-beta.8 → **0.8.0-beta.10** (tarball của bản phát hành). `opensilk.lock.json` ghim beta.10 (sha256 từ SHA256SUMS), thêm `@bizcity/cli` và `@bizcity/server` (phụ thuộc của cli, cùng bản). Cây chỉ có một bản lõi, một bản zod / kysely.
- Thêm `@bizcity/cli` (devDependency): `pnpm core:link <thư mục open-silk>` / `pnpm core:unlink` chạy Kiot trên bản open-silk ở máy dev, qua `bizcity dev link-core` của lõi. `tools/loi-dev.mjs` gọi lệnh đó cho **mọi** gói workspace có lõi (apps/api, apps/web, modules/ban-hang, modules/quay): nối thiếu một gói là app chạy hai bản lõi. Chỉ máy dev, CI ⇒ từ chối; package.json và các tệp khoá không đổi. `pnpm core:tim <từ khoá> --core <thư mục open-silk>` tra lỗi / mã của lõi (`bizcity doctor --tim`).
- Kiểm: typecheck, 64 / 64 test (Postgres thật, có `apps/api/test/loi-dev.test.ts`), `selfcheck` PASS, `kiem-loi` PASS. Thử thật: nối vào bản open-silk `main` build sẵn ⇒ cả apps/api và modules/quay nạp `@bizcity/platform` của bản đó; test chạy trên lõi nối; `core:unlink` ⇒ về bản ghim, git sạch.

### Đổi (lõi Open Silk 0.8.0-beta.8 — bỏ bản chép `ensureAppRole`, ca `cll:0001`)

- 2026-12-07 — <!-- [2026-12-07 12:45 AM Johnny Chu - Chu Hoàng Anh] CLL-06 --> Gói lõi `@bizcity/*` 0.7.7 → **0.8.0-beta.8** (tarball của bản phát hành). Hàm tự viết `ensureAppRole` bị xoá: job migrate và `freshDb` của test gọi `ensureRuntimeRole` của lõi (`@bizcity/platform/db/runtime-role`, open-silk ADR-0013), vẫn theo `KIOT_APP_ROLE`. Cùng quyền như cũ; thêm: kiểm tên trước khi kết nối, câu lệnh dựng bằng `format('%I')`, từ chối vai có sẵn là superuser / BYPASSRLS.
- Cùng lõi: `zod` 3.25.76 → 4.6.7, `kysely` 0.27.4 → 0.28.20, `fastify-type-provider-zod` 4.0.2 → 7.0.0 (bản lõi dùng; hai bản zod làm lỗi kiểm đầu vào thành 500). `opensilk.lock.json` ghim 0.8.0-beta.8 bằng sha256 của SHA256SUMS bản phát hành; bỏ `@bizcity/accounting-contracts` (lõi xoá ở beta.3, app không dùng). `tools/kiem-loi.mjs` nhận phiên bản thử (`-beta.N`). Hai test đổi số phiên bản lõi mong đợi.
- Kiểm: typecheck, 61 / 61 test (Postgres thật), `selfcheck` PASS, `kiem-loi` PASS (tải lại tgz, sha256 khớp).


### Tài liệu (CLL-06 — sổ học năng lực)

- 2026-12-06 — **Sổ học năng lực: quan sát đầu tiên `open-kiot:obs-0001`** (db.runtime-role; <!-- [2026-12-06 09:24 PM Johnny Chu - Chu Hoàng Anh] CLL-06 -->): hàm `ensureAppRole` (`apps/api/src/migrate.ts`) trùng gần nguyên văn với open-cake. Chủ dự án duyệt ca `cll:0001` (CAP-3) ở bizcity-platform; hướng xử lý: ADR-0013 của open-silk: `migrate({ runtimeRole })`; khi lên bản lõi có điểm này, xoá `ensureAppRole`. Chép khối "Lõi trước" + ô "Lõi hay app?" bản `bizcity_core_first@1` 1.3 (thêm dòng CLL; tra lõi bằng `open-silk/tools/tim-loi.mjs`). Chỉ tài liệu, không đổi mã.

### Thêm (P2-2a — danh mục cục bộ)
- 2026-12-02 — <!-- [2026-12-02 01:05 AM Johnny Chu - Chu Hoàng Anh] P2-2a --> Nối gói `@bizcity/catalog` v0.7.7 (phân loại, mặt hàng, ĐVT, cây đơn vị, kho, đối tác): migration `09xx` vào chuỗi migrate, action + màn danh mục vào API / web, quyền `catalog:read` cho thu ngân, `catalog:write` cho quản lý. Lần ghi đầu ⇒ `data_authority` = local cho đơn vị (bất biến S-2). `BIZCITY_INSTANCE` trong `.env.example`.

### Thêm (P2-5 — lược đồ bán)
- 2026-12-02 — <!-- [2026-12-02 12:45 AM Johnny Chu - Chu Hoàng Anh] P2-5 --> Migration `0202_kiot_ban_hang`: `kiot_sale` (doc_ref `kiot.sale:<ULID>`, hai trục trạng thái bán / kế toán, tổng = trước thuế + thuế), `kiot_sale_line` (chụp giá / thuế / ĐVT; SL quy đổi = SL × tỉ lệ; quà 0 đồng), `kiot_sale_payment`, `kiot_stock_move` (có dấu, không trùng theo chứng từ + dòng + lý do), `kiot_stock_balance`; dòng / thanh toán / chuyển động **chỉ thêm** (trigger); RLS mọi bảng. Module `@open-kiot/module-ban-hang`: loại chứng từ `kiot.sale` phản chiếu + quyền theo loại. Selfcheck SO-1 tính cả `kiot_sale_line`.

### Thêm (P2-3 — giá DM14)
- 2026-12-02 — <!-- [2026-12-02 12:30 AM Johnny Chu - Chu Hoàng Anh] P2-3 --> `resolveUnitPrices` trong `@open-kiot/retail-kernel`: luật giá DM14 của hệ cũ (hàng chính chỉ giá công ty; hàng thường chi nhánh trước; quy đổi theo ĐVT tỉ lệ lớn nhất; giá 0 = chưa có giá) tính bằng bigint, 4 số lẻ. Golden G-L05 chạy đủ 10 ca.

### Thêm (P1-5, P1-6 — bộ nền cho dev)
- 2026-12-02 — <!-- [2026-12-02 12:10 AM Johnny Chu - Chu Hoàng Anh] P1-5 / P1-6 --> Selfcheck thêm luật tĩnh (`tests/conformance/luat-ma.mjs`): RLS-1, SO-1, TIEN-1, HDR-1, DAI-1 (+ ZOD-34 chuyển sang); `tools/so-migration.mjs`. Ảnh Docker API + job `db-migrate` (profile `api`, cổng 8131, vai `kiot_app`). Sổ tay `docs/HUONG-DAN-DEV.md`; BACKLOG §Việc sẵn nhận.

### Thêm (P1-4 — mẫu màn quản trị đầu-cuối)
- 2026-12-01 — <!-- [2026-12-01 11:55 PM Johnny Chu - Chu Hoàng Anh] P1-4 --> Quầy bán `kiot.quay`: migration `0201` (RLS), `modules/quay` (`defineEntity` + `defineScreen` — lõi sinh 10 action có quyền / bằng chứng / chống gửi lặp), `apps/web` (Vite + React 18.3.1 + `@bizcity/web-shell` 0.7.7, model / controller / view, token `bizcity_ux@1`), `/api/v1/system/core-routes`, đăng nhập dev `KIOT_DEV_AUTH` (mặc định tắt), `pnpm api:seed`. `.gitattributes` LF. Ảnh màn: `docs/evidence/p1-4/`.

### Thêm (P2-1 — động cơ tiền)
- 2026-12-01 — <!-- [2026-12-01 11:05 PM Johnny Chu - Chu Hoàng Anh] P2-1 --> Gói `@open-kiot/retail-kernel` (thuần, không lõi / HTTP / SQL): `priceLine` (giá gồm VAT → gross / net / tax, làm tròn từng dòng), `sumLines`, `sumAmounts`, `cumulativeRefunds` (hoàn luỹ kế), `taxCodeOf`, số thập phân chuỗi ↔ bigint. Test nạp tự động mọi fixture `tests/golden/*` — thêm fixture là thêm test.

### Thêm (P1-3 — quyền, chính sách nâng lõi)
- 2026-12-01 — <!-- [2026-12-01 10:40 PM Johnny Chu - Chu Hoàng Anh] P1-3 --> 13 quyền `kiot:*` + vai `kiot_thu_ngan`, `kiot_quan_ly` khai qua sổ của lõi; `bizcity.authz.json` sinh bằng `authzManifest()` của lõi (`pnpm authz:manifest`); action `kiot.system.info` (GET `/api/v1/kiot/system/info`, gác `kiot:cau-hinh-xem`); máy chủ dừng khởi động nếu action khai quyền chưa đăng ký. ADR-0003 §Nâng lõi: không chờ 0.8 / 1.0, zod tương thích 3 ∩ 4 (selfcheck `ZOD-34`), lên 0.8.0-beta.1 cùng open-ketoan, Kiot vào ma trận app của lõi.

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
