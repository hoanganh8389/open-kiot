# B3 — Thẩm quyền dữ liệu · chuyển đổi POS → Kiot theo cửa hàng · chống trùng · đối soát · rollback (Open-Kế toán, read-only)

<!-- [2026-12-26 11:23 PM Johnny Chu - Chu Hoàng Anh] SR-0 — báo cáo nguồn của lượt nghiên cứu Seamless POS Replacement (agent đọc mã, chỉ đọc, không chạy test); tổng hợp ở ../11-seamless-replacement.md -->
<!-- [2026-12-26 11:19 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — B3: thẩm quyền, cutover từng cửa hàng, chống trùng, đối soát, rollback -->

Nguồn ghim (worktree detached ở origin/main; không sửa, không commit):

| Repo | SHA | Ghi chú |
|---|---|---|
| open-ketoan | `9af5221d` (merge PR #2850) | **khác** `f17bb61b` mà A3 dùng ⇒ mọi số dòng của open-ketoan dưới đây đã đọc lại ở `9af5221d` |
| bizcity-platform | `268df7e6` | cùng A4 |
| open-silk | `c61220d3` | **mới hơn** `1fd75d9f` của 00-SYNTHESIS; `@bizcity/contracts` ở đây đã có `collectionId` |
| open-kiot / open-ketoan-bridge | `49cdb738` / `6138e4b8` | chỉ trích lại qua A2 / A3, không đọc lại |

Nhãn: CODE · TEST-EXISTS (không chạy — không có `node_modules`) · CONTRACT · UNKNOWN. Không lệnh nào được chạy ở lượt này ngoài grep/sed.
Viết tắt đường dẫn: `DS` = `open-ketoan@9af5221d:packages/kernel/src/modules/documents/document.service.ts`; `COL` = `open-ketoan@9af5221d:packages/kernel/src/modules/intake/collection.ts`; `GATE` = `open-ketoan@9af5221d:packages/kernel/src/modules/store-day/gate.ts`.

---

## 1. Thẩm quyền dữ liệu gốc (master data)

| Dữ liệu | Chủ (authoritative) | Bằng chứng | Nhãn | POS lấy thế nào hôm nay | Kiot đọc chung được không |
|---|---|---|---|---|---|
| Mặt hàng (`item_id`), ĐVT, chi nhánh / kho (`branch_code`) | **open-ketoan** | bảng tám trục `bizcity-platform@268df7e6:docs/standard/BIZCITY-SPINE-v1.md:28-38` (item, branch, partner: chủ = open-ketoan; "không tự tạo mặt hàng từ chứng từ") | CONTRACT | module `pos` (trong chính open-ketoan) đọc khung nhìn `bizcity_read.products / branches / warehouses` (`open-ketoan@9af5221d:modules/pos/api/read.ts:66`, `transfer-suggest.ts:24-48`); POS WP cũ: bridge kéo về bảng tsm "BẢN SAO" (A3 §6, bridge@6138e4b8 `class-tgs-acc-catalog-sync.php:1-20`) | Có: changefeed `GET /api/v1/sync/:axis` + `/digest`, `SYNC_AXES = ['items','partners','branches']` (`open-ketoan@9af5221d:apps/api/src/modules/sync/sync.routes.ts:5-6,24,36`; `sync.service.ts:14`) — CODE. Kiot ADR-0005 `data_authority` `local`/`ketoan` theo tenant (A2 dòng 64) |
| Giá bán / CTKM / chính sách bán | **open-ketoan** (lõi policy) | `POST /api/v1/policies/evaluate` (`open-ketoan@9af5221d:apps/api/src/modules/system/policy.routes.ts:110`); pilot NT-BH-144 tiền combo do lõi tính (00-SYNTHESIS §4) | CODE | module `pos` gọi `core.policy.list` / `core.policy.evaluate` (README module `modules/pos/README.md` mục NT-BH-077/100); giá chi nhánh `bizcity_read.branch_prices` (`transfer-suggest.ts:48`) | Có qua cùng API bằng khoá app; trục `price` **không** có trong `SYNC_AXES` ⇒ không có changefeed giá (UNKNOWN cách Kiot giữ bản sao giá; A2: Kiot ADR-0005 §7 price/tax `local`) |
| Khách hàng (đối tượng công nợ `partner.code`) | **open-ketoan** | SPINE `:35` ("ngoài gửi mã, một chiều"); module `pos` "không ghi được danh mục đối tượng; khách mới đi kèm đơn" (`modules/pos/README.md`, đoạn Hoàn/đổi W2) | CONTRACT + CODE | đọc `bizcity_read.partners` (`read.ts:106`) | Có (`sync/partners`) |
| Tồn kho | **open-ketoan** (sổ kho từ chứng từ đã ghi) | §2 | CODE | `bizcity_read.stock_on_hand_z` trừ hàng chờ chốt ngày (`modules/pos/api/catalog.ts:113-121`) | Đọc được view qua module; qua HTTP: `GET /api/v1/inventory/items` (`apps/api/src/modules/inventory/inventory-report.routes.ts:81`). **Nhưng Kiot ADR-0009 giữ tồn riêng** `kiot_stock_balance` (A2 dòng 68) ⇒ hai sổ tồn |
| Store Day (ngày kinh doanh, đóng/mở, lần chuyển) | **open-ketoan kernel** | bảng `store_days`, `store_day_transfers` (`open-ketoan@9af5221d:db/migrations/0270_store_day_cong_ghi_so.sql:4-8`); route `/api/v1/ke-toan/store-day[/close|/reopen|/transfer]` (`apps/api/src/phan-he/ke-toan/dong-ngay/routes.ts:151-178`) | CODE | POS: `mod_pos.chot_ngay` + hàng chờ `cho_ghi_so` (`modules/pos/api/ghi-so.ts:1-7,40-42`) | Đọc `GET /api/v1/ke-toan/store-day?branchCode&date` (CODE); phạm vi cổng chỉ theo tiền tố docKey (§3) |
| Hệ thống tài khoản, quy tắc hạch toán | **open-ketoan** | `GET/POST /api/v1/accounts` (`apps/api/src/modules/access/route-guards.ts:64-66`); module `pos` "không có số tài khoản nào", định khoản ở ACC41 (`modules/pos/README.md` đoạn NT-BH-014/042) | CODE | — | Không cần: Kiot gửi chứng từ nghiệp vụ, lõi định khoản |
| Chứng từ bán (`doc_ref`) | **app phát hành** | SPINE `:38` | CONTRACT | `pos:<branch>:sale:<orderId>` (A3 §2.3) | Kiot sở hữu `kiot.sale:<ULID>` (A2 dòng 186) |

Kết luận 1: mọi danh mục gốc và sổ (kho, công nợ, cái) thuộc open-ketoan; "POS" phía máy chủ hôm nay **chính là module `pos` chạy trong open-ketoan**, nên không có luồng "POS gửi danh mục sang kế toán" — chỉ có chiều ngược lại (bridge cho WP cũ). Kiot đọc được cùng nguồn (items/partners/branches changefeed, policy evaluate, inventory). Ngoại lệ đáng lo: tồn kho (Kiot giữ sổ tồn riêng) và giá (không có changefeed).

## 2. Tồn kho: trừ ở đâu, có trừ đôi không

| Câu hỏi | Trả lời | Bằng chứng | Nhãn |
|---|---|---|---|
| Sổ kho kế toán sinh từ đâu | Mỗi chứng từ **đã ghi sổ** (`posted`) trải dòng hàng vào `inventory_movements`; `sale` = ra kho; phiên bản mới xoá dòng cũ rồi ghi lại | `open-ketoan@9af5221d:packages/kernel/src/modules/inventory/inventory-movement.repository.ts:8-22,89-100`; gọi ở `DS:642` (sau cổng Store Day `DS:578-583` và chống trùng tiền `DS:600-608`) | CODE |
| Chứng từ `pending` (ACC14, SD-HOLD) có trừ kho kế toán không | **Không** — chỉ khi `posted` | `DS:570-583` return trước `DS:642` | CODE |
| Tồn POS bán được | `stock_on_hand_z` (từ `inventory_movements`) **trừ** đơn còn trong hàng chờ `mod_pos.cho_ghi_so` chưa vào sổ kho | `modules/pos/api/catalog.ts:113-121`; `ghi-so.ts:296-308` (`luongCho`); header `ghi-so.ts:6` "Tồn bán hàng trừ cả đơn đang chờ" | CODE |
| Kiot trừ tồn ở đâu | Sổ riêng `kiot_stock_move` + `kiot_stock_balance`, `FOR UPDATE`, chính sách `block`/`allow_negative` | A2 dòng 68, 161-168 (open-kiot@49cdb738) | CODE (qua A2) |
| Hai app cùng gửi `sale` cho một cửa hàng | Hai docKey khác tiền tố ⇒ lõi coi là hai chứng từ ⇒ **hai lần ra kho** nếu cùng một lần bán thật. Không có khoá nào theo cửa hàng × nguồn | không có mã chặn: grep `kiot`, `allowed_source`, `cutover` trong `*.ts`/`*.sql` của open-ketoan = 0 kết quả | CODE (vắng mặt) |
| Bán thật khác nhau ở hai app cùng cửa hàng | Kế toán đúng (hai lần ra kho thật), nhưng **tồn bán được lệch**: POS chỉ trừ hàng chờ của `mod_pos`, Kiot chỉ trừ sổ của Kiot; Kiot không thấy đơn POS chờ chốt ngày và ngược lại ⇒ bán âm kho | `catalog.ts:120` chỉ đọc `mod_pos.cho_ghi_so`; Kiot `takeStock` chỉ đọc `kiot_stock_balance` (A2 dòng 167) | CODE |

Kết luận 2: chạy song song **chỉ an toàn khi mỗi cửa hàng có đúng một app bán** (đúng như yêu cầu "khác cửa hàng"). Lõi không chặn trừ đôi theo cửa hàng; việc đó phải là luật vận hành + một cổng mới (§3).

## 3. Một người ghi / cutover theo cửa hàng (Q-R0-10)

| Cơ chế hiện có | Có giúp cutover không | Bằng chứng | Nhãn |
|---|---|---|---|
| Khoá app theo tiền tố: khoá API của app chỉ nộp / huỷ docKey `<app>:…`, `sourceSystem` ép = app | Ngăn Kiot ghi đè / huỷ chứng từ `pos:` và ngược lại; **không** nói cửa hàng nào thuộc app nào | `DS:472`, `DS:666`, `DS:1086`; `open-silk@c61220d3:packages/platform/src/core/actions.ts:343,351-356` | CODE |
| Regex khoá app `^([a-z][a-z0-9-]*):\S+$` | `kiot.sale:` **không khớp** (dấu chấm) ⇒ nếu Kiot gửi bằng khoá app thì IN-BIZ-003 (C-04 còn mở). SPINE cho phép `doc_ref` `<module>.<loại>:<id>` (`BIZCITY-SPINE-v1.md:38`) ⇒ chuẩn và lõi lệch nhau | `actions.ts:343`; finding `open-ketoan@9af5221d:packages/accounting-contracts/src/intake-findings.ts:112` | CODE + CONTRACT |
| Quyền ghi chứng từ theo chi nhánh của khoá | Khoá không có `documents:write` toàn đơn vị bị kiểm phạm vi chi nhánh của từng chứng từ ⇒ **khoá API của Kiot có thể bị giới hạn đúng các cửa hàng đã chuyển** (allow-list phía Kiot) | `open-ketoan@9af5221d:packages/kernel/src/modules/documents/document.routes.ts:344-366` (`requireDocumentScope` → `requireScope(p, branchesOfDocs)`) | CODE (chưa test cho ca Kiot) |
| Chặn module `pos` nhận đơn của cửa hàng đã chuyển | **Không có.** Khoá cài đặt của module chỉ có `posting_mode`, `posting_now_shops`, `return_cross_shop*`… — không có khoá "cửa hàng đã rời POS" | `open-ketoan@9af5221d:modules/pos/settings.registry.json` (36 khoá, không khoá nào kiểu moved/disabled shop) | CODE (vắng mặt) |
| Phạm vi Store Day | `StoreDayScope = { prefixes, exceptBranches }`, **một khe resolver** `registerStoreDayScope`; resolver `posStoreDayScope` trả `prefixes:['pos:']`; **vẫn chưa đăng ký ở mã chạy** (grep: chỉ `pham-vi.ts:8` comment + export `packages/kernel/src/index.ts:135` + test) | `GATE:24-30,66-67`; `apps/api/src/phan-he/ke-toan/dong-ngay/pham-vi.ts:8,19-23` | CODE |
| Dấu dữ liệu ngày (watermark) | băm `doc_key@version:status` của chứng từ khớp tiền tố trong phạm vi ⇒ chứng từ `kiot.sale:` **không vào** dấu ngày | `open-ketoan@9af5221d:packages/kernel/src/modules/store-day/day.ts:33-46` | CODE |
| Cổng nguồn Store Day (`StoreDaySourcePort`) | **một khe**, chưa ai đăng ký ⇒ nguồn "thiếu", không đóng được ngày | `apps/api/src/phan-he/ke-toan/dong-ngay/nguon.ts:1-11`; `contract.ts:25` | CODE |
| Luật "ghi ngay bất kể" | mọi `customer_payment`, sale nợ, sale trả bằng phương thức phải thu (QR) | `GATE:54-64` | CODE |

Thay đổi cần ở open-ketoan cho cutover: xem mục cuối.

## 4. Chống trùng

| Lớp | Luật | Bằng chứng | Nhãn | Bắt được "một lần bán, POS gửi một lần + Kiot gửi một lần"? |
|---|---|---|---|---|
| docKey duy nhất theo tenant | `UNIQUE (tenant_id, doc_key)` | `open-ketoan@9af5221d:db/migrations/0005_goc_chung_tu.sql:546` | CODE | **Không** — hai docKey khác |
| Phiên bản | bản cũ hơn ⇒ 409; cùng phiên bản khác băm nội dung ⇒ 409 `IN-BIZ-005` / `VERSION_CONTENT_MISMATCH`; cùng nội dung ⇒ `unchanged` | `DS:503-520`; test `apps/api/test/l233-tinh-chat-cung-ma-cung-phien-ban.test.ts`, `uat49-trung-ma-khac-noi-dung.test.ts` | CODE + TEST-EXISTS | Không (chỉ trong một docKey) |
| `collectionId` (BL-03) | mã lần thu do bên nhận tiền cấp, trên `sale.payments[]`, `sale_return.payments[]`, header `customer_payment`; bảng `money_collections` ON CONFLICT `(tenant_id, collection_id, direction)`; bỏ qua phương thức ghi nợ | `COL:4-6,28-41,71-98`; schema `open-silk@c61220d3:packages/contracts/src/documents.ts:139,145-152,447-448` ("The core does not check uniqueness") | CODE + CONTRACT | **Có, nếu cả hai app gửi cùng mã**: hai phiếu `sale` cùng mã ⇒ `judge` trả `IN-BIZ-009` ⇒ phiếu thứ hai `pending`, "không chọn bên" (`COL:57-62`, `DS:600-608`) — chặn tiền đôi **và** (vì cả chứng từ giữ chờ) chặn trừ kho đôi. Phiếu thu đến sau phiếu bán cùng mã ⇒ `IN-BIZ-008` |
| Nghi trùng khi thiếu mã (`IN-BIZ-010`) | chỉ so `sale` ↔ `customer_payment` **cùng bill** (`invoiceDocKey = docKey`), cùng phương thức, cùng số tiền; mặc định chỉ nhắc, `bizcity.intake.collection_check = strict` thì giữ chờ | `COL:116-153`; `DS:566-575` | CODE | **Không** — không so hai phiếu `sale` khác docKey |
| Số hoá đơn điện tử (`IN-BIZ-006`) | trùng `invoice_no` với chứng từ khác ⇒ chỉ cảnh báo ở **tiền kiểm** (preflight), `acceptable:true` | `open-ketoan@9af5221d:packages/kernel/src/modules/intake/preflight.ts:209-212`; `intake-findings.ts:115` | CODE | Một phần, chỉ khi có hoá đơn và chỉ cảnh báo |
| Số phiếu `docNo` | **không** có ràng buộc duy nhất trên `accounting_events.doc_no` (grep unique chỉ thấy bảng mua hàng / chuyển kho / kiểm kê) | `db/migrations/0010_mua_hang.sql:36`, `0099…:39`, `0110…:48` | CODE (vắng mặt) | Không; số phiếu POS `HD<yyMM><6 số>` (`modules/pos/README.md` bảng đường) và số Kiot khác dải |
| Test tính chất | "một lần thu gửi nhiều lần qua nhiều cửa: tiền tăng đúng một lần" (hạt giống × số ca) | `apps/api/test/d10-tinh-chat-mot-lan-thu.test.ts:81-82`; `bl-03-mot-lan-thu-mot-but-toan.test.ts:100-150` (gồm "hai cửa gửi đồng thời", "huỷ thì nhả mã", "hai phiếu bán khác nhau: giữ chờ") | TEST-EXISTS | Đã có khuôn để thêm ca POS↔Kiot |

Khoá tự nhiên dùng được để phát hiện trùng chéo nguồn:

| Khoá | Có sẵn | Đủ mạnh | Ghi chú |
|---|---|---|---|
| Mã giao dịch QR / ngân hàng / cổng thanh toán | dùng làm `collectionId` | **Mạnh** cho tiền không mặt | phải do bên nhận tiền (máy QR, ngân hàng) cấp và **cả POS lẫn Kiot dùng cùng mã** — UNKNOWN POS React hiện có gửi `collectionId` chưa |
| Số hoá đơn điện tử | `invoice.no` + `IN-BIZ-006` | trung bình, chỉ cảnh báo | đơn không hoá đơn (bill Z) không có |
| Tiền mặt | không có định danh | **không** | chỉ chống bằng luật "một cửa hàng một app" + cổng §3 |
| `sourceRef.id` / `docNo` | có trên chứng từ | không duy nhất | hai app sinh mã riêng |

## 5. Đối soát

| Nhu cầu | Hiện có | Bằng chứng | Nhãn | Thấy chứng từ Kiot? |
|---|---|---|---|---|
| Trạng thái theo **danh sách** docKey (Q-R0-7) | **Không có**. `GET /api/v1/documents` không có tham số `docKey`; chỉ `receipt-confirmations?docKeys=` (cash_transfer) | `open-ketoan@9af5221d:packages/kernel/src/modules/documents/document.routes.ts:112-132,200-201` | CODE | — |
| Tra **một** docKey | **Có, gián tiếp**: `search` so `d.doc_key = s` (bằng tuyệt đối) cùng `doc_no ILIKE`, `invoice_no =`, tên đối tượng ⇒ `GET /api/v1/documents?search=<docKey>` trả trạng thái / `version` / `posted_version` | `open-ketoan@9af5221d:packages/kernel/src/modules/documents/document.repository.ts:97-105` | CODE (chưa test cho mục đích này) | Có — **sửa một phần kết luận Q-R0-7**: N docKey = N lần gọi, có thể lẫn kết quả khớp `doc_no` |
| Danh sách theo ngày × chi nhánh × nguồn | `GET /api/v1/documents?from&to&branchCode(s)&status&docType&sourceSystem` | `document.routes.ts:113-132` | CODE | Có (`sourceSystem` = mã app) |
| Doanh thu / thu tiền theo ngày × chi nhánh | `/api/v1/reports/sales-summary` (groupBy day/branch/…), `sales-payments`, `sales-receipts`, `sales-detail` — từ sổ, **không lọc nguồn** | `open-ketoan@9af5221d:apps/api/src/modules/sales/sales-report.routes.ts:3-12,51-72` | CODE | Có (gộp mọi nguồn) |
| Tồn | `GET /api/v1/inventory/items`; view `stock_on_hand_z` | `inventory-report.routes.ts:81`; `db/migrations/0235_doc_ton_z_chi_nhanh.sql:6-13` | CODE | Có (sau khi `posted`) |
| Công nợ | `GET /api/v1/debt-items`, `/debt-allocations` | `packages/kernel/src/modules/debts/debt.routes.ts:34,146` | CODE | Có |
| Báo cáo POS (BH: bán hàng, đối chiếu ca, độ đủ dữ liệu BL-08, đóng ngày) | đọc bảng `mod_pos.*` | `modules/pos/api/sales-report.ts:1-5`; `data-completeness.ts:1-6` (đọc `mod_pos.shifts`); `doi-chieu-ca.ts:1-5`; `dong-ngay.ts:1-12` | CODE | **Không** — cửa hàng đã chuyển sang Kiot sẽ hiện "chưa gửi dữ liệu" ở BL-08 |
| Đối soát có mã theo cặp app–chủ | luật R-SPINE-8 `RC-SPINE-<trục>`; bridge có `reconcile-test.php` (docKey WP ↔ KT, tồn) | `BIZCITY-SPINE-v1.md:99`; A3 §6 | CONTRACT / TEST-EXISTS (bridge) | Không có bản cho Kiot |
| Đối soát vùng băm (bucket) giữa bản cài | `bizcity_sync@1` §5c | `bizcity-platform@268df7e6:docs/standard/BIZCITY-SYNC-v1.md:145-158` | CONTRACT | áp cho trục danh mục, không cho chứng từ |

Kết luận 5: chưa có báo cáo "trước / sau cutover" theo cửa hàng × ngày × nguồn ghép sẵn; ghép được từ `documents?sourceSystem` + `sales-summary` + `inventory/items` + `debt-items`. Mọi báo cáo của module `pos` mù với Kiot.

## 6. Rollback (Kiot → POS) và huỷ

| Câu hỏi | Trả lời | Bằng chứng | Nhãn |
|---|---|---|---|
| Có cơ chế chuyển cửa hàng ngược lại | Không có cơ chế chuyển xuôi lẫn ngược (§3). ADR-0010 Kiot (`legacy → shadow → frozen → kiot` + rollback) chưa có bảng/mã/test | 00-SYNTHESIS B07 | CODE (vắng mặt) |
| Chứng từ Kiot đã ghi sau khi quay lại POS | giữ nguyên trong sổ (docKey `kiot.sale:` riêng); POS tạo đơn mới `pos:` — **không phát lại** vì không ai gửi lại cùng giao dịch | `UNIQUE(tenant_id, doc_key)` (`0005…:546`); gửi lại cùng docKey@version cùng nội dung ⇒ `unchanged` (`DS:507-520`) | CODE |
| Gửi muộn từ hàng đợi Kiot sau rollback | **Vẫn được nhận và ghi** (không có công tắc nguồn); nếu ngày đã đóng ⇒ đánh dấu muộn, ghi ngay (chỉ khi docKey trong phạm vi Store Day) | `GATE:153-155`; `kiot.sale:` ngoài phạm vi ⇒ không qua cổng | CODE |
| Huỷ bằng khoá API | chỉ đưa vào "Chờ huỷ"; kế toán duyệt mới đảo bút toán | `document.routes.ts:236-253` | CODE |
| Huỷ bởi người dùng | đảo bút toán đang hiệu lực, xoá sổ kho + sổ hoá đơn của chứng từ, trạng thái `cancelled`, ngày đã đóng ⇒ đánh dấu kiểm lại | `DS:1095-1110` (gọi `storeDayOnCancel` `GATE:110-119`) | CODE |
| Huỷ nhả `collectionId` | có — chứng từ khác cùng mã ghi lại được | `COL:87-90`; test `bl-03-…test.ts:135` | CODE + TEST-EXISTS |
| Trả hàng chéo hệ thống | trả của đơn POS phải tra `mod_pos.orders` ⇒ đơn Kiot **không** trả được trên POS sau rollback, và ngược lại; lõi cho `sale_return.originalDocKey` trỏ docKey bất kỳ (`linkReturnToOriginal`), đối trừ (`offsets`) phải cùng chi nhánh | `modules/pos/api/return-service.ts:63-67`; `DS:334-344`, `DS:586-590`; schema `documents.ts:236` | CODE |
| Thu nợ chéo | `customer_payment.lines[].invoiceDocKey` trỏ docKey của app kia được (khoá app chỉ kiểm docKey của chính phiếu thu) | `documents.ts:414`; `actions.ts:351-356` | CODE (suy luận, chưa test) |

## 7. Công cụ nền tảng dùng làm bằng chứng

| Việc | Lệnh | Bằng chứng | Nhãn |
|---|---|---|---|
| Kiểm chuẩn module POS / sự việc tới L5 | `npx bizcity ketoan module check pos` · `npx bizcity module accounting-check pos` · `npx bizcity event check <tệp.json> --server <…> --key <…>` | `open-ketoan@9af5221d:modules/pos/README.md` mục "Chạy" | CONTRACT (doc) |
| Tiền kiểm một chứng từ không ghi sổ | `POST /api/v1/intake/preflight` (L1–L5, IN-BIZ-003/005/006/008/009) | A3 §1.6; `preflight.ts:12-13` | CODE |
| Conformance Engine tại bản cài | `POST /api/v1/conformance/runs`, `GET …/runs/latest`, `GET /api/v1/conformance/advisories` | `open-ketoan@9af5221d:packages/kernel/src/modules/conformance/conformance.actions.ts:7-15` | CODE |
| Đọc tồn theo hợp đồng ORDER-FLOW | `node tools/order-flow-check.mjs --profile stock --target <API> --key <…> --branch <mã> --skus a,b [--json]` (SC-ORD-4); `--self-test` | `bizcity-platform@268df7e6:tools/order-flow-check.mjs:5-9` | CODE |
| Giao nhận / băm / sổ nhận | `node tools/sync-check.mjs --self-test` (SC-SYNC-1…4; **SC-SYNC-7 đối soát chưa có**) | `tools/sync-check.mjs:3-5` | CODE |
| Manifest trục / chủ | `node tools/spine-check.mjs --manifest <bizcity.app.json> [--json]` | `tools/spine-check.mjs:5-8` | CODE |
| Bản đồ lỗi + vòng phản hồi | `node tools/failure-check.mjs --repo <dir>` · `node tools/loi.mjs --repo <dir> [--since 1d]` | `tools/failure-check.mjs:7-13`; `tools/loi.mjs:7-13` | CODE |
| Lượt kiểm chứng | `node tools/verification-run-check.mjs --file <manifest>` | `tools/verification-run-check.mjs:4-7` | CODE |
| Silk (luật nghiệp vụ có bằng chứng) | `node tools/silk.mjs check|index|gate|reconcile|maturity --repo <dir>` (reconcile = đối chiếu Silk ↔ mã, **không phải** đối soát số liệu) | `tools/silk.mjs:6-27` | CODE |
| Failure Ledger | `node tools/kiem-loi-da-gap.mjs --check` (open-silk; dòng "đã sửa" phải có test) | `open-silk@c61220d3:tools/kiem-loi-da-gap.mjs:1-6`; sổ `docs/LOI-DA-GAP.md` (387 dòng) | CODE |
| Trust / Stability | `node tools/trust-scoreboard.mjs [--run|--check]` (`pnpm trust`), `node tools/stability-maturity.mjs` | `open-silk@c61220d3:tools/trust-scoreboard.mjs:16-19`; `package.json:22` | CODE |
| Tính chất liên quan (catalog) | **DI-02** một thao tác một hiệu ứng · **TS-03** thử lại không nhân đôi · **RC-03** đồng bộ hội tụ không nhân đôi · **SI-01** cô lập đơn vị · **SI-02** action không quyền không hiệu ứng | `open-silk@c61220d3:docs/trust/stability-properties.json:241,594,1644,1732,1827` | CONTRACT (rubric `approved:false`, A4) |
| Trust Silk tương ứng | `trust.effect-uniqueness` (DI-02), `trust.idempotency` (TS-03), `trust.sync-recovery` (RC-03), `trust.tenant-isolation` (SI-01), `trust.authorization` — đều `spec: proposed`, `implementation: partial`, `verification: reported` | `open-silk@c61220d3:docs/silk/trust.*.silk.md:4-17` | CONTRACT |
| Business Silk open-ketoan | `cash.one-collection-one-entry` (BL-03), `sales.pos-store-day-realtime` 0.8.0, `accounting.posting-traceability` | `open-ketoan@9af5221d:docs/silk/` | CONTRACT |
| Test tính chất có sẵn để nhân bản cho POS↔Kiot | `apps/api/test/d10-tinh-chat-mot-lan-thu.test.ts`, `l233-tinh-chat-cung-ma-cung-phien-ban.test.ts`, `bl-30-*.test.ts` | open-ketoan@9af5221d | TEST-EXISTS |

---

## Required changes in open-ketoan (lane: not Kiot)

Chỉ đề xuất, không làm. Người làm theo lane open-ketoan (lane 1 nền tảng / lane 2 POS, xem A3 §3.6).

| # | Tệp | Thay đổi đề xuất | Vì sao |
|---|---|---|---|
| K1 | `modules/pos/settings.registry.json` + `modules/pos/api/order-service.ts` (và mọi action ghi: returns, exchanges, shifts) | khoá mới kiểu `bizcity.pos.retired_shops` (danh sách mã cửa hàng); action ghi của module từ chối với mã lỗi riêng (4 trường R-ERROR) khi `branch` nằm trong danh sách; đọc (tra đơn, trả hàng đơn cũ?) theo quyết định chủ | công tắc một người ghi phía POS (Q-R0-10); hiện không có (§3) |
| K2 | `packages/kernel/src/modules/documents/document.service.ts` quanh `DS:472` | cổng tuỳ chọn "nguồn được phép theo chi nhánh" (`tenants.settings` hoặc bảng nhỏ `branch_source`: branch → app, có hiệu lực từ ngày): chứng từ `sale|sale_return|customer_payment` của chi nhánh đã gán cho app A mà đến từ nguồn B ⇒ `pending` với mã IN-BIZ mới (không từ chối im lặng, giữ bể chờ) | chặn ghi đôi ở cửa nạp bất kể bên nào quên công tắc; rollback = đổi bản ghi gán, có ngày hiệu lực ⇒ chứng từ muộn của nguồn cũ bị giữ chờ thay vì ghi |
| K3 | `packages/accounting-contracts/src/intake-findings.ts` + `preflight.ts` | thêm mã finding cho K2 (vd `IN-BIZ-011` "chi nhánh không thuộc nguồn này"), cùng luật cửa nạp ⇔ tiền kiểm (R-INTAKE-4) | Kiot gọi preflight biết trước |
| K4 | `open-silk` (lane R, không phải open-ketoan) `packages/platform/src/core/actions.ts:343` | nới `SUBMIT_KEY_RE` nhận `<module>.<loại>:` như SPINE `doc_ref`, hoặc Kiot đổi tiền tố — chủ chốt C-04 | khoá app `kiot.sale:` hiện bị IN-BIZ-003 |
| K5 | `apps/api/src/phan-he/ke-toan/dong-ngay/pham-vi.ts` + `packages/kernel/src/modules/store-day/gate.ts:29` | resolver gộp theo app (`prefixes` theo chi nhánh: cửa hàng POS ⇒ `pos:`, cửa hàng Kiot ⇒ `kiot.sale:`), vì chỉ có **một** khe resolver; đăng ký sau L1-H4 + UAT | Q-R0-5; watermark `day.ts:37-45` và gate dựa vào tiền tố |
| K6 | `apps/api/src/phan-he/ke-toan/dong-ngay/nguon.ts` | cổng nguồn Store Day phải nhận được nhiều nguồn (POS + Kiot) hoặc một nguồn gộp theo chi nhánh | khe đơn, chưa ai đăng ký |
| K7 | `packages/kernel/src/modules/documents/document.routes.ts:113-132` + `document.repository.ts:97-105` | `GET /api/v1/documents/status?docKeys=a,b` (≤ 500, như `receipt-confirmations`) trả `{docKey, version, postedVersion, status, errorCode}`; phạm vi theo khoá | Q-R0-7; `search=` chỉ một mã và lẫn `doc_no` |
| K8 | `apps/api/src/modules/sales/sales-report.routes.ts` | thêm lọc `sourceSystem` (và `groupBy=source`) cho `sales-summary` / `sales-payments` | đối soát trước / sau cutover theo nguồn |
| K9 | `modules/pos/api/data-completeness.ts`, `dong-ngay.ts`, `doi-chieu-ca.ts` | bỏ qua (hoặc ghi "đã chuyển") cửa hàng trong K1 | BL-08 sẽ báo nhầm "chưa gửi dữ liệu" |
| K10 | `modules/pos/api/order-service.ts` (thanh toán QR / thẻ) | bảo đảm `payments[].collectionId` = mã giao dịch của bên nhận tiền (UNKNOWN hiện có chưa) | để BL-03 bắt trùng chéo nguồn |
| K11 | `apps/api/test/` | test mới: (a) hai `sale` khác tiền tố cùng `collectionId` ⇒ cái sau `IN-BIZ-009`, sổ kho không đổi; (b) K2 giữ chờ chứng từ sai nguồn; (c) rollback: chứng từ muộn của nguồn cũ không ghi; (d) watermark gộp hai tiền tố | khuôn sẵn ở `d10-…`, `bl-03-…`, `bl-30-…` |

## What Kiot can do alone

- Đọc danh mục từ chủ: `GET /api/v1/sync/{items,partners,branches}` + `/digest`, `POST /api/v1/policies/evaluate`, `GET /api/v1/inventory/items`, `GET /api/v1/tenant` — không cần sửa open-ketoan (CODE §1).
- Gắn `collectionId` (mã giao dịch QR/ngân hàng) cho mọi khoản thu không mặt (schema đã có ở `open-silk@c61220d3:packages/contracts/src/documents.ts:139-152`); gửi `sale` với `payments` nội tuyến, nợ / QR chờ bằng `customer_payment` + `invoiceDocKey`.
- Xin khoá API phạm vi **chỉ các chi nhánh đã chuyển** (không `documents:write` toàn đơn vị) ⇒ cửa nạp tự từ chối chứng từ Kiot của cửa hàng chưa chuyển (`document.routes.ts:344-366`). Đây là nửa allow-list có sẵn.
- Outbox một chiều có `UNIQUE(doc_ref, version)` (A2 dòng 61) + tra trạng thái từng mã bằng `GET /api/v1/documents?search=<docKey>` cho tới khi có K7; đối soát theo ngày bằng `GET /api/v1/documents?from&to&branchCode&sourceSystem=<app>`.
- Tự có công tắc dừng gửi theo cửa hàng (rollback phía Kiot) và vector đối soát trước/sau (doanh thu, thu tiền theo phương thức, tồn, công nợ) dựa trên báo cáo lõi §5.
- Chạy `intake/preflight` trước khi gửi; dùng `order-flow-check --profile stock`, `spine-check --manifest` làm bằng chứng.
- **Không** tự làm được: chặn module `pos` nhận đơn (K1), cổng nguồn theo chi nhánh (K2), Store Day cho `kiot.sale:` (K5/K6), tra trạng thái theo lô (K7).

## UNKNOWN to ask owner

1. Tồn kho khi Kiot thay POS: Kiot giữ sổ tồn riêng (ADR-0009) hay chỉ đọc tồn kế toán + trừ hàng chờ của mình như module `pos`? Hai sổ tồn cho một cửa hàng cần luật đối soát `RC-SPINE` ai thắng.
2. Công tắc "cửa hàng đã chuyển" đặt ở đâu: chỉ K1 (module pos), chỉ K2 (cửa nạp), hay cả hai? Đề xuất: cả hai, K2 có ngày hiệu lực để rollback không phát lại.
3. Trong thời gian song song, ngày chuyển của một cửa hàng: đơn POS còn trong hàng chờ `cho_ghi_so` (chưa chốt ngày) xử lý thế nào — bắt buộc chốt ngày POS trước khi bật Kiot?
4. POS React hiện có gửi `collectionId` cho QR/thẻ không, và bên nào cấp mã (máy QR, ngân hàng)? Kiot và POS có cùng nguồn mã không?
5. Trả hàng / đổi hàng của đơn bán ở app kia sau cutover hoặc rollback: cho phép không, ở app nào?
6. C-04: nới regex khoá app cho `kiot.sale:` (lane R open-silk) hay Kiot đổi tiền tố sang `kiot:`?
7. Bridge WP (`btsoft:`) còn đẩy chứng từ cho cửa hàng nào không — nếu còn, cửa hàng đó có ba nguồn tiềm năng.
8. Giá: Kiot giữ bảng giá `local` (ADR-0005 §7) hay đọc lõi policy? Không có changefeed giá ở `SYNC_AXES`.
9. Ai duyệt rubric `stability-properties.json` (`approved:false`) để DI-02/TS-03 dùng làm tiêu chí PASS của cutover?
