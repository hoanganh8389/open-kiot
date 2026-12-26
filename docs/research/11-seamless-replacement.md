# 11 — Open Kiot thay Open POS liền mạch và chạy song song (SR)

<!-- [2026-12-26 11:23 PM Johnny Chu - Chu Hoàng Anh] SR-0 — rà hiện trạng + gap analysis theo brief "Seamless POS Replacement & Parallel Operation" của chủ dự án (26/12/2026). Chỉ nghiên cứu, chưa code. -->

| | |
|---|---|
| Brief | "OPEN KIOT — SEAMLESS POS REPLACEMENT & PARALLEL OPERATION" (chủ dự án, 26/12/2026) |
| Mốc nguồn | open-pos `9a56b453` · open-pos-backend `b607b66a` · open-ketoan-bridge `6138e4b8` · open-ketoan `9af5221d` · open-silk `c61220d3` (Kiot ghim v0.9.15) · bizcity-platform `268df7e6` · open-kiot `6e5d3e98` |
| Báo cáo nguồn | [F — open-pos: định danh, phạm vi](sources/F-sr-open-pos-identity-scope.md) · [G — khung lõi OpenSilk + Kiot](sources/G-sr-opensilk-frameworks.md) · [H — Kế toán: thẩm quyền, cắt chuyển](sources/H-sr-ketoan-cutover.md) |
| Nhãn | CODE (đọc mã) · TEST-EXISTS (có test, lượt này chưa chạy) · CONTRACT (chỉ tài liệu) · RUN-VERIFIED · UNKNOWN |
| Nghiệm thu máy đọc | [docs/nghiem-thu/SR-ACCEPTANCE.json](../nghiem-thu/SR-ACCEPTANCE.json) |
| Quan hệ ADR | mở rộng [ADR-0010](../adr/ADR-0010-chuyen-doi-tung-shop.md) (một người ghi mỗi shop); không đổi ADR nào trong lượt này |

**Kết luận một dòng:** lõi đã có gần đủ mảnh cho định danh và quyền phía máy chủ, Kế toán đã là nơi giữ dữ liệu gốc cho cả hai app. Cái thiếu là **cổng "một người ghi theo cửa hàng"** ở cả Kế toán lẫn Kiot, **cửa WP-SSO dùng chung trong lõi**, và **mô hình đơn vị** để gán vai theo cửa hàng / kho. Chưa tiêu chí nghiệm thu nào đạt.

## 1. Ma trận ánh xạ định danh và phạm vi

| Khái niệm | Open POS (WP) | Kế toán (module `pos`, cửa nạp) | Lõi OpenSilk 0.9.15 | Kiot hôm nay | Kiot cần | Thiếu ở |
|---|---|---|---|---|---|---|
| **Tenant** | không có; 1 shop = 1 blog, tenant do Kế toán báo qua bridge (`tgs_tenant_of_blog`) — F §1 CODE | tenant kế toán của shop | `tenants` (id, code); hợp đồng `tenants.external_ref = wp-blog:<id>` (`spine.ts:35-42`) CONTRACT nhưng **bảng không có cột** — CODE, tự kiểm 26/12 | 1 shop = 1 tenant (ADR-0004); tenant lấy từ phiên ký | khớp tenant Kiot ↔ tenant Kế toán ↔ blog, không suy từ client | lõi (cột / sửa hợp đồng) |
| **WP Blog ID** | `blog_id` = shop | `pos_installations`, header `X-OKT-Blog` (đường máy-máy) | `AuthContext.installation.blogId` | không dùng | chỉ làm khoá tra, không làm định danh tenant | — |
| **User ID** | WP user id; vé SSO `sub=wp:<ID>` HMAC 60 s — F §1 CODE | `/api/v1/auth/wp-sso` (bản riêng của Kế toán), khớp `sub` trước email | `users.external_sub` (`wp:<id>`, UNIQUE theo tenant) CODE; `issueExternalSession` (từ 0.8.0-beta.20) CODE; **không có handler kiểm vé** — tự kiểm 26/12 | chỉ `KIOT_DEV_AUTH` (cấm production) | đăng nhập bằng vé WP, phiên lõi, không tạo tài khoản nghiệp vụ mới | lõi (cửa WP-SSO chung) + Kiot (gắn) |
| **Role** | WP roles + `tmd_pos_user`, chức vụ `staff` — F §2 CODE | quyền trên vé (`pos:sell`, `pos:return`…) | `registerRoles`, `user_role_assignments` | `kiot_thu_ngan`, `kiot_quan_ly` | ánh xạ vai POS → vai Kiot, có bảng ánh xạ được duyệt | Kiot + chủ |
| **Permission** | WP capability; **`current_user_can_use_pos()` trả `true` cho mọi người đã đăng nhập khi tắt danh sách cho phép theo site** (mặc định tắt) — `open-pos@9a56b453:includes/class-tgs-pos-permission.php:138-156` CODE, tự kiểm; đa số 140 AJAX chỉ kiểm nonce | `perms[]` do WP tự ghi trên vé; Kế toán có giao với quyền riêng không — UNKNOWN | `runAction` gác 403 trước handler; R-IDENT-4: quyền vé là **trần** ∩ ma trận cục bộ, nhưng `issueExternalSession.perms` nhận **đúng** danh sách — lệch chuẩn | 14 quyền `kiot:*`, 401/403 phía máy chủ, có test | quyền = vé ∩ ma trận Kiot, gác ở API | lõi (hàm giao) |
| **Organization unit / chi nhánh** | `branchCode` theo chuỗi ưu tiên, cuối là `htsoft_chinhanh` — F §3 | chi nhánh kế toán, khoá API giới hạn chi nhánh (`document.routes.ts:344-366`) | **hai mô hình**: `branches` (bigint, `user_role_assignments.scope_id` trỏ tới) và `cc_org_units` (ULID, catalog) — tự kiểm 26/12 | bật catalog `organization` nhưng không bảng nào trỏ tới | gán vai theo chi nhánh, `branchOf` trên action bán | lõi (chọn một mô hình) |
| **Store** | = blog | = chi nhánh / installation | không có kind `store` | = tenant | khớp `branchCode` của Kế toán | Kiot |
| **Warehouse** | kho master ở Kế toán, chép về `tgs_acc_warehouse_map` — F §3 | kho kế toán | `cc_warehouses` (ULID, `org_unit_id`) | `kiot_quay.kho` là **chữ tự do**, không FK | nối kho Kiot với kho lõi / mã kho Kế toán | Kiot |
| **Counter (quầy)** | không có thực thể; "quầy" = `X-Device-Id` của trình duyệt | không có | không có | `kiot_quay` (riêng Kiot, không trùng lõi) | người dùng ↔ quầy được phép; máy chủ kiểm quầy client gửi | Kiot |
| **Workspace scope** | không có | không có | Workspace 0.9.9+: ghế theo vai × nơi, `workspaceWhere` — CODE, TEST-EXISTS | chưa bật | bàn thu ngân / quản lý cửa hàng theo ghế | Kiot (sau khi lõi xong mô hình đơn vị) |

## 2. Bốn chế độ theo cửa hàng (mở rộng ADR-0010)

Một cửa hàng ở đúng một trạng thái; **mỗi (cửa hàng, loại chứng từ bán) chỉ có một người ghi** tại mỗi thời điểm.

| Chế độ | ADR-0010 | Ai ghi sổ Kế toán | Kiot | Open POS | Cổng phải có |
|---|---|---|---|---|---|
| **Shadow** | `shadow` | Open POS | chạy trên dữ liệu staging hoặc tenant thử, **không** gửi chứng từ thật | bán thật | Kiot: cờ "không gửi"; đối soát ngày hệ cũ ↔ Kiot |
| **Parallel** | nhiều cửa hàng ở trạng thái khác nhau cùng lúc | cửa hàng A: POS; cửa hàng B: Kiot | ghi cho cửa hàng đã chuyển | ghi cho cửa hàng chưa chuyển | Kế toán: nguồn được phép theo chi nhánh (K2); Kiot: khoá API chỉ chi nhánh đã chuyển |
| **Replacement** | `frozen → kiot` | Kiot | ghi | **tắt ghi** cho cửa hàng (K1 ở module `pos`; bridge `btsoft:` tắt theo blog) | điều kiện chuyển: ca POS đóng, hàng chờ `cho_ghi_so` = 0, đối soát trước PASS |
| **Rollback** | `rollback` | Open POS | dừng gửi; chứng từ đã ghi giữ nguyên, **không phát lại** | bật lại | Kế toán: gán nguồn có ngày hiệu lực ⇒ chứng từ Kiot gửi muộn bị giữ chờ, không ghi (K2) |

Một cửa hàng **không bao giờ** có hai app cùng bán thật: không có khoá tự nhiên chung cho đơn tiền mặt, nên Kế toán không bắt được trùng chéo nguồn (H §4). `collectionId` chỉ bắt trùng khi cả hai gửi cùng mã giao dịch QR / ngân hàng (IN-BIZ-009).

## 3. Gap analysis theo lane

### 3.1 Lõi OpenSilk (lane R) — Kiot không tự làm (Zero Core Duplication)

| # | Thiếu | Bằng chứng | Hệ quả nếu Kiot tự làm |
|---|---|---|---|
| C-SR-1 | Cửa `POST /api/v1/auth/wp-sso` dùng chung (kiểm vé `bizcity_identity@1`, khớp `external_sub`, gọi `issueExternalSession`) | lõi chỉ có env `WP_SSO_*` + tên route; Kế toán và open-cake mỗi bên một bản (G §1) | bản thứ ba |
| C-SR-2 | `tenants.external_ref` (`wp-blog:<id>`) hoặc sửa hợp đồng về `sites.external_ref` | hợp đồng `spine.ts:35-42`; bảng `tenants` không có cột | Kiot tự lưu blog ⇒ lệch hợp đồng |
| C-SR-3 | Một mô hình đơn vị cho gán vai: `scope_id bigint` ↔ `cc_org_units` ULID | `0001_platform_nen_tang.sql:2352,2415` | không gán được vai theo cửa hàng / kho |
| C-SR-4 | Lõi điền `auth.branchScope` từ gán vai có phạm vi | chỉ có chỗ đọc (G §2) | `branchOf` không có tác dụng |
| C-SR-5 | Giao quyền vé ∩ ma trận cục bộ (R-IDENT-4) | `auth-external.ts:5-6` nhận đúng danh sách | vé WP cấp thừa quyền |
| C-SR-6 | Bản phát hành sau 0.9.15 mang SI-01-GAP (worker có tenant cho RLS) | RLS mở khi thiếu `bizcity.tenant_id` (`0001…:3192-3198`) | worker outbox của Kiot dựa vào bản vá |
| C-SR-7 | (tuỳ chủ) khung "một người ghi theo cửa hàng × loại chứng từ" dùng chung cho Kiot / Cake / module `pos` | `data_authority`/`handover` chỉ cho trục master data | nếu chỉ Kiot cần thì để ở Kiot (`kiot_cutover`) |

### 3.2 open-ketoan (lane 1 / lane 2) — đề xuất, Kiot không sửa

K1 khoá `retired_shops` ở module `pos` · K2 cổng nguồn theo chi nhánh có ngày hiệu lực ở cửa nạp · K3 mã finding mới cho K2 + preflight · K5/K6 Store Day gộp tiền tố theo chi nhánh · K7 `GET /documents/status?docKeys=` · K8 lọc `sourceSystem` cho báo cáo bán · K9 BL-08 / đóng ngày bỏ qua cửa hàng đã chuyển · K10 module `pos` gửi `collectionId` · K11 test trùng chéo nguồn, rollback. Chi tiết: [H, "Required changes"](sources/H-sr-ketoan-cutover.md). K4 (regex khoá app nhận `kiot.sale:`, C-04) thuộc lane R open-silk.

### 3.3 open-pos — đề xuất, chạm LUAT-TOI-THUONG I-0 nên chủ quyết

- Đưa `tgs_pos_source_mode` (hiện chỉ ở `origin/dev` `8461a285`, chỉ quản trị mạng, chặn khi ca mở, có nhật ký) lên main, thêm giá trị "đã chuyển sang Kiot" — F §5.
- Siết `current_user_can_use_pos()` (mọi người đã đăng nhập đều qua khi tắt danh sách site) — rủi ro rò dữ liệu xuyên cửa hàng **đang có trên Open POS**, độc lập với Kiot.

### 3.4 Kiot tự làm bằng lõi có sẵn

| # | Việc | Dùng gì của lõi |
|---|---|---|
| SR-K1 | Gắn `AUTH_ACTIONS` (+ `USER_ACTIONS`, `ROLE_ACTIONS`), bỏ `KIOT_DEV_AUTH` ở production (P1-9) | `createServer({ actions })` |
| SR-K2 | Lô nhập người dùng POS hiện hữu: dòng `users` + `external_sub = wp:<id>` + gán vai theo bảng ánh xạ, có bằng chứng; không tạo tài khoản nghiệp vụ mới | `users`, `user_role_assignments`, evidence |
| SR-K3 | `kiot_quay` có chi nhánh + kho (nối mã kho Kế toán / `cc_warehouses`) + danh sách người được đứng quầy; `branchOf` + kiểm quầy trên `kiot.sale.quote/confirm` | `branchOf`, `requireScope` (sau C-SR-3)  <!-- [2026-12-26 11:46 PM Johnny Chu - Chu Hoàng Anh] SR-K3 --> Đã làm phía Kiot ở 35a3cf9; chờ C-SR-4. |
| SR-K4 | `kiot_cutover(shop, state, writer, effective_from)` theo ADR-0010 + cổng gửi: outbox không gửi khi cửa hàng chưa ở `kiot` | `setting_values` bậc branch hoặc bảng Kiot  <!-- [2026-12-26 11:38 PM Johnny Chu - Chu Hoàng Anh] SR-K4 --> Đã làm phần Kiot ở e89023d, bậc tenant (xem BACKLOG). |
| SR-K5 | Khoá API Kế toán **chỉ các chi nhánh đã chuyển**; preflight trước khi gửi; gắn `collectionId` cho thu QR / ngân hàng | cửa nạp Kế toán, `@bizcity/contracts` |
| SR-K6 | Đối soát trước / sau cắt chuyển theo ngày × cửa hàng: doanh thu, thu theo phương thức, trả hàng, công nợ, tồn — ra bảng PASS/FAIL | `GET /api/v1/documents?from&to&branchCode&sourceSystem`, báo cáo lõi; `registerDigestSource` |
| SR-K7 | So quyền POS ↔ Kiot trên người dùng thật bằng `authz.shadow` | `bizcity.authz.shadow` |
| SR-K8 | Test thuộc tính: SI-01 (cách ly tenant), SI-02 (quyền), DI-02 / TS-03 (một lần, không ghi đôi) gắn vào test nghiệm thu | `stability-properties.json` (rubric chưa duyệt) |

## 4. Tiêu chí nghiệm thu → trạng thái hôm nay

| Mã | Tiêu chí (brief) | Trạng thái | Chặn bởi |
|---|---|---|---|
| SR-AC-1 | Đăng nhập Kiot bằng định danh đã xác thực, không tạo lại tài khoản nghiệp vụ | partial (đăng nhập lõi, SR-K1) | C-SR-1, C-SR-5, SR-K1, SR-K2 |
| SR-AC-2 | Thấy đúng dữ liệu theo tenant, chi nhánh, cửa hàng, kho, workspace | partial — tenant: RLS + test Kiot (`ban-hang.test.ts:146` TEST-EXISTS, chạy 105/105 ngày 26/12); chi nhánh / kho / quầy: chưa | C-SR-3, C-SR-4, SR-K3 |
| SR-AC-3 | Không rò xuyên tenant hoặc vượt quyền | partial — xuyên tenant có test; vượt quyền theo cửa hàng / quầy chưa kiểm | SR-K3, SR-K7, SR-K8 |
| SR-AC-4 | POS và Kiot chạy đồng thời ở cửa hàng khác nhau | partial (Kiot, e89023d) | K2, SR-K4, SR-K5 |
| SR-AC-5 | Ngắt POS ở một cửa hàng, bán tiếp bằng Kiot | partial (Kiot, e89023d) | K1, K5/K6, SR-K4, P3 (màn bán) |
| SR-AC-6 | Không mất / trùng doanh thu, chứng từ, công nợ, tồn, bút toán | missing | K2, K10, SR-K5, SR-K6 |
| SR-AC-7 | Đối soát trước và sau chuyển đổi PASS | missing | K7, K8, SR-K6 |
| SR-AC-8 | Rollback an toàn, không phát lại | partial (Kiot, e89023d) | K2 (ngày hiệu lực), SR-K4 |

"Trên hệ thống thật" (brief mục 8): mọi hàng cần một lượt trên tenant thật có `run_id`; hiện chỉ có bằng chứng máy dev.

## 5. Câu hỏi cho chủ dự án (SR-Q)

<!-- [2026-12-26 11:28 PM Johnny Chu - Chu Hoàng Anh] SR-0 — chủ dự án chốt SR-Q1…Q9 ngày 26/12 -->

| Mã | Câu hỏi | Đề xuất | Chủ chốt 26/12 |
|---|---|---|---|
| SR-Q1 | Cửa WP-SSO: chờ lõi (C-SR-1) hay cho Kiot dùng tạm bản của Kế toán? | chờ lõi; Kiot chỉ gắn | **chờ lõi, ưu tiên làm sớm** — yêu cầu gửi lane R: [open-silk #1007](https://github.com/hoanganh8389/open-silk/issues/1007) |
| SR-Q2 | Nguồn vai / chi nhánh của người dùng: Kế toán (đã có giới hạn chi nhánh) hay WP (`perms[]` trên vé)? | Kế toán là nguồn; vé WP là trần | đồng ý đề xuất |
| SR-Q3 | Công tắc một người ghi đặt ở K1 (module `pos`), K2 (cửa nạp) hay cả hai? | cả hai; K2 có ngày hiệu lực để rollback không phát lại | đồng ý đề xuất |
| SR-Q4 | Tồn kho khi Kiot thay POS: Kiot giữ sổ tồn riêng (ADR-0009) hay đọc tồn Kế toán trừ hàng chờ như module `pos`? | đọc tồn Kế toán; sổ Kiot chỉ là hàng chờ, có đối soát | đồng ý đề xuất |
| SR-Q5 | Ngày chuyển: bắt buộc chốt ngày POS (hàng chờ `cho_ghi_so` = 0) trước khi bật Kiot? | bắt buộc | đồng ý đề xuất |
| SR-Q6 | Trả / đổi hàng của đơn bán ở app kia sau chuyển hoặc rollback: cho phép ở đâu? | chỉ app đang ghi; đơn app kia chỉ đọc | đồng ý đề xuất |
| SR-Q7 | "Quầy" thành thực thể gán người ↔ quầy ↔ kho, hay giữ `deviceId`? | thực thể (`kiot_quay` đã có) | đồng ý đề xuất |
| SR-Q8 | Siết `current_user_can_use_pos()` ở Open POS (chạm I-0)? | có, PR riêng ở open-pos | đồng ý đề xuất |
| SR-Q9 | Khung một người ghi: lõi (C-SR-7) hay riêng Kiot? | riêng Kiot trước; đưa lên lõi khi app thứ hai cần | đồng ý đề xuất |
| SR-Q10 | Ai duyệt rubric `stability-properties.json` để DI-02 / TS-03 làm tiêu chí PASS? | — | chưa chốt |

Câu Q-R0-5…13 của lượt R0 vẫn mở ([06](06-blocker-disposition.md)); SR-Q3 trùng Q-R0-10, SR-Q4 nối Q-R0-6.
