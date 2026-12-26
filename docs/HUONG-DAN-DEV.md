# Hướng dẫn dev — Open-Kiot 2.0

<!-- [2026-12-02 12:10 AM Johnny Chu - Chu Hoàng Anh] P1-5 — sổ tay cho anh em vào làm: dựng máy, bản đồ mã, bốn công thức (màn quản trị, action ghi, luật tiền, test), bẫy đã gặp, nếp PR. -->

Đọc trước: [AGENTS.md](../AGENTS.md) (luật) → [docs/00-CANON.md](00-CANON.md) → ADR liên quan việc của bạn ở [docs/adr/](adr/) → [BACKLOG](phases/BACKLOG.md) (nhận việc).

## 1. Dựng máy (một lần)

Cần: Node ≥ 22.12, Docker, Git. Thư mục `bizcity-platform` đặt cạnh repo (`../bizcity-platform`) để chạy bộ kiểm chung.

```bash
corepack enable pnpm && pnpm install          # pnpm 9.15.9 theo packageManager
docker compose up -d db                       # PostgreSQL 16 ở 127.0.0.1:55530 (CSDL kiot + kiot_test)
cp .env.example .env                          # sửa KIOT_DEV_KEY = kiotdev_ + ≥ 24 chữ / số ngẫu nhiên
echo "VITE_KIOT_DEV_KEY=<cùng khoá>" > apps/web/.env.local   # tuỳ chọn: bỏ dòng này ⇒ web hiện màn đăng nhập của lõi
set -a; . ./.env; set +a
env -u DB_SET_ROLE pnpm api:migrate           # migration lõi rồi Kiot + tạo vai kiot_app + cài module kiot
env -u DB_SET_ROLE pnpm api:seed              # đơn vị giả lập "cua-hang-mau"
pnpm api:dev                                  # API http://127.0.0.1:8130
pnpm web:dev                                  # web http://127.0.0.1:5180
```

<!-- [2026-12-27 12:01 AM Johnny Chu - Chu Hoàng Anh] SR-K1B --> Không đặt `VITE_KIOT_DEV_KEY` ⇒ web dùng màn đăng nhập của lõi (`SignInScreen`, `ChangePasswordScreen` trong `@bizcity/web-shell/auth-screen`) và đăng nhập bằng người dùng của lõi (`core.auth.*`). Bản cài nhiều cửa hàng: đặt `VITE_KIOT_TENANT` để ẩn ô mã đơn vị. Vé truy cập chỉ giữ trong bộ nhớ; tải lại trang khôi phục phiên bằng cookie làm mới.

Chạy như bản thật: `COMPOSE_PROFILES=api docker compose up -d --build` → API ở `127.0.0.1:8131` (không đăng nhập dev).

<!-- [2026-12-15 01:49 PM Johnny Chu - Chu Hoàng Anh] P1-6b --> Ảnh chạy JS đã biên dịch: `pnpm build` (biên dịch retail-kernel, module, API theo thứ tự) rồi `node --conditions=kiot-dist dist/main.js` trong `apps/api` (`pnpm --filter @open-kiot/api start`). Điều kiện `kiot-dist` làm gói nội bộ trỏ về `dist/`; thiếu cờ thì Node đọc `.ts` và dừng. Máy dev vẫn dùng `pnpm api:dev` (tsx).

Lõi băm cả thư mục `modules/` (trừ `node_modules`), nên đổi mã module — kể cả đổi từ TS sang JS — phải **nâng `version`** trong `modules/bizcity.module.json`; cùng phiên bản mà mã khác thì job migrate từ chối (`MODULE_IMMUTABLE`).

## 2. Bản đồ mã

| Thư mục | Lớp (`@bizcity-layer`) | Chứa gì | Không được |
|---|---|---|---|
| `packages/retail-kernel` | kernel | Luật nghiệp vụ **thuần**: tiền, làm tròn, hoàn, (sắp) giá DM14, máy trạng thái | import lõi, HTTP, SQL, `Date.now()` ngầm |
| `modules/<khoá>` | module | Một miền: `defineEntity`, `defineScreen`, action nghiệp vụ của miền | import module khác; ghi bảng của lõi |
| `apps/api` | app | Lắp ráp: quyền, action, server, migrate, seed | chứa luật nghiệp vụ |
| `apps/web` | web | Khung quản trị (web-shell) và (P3) màn bán | tự fetch trong view; tính tiền chuẩn |
| `db/migrations` | — | SQL dải `02xx`, chỉ thêm | sửa tệp đã áp |
| `tests/golden` | — | Fixture vàng có nguồn | sửa số để test qua |

Lõi `@bizcity/*` ghim **v0.8.1** (`opensilk.lock.json`). <!-- [2026-12-14 08:43 PM Johnny Chu - Chu Hoàng Anh] CLL-06 — lõi 0.8.1 --> Cần sửa lõi ⇒ PR ở open-silk, không vá `node_modules`.

## 3. Công thức

### 3.1 Thêm một màn quản trị (làm theo `modules/quay`)

1. `node tools/so-migration.mjs ten-bang` → tạo tệp migration được gợi ý. Bảng có `id`, `tenant_id`, `created_by`, `created_at`, `updated_at`, `archived_at` + **RLS** (`ENABLE` + `FORCE` + policy `bizcity_tenant_visible`) — selfcheck `RLS-1` chặn nếu thiếu.
2. `modules/<khoá>/`: `package.json` (chép từ `modules/quay`), `module.ts` có một `defineEntity` (lớp `record` hoặc `config`; quyền đọc / ghi là quyền `kiot:*` có sẵn) + một `defineScreen` (`menu.group: 'kiot'`).
3. `apps/api/package.json` thêm `"@open-kiot/module-<khoá>": "workspace:*"`; `docker/api.Dockerfile` thêm dòng `COPY modules/<khoá>/package.json` ở cả hai tầng và dòng `COPY --from=build /app/modules/<khoá>/dist modules/<khoá>/dist` ở tầng chạy <!-- [2026-12-15 01:49 PM Johnny Chu - Chu Hoàng Anh] P1-6b -->; `apps/api/src/modules.ts` thêm thực thể vào `entities`, màn vào `screens`, `...Object.values(X.actions)` vào `actions`. <!-- [2026-12-14 09:37 PM Johnny Chu - Chu Hoàng Anh] P1-10 -->
4. Test HTTP như `apps/api/test/quay.test.ts`: chạy **vai `kiot_app`**, có ca 403, ca cách ly hai cửa hàng.
5. Web **không cần sửa**: menu và màn tự hiện theo quyền.

Lớp `master`, `document`, `ledger` **không** tự sinh ghi (SC-ENT-1): ghi qua action riêng.

**Hàng hoá / ĐVT / kho / đối tác:** đã có từ `@bizcity/catalog` (`apps/api/src/catalog.ts`) — **không** tự tạo bảng hàng hoá. Tham chiếu hàng bằng `item_id` (ULID). Trường riêng của cửa hàng (bật bán, thứ tự, min / max) đi vào lớp ghi đè `kiot.*` (việc P2-2b), không sửa bảng catalog. `BIZCITY_INSTANCE` phải cố định cho mỗi bản cài thật (ghi vào `data_authority`).

**Đổi mã trong `modules/`:** nâng `version` ở `modules/bizcity.module.json`. Bản thật so mã với bản đã cài; cùng phiên bản mà khác mã ⇒ job migrate báo `MODULE_IMMUTABLE` và dừng. Máy dev không bị chặn. <!-- [2026-12-14 09:37 PM Johnny Chu - Chu Hoàng Anh] P1-10 -->

### 3.2 Thêm một action ghi (bán, trả, mở ca…)

`defineAction({ id: 'kiot.<thực-thể>.<động-từ>', permission: 'kiot:…', effect: 'write', idempotency: 'required', sideEffects: [...], input: z.object(...), output: …, expose: { http: { method: 'POST', path: '/api/v1/kiot/…' } }, handler })`.

- Mọi ghi trong `ctx.data.tx` (một transaction). Không gọi HTTP sang app khác trong handler (R-KIOT-1) — phát sự kiện outbox, worker gửi sau.
- Tiền / số lượng vào là **chuỗi thập phân**, tính bằng `@open-kiot/retail-kernel`; cột DB `numeric(18,2)` / `numeric(18,4)`.
- Quyền mới ⇒ thêm vào `apps/api/src/authz.ts`, chạy `pnpm authz:manifest`, commit `bizcity.authz.json`.
- Web gửi lại sau lỗi mạng **cùng** `Idempotency-Key` (web-shell mặc định sinh khoá mới mỗi lần gọi — truyền `idempotencyKey` gắn với ý định).
- <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> Mẫu đầy đủ: `apps/api/src/actions/ban-hang.ts` (bán) — luật thuần ở `retail-kernel` (`quoteSale`, `settlePayments`), đọc ở `apps/api/src/ban-hang/nap.ts`, ghi ở `ghi.ts`. Action mới phải khai mã trong `actions` của `modules/bizcity.module.json` (thiếu ⇒ STD-MOD-2) và nâng `version`.
- Trừ tồn: khoá số dư theo thứ tự `item_id` rồi `UPDATE … WHERE qty_base >= need` (`takeStock`); không tự viết lại. Chính sách `block` / `allow_negative` của cửa hàng đọc từ khoá `bizcity.kiot.stock_policy` <!-- [2026-12-15 02:46 PM Johnny Chu - Chu Hoàng Anh] P3-1b --> (đổi qua `PUT /api/v1/kiot/cai-dat/chinh-sach-ton`). Khoá cài đặt mới: khai trong `apps/api/src/ban-hang/cai-dat.ts` + `defineModule({ settings })`, đọc bằng `ctx.settings.get`, không tự lập bảng cài đặt.
- Thuế suất + hàng chính khai ở `POST /api/v1/kiot/hang-ban`, giá ở `POST /api/v1/kiot/gia` (`kho` rỗng = giá công ty, mã kho = giá chi nhánh; ĐVT phải thuộc mặt hàng) <!-- [2026-12-15 02:29 PM Johnny Chu - Chu Hoàng Anh] P2-6 -->, không ghi SQL tay. Tồn đầu kỳ nhập bằng `POST /api/v1/kiot/ton-kho/kiem-ke` (P3-1c) <!-- [2026-12-15 02:20 PM Johnny Chu - Chu Hoàng Anh] P3-1c -->, không ghi thẳng `kiot_stock_balance`.

### 3.3 Thêm / sửa một luật tiền

Thêm fixture vào `tests/golden/legacy/G-Lxx-*.json` có `source.repo/commit/file/lines` → `pnpm test` tự chạy nó → sửa `packages/retail-kernel` tới khi đạt. Đổi cách làm tròn = sửa ADR-0011 trước.

### 3.4 Viết test

- Chạy trên `kiot_test` (test tự từ chối CSDL không chứa chữ `test`). API test chạy vai `kiot_app` (`DB_SET_ROLE`) — **superuser bỏ qua RLS**, test cách ly bằng superuser là đạt giả.
- Khoá `Idempotency-Key` trong test phải khác nhau mỗi lần chạy (bảng `action_requests` giữ khoá cũ).
- Tên `describe` mở đầu bằng mã phiếu nghiệm thu khi có (`NT-…`).

## 4. Bẫy đã gặp (2026-12-01)

| Triệu chứng | Nguyên nhân | Cách làm |
|---|---|---|
| `EnvError: DB_SET_ROLE` khi migrate | biến để rỗng là không hợp lệ | bỏ hẳn biến: `env -u DB_SET_ROLE …` |
| `EnvError: JWT_SECRET` | lõi đòi ≥ 16 ký tự | đặt khoá dài |
| Ô nhập không viền | chưa nạp `TOKENS_CSS` + `UI_KIT_CSS` | xem `apps/web/src/view/App.tsx` |
| curl `127.0.0.1:5180` rỗng | Vite nghe `::1` | đã ép `host: '127.0.0.1'` |
| Danh sách trả `{ data: { data, meta } }` | khuôn `bizcity_list@1` | đọc `.data.data`, con trỏ `meta.nextCursor` |
| 409 khi chạy lại test | trùng `Idempotency-Key` với lần trước | thêm hậu tố theo lần chạy |
| Tiếng Việt thành `?` khi curl trên Windows | terminal không gửi UTF-8 | gửi thân từ tệp: `--data-binary @tep.json` |
| API dừng với `UAR_MODULE_NOT_INSTALLED` (bản thật), hoặc `/health/ready` ghi `modules: warn` và thiếu đường `/api/v1/kiot/*` (máy dev) | module kiot chưa vào sổ `module_registry`, hoặc mã khác bản đã cài | chạy `env -u DB_SET_ROLE pnpm api:migrate` rồi khởi động lại API |
| `/health/ready` ghi `state: DEGRADED`, `role: warn` | vai đăng nhập CSDL là siêu người dùng (như compose mẫu) | chỉ là cảnh báo; bản thật nên đăng nhập bằng vai thường |
| `GET /…/abc` trả 500 | hành vi lõi từ 0.7.7, vẫn còn ở 0.8.1 (LOI-1) | đã ghi chờ báo open-silk |
| Test RLS bằng SQL thấy hết dữ liệu | `bizcity_tenant_visible` trả **true khi chưa đặt** `bizcity.tenant_id` (lõi dựa vào request context) | luôn `SET LOCAL ROLE kiot_app` + `set_config('bizcity.tenant_id', …, true)` — xem `apps/api/test/luoc-do-ban.test.ts` |
| Test SQL để lại rác | ghi thẳng vào `kiot_test` | bọc cả tệp trong `BEGIN … ROLLBACK`, dùng `SAVEPOINT` cho ca lỗi |

## 5. Trước khi mở PR

```bash
pnpm typecheck && pnpm kiem-loi && pnpm test && node tests/conformance/selfcheck.mjs
node ../bizcity-platform/tools/standard-check.mjs --repo .
node ../bizcity-platform/tools/users-check.mjs --repo .      # khi đổi quyền
```

- Một PR ≤ 1 ngày, một phạm vi; giữ chỗ ở [CLAIMS](phases/CLAIMS.md) trước khi làm.
- Mỗi sửa đổi chức năng có dấu R-SIG `[YYYY-MM-DD HH:MM AM/PM Johnny Chu - Chu Hoàng Anh] <MÃ> — …` (giờ máy thật); không ghi tên agent / model.
- Mô tả PR có ô **"Lõi hay app?"** và khối **Bằng chứng chạy máy** (lệnh + kết quả). CI GitHub đang khoá ⇒ chạy tại máy.
- Cập nhật BACKLOG (trạng thái `☑ verified` kèm bằng chứng) và CHANGELOG cùng PR.
