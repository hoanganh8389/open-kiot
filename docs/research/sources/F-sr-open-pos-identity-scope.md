# B1 — Open POS: định danh, quyền, phạm vi tổ chức, nguồn ghi nghiệp vụ (cho kế hoạch Open Kiot thay thế + chạy song song)

<!-- [2026-12-26 11:23 PM Johnny Chu - Chu Hoàng Anh] SR-0 — báo cáo nguồn của lượt nghiên cứu Seamless POS Replacement (agent đọc mã, chỉ đọc, không chạy test); tổng hợp ở ../11-seamless-replacement.md -->

- Đọc-only. Worktree detached tại origin/main: `open-pos@9a56b453`, `open-pos-backend@b607b66a` (tsm), `open-ketoan-bridge@6138e4b8`. Một số mục ghi rõ `open-pos@origin/dev(8461a285)` — **chưa có trên main**.
- Kế thừa, không làm lại: `_findings/A1-open-pos.md` (luồng React, idempotency đơn, fallback, shift) và `_findings/A3-open-ketoan-bridge-backend.md` (intake, Store Day, docKey `pos:`).
- Nhãn: **CODE** (thấy trong mã) · **TEST-EXISTS** (có tệp test khẳng định, chưa chạy) · **CONTRACT** (chỉ tài liệu/chú thích thiết kế) · **UNKNOWN**.
- Luật repo: `LUAT-TOI-THUONG` I-0 — luồng bán không được đụng. Mọi đề xuất song song/thay thế phải đứng ngoài luồng bán của open-pos.

## 1. Định danh

| Hỏi | Trả lời | Bằng chứng | Nhãn |
|---|---|---|---|
| Người dùng POS là ai | WP user (`wp_users.ID`), đăng nhập bằng cookie WP. Trang đăng nhập riêng ở `/pos/` gọi `wp_signon` (vẫn qua filter `authenticate`), khoá 5 lần sai / 15 phút | `open-pos@9a56b453:includes/class-tgs-pos-login.php:1-34,245-248` | CODE |
| Shop | Mỗi shop = một blog multisite ("650 shop, mỗi shop một site"). Có lớp bao `TGS_POS_Site` để chạy cả WP một site | `open-pos@9a56b453:functions/class-tgs-pos-data-migration.php:9`; `includes/class-tgs-pos-site.php:1-30` | CODE |
| Tenant | Không có tenant id trong WP. Tenant = điều kế toán **báo** cho blog qua cầu nối (`tgs_tenant_of_blog` / `tgs_okt_connection`), "không suy từ khoá hay blog id"; thiếu thì dùng tenant chung của mạng `TGS_Acc_Config::sso_tenant()` | `open-pos-backend@b607b66a:functions/class-tgs-catalog-source.php:168-175`; `open-pos@9a56b453:includes/class-tgs-pos-react-shell.php:636-662` | CODE (+ test `open-pos-backend:tests/test-okt-connection-view-wp.php:36` TEST-EXISTS) |
| React → kế toán | Trang vỏ `/pos/*` in `window.__POS_BOOT__` có **vé SSO** HMAC-SHA256 sống 60 s; React đổi vé lấy phiên ở `POST /api/v1/auth/wp-sso` (module pos thật) hoặc `POST /pos/auth/exchange` (API giả). Access/refresh token chỉ giữ trong bộ nhớ (zustand), không localStorage | `includes/class-tgs-pos-react-shell.php:31,409,690-723`; `react/src/api/auth.ts:15-25`; `react/src/api/session.ts:5-34` | CODE |
| Claims của vé | `sub=wp:<ID>`, `email`, `wp_user_id`, `name`, `login`, `blog_id`, `branch_code`, `branch_name`, `perms[]`, `tenant`, `iat`, `exp`, `nonce`, `aud?` | `react-shell.php:700-718` | CODE |
| Khoá ký vé | `TGS_POS_SSO_SECRET` → khoá SSO của cầu nối → **`wp_salt('auth')`** (server thật sẽ từ chối) | `react-shell.php:544-556` | CODE |
| Gọi API kế toán | Header `Authorization: Bearer`, `X-Branch`, `X-Device-Id` (uuid trong localStorage), `Idempotency-Key`; 401 → `setReauth` xin vé WP mới (kế toán không cấp refresh) | `react/src/api/client.ts:168-171,232-260`; `react/src/api/deviceId.ts` (deviceId.test.ts TEST-EXISTS) | CODE |
| React → PHP WP | REST `tgs-pos/v1` bằng cookie + `X-WP-Nonce` (`wp_rest`); AJAX cũ bằng `posNonce`(`tgs_pos_nonce`) / `tmdNonce`(`tmd_pos_nonce`) in sẵn trong BOOT | `react-shell.php:413-422`; `react/src/api/wpRest.ts` | CODE |
| Máy chủ ↔ máy chủ | Kế toán → WP: `ledger-mirror` ký `X-TGS-Signature` = hmac(`ts.body`), lệch ≤ 300 s; `ketoan-events` ký HMAC (`TGS_KETOAN_WEBHOOK_SECRET`). WP → kế toán (cầu nối): `X-Api-Key` theo blog, hoặc khoá cài đặt + `X-OKT-Blog`, hoặc Bearer phiên thu ngân | `includes/class-tgs-pos-ledger-mirror.php:9-14,82-88`; `includes/class-tgs-pos-ketoan-events.php:65-70`; `open-ketoan-bridge@6138e4b8:includes/class-tgs-acc-api-client.php:21,34-37,325,344` | CODE |
| OAuth / application-password | Không thấy | grep toàn 3 repo | UNKNOWN (coi như không có) |

**Nhận xét quan trọng:** kế toán khớp người theo `sub=wp:<ID>` trước email (chú thích) — tức **định danh nghiệp vụ hiện nay = WP user ID của mạng multisite**. Open Kiot muốn "không tạo lại tài khoản" thì phải giữ được ánh xạ `wp:<ID>` ↔ người dùng kế toán. `react-shell.php:686-689` CONTRACT (phía kế toán chưa đọc ở đây).

## 2. Vai trò và quyền

### 2.1 Danh sách quyền WP được kiểm

| Quyền / vai trò | Nơi kiểm | Nhãn |
|---|---|---|
| role `tmd_pos_user` (`read`, `edit_posts`, `publish_post`) do `add_role` mỗi `admin_init` | `open-pos@9a56b453:include/class-tmdpos-init.php:605-617` | CODE |
| `read` / `edit_posts` / `manage_options` (cả trên **mọi blog** user thuộc về, kể cả blog 1) → được dùng POS | `includes/class-tgs-pos-permission.php:91-98,138-189` | CODE |
| `manage_options` (vào wp-admin; màn "chưa nối"; tồn max) | `class-tgs-pos-login.php:156-159`; `react-shell.php:160`; `stock-max/class-tgs-pos-stock-max-repository.php:46,753` | CODE |
| `manage_network` / `is_super_admin` (phân quyền site POS, cấu hình QR, vé có `pos:report`) | `class-tgs-pos-site-permission.php:341,365-369,426-430`; `class-tgs-pos-qr-config.php:475,772,827`; `react-shell.php:669-683` | CODE |
| Chức vụ (`position_id`, site option `tgs_staff_management_data` của plugin ngoài tgs-multisite-hierarchy): `staff` (mặc định) không được "hoàn hàng không đổi trả" | `includes/class-tgs-pos-return-permission.php:1-23,35-55` | CODE |
| tsm: `manage_options` (36 chỗ), `manage_network_options`, `tgs_approve_ticket` (duyệt phiếu), `tgs_catalog_site_edit` (sửa danh mục shop), `tgs_manage_permissions` (menu) | `open-pos-backend@b607b66a:functions/ajax/class-tgs-ajax-transaction-create.php:718,814`; `functions/class-tgs-catalog-group-code.php:42`; `admin-views/components/header-mega-nav.php:841` | CODE; test `tests/test-shop-price-lists-wp.php:213` TEST-EXISTS |
| Quyền kế toán mang trên vé: `pos:sell, pos:return, pos:cancel, catalog:read, loyalty:read, voucher:use` + nhóm `mua-hang:*`, `kho:transfer-*`, `xuat-dieu-chinh:*`, `quy:fund-transfer-*`, `de-nghi-dieu-chuyen:*` + mã cũ; `pos:report` chỉ super admin | `react-shell.php:570-628,669-683` | CODE |

### 2.2 Gán người ↔ shop / kho / quầy

| Mức | Lưu ở đâu | Nhãn |
|---|---|---|
| User ↔ shop | Bảng mạng `{base_prefix}tgs_pos_site_permissions(id, user_id, site_id, created_at, UNIQUE(user_id,site_id))`; bật theo blog bằng option `tgs_pos_permission_enabled` (mặc định **tắt** → ai đăng nhập cũng vào) | `class-tgs-pos-site-permission.php:27,51-69,130-149` | CODE |
| User ↔ blog role | `wp_usermeta` `{blog_prefix}capabilities` | `class-tgs-pos-permission.php:14-22` | CODE |
| User ↔ chi nhánh bên kế toán | "kế toán giới hạn theo chi nhánh của tài khoản (đã mở ca / đã bán / gán ở Phân quyền)" — nằm ở kế toán, không ở WP | `react-shell.php:664-668` | CONTRACT |
| User ↔ kho, ↔ quầy | Không có bảng. "Quầy" chỉ là `X-Device-Id` của trình duyệt | `react/src/api/client.ts:168` | CODE (không có gán) |

### 2.3 Thực thi phía máy chủ — thực tế

- `TGS_POS_Permission::current_user_can_use_pos()` **gần như luôn true** cho người đã đăng nhập: khi bật phân quyền site mà user không có dòng trong `tgs_pos_site_permissions`, hàm vẫn rơi xuống nhánh `read` trên blog hiện tại, rồi trên **mọi blog user thuộc về**, rồi `current_user_can('read')` (`class-tgs-pos-permission.php:154-186`). Danh sách cho phép chỉ thật sự chặn ở `template_redirect` theo **tiêu đề trang** (`is_pos_page` so `post_title`) (`class-tgs-pos-site-permission.php:74-126`). CODE.
- Vỏ React `maybe_render` chỉ đòi `is_user_logged_in()` rồi phát vé kèm `blog_id`/`branch_code` của blog đang mở (`react-shell.php:120-145`). Trên multisite, người đăng nhập mạng mở `/pos/` của shop khác có thể nhận vé shop đó nếu phân quyền site đang tắt. CODE (suy ra từ mã; chưa chạy).
- AJAX (140 action `wp_ajax_*`): đa số **chỉ** `check_ajax_referer` — có chủ ý: "VÌ SAO KHÔNG KIỂM TRA QUYỀN … tài khoản shop trên site con nhiều khi không phải thành viên" (`functions/ajax/class-tgs-pos-ajax-cash-fund.php:25-45`; `includes/class-tgs-pos-quy-rest.php:18-20`). CODE.

Handler thiếu kiểm quyền (chỉ đăng nhập / nonce), theo đếm trong tệp:

| Nhóm | Tệp | Kiểm |
|---|---|---|
| Ghi đơn, thanh toán, khách (POS cũ) | `functions/ajax/class-tgs-pos-ajax-order.php:101,165-167` (`save_order` …) | nonce `tmd_pos_nonce` — nhưng bị `Write_Fence::close_ajax` đóng ở shop React (`includes/class-tgs-pos-write-fence.php:31-37,264`) |
| Chuyển kho nội bộ, đề nghị mua, xuất điều chỉnh, chuyển tiền, kệ hàng, receipt-method, VietinBank | `functions/ajax/class-tgs-pos-ajax-{internal-transfer,po-request,adjustment-export,cash-transfer,shelf-layout,receipt-method}.php`, `class-tgs-pos-vietinbank-*.php` | nonce only |
| Tồn realtime, đối soát (settle), tồn max | `includes/class-tgs-pos-realtime-inventory-ajax.php`, `class-tgs-pos-recon-gate.php`, `stock-max/class-tgs-pos-stock-max-ajax.php` | nonce / không thấy nonce trong tệp ajax tồn max (UNKNOWN: có thể kiểm ở helper) |
| REST chỉ `is_user_logged_in` | `class-tgs-pos-quy-rest.php:90-96`, `class-tgs-pos-password-gateway.php:45-49`, `class-tgs-pos-qr-gateway.php:51-68`, `class-tgs-pos-fallback.php:32-38` (nhận đơn dự phòng) | logged-in only |
| REST dùng `current_user_can_use_pos` (≈ logged-in, xem trên) | backoffice, de-nghi, ketoan-orders, kho-chuyen, kho-ton-xuat, customer, einvoice, payment-transactions, thiet-lap | xem 2.3 |
| `nopriv` | `tgs_pos_vtb_list_transactions` (nonce + `is_user_logged_in` bên trong), `tgs_pos_check_session`, `tgs_pos_log_logout_reason` (`include/class-tmdpos-init.php:54,58`); tsm `tgs_shop_validate_phone/email` (`open-pos-backend:functions/ajax/class-tgs-ajax-contact.php:42,44`) | công khai |

Kết luận: phân quyền **thật** của nghiệp vụ bán nằm ở kế toán (quyền trên vé + giới hạn chi nhánh), còn WP chỉ "đã đăng nhập + nonce". Nhưng **quyền trên vé do WP tự khai** (bộ lọc `tgs_pos_react_ticket_perms`), kế toán "chỉ bỏ mã không biết" — kế toán có giao với quyền riêng của người đó hay không: UNKNOWN.

## 3. Phạm vi tổ chức

```
Mạng WP multisite (network)  ── tenant chung sso_tenant (fallback)
 └─ blog (= shop / cửa hàng, 1 blog ↔ 1 tenant kế toán, selfcheck SC-3)
     ├─ branchCode (chi nhánh kế toán): tgs_pos_branch_code > TGS_ACC_BRANCH_CODES[blog] / tgs_acc_branch_code
     │      > tgs_multisite_hierarchy_data.sites[blog].htsoft_srid → {base_prefix}htsoft_chinhanh.TEN > wp_blogs.tgs_site_code
     ├─ kho (warehouse): danh mục ở kế toán (DM12, mỗi kho thuộc 1 chi nhánh, có kho mặc định);
     │      bản sao wp_N_local_warehouse_zone; map site option tgs_acc_warehouse_map[branch][whCode]
     ├─ blog "kho" trong cây: tgs_multisite_hierarchy_data.sites[blog].type ∈ {warehouse,kho,branch,chi_nhanh} hoặc có con
     ├─ quầy: không mô hình hoá — X-Device-Id (localStorage) + dải số theo deviceId
     └─ ca (shift): ở module pos kế toán (/pos/shifts/open|close|current); local mode (dev) có {prefix}tgs_pos_shifts
```

| Mục | Bằng chứng | Nhãn |
|---|---|---|
| branch code ưu tiên | `open-pos:includes/class-tgs-pos-react-shell.php:517-536`; `open-ketoan-bridge:includes/class-tgs-acc-source.php:180-230` | CODE |
| Chi nhánh tự tạo bên kế toán khi gắn phân cấp | `open-ketoan-bridge:includes/class-tgs-acc-branch-sync.php:1-45` | CODE |
| Kho lấy từ kế toán, mã lạ bị bỏ | `open-ketoan-bridge:includes/class-tgs-acc-warehouse-sync.php:1-30` | CODE |
| Blog kho | `open-pos:includes/stock-max/class-tgs-pos-stock-max-helper.php:310-319` | CODE |
| Tenant per blog, khoá theo blog | `open-ketoan-bridge:includes/class-tgs-acc-blog-keys.php:1-13`; selfcheck SC-3/SC-13 (A3) | CODE / TEST-EXISTS (`tests/selfcheck-test.php:124-127`) |
| Ca | A1 §7; `open-ketoan-bridge:includes/class-tgs-acc-pos-local.php:57-63,729` | CODE |
| Công ty / pháp nhân | Không có trong WP; `GET /api/v1/tenant` trả `code,name,tax_code` (A3) | UNKNOWN phía WP |

### docKey gửi kế toán

| Nguồn | docKey | Bằng chứng | Nhãn |
|---|---|---|---|
| Module pos kế toán (React bán) | `pos:<branchCode>:sale:<orderId uuid>` (do kế toán sinh) | A3 §2 (`order.ts:476-478`) | CODE (repo khác) |
| Cầu nối từ sổ WP (local_ledger, POS cũ / phiếu kho tsm) | `btsoft:<blog_id>:sale:<sale_id>`, `:return:`, `:receipt:`, `:refund:`, `:purchase:`, `:supplier-return:`, `:gt-out:`/`:gt-in:`, `:adjust:`, `:export-adjust:`, `:cash_transfer:` | `open-ketoan-bridge:includes/class-tgs-acc-mapper.php:221,253,270,387,475,586,657,692,723-727` | CODE |
| Bản sao WP của chứng từ kế toán | `local_ledger_source_id = 'pg:<uuid>'` → cầu nối **không** gửi ngược | `open-ketoan-bridge:includes/class-tgs-acc-source.php:144-158`; `class-tgs-acc-ledger-mirror.php:18,203` | CODE |
| Đơn từ shop `local` (dev) | gửi `POST /api/v1/m/pos/orders`, `Idempotency-Key: pos-order:<id>`, `codeSource:"wp"` | `open-ketoan-bridge:includes/class-tgs-acc-pos-local.php:20-24` | CODE (bridge) / phía tgs_pos chỉ ở origin/dev |

Lưu ý: khoá `btsoft:` dùng **WP blog_id số** — lịch sử chứng từ kế toán gắn chặt vào blog id. Open Kiot không có blog id thì không được dùng lại không gian khoá này.

## 4. Nơi ghi nghiệp vụ có thẩm quyền

| Dữ liệu | Shop React (mặc định trên main) | Bằng chứng | Nhãn |
|---|---|---|---|
| Đơn bán / hoàn / thu / chi (local_ledger type 10, 11, 7, 8 + con 2, 3) | **Module pos kế toán (PG)**; WP `local_ledger*` chỉ là bản sao ghi qua `ledger-mirror`; mọi đường ghi khác bị `Write_Fence` (filter `query`) chặn | `open-pos:includes/class-tgs-pos-write-fence.php:1-17,26-44,58`; `class-tgs-pos-ledger-mirror.php:1-30,45` | CODE; tests `tests/test-hang-rao-*.php`, `test-ledger-mirror.php`, `test-mirror-*.php` TEST-EXISTS |
| Thanh toán | nhúng trong đơn (`payment`) + `customer_payment` riêng cho QR/thu nợ; QR qua plugin `TTCK_API` | A1 §4; `includes/class-tgs-pos-qr-gateway.php:63-68` | CODE |
| Công nợ khách | kế toán: `GET /pos/customers/{id}/debt`, `POST …/debt/collect` (Idempotency-Key uuidv7) | `react/src/api/hooks/debt.ts:13,23-33` | CODE |
| Tồn kho | Kế toán là sổ chính cho hàng bán ra (export qua mirror). Phiếu kho (nhập mua, chuyển kho, điều chỉnh) **vẫn ghi ở tsm** (`local_ledger_item`, type 1 nhập / 2 xuất / 3 hoàn / 21 điều chỉnh, chỉ phiếu `approver_status=1`) rồi cầu nối đẩy `btsoft:` | `class-tgs-pos-write-fence.php:7`; `open-pos-backend:functions/class-tgs-inventory-helper.php:1-30` | CODE |
| Danh mục / giá | `tgs_catalog_source` theo blog: `local` (tsm tự quản) hoặc `ketoan` (bản sao, cổng ghi `tgs_catalog_write_gate`) | `open-pos-backend:functions/class-tgs-catalog-source.php:176-200`; `open-ketoan-bridge:includes/class-tgs-acc-switch.php:1-20` | CODE |
| Khách | kế toán partners; WP `local_ledger_person` là bản sao (bị fence) | `class-tgs-pos-write-fence.php:6` | CODE |

Idempotency:

| Lớp | Cơ chế | Bằng chứng | Nhãn |
|---|---|---|---|
| React → kế toán | `Idempotency-Key` uuidv7 một lần mỗi lần bấm, lưu IndexedDB trước khi gửi, gửi lại cùng khoá | A1 §3 | CODE + TEST-EXISTS |
| Kế toán → WP mirror | khoá `pg:<uuid>` + role, bảng `{prefix}tgs_pos_mirror(pg_id, role, ledger_id, entity, version…)`, `version ≤ stored` → bỏ qua; transaction + retry deadlock 3 lần | `class-tgs-pos-ledger-mirror.php:43,127-142,155-170,194,209,485-495` | CODE + TEST-EXISTS |
| Sự kiện kế toán → WP | inbox `{base_prefix}tgs_pos_ketoan_inbox` theo id sự kiện; đã ghi thì trả kết quả cũ | `class-tgs-pos-ketoan-events.php:22,34,98-105,434-445` | CODE |
| Cầu nối → kế toán | `{base_prefix}tgs_acc_push_log(blog_id, doc_key UNIQUE, version, content_hash, status, pushed_at)`; không đổi → bỏ; đổi nội dung → tăng version; dòng nguồn mất → cancel; `_tax` log riêng; lượt chạy `tgs_acc_push_run` | `open-ketoan-bridge:includes/class-tgs-acc-push-log.php:3-14,40-49,63-100` | CODE |
| Chống chéo nguồn | khoá `pg:<id>` thuộc máy bán không bị phiếu kế toán ghi/huỷ | `open-ketoan-bridge:includes/class-tgs-acc-ledger-guard.php:5-10`; `class-tgs-acc-ledger-mirror.php:89,167-170` | CODE |
| Số phiếu | `{shop}AA{seq}` 12 ký tự (giới hạn phần mềm cũ); dải số xin từ kế toán `POST /pos/sequences/reserve` kèm `deviceId`; option `tgs_pos_sale_seq*` bị chặn tăng | `includes/class-tgs-pos-sale-code.php:1-40`; `react/src/api/client.ts:122-139`; `class-tgs-pos-write-fence.php:255` | CODE |

## 5. Điểm tựa cho chạy song song / thay thế

| Có sẵn | Ý nghĩa cho Open Kiot | Bằng chứng | Nhãn |
|---|---|---|---|
| Công tắc nguồn chứng từ theo shop `tgs_pos_source_mode = ketoan|local`, chỉ quản trị mạng đổi, **cấm đổi khi ca đang mở**, ghi nhật ký, action `tgs_pos_source_mode_changed` | Mẫu sẵn cho "cắt tại một cửa hàng": thêm giá trị kiểu `kiot`/`off` hoặc làm tương tự | `open-pos@origin/dev(8461a285):includes/class-tgs-pos-source-mode.php:1-31,77-103` | CODE (chưa merge main) |
| Tạm dừng cầu nối theo blog `tgs_acc_paused` / `tgs_acc_paused_map` (`wp tgs-acc pause`) | dừng đẩy `btsoft:` của shop | `open-ketoan-bridge:includes/class-tgs-acc-events.php:50-52,833-849` | CODE |
| Bật/tắt phân quyền site + danh sách user/site | có thể dùng để rút user khỏi `/pos/` của shop đã chuyển | `class-tgs-pos-site-permission.php:130-230` | CODE |
| `tgs_catalog_source` + thủ tục chuyển `local→ketoan` theo lượt, đối chứng diff=0 | master data đã quy về kế toán: Open Kiot đọc từ kế toán, không cần xuất từ WP | `open-ketoan-bridge:includes/class-tgs-acc-switch.php:1-20` | CODE |
| Màn bán tự đóng khi shop chưa nối kế toán (`render_not_connected`) | "tắt POS" gián tiếp | `react-shell.php:138-145,155` | CODE |
| Cổng đối soát chặn bán 06:30–20:00 khi tồn WP lệch Excel | **rủi ro**: nếu Open Kiot bán mà WP không có bản sao, tồn WP lệch → shop POS bị chặn | `includes/class-tgs-pos-recon-gate.php:1-22` | CODE |
| Công cụ: `open-ketoan-bridge/tools/{danh-muc-hang,doi-chieu-ke-toan,xuat-tai-san-cu}.php`, reconcile docKey WP↔KT; `open-pos/tools/{kiem-tra-ma-phieu,doi-ma-phieu-ban}.php` | đối soát trước/sau | (A3; tên tệp) | CODE (chưa đọc nội dung) |
| Read-only mode cho POS | không thấy | — | UNKNOWN |
| Cờ tính năng per-shop cho "POS cũ vs React" | đã bỏ: `engine()` luôn `react` | `react-shell.php:56-73` | CODE |

## 6. Rủi ro khi chạy song song

| # | Rủi ro | Cơ chế | Giảm thiểu đề xuất |
|---|---|---|---|
| R1 | Trừ kho hai lần | Cùng chi nhánh, hai app cùng gửi `sale` cho một giao dịch thật (nhân viên bấm cả hai). Khoá idempotency khác không gian (`pos:` vs `kiot…`) → kế toán không khử | Chỉ cho **một** app ghi bán trên một `branchCode` tại một thời điểm; công tắc theo shop + cấm đổi khi ca mở |
| R2 | Ghi sổ hai lần qua đường phụ | Bản sao WP không có `local_ledger_source_id='pg:'` (ví dụ Open Kiot ghi thẳng vào `local_ledger`) → cầu nối đẩy thêm `btsoft:` | Open Kiot không bao giờ ghi `local_ledger*`; nếu cần bản sao thì đi `ledger-mirror` với khoá `pg:` |
| R3 | Trùng số phiếu | Số `{shop}AA{seq}` theo shop + dải theo `deviceId`; app khác tự đánh số → trùng docNo hoặc `POS_CODE_TAKEN` | Dùng chung `POST /pos/sequences/reserve` hoặc tiền tố riêng; giữ ≤ 12 ký tự nếu còn đồng bộ phần mềm cũ |
| R4 | Tồn WP lệch → cổng đối soát chặn bán | WP chỉ biết bán qua mirror `pg:` | Kế toán mirror cả đơn Open Kiot về WP, hoặc tắt recon gate ở shop đã chuyển |
| R5 | Rò chéo shop | `current_user_can_use_pos` rơi về `read` ở bất kỳ blog; vỏ React phát vé cho mọi người đã đăng nhập | Open Kiot phải kiểm quyền shop ở API (không tin `blog_id`/`branch_code` client gửi); bật danh sách user/site |
| R6 | Store Day / chốt ngày | Gate theo tiền tố docKey, chưa đăng ký trong production (A3) | Đăng ký tiền tố của Open Kiot cùng lúc |
| R7 | Ca mở dở khi chuyển | đơn dự phòng trong IndexedDB chưa gửi; NT-BH-112 chặn chốt ca khi còn hàng đợi (A1 §7) | Điều kiện cắt: không ca mở, hàng đợi fallback = 0 |
| R8 | Rollback phát lại giao dịch | mirror bỏ qua `version ≤ stored`; push log theo `doc_key` UNIQUE — an toàn nếu giữ nguyên khoá | Rollback không sinh khoá mới cho chứng từ cũ |

## Facts Open Kiot must preserve

1. Định danh người = WP user ID dạng `sub=wp:<ID>` (kế toán khớp theo sub trước email); email chỉ là phụ.
2. 1 shop = 1 WP blog = 1 tenant kế toán; tenant do kế toán báo, không suy từ blog id/khoá.
3. `branchCode` lấy theo thứ tự ưu tiên ở mục 3; phải khớp mã cầu nối (SC-13).
4. Sổ bán có thẩm quyền ở module pos kế toán; WP `local_ledger*` là bản sao khoá `pg:<uuid>` + role + version, bị Write Fence bảo vệ.
5. Không gian docKey đang dùng: `pos:<branch>:sale:<uuid>` và `btsoft:<blog_id>:<kind>:<id>`; Open Kiot cần tiền tố riêng, không tái dùng.
6. Idempotency: `Idempotency-Key` một lần mỗi thao tác; docKey + version + content hash; push log UNIQUE `doc_key`.
7. Quyền kế toán trên vé (`pos:sell`, `pos:return`, `pos:cancel`, …; `pos:report` chỉ quản trị) và giới hạn chi nhánh ở kế toán.
8. Quy tắc đổi nguồn: chỉ quản trị mạng, không ca mở, có nhật ký (origin/dev).
9. Số phiếu tuần tự theo shop, ≤ 12 ký tự, dải số theo thiết bị.
10. Hoàn hàng không đổi trả bị chặn với chức vụ `staff` (máy chủ kiểm).

## UNKNOWN items to ask the owner

1. Kế toán có giao quyền trên vé WP với quyền riêng của người dùng, hay tin hoàn toàn `perms[]` WP khai?
2. Kế toán gán người ↔ chi nhánh ở đâu (bảng, API) và Open Kiot có đọc được không?
3. Có cần giữ đăng nhập WP (cookie) cho Open Kiot, hay Open Kiot đổi vé `wp-sso` như React?
4. `tgs_pos_source_mode` (origin/dev) bao giờ lên main; có chấp nhận thêm giá trị cho Open Kiot không?
5. Tiền tố docKey và dải số phiếu cho Open Kiot; còn phải đồng bộ phần mềm cũ 12 ký tự không?
6. Open Kiot có phải mirror đơn về WP `local_ledger` (cho tsm, báo cáo, recon gate, hoá đơn Viettel gắn `local_ledger_id`) không?
7. "Quầy" có cần thành thực thể (gán user ↔ quầy ↔ kho) hay giữ `deviceId`?
8. Có bật `tgs_pos_permission_enabled` ở shop thật không; có chấp nhận siết `current_user_can_use_pos` (bỏ nhánh `read` trên blog khác) không — chạm I-0?
9. tsm `stock-max` AJAX không thấy nonce trong tệp — kiểm ở đâu?
10. Plugin ngoài tgs-multisite-hierarchy (`tgs_staff_management_data`, cây shop/kho) — mã nguồn ở đâu, ai sở hữu?
