# AccountingPort v0 — hợp đồng Kiot ⇄ Open-Kế toán (bản nháp)

<!-- [2026-12-26 09:39 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — nháp hợp đồng cổng kế toán từ lượt nghiên cứu R0; PROPOSED, chưa có mã, chưa chạy test -->

| | |
|---|---|
| Trạng thái | **PROPOSED** — không thay ADR-0008; chỗ lệch ADR ghi rõ "bổ sung" |
| Dựa trên | ADR-0001, ADR-0002, ADR-0005, ADR-0007, ADR-0008, ADR-0009, ADR-0010, ADR-0011 (đều "Chấp nhận" 2026-12-01) |
| Mốc nguồn | open-kiot `49cdb73` · open-ketoan `f17bb61` · open-silk `1fd75d9` (v0.9.15) · open-ketoan-bridge `6138e4b` · open-pos `4fe8adb` |
| Sơ đồ tuần tự | [ACCOUNTING-PORT-v0-SEQUENCE.md](ACCOUNTING-PORT-v0-SEQUENCE.md) |
| Việc mở | BACKLOG P4-1, P4-2, P4-3, P4-4; câu Q-R0-2, Q-R0-3, Q-R0-5, Q-R0-6, Q-R0-7, Q-R0-10 |

Viết tắt nguồn: **KI** = open-kiot@49cdb73 · **KT** = open-ketoan@f17bb61 · **OS** = open-silk@1fd75d9 · **BR** = open-ketoan-bridge@6138e4b · **POS** = open-pos@4fe8adb.

## 1. Ranh giới sở hữu

| Bên | Làm chủ | Không làm | Nguồn |
|---|---|---|---|
| OpenPOS (React + module `pos` của Kế toán) | Người ghi hiện tại của mỗi shop: React gọi thẳng `…/api/v1/m` của module `pos`; đường dự phòng WP `tgs-pos/v1/fallback-orders` | Không là nguồn mã cho Kiot khi chưa có giấy phép tại nguồn (Q-R0-1); chỉ là đặc tả | POS:`react/src/features/checkout/useCheckout.ts:149-167`; KI:`docs/adr/ADR-0006…md:17` |
| OpenKiot | Giao dịch bán tại quầy, sổ vận hành chỉ thêm, tồn vận hành, hàng đợi gửi, trạng thái giao `accounting_status` | Không Nợ / Có, không giá vốn, không đóng ngày, không tự nhận "đã ghi sổ" | KI:`docs/adr/ADR-0002…md:17-25`; KI:`docs/adr/ADR-0009…md:12-16` |
| OpenSilk (lõi) | `defineAction` + khoá `Idempotency-Key`, outbox `ctx.events.emit`, `documents.saveVersion`, lược đồ chứng từ `ingestDocumentSchema`, runtime chạy worker | Không biết Kiot hay POS | KI:`apps/api/src/actions/ban-hang.ts:96,130-132`; OS:`packages/contracts/src/documents.ts:564,694-695` |
| Open-Kế toán | Intake, băm nội dung chuẩn tắc, ghi sổ, ACC14, cổng Store Day, chống ghi tiền hai lần (`collectionId`) | Chưa có mã nào biết Kiot (0 dòng TS chứa `kiot`) | KT:`packages/kernel/src/modules/documents/document.service.ts:503-518`; KT:`packages/kernel/src/modules/store-day/gate.ts:24-30` |
| Platform + Open BA | Silk Thread, intake receipt, gate `Silk:`, thư viện Open BA | Không có trường "app tiêu thụ" trong receipt (Q-R0-9) | bizcity-platform@268df7e:`tools/lib/silk-intake-record.mjs:44` |

## 2. Luồng (tóm tắt — chi tiết ở tệp SEQUENCE)

`kiot.sale.quote` (máy chủ tính) → `kiot.sale.confirm` một transaction (đơn + dòng + thanh toán + chuyển động kho + đầu phiếu + phiên bản + outbox) → COMMIT → worker theo tenant đọc outbox → mapper → preflight `{save:false}` → `POST /api/v1/documents/batch` (lô 100) → kết quả từng chứng từ → `accounting_status` → kéo trạng thái / đối soát → (Store Day ở Kế toán) → màn hàng đợi của Kiot. Hiện mã dừng ở bước confirm, `accounting_status:'not_configured'` cứng (KI:`apps/api/src/actions/ban-hang.ts:127`).

## 3. Ánh xạ `kiot.sale` → chứng từ `sale`

Khuôn đích: OS:`packages/contracts/src/documents.ts:214-226` (sale), `:170-208` (phần chung), `:94-120` (dòng), `:145-152` (thanh toán).

| Trường Kế toán | Ràng buộc Kế toán | Lấy từ Kiot | Ghi chú / trạng thái |
|---|---|---|---|
| `docType` | `'sale'` | hằng | CONTRACT |
| `docKey` | 3–160 ký tự (`:171`) | `kiot_sale.doc_ref` = `kiot.sale:<ULID>`, 36 ký tự (KI:`db/migrations/0202_kiot_ban_hang.sql:16`) | Khớp ADR-0008 §3. **Khoá app** của lõi đòi `^([a-z][a-z0-9-]*):\S+$` (OS:`packages/platform/src/core/actions.ts:343`) ⇒ `kiot.sale:` bị loại (C-04). ADR-0008 dùng khoá tenant `kt_…`; đường khoá tenant có kiểm tiền tố không: UNKNOWN |
| `version` | int ≥ 1 | `ctx.documents.saveVersion` (KI:`ban-hang.ts:130`) | Cùng version khác nội dung ⇒ 409 `IN-BIZ-005`; version thấp hơn ⇒ 409 (KT:`document.service.ts:503-516`) |
| `branchCode` | 1–32 | mã chi nhánh Kế toán của quầy | PROPOSED: tra bằng `entity_links` (ADR-0004); bảng ánh xạ chưa có — UNKNOWN |
| `docNo` | 1–64 | `kiot_sale.sale_no` (`HD…`, KI:`ban-hang.ts:119`) | CODE |
| `docDate` | ISO | `business_date` giờ VN (KI:`ban-hang.ts:74,116`) | CODE |
| `sourceSystem` | ≤ 32, mặc định `'external'` (`:195`) | **PROPOSED `'kiot'`** | Nếu sau này dùng khoá app thì lõi ép `sourceSystem` = chủ khoá (OS:`actions.ts:350-352`) |
| `sourceRef` | `{type,id,label?,url?,version?}` (`:200-203`) | `{type:'kiot.sale', id:<ULID>, label:sale_no, version}` | PROPOSED; chỉ để tra ở ACC14 |
| `partner` | tuỳ chọn | `partner_code` / `partner_name`, mặc định `KHACH-LE` (KI:`ban-hang.ts:120`) | Kế toán xử lý `KHACH-LE` thế nào: UNKNOWN |
| `lines[].lineKey` | 1–64 | `kiot_sale_line.line_key` (KI:`0202…sql:44`) | CODE |
| `lines[].sku` / `itemId` | sku ≤ 64; itemId ULID tuỳ chọn | `sku` từ danh mục | PROPOSED: chế độ `local` chỉ gửi `sku` (ULID của Kiot vô nghĩa với Kế toán); chế độ `ketoan` gửi `itemId` của Kế toán qua bản sao |
| `lines[].qty` / `unitQty` / `unitRatio` | number hữu hạn (`:102-105`) | `qty_base` / `unit_qty` / `unit_ratio` numeric(18,4) / (18,6) | Kiểm vòng tròn: `String(Number(s)) == chuẩn hoá(s)`, lệch ⇒ không gửi |
| `lines[].amountBeforeTax` | money (number) | `kiot_sale_line.net` | Đã làm tròn theo dòng (ADR-0011) |
| `lines[].taxAmount` | mặc định 0 | `kiot_sale_line.tax` | Có trong ví dụ vàng KI:`tests/golden/ketoan/ban-hang.json:35` |
| `lines[].taxCode` | 1–16 | `tax_code` ∈ KCT, R00, R05, R08, R10 | CODE |
| `lines[].discount` | thông tin, đã trừ | `discount_gross` | Kế toán hiểu `discount` trước hay gồm thuế: UNKNOWN; PROPOSED gửi phần trước thuế tách bằng `priceLine` |
| `lines[].unitPrice` | thông tin | `net / unit_qty` | PROPOSED; ví dụ vàng dùng đơn giá trước thuế (`ban-hang.json:31`) |
| `lines[].isGift` | bool | `is_gift` (gross = 0) | CODE |
| `payments[]` | `{methodCode, amount, reference?, paidAt?, collectionId?}` | `kiot_sale_payment` (KI:`0202…sql:67-76`) | `methodCode` qua bảng ánh xạ KB-TT-06; `paidAt` = `created_at`; **`collectionId` chưa có cột** ⇒ thêm cột ổn định qua các version (bổ sung, chờ Q-R0-6) |
| `offsets[]` | `{docKey, amount>0}` | `[]` trong MVP | Đổi hàng ở P5 (ADR-0008 §4) |
| `totals` | `{beforeTax, tax, total}` | `kiot_sale.before_tax / tax / total` | Ràng buộc CSDL `before_tax + tax = total` (KI:`0202…sql:34`) |

Chia tiền mặt và QR: Kiot gửi mọi khoản đã thu tại quầy trong `payments[]` (ADR-0008 §4). Module `pos` hiện để phần QR chờ xác nhận ra ngoài `payments` và gửi `customer_payment` riêng (KT:`modules/pos/api/domain/order.ts:133-137`). Kiot MVP chưa có trạng thái "QR chờ xác nhận" ⇒ QR đã xác nhận tại quầy mới vào `payments[]` (Q-R0-6).

## 4. Ánh xạ `kiot.sale_return` → `sale_return` (PROPOSED, chưa có bảng ở Kiot)

Khuôn: OS:`documents.ts:232-241`. `docKey` = `kiot.sale_return:<ULID>` (ADR-0008 §3); `originalDocKey` = `doc_ref` của đơn gốc; `lines` ≥ 1, số dương; `payments` = tiền trả khách thật (KB-TRA-07); thuế trả = thuế đã lưu × tỉ lệ (ADR-0011 §5). Tiền hoàn từng phần chờ Q-R0-3 (xem `docs/dac-ta-nghiep-vu/BAN-HANG-TAI-QUAY.md` mục 10). Bảng `kiot_return*` chưa tồn tại (BACKLOG P5).

## 5. Kiểm trước khi gửi (ADR-0008 §5, mã PV)

| Mã | Điều kiện | Khi trượt |
|---|---|---|
| PV1 | Σ `lines[].amountBeforeTax + taxAmount` = `totals.total` | `rejected_blocked`, không gửi |
| PV2 | `totals.beforeTax + totals.tax = totals.total` | như trên |
| PV3 | Σ `payments.amount` + Σ `offsets.amount` = phần phải thu (bán nợ: theo chính sách) — Kế toán **không** kiểm (KB-TT-07) | như trên |
| PV4 | Mọi số tiền / SL đổi sang `number` không mất số (vòng tròn chuỗi ↔ số) | như trên |
| PV5 (bổ sung) | `docKey` ≤ 160, `docNo` ≤ 64, `branchCode` ≤ 32, mỗi `lineKey` ≤ 64 | như trên |
| PV6 (bổ sung) | Cùng `docKey@version` đã gửi thì nội dung băm không đổi; đổi nội dung ⇒ tăng version trước khi gửi | chặn, ghi lỗi mapper |

## 6. Bảng trạng thái: kết quả Kế toán → `accounting_status` của Kiot

Thang Kiot (KI:`0202…sql:24-25`): `not_configured, queued, sending, pending, posted, accepted_error, rejected_retryable, rejected_blocked, unknown_timeout, cancelled`. Kết quả Kế toán: `posted | unchanged | error | pending` + `error{code}` + `intakeId` (KT:`packages/accounting-contracts/src/ingest-result.ts:5-20`).

| Kế toán trả | Kiot đặt | Việc tiếp |
|---|---|---|
| `posted` | `posted` | xong |
| `pending` (chế độ duyệt mặc định) | `pending` | kéo định kỳ; cảnh báo > 24 h (ADR-0008:32) |
| `pending` + `SD-HOLD` (KT:`document.service.ts:577-583`) | `pending`, cờ hiển thị "chờ Store Day" (bổ sung, không thêm trạng thái) | không gửi lại; không nhận "đã ghi" |
| `pending` + `IN-BIZ-008` / `IN-BIZ-009` / `IN-BIZ-010` (KT:`document.service.ts:573-575,600-608`) | `pending` + cảnh báo đối soát tiền | người kiểm; không tự gửi version mới |
| `unchanged` | **giữ trạng thái đã biết**; nếu trạng thái đã biết là `sending`/`unknown_timeout` ⇒ phải tra lại | `unchanged` ≠ `posted`: chỉ nghĩa là cùng khoá, cùng version, cùng nội dung, bản đang có `posted` **hoặc** `pending` (KT:`document.service.ts:517-518`) |
| `error` (lưu ở Kế toán) | `accepted_error` | sửa ánh xạ hoặc sửa ở Kế toán |
| Lô bị cổng từ chối, có `intakeId` (KT:`document.service.ts:755-766`) | `rejected_blocked`, lưu `intakeId` | xem `GET /api/v1/intake?docKey=` (KT:`intake.routes.ts:37-58`) |
| HTTP 400 | `rejected_blocked` | sửa mapper; tăng version |
| HTTP 401 / 403 | chứng từ về `queued`; shop `paused` | cảnh báo quản lý; không thử lại tới khi sửa khoá |
| HTTP 409 `IN-BIZ-005` | `rejected_blocked` | lỗi Kiot (cùng version khác nội dung) ⇒ điều tra PV6 |
| HTTP 409 phiên bản cũ hơn | `rejected_blocked` | điều tra; không hạ version |
| HTTP 5xx / mạng trước khi gửi xong | `rejected_retryable` | lùi luỹ thừa (§7) |
| Hết giờ sau khi đã gửi | `unknown_timeout` | gửi lại **cùng** `docKey` + `version` |
| Danh sách trả `cancelled` | `cancelled` | — |

**Không có route tra trạng thái theo docKey** (KT:`document.routes.ts:113-130` không lọc `docKey`; bridge lọc phía máy khách BR:`includes/class-tgs-acc-reconcile.php:9-10`). ADR-0008 §2 ghi `GET /api/v1/documents?search=`: `search` có khớp `docKey` không — UNKNOWN. Hai lựa chọn (Q-R0-7): **A** Kế toán thêm `GET /api/v1/documents/status?docKeys=` (Đề xuất; bridge cũng hưởng); **B** Kiot đối soát theo ngày `GET /api/v1/documents?from&to&branchCode&sourceSystem=kiot` rồi lọc `docKey` ở Kiot.

## 7. Thử lại, ngắt mạch, cách ly, tạm dừng

- Một runtime, hàng đợi theo tenant (= shop, ADR-0004); bảng `kiot_accounting_delivery` UNIQUE `(doc_ref, version, destination)` (ADR-0002) — **chưa có migration**.
- Lô 100 chứng từ (giới hạn 200, OS:`documents.ts:694-695`; bridge cũng 100, BR:`includes/class-tgs-acc-pusher.php:21`). Preflight `{save:false}` (KT:`packages/kernel/src/modules/intake/intake.routes.ts:100-126`) chạy cho chứng từ đầu tiên của shop và sau mỗi lần đổi mapper (PROPOSED; preflight giới hạn 20 lần / phút / người).
- `rejected_retryable`: lùi 2 / 4 / 8 / 15 phút có jitter, ngắt mạch theo shop (ADR-0008 §6). Lịch thật của bridge: UNKNOWN (chưa đọc).
- Cách ly: `rejected_blocked` và `accepted_error` không tự gửi lại; cần người sửa và tăng version.
- `paused` theo shop không đổi trạng thái chứng từ (ADR-0008 §6). Kế toán tắt: quầy vẫn bán, hàng đợi dài ra (ADR-0007 §1).

## 8. Thẩm quyền dữ liệu và một người ghi

Theo trục, theo chế độ (ADR-0005 §1-5, ADR-0009 §1-3, ADR-0007 §1):

| Trục | Độc lập (không Kế toán) | Nối, danh mục `local` | Nối, danh mục `ketoan` | Suy giảm (Kế toán tắt) |
|---|---|---|---|---|
| item / uom | Kiot (`@bizcity/catalog`) | Kiot; Kế toán nhận `sku` qua chứng từ | Kế toán; Kiot giữ bản sao `syncReceiver`, cột chủ chỉ đọc | giữ chế độ đang có, **không** tự đổi sang `local` (ADR-0005 §5) |
| price / tax | Kiot (`kiot_gia`, `kiot_hang_ban`, ADR-0005 §7) | Kiot | Kế toán (bản sao) | như trên |
| tồn vận hành | Kiot (`kiot_stock_move`) | Kiot | Kiot | Kiot |
| giá vốn, lô, tồn kế toán | — | Kế toán | Kế toán | chờ hàng đợi |
| chứng từ bán | Kiot, `accounting_status = not_configured` | Kiot nguồn, Kế toán ghi sổ | như trên | Kiot bán tiếp, chứng từ `queued` |

Chế độ `local` + nối: Kế toán có tự tạo mặt hàng theo `sku` lạ không — UNKNOWN (cần đọc luật intake; khả năng ra finding ở preflight).

Một người ghi cho mỗi shop (ADR-0010 §1-5):

| Trạng thái `kiot_cutover` | Ai gửi chứng từ thật vào tenant Kế toán | Kiot gửi? | Cần có ở Kế toán |
|---|---|---|---|
| `legacy` | module `pos` (React) / bridge WP | Không | — |
| `shadow` | module `pos` / bridge | **Cấm** (chỉ staging, so tổng hằng ngày) | — |
| `frozen` | không ai (khoá ghi ngắn) | Không | Hàng đợi cũ = 0, module `pos` hết đơn chờ (`mod_pos.cho_ghi_so`, KT:`modules/pos/api/ghi-so.ts:24-26`) |
| `kiot` | Kiot | Có | **Công tắc "shop đã chuyển sang Kiot"**: module `pos` từ chối đơn mới của tenant / chi nhánh đó — chưa có (Q-R0-10). Cờ đang có `bizcity.pos.posting_mode`, `bizcity.pos.posting_now_shops` (KT:`ghi-so.ts:21`) không phải công tắc người ghi |
| `rollback` | quay về quầy cũ | Kiot giữ đơn đã gửi, không gửi lại từ hệ cũ | như trên, tắt ngược |

Bảng `kiot_cutover` chưa có migration / mã / test (G28). Mâu thuẫn nội bộ: ADR-0010 §4 còn nhắc `kiot_external_ref`, ADR-0004 đã bỏ sang `entity_links`. Khoá cũ `btsoft:<blog>:…` (BR:`includes/class-tgs-acc-mapper.php:220-229`) và `pos:<chi nhánh>:sale:<id>` (KT:`modules/pos/api/domain/order.ts:476-478`) không bao giờ được Kiot gửi lại.

## 9. Tham gia Store Day

Từ vựng (KT:`docs/silk/sales.pos-store-day-realtime.silk.md:33-47`; KT:`packages/kernel/src/modules/store-day/gate.ts:127-162`):

| Từ | Nghĩa ở Kế toán | Kiot thấy |
|---|---|---|
| received | Kernel nhận, chứng từ `pending` + `SD-HOLD` | `pending` + cờ "chờ Store Day" |
| reconciled | kiểm nguồn ↔ kho ↔ tiền ↔ doanh thu cuối ngày | không có trạng thái riêng |
| closed | ngày `da-dong` có `rev` | không có trạng thái riêng |
| transferred | dòng `store_day_transfers` (`duoc-phep → dang-ghi → …`; đủ enum: UNKNOWN) | vẫn `pending` |
| posted | chứng từ `posted` | `posted` |

Luật cổng: phạm vi theo **tiền tố docKey** qua `registerStoreDayScope` (`gate.ts:24-30,66-68`); resolver duy nhất trả `prefixes:['pos:']` (KT:`apps/api/src/phan-he/ke-toan/dong-ngay/pham-vi.ts:22`) và **chưa được đăng ký ở mã chạy thật** (L1-H4, cần chủ đồng ý). Đi thẳng, không qua cổng (`gate.ts:54-64`): mọi `customer_payment`; `sale` có Σ payments < tổng (bán nợ); `sale` có một khoản bằng phương thức `payment_methods.is_receivable` — chú thích mã nói rõ là **hình thức ghi nợ như `CONGNO`**, không phải QR, và "định nghĩa chờ chủ xác nhận (Q-G6)" (`gate.ts:50-63`). Hệ quả cho Kiot: đơn G06 (TM + QR, đủ tiền) **vẫn bị giữ** `SD-HOLD` nếu QR không khai `is_receivable` ở tenant đó; đơn bán nợ thì ghi ngay. Ghi vào nghiệm thu KI-09. Dữ liệu muộn sau `da-dong` ghi ngay và đánh dấu `can_kiem_lai` (`gate.ts:153-155`); mở lại ngày không mở kỳ đã khoá (KT:`docs/dac-ta-nghiep-vu/van-hanh-chuoi/STORE-DAY.md` §7 dòng 5).

Để Kiot vào phạm vi: Lane 1 mở resolver gộp theo app (`pos:` + `kiot.sale:`), bật cho Kiot sau UAT (Q-R0-5).

Kiot **không được**: dựng máy đóng ngày riêng (một cơ chế qua nghĩa vụ lõi `pos.close-day`, Silk R13); gọi ghi sổ tường minh (ACC14 / `post`) trước khi đóng ngày (409 `STORE_DAY_TRANSFER_REQUIRED`, `gate.ts:160-162`); hiển thị hay báo "đã ghi sổ" khi `pending` / `unchanged`; coi "chốt ca" của Kiot là "đóng ngày" của Kế toán.

## 10. Khoảng trống bằng chứng

- UNKNOWN: đường khoá tenant (`kt_…`) có kiểm tiền tố `docKey` / `sourceSystem` như khoá app không.
- UNKNOWN: `GET /api/v1/documents?search=` có khớp `docKey` không (ADR-0008 §2 dựa vào nó).
- UNKNOWN: lịch lùi và ngưỡng ngắt mạch thật của bridge; toàn bộ enum `store_day_transfers.trang_thai`.
- UNKNOWN: Kế toán xử lý `partner.code = KHACH-LE`, `sku` chưa có, `discount` gồm thuế hay trước thuế.
- UNKNOWN: `BIZCITY-LEDGER-INTAKE-v1.schema.json` (KT) có khớp lõi 0.9.15 không.
- TBD—SOURCE: cách tắt module `pos` theo tenant / chi nhánh (ADR-0010 "Phải xác minh").
- Chưa có ở Kiot: `AccountingPort`, mapper, adapter, worker, `kiot_accounting_delivery`, `kiot_cutover`, `kiot_return*`, cột `collection_id`, `content_hash` tường minh (KI:`apps/api/src/actions/ban-hang.ts:130-132` chỉ có `version` + `dedupeKey`).
- Không test nào ở tài liệu này được chạy; đối chiếu nghiệm thu ở `docs/research/07-golden-test-catalog.md`.
