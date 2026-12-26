# B2 — Khung lõi OpenSilk cho việc Open Kiot thay Open POS (định danh, quyền, tổ chức, workspace, sync, chứng từ, trust, chế độ)

<!-- [2026-12-26 11:23 PM Johnny Chu - Chu Hoàng Anh] SR-0 — báo cáo nguồn của lượt nghiên cứu Seamless POS Replacement (agent đọc mã, chỉ đọc, không chạy test); tổng hợp ở ../11-seamless-replacement.md -->

<!-- [2026-12-26 11:20 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — B2: rà khung lõi OpenSilk (identity/authz/org/workspace/sync/document/trust/mode) Kiot có thể dùng thay vì tự xây -->

Nguồn đọc (chỉ đọc, không chạy test — không có `node_modules`): open-silk `c61220d` (main) so với tag `v0.9.15` (`3483497a`, bản Kiot ghim), open-kiot `6e5d3e9`, bizcity-platform `268df7e`. Nhãn: CODE · TEST-EXISTS · CONTRACT · UNKNOWN. Pin viết `repo@sha7:path:line`; `silk` = open-silk@c61220d, `kiot` = open-kiot@6e5d3e9, `plat` = bizcity-platform@268df7e. Không chạy lệnh nào ghi.

**Đổi so với 00-SYNTHESIS:** Kiot nay ghim lõi **0.9.15** ở mọi `package.json` (`kiot:apps/api/package.json:16-20`, `kiot:package.json:29`) — B02 về pin package đã xong; `opensilk.lock.json` chưa kiểm lại ở lượt này (UNKNOWN). Hai thay đổi lõi sau 0.9.15 có liên quan, **chưa phát hành** (CHANGELOG mục "Chưa phát hành", `silk:CHANGELOG.md:3-37`): SSO-HAN `maxLifetimeSeconds` + migration 0036, và SI-01-GAP (`runAction` ngoài yêu cầu gắn tenant cho RLS, `silk:packages/platform/src/core/actions.ts:574`). `git show v0.9.15:…auth-external.ts | grep -c maxLifetime` = 0, `…actions.ts | grep -c SI-01-GAP` = 0.

---

## 1. Identity (người dùng, phiên, đăng nhập ngoài, ánh xạ id)

| Năng lực | Lõi có gì (pin) | Kiểm chứng | Kiot dùng chưa (pin) | Thiếu |
|---|---|---|---|---|
| Bảng người dùng / phiên | `users`, `user_sessions` (0021), `user_tokens`, `auth_throttle` (0022) (`silk:packages/platform/db/migrations/0001_platform_nen_tang.sql:2500`, `0021_platform_nguoi_dung_phien.sql:37`, `0022_…:14,35`) CODE | `auth-actions.test.mjs`, `session-state.test.mjs`, `session-tokens.test.mjs`, `users-auth-policy.test.mjs` TEST-EXISTS | Bảng có (migrate lõi chạy), nhưng Kiot **không** gắn action nào (không `AUTH_ACTIONS`) | — |
| Đăng nhập mật khẩu + quản trị người dùng / vai | `AUTH_ACTIONS` (`core.auth.login/refresh/logout/me/change-password/…`), `USER_ACTIONS`, `ROLE_ACTIONS` (`silk:packages/platform/src/core/auth-actions.ts:345,350`, `role-actions.ts:881`, `users-admin-actions.ts:593`). **Opt-in**: `createServer` không tự gắn — app phải đưa vào `actions` (`silk:packages/server/src/index.ts:275-279`) CODE | như trên + `role-actions.test.mjs` TEST-EXISTS | **Chưa** — Kiot chỉ có `KIOT_DEV_AUTH` (khoá `kiotdev_`, cấm production) (`kiot:apps/api/src/dev-auth.ts:8-25`); P1-9 "đăng nhập thật" ☐ | Gắn `AUTH_ACTIONS` là việc của Kiot, không phải lõi |
| Danh tính WordPress trên người dùng | `users.external_sub` CHECK `^(wp:[0-9]+|biz:…)$`, UNIQUE `(tenant_id, external_sub)` (`silk:packages/platform/db/migrations/0003_platform_external_sub.sql:10-22`) CODE; hợp đồng `bizcity_identity@1` R-IDENT-1…7 (`plat:docs/standard/BIZCITY-IDENTITY-v1.md:39-48`) CONTRACT | `nen-tang.test.mjs` (chỉ kiểm migration áp được) TEST-EXISTS | Chưa | **Không có mã lõi nào đọc/ghi `external_sub`** (grep src = chỉ `db/types.ts:552`) |
| Mở phiên lõi cho người dùng đã xác thực ở hệ thống ngoài | `issueExternalSession({tenantId,userId,source,perms?,transport?,http?,tx?})` — tạo dòng `user_sessions`, vé 30 phút có `ssn`, refresh xoay vòng, bằng chứng `core.auth.external` (không email, chỉ số quyền) (`silk:packages/platform/src/core/auth-external.ts:74-111`; export `auth-actions.ts:49`). Có từ **0.8.0-beta.20** (SSO-CORE-1, `silk:CHANGELOG.md:767-769`); `maxLifetimeSeconds` chỉ ở main (sau 0.9.15). Lõi **không kiểm vé ngoài, không tạo người dùng** (`auth-external.ts:9`) CODE | `auth-external.test.mjs` TEST-EXISTS | Chưa | Bước kiểm vé WP + tìm user theo `sub` nằm ở app (xem dòng dưới) |
| Cửa `POST /api/v1/auth/wp-sso` (kiểm vé HMAC, `aud`, `sub`, tạo/khớp user) | Lõi chỉ có **khoá env** `WP_SSO_SECRET/TENANT/LOGIN_URL/AUD/REQUIRE_SUB` (`silk:packages/platform/src/config/env.ts:114-131`) và tên route trong danh sách cho phép khi site khoá (`request-context.ts:28`). **Không có handler** trong lõi (grep `wp-sso` ngoài env/comment = 0) CODE. Mã thật ở app: open-ketoan `modules/auth/wp-sso.ts`, open-cake (theo `plat:…/BIZCITY-IDENTITY-v1.md:57-65`, `silk:docs/phases/PHASE-003-…/50-NGUOI-DUNG-DANG-NHAP-VAI.md:242`) CONTRACT | UNKNOWN ở lõi | Chưa | **Thiếu ở lõi** — nếu Kiot tự viết sẽ là bản thứ ba (vi phạm Zero Core Duplication) |
| Đơn vị (tenant) từ blog WordPress | Hợp đồng: `tenant ↔ blog_id một-một`, `tenants.external_ref = wp-blog:<id>` (`silk:packages/contracts/src/spine.ts:35-42`) CONTRACT. Thực tế: bảng `tenants` **không có** cột `external_ref` (`0001…:2284-2297`); chỉ `sites.external_ref` ở CSDL điều hành (`silk:packages/platform/db/control-migrations/0001_site_registry.sql:18`) CODE. Vé WP mang `tenant` = slug site (`plat:…/BIZCITY-IDENTITY-v1.md:32`) CONTRACT | UNKNOWN | ADR-0004 Kiot cấm suy tenant từ `blog_id` (A2 §2) | Lệch hợp đồng↔lược đồ; không có tra `blog → tenant` trong CSDL app |
| Khoá cài đặt open-pos theo blog | `AuthContext.installation {id, code, blogId}`, header `X-OKT-Blog`, `INSTALLATION_ROUTES` (`silk:packages/platform/src/core/auth.ts:345-350,496-500,580,592`) — bảng `pos_installations` ở **open-ketoan**, lõi chỉ gác route CODE | `s046-4-api-key.test.mjs` (UNKNOWN có phủ blog hay không) | Không áp dụng | Là đường máy-máy WP→Ketoan, không phải người dùng |
| Khoá API / tài khoản máy | `api_keys` (`0001…:240`), `core.apikeys.*` (`api-key-actions.ts`), `registerApiKeyResolver({prefix,resolve})` cho khoá tiền tố riêng (`auth.ts:518-523`) CODE | `api-key-resolver.test.mjs`, `l200-touch-api-key.test.mjs` TEST-EXISTS | Dùng `registerApiKeyResolver` cho khoá dev (`kiot:apps/api/src/dev-auth.ts:17`) | — |
| Ánh xạ id ngoài | `entity_links` chỉ thêm, RLS, canonical/alias/merged_from/proposal (`0007_platform_danh_muc_co_che.sql:12-60`); API `entityLinks.link/resolveLocal/resolveRemote` (`silk:packages/platform/src/core/master-data.ts:67,68,113,123`) CODE | `master-data.test.mjs`, `kiem-lien-ket.test.mjs` TEST-EXISTS | Chỉ kiểm bảng có RLS (`kiot:apps/api/test/khung-api.test.ts:70`); chưa ghi dòng nào | `entity_links` theo tenant ⇒ không dùng để tìm tenant từ blog |

**Trả lời câu hỏi:** Có — lõi 0.9.15 nhận được một người dùng WordPress làm principal **mà không tạo tài khoản nghiệp vụ mới**, nếu (a) người dùng đã có dòng `users` trong tenant Kiot với `external_sub = 'wp:<id>'`, (b) có mã kiểm vé `bizcity_identity@1` rồi gọi `issueExternalSession`. Thiếu: (1) bộ kiểm vé + khớp `sub`→user ở lõi; (2) đường lấp `users` (+`external_sub`) cho người dùng hiện hữu của Open POS — không có nguồn hàng loạt (0003 ghi "không điền hàng loạt", `0003…:7`); (3) ánh xạ `blog → tenant` trong CSDL app; (4) `user_id` WordPress là chung cả mạng multisite nên `wp:<id>` không mang blog — quyền theo blog phải đến từ vé (`tenant`, `perms`).

Lưu ý ngữ nghĩa: `issueExternalSession.perms` = **đúng** danh sách được cấp (`auth-external.ts:5-6`), còn R-IDENT-4 1.1.0 nói quyền vé là **trần** ∩ ma trận cục bộ (`plat:…/BIZCITY-IDENTITY-v1.md:45`). App phải tự giao hai tập trước khi gọi; lõi chỉ lọc quyền lạ khi đọc vé (`auth.ts:441-443`).

## 2. Authorization (quyền, vai, phạm vi, RLS)

| Năng lực | Lõi có gì (pin) | Kiểm chứng | Kiot dùng chưa (pin) | Thiếu |
|---|---|---|---|---|
| Sổ quyền + vai do app khai | `registerModulePermissions` (`auth.ts:105`), `registerRoles` (`roles.ts:56`), `rolePermissions` (`auth.ts:253`); khuôn `^[a-z][a-z0-9-]*:[a-z][a-z0-9-]*$` (`authz/types.ts:21`) CODE | `roles.test.mjs`, `authz-manifest.test.mjs` TEST-EXISTS | **Có**: 14 quyền `kiot:*`, vai `kiot_thu_ngan`/`kiot_quan_ly` (`kiot:apps/api/src/authz.ts:3-45`); manifest `bizcity.authz.json` khớp sổ (`kiot:apps/api/test/authz.test.ts:67`) | — |
| Gác quyền ở máy chủ cho mọi action | `runAction`: thiếu quyền ⇒ 403 `FORBIDDEN` trước handler; quyền rủi ro cao chặn trợ lý AI; action ghi buộc idempotency (`actions.ts:494-500,614-623`) CODE | `stab-si02-authorization.test.mjs`, `action-negative.test.mjs` TEST-EXISTS | **Có**: 401/403 do máy chủ (`kiot:apps/api/test/authz.test.ts:43-60`) | — |
| Tenant lấy từ phiên, không từ client | `authPlugin` lấy `tenantId` từ vé đã ký (`claims.tid`) hoặc resolver khoá, rồi đặt ngữ cảnh RLS (`auth.ts:430-443,564-598`); không có header tenant (grep `x-tenant` = 0) CODE | `stab-si01-tenant-isolation.test.mjs`, `lint004-tenant-deny.test.mjs` TEST-EXISTS | **Có**: mọi truy vấn dùng `ctx.tenant.id` (`kiot:apps/api/src/actions/ban-hang.ts:58,115,121`) | — |
| RLS bảng tenant | `bizcity_tenant_visible(row_tenant)` + policy `tenant_isolation` ENABLE+FORCE (`0001…:3192-3198,3720+`). **Fail-open khi chưa đặt `bizcity.tenant_id`** (`COALESCE(…, true)`) CODE | `at16-isolation.test.mjs`, `at17-db-roles.test.mjs`, `cll0001-runtime-role.test.mjs` TEST-EXISTS | **Có**: `kiot_quay` và bảng bán ENABLE+FORCE (`kiot:db/migrations/0201_kiot_quay.sql:19-22`); vai `kiot_app` không vượt RLS (`kiot:apps/api/test/khung-api.test.ts:64`); khác tenant không bán được hàng/quầy (`kiot:apps/api/test/ban-hang.test.ts:146`) | Worker/job ngoài yêu cầu: bản vá SI-01-GAP chỉ ở main |
| Gán vai theo phạm vi | `user_role_assignments.scope_type ∈ tenant/branch/warehouse/org_unit`, `scope_id bigint`, `purpose`, hiệu lực (`0001…:2346-2370`); bộ máy `authorize/explain/scopeOf` (`authz/engine.ts:183,264,282`); `authorizeScoped`, `requireScope`, `allowedScope`, `restrictToScope` (`authz/scope.ts:74,162,187,242`) — có trong 0.9.15 CODE | `l227-allowed-scope.test.mjs`, `l1-02-uy-quyen-theo-gio.test.mjs` TEST-EXISTS | **Chưa** | `scope_id` là **bigint**, còn `cc_org_units`/`cc_warehouses` của gói catalog là **ULID text** ⇒ không trỏ được tới đơn vị Kiot đang dùng; cổng `MASTERDATA` không có nhà cấp sẵn trong lõi (`masterdata-port.ts:12,52`; template tự dựng bảng `store_places` bigint, `silk:templates/workspace-app/wiring.mjs:16-24`). `scope.ts:8`: "chưa gắn vào route nào" |
| Phạm vi chi nhánh trên action | `ctx.branchScope` + `def.branchOf()` ⇒ `BRANCH_OUT_OF_SCOPE` (`actions.ts:290-296,721,803-807`) CODE | UNKNOWN (không thấy test tên riêng) | Chưa | `auth.branchScope` không được lõi điền ở đâu (grep chỉ có chỗ đọc) — lớp điền nằm ở app (open-ketoan) |
| Bóng quyền (so cũ / mới) | `bizcity.authz.shadow`, `shadowCompare`, `shadowStats` (`authz/shadow.ts:34,80,137`) CODE | UNKNOWN | Chưa | Dùng được để so quyền POS↔Kiot nếu có bộ "legacy" |
| Trần quyền cho phiên SSO | `user_sessions.granted_perms` (0026) (`silk:packages/platform/db/migrations/0026_platform_phien_quyen_cap_ngoai.sql`) CODE | `auth-external.test.mjs` TEST-EXISTS | Chưa | — |

## 3. Organization (tenant, pháp nhân, chi nhánh, cửa hàng, kho, quầy)

| Năng lực | Lõi có gì (pin) | Kiểm chứng | Kiot dùng chưa (pin) | Thiếu |
|---|---|---|---|---|
| Tenant | `tenants (id, code, settings, authz_version…)` (`0001…:2284-2297`) CODE | `nen-tang.test.mjs` | Có: "một shop = một tenant" (ADR-0004, A2); seed theo `code` (`kiot:apps/api/src/dev-auth.ts:14-15`) | Không có cột liên kết blog (xem §1) |
| Cây đơn vị (pháp nhân → chi nhánh → phòng ban) | `cc_org_units kind ∈ legal_entity/branch/department`, ULID, RLS (`silk:packages/catalog/migrations/organization/0931_cc_org_units.sql:5-28`) CODE | UNKNOWN (test gói catalog không mở) | Bật phần `organization` của catalog (`kiot:apps/api/src/catalog.ts:8`) nhưng không bảng Kiot nào trỏ tới | Không có kind `store` |
| Kho | `cc_warehouses (code ^[A-Z0-9_.-]{1,20}$, org_unit_id NOT NULL, parent_id, is_default)` (`silk:packages/catalog/migrations/warehouse/0941_cc_warehouses.sql:5-25`) CODE | UNKNOWN | Bật phần `warehouse` (`kiot:apps/api/src/catalog.ts:8`), nhưng `kiot_quay.kho`, `kiot_stock_move.kho`, `kiot_stock_balance.kho` là **text tự do**, không FK (`kiot:db/migrations/0201_kiot_quay.sql:10`, `0202_kiot_ban_hang.sql:83,97`) | Kiot chưa nối kho với `cc_warehouses` |
| Quầy / máy bán (counter) | **Không có** trong lõi (grep `counter/terminal/quầy` = 0) CODE | — | Kiot tự có `kiot_quay` (bigint, `code`, `kho`, `cho_phep_ban`) (`kiot:db/migrations/0201_kiot_quay.sql:5-17`), entity `kiot.quay` (A2) | Không trùng lõi (lõi không có), nhưng `kiot_quay` thiếu cột chi nhánh/đơn vị và người được phép đứng quầy |
| Chọn quầy khi bán | — | — | Client gửi `quay` (mã), máy chủ tải quầy + kho theo tenant (`kiot:apps/api/src/actions/ban-hang.ts:28,58`; `kiot:apps/api/src/ban-hang/nap.ts:15-23`) | Không kiểm người dùng có được bán ở quầy/chi nhánh đó không (không `branchOf`, không `requireScope`) |

Kết luận: **Kiot không nhân bản bảng tổ chức của lõi** — `kiot_quay` là khái niệm lõi chưa có. Nợ thật là Kiot bật `cc_org_units`/`cc_warehouses` mà không dùng, và mã kho dạng chữ chưa ràng buộc.

## 4. Workspace

| Năng lực | Lõi có gì (pin) | Kiểm chứng | Kiot dùng chưa (pin) | Thiếu |
|---|---|---|---|---|
| Nghĩa của "workspace" | Bàn làm việc theo **vai × nơi (place)**: `defineDesk`, `defineDuty`, `defineWorkspaceSource`, ghế (seat), việc đến hạn, ký và bằng chứng (`silk:docs/guides/WORKSPACE.md:1-60`; ADR-0024). Có từ **0.9.9**. Bật bằng `createServer({ workspace: true })` (`silk:packages/server/src/index.ts:98-99,278`) CODE | `wsf-1-workspace-app.test.mjs`, `scale-10k-workspace-day.test.mjs`, `fl-tinh-chat-ngay-kinh-doanh.test.mjs` TEST-EXISTS | **Chưa** (`kiot:apps/api/src/server.ts:24-31` không có `workspace`) | — |
| Phạm vi theo người dùng | Ghế gắn quyền + nơi; `bindSeat`, `seatGate`, `workspaceWhere(ctx, perm, {branch, warehouse})` sinh điều kiện SQL theo phạm vi (`silk:packages/platform/src/core/workspace/bind.ts:36,55,75`; xuất qua SDK `silk:packages/module-sdk/src/index.ts:46,55`) CODE | như trên | Chưa | Cần cổng `MASTERDATA` (cây đơn vị) và `WORKSPACE_CALENDAR` (ngày cửa hàng); cùng vướng bigint/ULID ở §2 |
| Bảng | `workspace_duties`, `workspace_check_runs`, `workspace_decisions` (0033) (`silk:packages/platform/db/migrations/0033_platform_ban_lam_viec.sql:10,27,48`) CODE | — | Có sẵn sau migrate lõi, không dùng | — |

"Workspace scope" trong yêu cầu của chủ ⇒ trong lõi tương ứng **ghế + nơi + `workspaceWhere`**; không có khái niệm "workspace per user" riêng.

## 5. Sync

| Năng lực | Lõi có gì (pin) | Kiểm chứng | Kiot dùng chưa (pin) | Thiếu |
|---|---|---|---|---|
| Outbox cùng giao dịch | `event_outbox`, `ctx.events.emit(type, data, {subject, dedupeKey})`; UNIQUE `(tenant_id, dedupe_key)` (`0001…:1050,2966`) CODE | `at25-outbox.test.mjs`, `documents-events.test.mjs` TEST-EXISTS | **Có**: `kiot.sale.confirmed` dedupe `docRef@version` (`kiot:apps/api/src/actions/ban-hang.ts:131`), `kiot.stock.counted` (`kiot:apps/api/src/actions/ton-kho.ts:39`) | — |
| Gửi đi tới bản cài khác (at-least-once) | `event_deliveries` (một hàng đợi), `registerPeer`, `registerOutboundChannel`, lane lease/thử lại/maxAttempts, tạm dừng `bizcity.sync.peers_paused` (`silk:packages/platform/src/core/peer-delivery.ts:38,83,131,156`) CODE | `peer-delivery.test.mjs`, `peer-circuit.test.mjs`, `sync-peers.test.mjs` TEST-EXISTS | Chưa (không `registerPeer`) | Kiot dự định `KetoanApiAdapter` gọi HTTP Ketoan (ADR-0008), không qua peer |
| Nhận + chống phát lại | `receiveDelivery`: chữ ký + cửa sổ thời gian 300 s (`sync-wire.ts:144-154`), `event_inbox` UNIQUE `(source_instance, event_id, tenant_id)` + băm thân (`0013_platform_so_nhan.sql:34-35`), sổ nhận/cách ly (`sync-inbox.ts:86,192`; `0014…:24,44`) CODE | `sync-inbound.test.mjs`, `sync-inbox.test.mjs`, `at25-inbox.test.mjs`, `stab-sync-recovery-contract.test.mjs` TEST-EXISTS | Chưa | — |
| Bản sao danh mục + đối soát | `syncReceiver`, `servePull` digest/buckets/feed, `registerDigestSource` + reconcile (`sync/receiver.ts:69`, `sync/pull.ts:96`, `sync/reconcile.ts:58,129`) CODE | `sync-receiver.test.mjs`, `sync-pull.test.mjs`, `sync-reconcile.test.mjs`, `sync-buckets.test.mjs`, `sync-vectors.test.mjs` TEST-EXISTS | Chưa (ADR-0005 dự kiến) | — |
| Idempotency action | `action_requests (idempotency_key, request_hash)`; gửi lại cùng khoá ⇒ trả biên nhận cũ `meta.idempotency='replayed'` (`0001…:162-196`; `actions.ts:638,700-703`) CODE | `stab-di02-idempotency.test.mjs` TEST-EXISTS | **Có**: `kiot.sale.confirm` `idempotency:'required'`, G08 (`kiot:apps/api/test/ban-hang.test.ts:115`) | — |

## 6. Document

| Năng lực | Lõi có gì (pin) | Kiểm chứng | Kiot dùng chưa (pin) | Thiếu |
|---|---|---|---|---|
| Sổ chứng từ chung / phản chiếu | `business_documents`; `defineDocumentType`, `documentSpine.mirror()` (`silk:packages/platform/src/core/document-spine.ts:51,182,248`) CODE | `document-spine.test.mjs`, `spine-refs.test.mjs` TEST-EXISTS | **Có** (`kiot:apps/api/src/actions/ban-hang.ts:123-124`) | — |
| Phiên bản bất biến | `documents.saveVersion` chỉ thêm, `content_hash`, trùng nội dung ⇒ trả số cũ (`silk:packages/platform/src/core/documents.ts:12,89,128-137`); trigger cấm UPDATE/DELETE/TRUNCATE `document_versions` (`0001…:3275,3281`) CODE | `document-spine.test.mjs`, `documents-events.test.mjs` TEST-EXISTS | **Có** (`kiot:apps/api/src/actions/ban-hang.ts:130`) — `content_hash` do lõi giữ | Không có tra theo docKey ở Ketoan (B07/Q-R0-7) — ngoài lõi |

## 7. Trust (bằng chứng, nhật ký, Trust Silk)

| Năng lực | Lõi có gì (pin) | Kiểm chứng | Kiot dùng chưa (pin) | Thiếu |
|---|---|---|---|---|
| Nhật ký bằng chứng dạng chuỗi | `audit_logs (input_hash, prev_hash, hash, idempotency_key)` (`0001…:17-42`); `writeEvidence` ⇒ `EvidenceReceipt` (`silk:packages/platform/src/core/audit.ts:139,149`); `core.evidence.verify/get` (`evidence-actions.ts:81,108`); `core.trust.summary` CODE | `bang-chung-dau-vao.test.mjs`, `trust-summary.test.mjs`, `trust-scoreboard.test.mjs` TEST-EXISTS | Gián tiếp: mọi action ghi đi qua `runAction` ⇒ có bằng chứng; `evidence.objectId = sale_id` (A2) | — |
| Bằng chứng đăng nhập ngoài | `core.auth.external` (không email/vé, chỉ số quyền) (`auth-external.ts:96-101`) CODE | `auth-external.test.mjs` TEST-EXISTS | Chưa | — |
| Thuộc tính ổn định (Trust) liên quan | `silk:docs/trust/stability-properties.json`: **SI-01** cô lập đơn vị, **SI-02** action không được cấp quyền bị từ chối và không hiệu ứng, **SI-03** quyền thu hồi hết hiệu lực, **DI-02** một thao tác không tạo hơn một hiệu ứng, **TS-03** thử lại không nhân đôi, **RC-03** đồng bộ sau phục hồi không nhân đôi, **SM-02** migration chạy lại không lặp CONTRACT (rubric `approved:false`, A4) | `stab-si01-…`, `stab-si02-…`, `stab-di02-…`, `stab-sync-recovery-contract.test.mjs` TEST-EXISTS | Kiot có test tương ứng G08/G09/cách ly tenant nhưng **không gắn mã** SI-/DI- | Kiot chưa trích id thuộc tính vào test nghiệm thu chuyển đổi |

## 8. Chế độ (cờ theo tenant/cửa hàng, bóng, cắt chuyển, quay lui, chỉ đọc)

| Năng lực | Lõi có gì (pin) | Kiểm chứng | Kiot dùng chưa (pin) | Thiếu |
|---|---|---|---|---|
| Bật/tắt phân hệ theo tenant | `core.module.enable/disable`, `setModuleEnabled`, cổng `MODULE_DISABLED` (`silk:packages/platform/src/core/module-lifecycle.ts:244,309-325`; `actions.ts:707-709`); CLI `bizcity module enable/disable` CODE | `module-gate.test.mjs`, `module-disable-matrix.test.mjs` TEST-EXISTS | Không dùng có chủ đích | Theo **tenant**, không theo cửa hàng/quầy |
| Cài đặt theo bậc | `setting_values` bậc `tenant/branch/user` + bậc app khai (`0006_platform_bac_cai_dat_mo.sql:8-10`) CODE | `settings` tests (UNKNOWN tên) | Có: `bizcity.kiot.stock_policy` (`kiot:apps/api/src/actions/ban-hang.ts:114-115`) | Làm được cờ "người ghi" theo chi nhánh, nhưng không có hợp đồng cắt chuyển |
| Site chỉ đọc | site khoá ⇒ chỉ GET + đăng nhập (`request-context.ts:26-36`) CODE | UNKNOWN | — | Theo cả site, không theo cửa hàng |
| Bóng quyền | `bizcity.authz.shadow` (§2) CODE | UNKNOWN | — | — |
| Chuyển chủ dữ liệu có rào epoch | `data_authority` (epoch không giảm), `handover.offer/consent/activate` mã 4 số (`silk:packages/platform/src/core/handover.ts:1-11,140`) CODE | `handover.test.mjs`, `handover-offer.test.mjs`, `bat-tay-chuyen-chu.test.mjs` TEST-EXISTS | Gián tiếp: `data_authority=local` khi ghi danh mục (`kiot:apps/api/test/danh-muc.test.ts:69`) | Áp cho **trục master data**, không cho người ghi chứng từ bán |
| Cắt chuyển cửa hàng `legacy→shadow→frozen→kiot` + rollback | **Không có** trong lõi | — | Chỉ ADR-0010 (không bảng `kiot_cutover`, A2) | Thiếu ở cả hai |

## 9. Công cụ kiểm (conformance, đối soát, property, failure ledger)

| Công cụ | Ở đâu (pin) | Kiot dùng chưa |
|---|---|---|
| `@bizcity/testing/conformance`, `/evidence`, `/workspace`; bin `bizcity-test`, `bizcity-evidence`, `bizcity-workspace` | `silk:packages/testing/package.json:15-58` CODE | Kiot dùng vitest + `tests/conformance/selfcheck.mjs`, `luat-ma.mjs` riêng (A2) |
| CLI lõi: `bizcity doctor [--tim]`, `status`, `module list/enable/disable`, `migrate plan/apply`, `repair list/plan/apply`, `instance backup/check/verify/restore`, `release check`, `phase scoreboard`, `upgrade plan/apply/rollback`, `tool run <op>` | `silk:packages/cli/src/cli.mjs:72-195` CODE | Có `core:tim` → `bizcity doctor --tim` (`kiot:package.json:21`) |
| Đối soát dữ liệu giữa bản cài: `registerDigestSource` + `core.sync.reconcile*` (digest/buckets) | `silk:packages/platform/src/core/sync/reconcile.ts:58`, `reconcile-actions.ts` CODE | Chưa |
| Cặp kiểm (pair-check) | `silk:packages/platform/src/core/pair-check.ts`, `pair-check-actions.ts` CODE (chưa đọc kỹ — UNKNOWN phạm vi) | Chưa |
| Property / stability | `silk:docs/trust/stability-properties.json` (30 thuộc tính), test `fl-tinh-chat-*.test.mjs` CONTRACT/TEST-EXISTS | Chưa |
| Failure Ledger | open-silk `docs/LOI-DA-GAP.md`; platform `tools/failure-check.mjs`, khối `templates/failure-ledger/AGENTS-khoi.md` (A4) | UNKNOWN (không thấy `LOI-DA-GAP.md` trong `kiot:docs/`) |
| Silk: `tool run silk.reconcile`, `silk.gate`, `intake.start` | `plat:tools/silk.mjs` (A4 §3) | Có `docs/silk/` (A2) |

---

## Gaps cần sửa ở LÕI (không phải Kiot)

1. **Cửa WP-SSO dùng chung** — kiểm vé `bizcity_identity@1` (HMAC, `exp−iat ≤ 300`, `aud`, `sub`), khớp `users.external_sub` trước email, gọi `issueExternalSession`. Lõi có env + bảng nhưng không có handler (`env.ts:114-131`; `auth-external.ts:9`); open-ketoan và open-cake mỗi bên một bản. Kiot tự viết = bản thứ ba.
2. **`tenants.external_ref` (`wp-blog:<id>`)** có trong hợp đồng (`spine.ts:40-42`) nhưng không có trong bảng `tenants`; cần cột + chỉ mục duy nhất, hoặc sửa hợp đồng về `sites.external_ref`.
3. **Phạm vi vai không trỏ được tới cây đơn vị của catalog**: `user_role_assignments.scope_id bigint` vs `cc_org_units.id`/`cc_warehouses.id` ULID; không có nhà cấp `MASTERDATA` dựng trên `cc_*`. Cần quyết định một mô hình đơn vị cho lõi (thêm cột `scope_ref text` hoặc nhà cấp catalog).
4. **Không ai điền `auth.branchScope`** trong lõi; lớp điền ở app (Ketoan). Cần đưa vào lõi (từ gán vai có phạm vi) để `branchOf`/`ctx.branchScope` có tác dụng với mọi app.
5. **Phát hành bản sau 0.9.15** mang SI-01-GAP (gắn tenant cho `runAction` ngoài yêu cầu) và SSO-HAN; RLS `bizcity_tenant_visible` mở khi thiếu `bizcity.tenant_id` (`0001…:3192-3198`) nên worker của Kiot phụ thuộc bản vá này.
6. **Chưa có khung "một người ghi" theo cửa hàng/loại chứng từ** (cutover/shadow/rollback); `data_authority` + `handover` chỉ cho trục master data. Nếu nhiều app (Kiot, Cake, Ketoan pos) cần, nên là khung lõi; nếu chỉ Kiot thì để ở Kiot (xem dưới).
7. **`issueExternalSession.perms` = đúng danh sách** trái R-IDENT-4 (trần ∩ ma trận cục bộ) — cần một hàm lõi giao hai tập hoặc sửa chuẩn.

## Gaps Kiot tự đóng bằng lõi có sẵn

1. Gắn `AUTH_ACTIONS` (+ `USER_ACTIONS`, `ROLE_ACTIONS` cho màn quản trị) vào `createServer({ actions })`, bỏ `KIOT_DEV_AUTH` ở production (P1-9).
2. Dùng `issueExternalSession` cho đường SSO (khi lõi có cửa WP-SSO; trước đó không tự viết bản kiểm vé thứ ba nếu chủ không duyệt).
3. Ghi `external_sub = wp:<id>` khi tạo người dùng Kiot cho nhân viên Open POS hiện hữu (lô nhập có bằng chứng), để đăng nhập không tạo tài khoản mới.
4. Nối `kiot_quay` → chi nhánh/kho của lõi (`cc_org_units`, `cc_warehouses.code`) và khai `branchOf` cho `kiot.sale.quote/confirm` để máy chủ chặn bán ở quầy ngoài phạm vi; dùng `requireScope`/`allowedScope` cho màn danh sách khi gap 3 xong.
5. Bật `workspace: true` cho bàn thu ngân / quản lý cửa hàng (ghế theo nơi, `workspaceWhere`), cấp `MASTERDATA` + `WORKSPACE_CALENDAR` (ngày cửa hàng).
6. Dùng `setting_values` bậc `branch` cho cờ người ghi của cửa hàng + `kiot_cutover` của Kiot (ADR-0010) thay vì cờ tự chế; `core.module.disable` khi cần tắt cả tenant.
7. Gắn mã thuộc tính SI-01/SI-02/SI-03/DI-02/TS-03 vào test nghiệm thu chuyển đổi; dùng `authz.shadow` để so quyền POS↔Kiot; dùng `registerDigestSource`/reconcile và `bizcity-test`/`bizcity-evidence` cho đối soát trước–sau cắt chuyển.
8. Nếu gửi Ketoan qua peer thay vì HTTP adapter: `registerPeer`/`event_deliveries` có sẵn at-least-once + chống phát lại phía nhận.
