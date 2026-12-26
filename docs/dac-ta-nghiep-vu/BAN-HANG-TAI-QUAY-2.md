# Bán hàng tại quầy — đặc tả nghiệp vụ (phần 2: mục 11–20)

<!-- [2026-12-26 09:43 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — phần 2 của đặc tả bán tại quầy (FR, dữ liệu, kế toán, quyền, ngoại lệ, nghiệm thu, điểm, câu cần quyết, bàn giao Silk); DRAFT -->

Phần 1: [BAN-HANG-TAI-QUAY.md](BAN-HANG-TAI-QUAY.md). Viết tắt nguồn như phần 1. Trạng thái **Bản nháp (DRAFT)**.

## 11. Yêu cầu chức năng

| Mã | Yêu cầu | BR | Mockup | Phase | UAT |
|---|---|---|---|---|---|
| FR01 | Tìm theo tên / mã, quét mã vạch, thêm dòng vào tab đang mở | BR01 | M01 ② | P3-2 | UAT01 |
| FR02 | Nhiều tab giỏ, mỗi tab lưu IndexedDB, giữ qua tải lại trang | BR02 | M01 ① | P3-2 | UAT02 |
| FR03 | Mọi số tiền hiển thị lấy từ `kiot.sale.quote`; dòng thiếu giá hiện chữ, khoá Thanh toán | BR01, BR04, R01, R02 | M01 ③ | P3-2 | UAT03, UAT04 |
| FR04 | Tiền mặt (đưa, thối), QR, chia tiền; tổng các khoản đúng bằng tổng đơn | BR05, BR06, BR09 | M01 | P3-2 | UAT05 |
| FR05 | Bấm Thanh toán: sinh một khoá, ghi giỏ + khoá vào IndexedDB trước khi gửi, khoá nút khi đang gửi; gửi lại dùng cùng khoá | BR02, BR03 | M01 ④ | P3-2 | UAT06, UAT07 |
| FR06 | In bill 80 mm từ biên nhận máy chủ, dòng thuế theo thuế suất | BR13 | M02 ⑥ | P3-3 | UAT08 |
| FR07 | Trang tra một mã: biên nhận → đơn → chuyển động kho → trạng thái kế toán | BR12 | M03, M02 ⑦ | P3-3 | UAT09 |
| FR08 | Quyền thu ngân (giảm giá, quà, sửa giá, huỷ) kiểm ở máy chủ | BR07 | M01 (không quyền) | P3-4 | UAT10 |
| FR09 | Mapper `kiot.sale` → `sale`, kiểm PV1…PV6 trước khi gửi | BR09, BR10, R01, R02 | — | P4-1 | UAT11, UAT12 |
| FR10 | Dải trạng thái kế toán ở M01, khối Kế toán ở M03; không bao giờ hiện "đã ghi sổ" khi `pending` / `unchanged` | BR12 | M01 ⑤, M03 | P4-1 | UAT13 |
| FR11 | Worker một runtime, hàng đợi theo shop, lùi luỹ thừa, ngắt mạch, cách ly; màn hàng đợi có gửi lại / tạm dừng | BR11 | M04 | P4-2, P4-3 | UAT14, UAT15 |
| FR12 | Selfcheck kết nối: cấu hình, `GET /api/v1/tenant`, quyền khoá, ánh xạ, preflight 5 đơn, tuổi hàng đợi | BR11 | — | P4-4 | UAT16 |
| FR13 | Mất kết nối máy chủ Kiot: báo rõ, giữ giỏ, bấm lại cùng khoá | BR02 | M01 (thiếu dữ liệu) | P3-2 | UAT17 |

## 12. Dữ liệu

| Dữ liệu | Kiểu / nơi | Nguồn | Bắt buộc | Đã có? |
|---|---|---|---|---|
| Đơn, dòng, thanh toán, chuyển động, số dư | `kiot_sale`, `kiot_sale_line`, `kiot_sale_payment`, `kiot_stock_move`, `kiot_stock_balance` | KI:`db/migrations/0202_kiot_ban_hang.sql:13-100` | có | có |
| `accounting_status` (10 giá trị) | text CHECK | KI:`0202…sql:24-25` | có | có |
| Giỏ nhiều tab + khoá lần bấm | IndexedDB trình duyệt | ADR-0006 §1, KB-SALE-10 | — | **thêm** |
| Mã lần thu `collection_id` | text ổn định, ≤ 64, trên `kiot_sale_payment` | OS:`packages/contracts/src/documents.ts:139` | nếu Q3 = có | **thêm** (bổ sung) |
| Kết quả giao `kiot_accounting_delivery` UNIQUE `(doc_ref, version, destination)` | bảng chỉ thêm | ADR-0002 | có (P4) | **thêm** |
| Ánh xạ phương thức → `methodCode`, quầy → `branchCode` | cấu hình / `entity_links` | KB-TT-06; ADR-0004 | có (P4) | **thêm** |
| `kiot_cutover(shop, state, writer, since)` | bảng | ADR-0010 §1 | P8 | thêm sau |

## 13. Ảnh hưởng kế toán

- Kiot **không định khoản**; Kế toán ghi sổ từ chứng từ `sale` theo quy tắc của nó (tài khoản cụ thể: UNKNOWN với tài liệu này, không suy).
- **Khoản thu tại quầy nằm trong `sale.payments[]`** (ADR-0008 §4; cùng cách của module `pos` KT:`modules/pos/api/domain/order.ts:133-137` và bridge open-ketoan-bridge@6138e4b:`includes/class-tgs-acc-mapper.php:303-306`). Tiền thu **sau** (thu nợ, QR xác nhận muộn) đi `customer_payment` riêng có `lines[].invoiceDocKey` = `docKey` đơn bán — ngoài phạm vi MVP.
- **Một khoản tiền, một bút toán:** mỗi khoản mang `collectionId`; Kế toán giữ mã ở bảng `money_collections`, bản sau cùng mã chỉ ghi hàng, không ghi tiền lần nữa (KT:`packages/kernel/src/modules/intake/collection.ts:1-24`; test KT:`apps/api/test/bl-03-mot-lan-thu-mot-but-toan.test.ts:100,111,119,126`, TEST-EXISTS). Kiot chưa có cột ⇒ Q3.
- Kỳ: `docDate` = ngày kinh doanh. Kỳ đã khoá ⇒ Kế toán từ chối (G21); mã lỗi trả về khi gửi qua intake: UNKNOWN ⇒ coi là `rejected_blocked`.
- Store Day (khi Kiot vào phạm vi, Q5): đơn nằm `pending` + `SD-HOLD` tới khi đóng ngày; đơn bán nợ và `customer_payment` ghi ngay (KT:`packages/kernel/src/modules/store-day/gate.ts:50-63`).
- Sổ / báo cáo bị ảnh hưởng: doanh thu, thuế đầu ra, quỹ, công nợ khách lẻ ở Kế toán — sau khi `posted`. Trước đó chỉ có ở ACC14 "Chứng từ chờ vào sổ".

## 14. Phân quyền

Mã quyền có trong KI:`bizcity.authz.json:32-110`; vai ở `:114-161`.

| Thao tác | Quyền | Quản lý (`kiot_quan_ly`) | Thu ngân (`kiot_thu_ngan`) |
|---|---|---|---|
| Báo giá, bán | `kiot:ban-hang-lap` | ✔ | ✔ |
| Xem / in lại đơn, tra mã | `kiot:ban-hang-xem` | ✔ | ✔ |
| Giảm giá, quà | `kiot:chiet-khau-sua` | ✔ | ✘ (403) |
| Sửa giá | `kiot:gia-sua` | ✔ | ✘ |
| Huỷ đơn | `kiot:don-huy` | ✔ | ✘ (luồng huỷ chưa đặc tả, Q-02 canon) |
| Xem trạng thái kế toán | `kiot:ke-toan-xem` | ✔ | ✘ |
| Gửi lại / tạm dừng gửi kế toán | `kiot:ke-toan-gui` | **✘ — chưa gán cho vai nào** | ✘ |

Ghi chú: `kiot:ke-toan-gui` và `kiot:cau-hinh-sua` có trong danh sách quyền nhưng không vai nào có (KI:`bizcity.authz.json:114-161`) ⇒ P4-3 cần quyết vai nhận (bổ sung, đề xuất: quản lý).

## 15. Ngoại lệ và điều không được sai

| Mã | Ca | Xử lý |
|---|---|---|
| EX01 | Kế toán tắt / chậm | bán tiếp; chứng từ `queued` (ADR-0007 §1) |
| EX02 | 401 / 403 từ Kế toán | tạm dừng shop, chứng từ về `queued`, báo quản lý |
| EX03 | 409 `IN-BIZ-005` | `rejected_blocked`; lỗi mapper / version của Kiot |
| EX04 | Hết giờ sau khi gửi | `unknown_timeout` → gửi lại cùng `docKey@version` |
| EX05 | Mất kết nối máy chủ Kiot | FR13 |
| EX06 | `PRICE_CHANGED` | báo giá lại, không ghi |
| EX07 | `STOCK_INSUFFICIENT` (chính sách `block`) | báo đúng mặt hàng, không ghi |
| EX08 | `SD-HOLD` | `pending` + cờ "chờ Store Day" |
| EX09 | Kỳ khoá | `rejected_blocked`, kế toán xử lý |
| INV01 | Không dùng float cho tiền (TIEN-1, `tests/conformance/luat-ma.mjs`) | — |
| INV02 | Một lần bấm ⇒ tối đa một đơn | — |
| INV03 | Kho không trừ hai lần cho cùng chứng từ + dòng + lý do (KI:`0202…sql:90`) | — |
| INV04 | Trước thuế + thuế = tổng, ở dòng và đầu đơn (KI:`0202…sql:34`) | — |
| INV05 | `pending` / `unchanged` không phải `posted` | — |
| INV06 | Một khoản tiền một bút toán | — |
| INV07 | Một người ghi mỗi shop; không gửi lại khoá `btsoft:` / `pos:` | — |

## 16. Nghiệm thu

Chi tiết nguồn, mức chạy, đích test: [`docs/research/07-golden-test-catalog.md`](../research/07-golden-test-catalog.md). Chưa ca nào được chạy cho tài liệu này.

| Mã | FR | Ca | Kỳ vọng | Catalog |
|---|---|---|---|---|
| UAT01 | FR01 | quét mã vạch SUA400 | dòng "Sữa bột 400g" vào tab đang mở | — |
| UAT02 | FR02 | mở 2 tab, tải lại trang | cả hai tab còn đủ dòng | KI-02 |
| UAT03 | FR03 | ca 1 mục 10 | 430.000 = 398.148 + 31.852 | KI-01 |
| UAT04 | FR03 | một dòng chưa có giá (ca sai) | hiện "Chưa có giá", không bán được | KI-01 |
| UAT05 | FR04 | TM 230.000 đưa 250.000 + QR 200.000 | thối 20.000; tổng khoản = 430.000 | KI-01 |
| UAT06 | FR05 | bấm đôi Thanh toán | một đơn, cùng biên nhận | KI-02 |
| UAT07 | FR05 | mất ACK rồi tải lại, bấm lại | cùng khoá ⇒ cùng đơn | KI-02 |
| UAT08 | FR06 | in bill ca 1 | đúng số mục 8 M02 | KI-12 |
| UAT09 | FR07 | tra `HD…` | đủ bốn khối, khớp số | KI-12 |
| UAT10 | FR08 | thu ngân gửi giảm giá qua API (ca sai) | 403, không ghi | KI-04 |
| UAT11 | FR09 | mapper ca 1 | khớp `tests/golden/ketoan/ban-hang.json` trừ khoá / số phiếu | KI-01, KI-07 |
| UAT12 | FR09 | sửa nội dung, giữ version (ca sai) | PV6 chặn trước khi gửi | KI-06 |
| UAT13 | FR10 | Kế toán trả `unchanged` cho đơn đang `sending` | không hiện "đã ghi"; tra lại | KI-06 |
| UAT14 | FR11 | Kế toán tắt, bán N đơn, bật lại | N chứng từ, 0 thiếu, 0 trùng | KI-05 |
| UAT15 | FR11 | gửi lại 100 đơn đã nhận | 100 `unchanged`, 0 bút toán thêm | KI-05 |
| UAT16 | FR12 | khoá sai tenant (ca sai) | selfcheck đỏ, shop tạm dừng | KI-06 |
| UAT17 | FR13 | tắt máy chủ Kiot khi bấm | báo rõ, giữ giỏ; bật lại bấm cùng khoá ⇒ một đơn | KI-02 |

## 17. Bảng điểm sẵn sàng của tài liệu

| Tiêu chí | Trọng số | Mức | Điểm |
|---|---|---|---|
| Xác minh hiện trạng | 10 | Đã kiểm chứng (đọc mã tại `49cdb73`, `f17bb61`, `4fe8adb`) | 10 |
| Mục tiêu và phạm vi | 10 | Đã đặc tả | 7 |
| Quy trình | 10 | Đã đặc tả (có nhánh lỗi) | 7 |
| Mockup và kết quả mong đợi | 10 | Đã đặc tả (khung chữ, chưa vẽ hình) | 7 |
| Quy tắc và ví dụ | 15 | Đang chờ (Q1, Q2) | 4,5 |
| Yêu cầu chức năng | 10 | Đã đặc tả | 7 |
| Kế toán và toàn vẹn dữ liệu | 10 | Đang chờ (Q3, Q5, bút toán chưa đọc) | 3 |
| Ngoại lệ và phân quyền | 10 | Đã đặc tả | 7 |
| Nghiệm thu | 10 | Đã đặc tả (chưa chạy) | 7 |
| Truy vết và Silk | 5 | Đã đặc tả | 3,5 |
| **Tổng** | **100** | | **63** |

**Điều kiện chặn:** Q1, Q2 (tiền sai một đồng so với chủ sổ), Q3 (nguy cơ ghi tiền hai lần), Q7 (giấy phép mã). ⇒ **Chưa sẵn sàng triển khai** phần P4; P3-2 còn chặn bởi Q6, Q7.

## 18. Bảng điểm Silk

| Thước đo | Giá trị |
|---|---|
| Discovery | `open-kiot/docs/silk/index.json`: 1 sợi; `open-ketoan/docs/silk/`: 33 tệp, đọc 5 sợi liên quan; open-pos: 0 (`NOT_FOUND`) |
| Reuse | 5 quy tắc kế thừa (R01, R02, R03, R04, R05) / 19 quy tắc |
| Coverage | chỉ phần tiền dòng có Silk; luồng xác nhận, giao, một người ghi chưa có |
| Delta | 2 quy tắc tiền chờ đổi (R01, R03); 14 quy tắc BR, trong đó 2 bổ sung mới (BR10, BR13) |
| Traceability | 13 / 13 FR có BR và UAT |
| Continuity | EVOLVE `retail.line-money` (sau Q1, Q2); ứng viên CREATE ở mục 20 |
| Handoff Readiness | khối đủ khoá; còn `blocking` |
| Rediscovery Cost Saved | Chưa đo |

## 19. Điều cần quyết

| Mã | Câu hỏi | Repo đã có gì | Còn phải chốt | Đề xuất | Hệ quả | Ai quyết | Chặn? |
|---|---|---|---|---|---|---|---|
| Q1 (= Q-R0-2) | Kiot tách thuế như Kế toán (chia trên số chưa tròn)? | Hai cách lệch (mục 10 ca 2); C-06 đã chọn công thức ADR-0011 | cách làm tròn khi đơn giá có phần lẻ | Có — theo Kế toán (1.004) | sửa R01, `money.ts`, golden `ketoan_differs` | chủ dự án + kế toán trưởng | Có (P4-1) |
| Q2 (= Q-R0-3) | Luật hoàn từng phần chung: A luật Kế toán / B luỹ kế Kiot | Kế toán và POS cùng 33/33/34; Kiot 33/34/33 | chọn A hay B cho cả ba repo | A | thay R03 nếu A | chủ dự án + kế toán trưởng | Có (P5, mapper `sale_return`) |
| Q3 (= Q-R0-6) | Payments nội tuyến + `collectionId` cho Kiot? | ADR-0008 §4 đã quyết payments nội tuyến; C-03 chờ Kế toán; lõi 0.9.15 có `collectionId` | Kế toán xác nhận; khuôn mã | Có, mã = ULID mỗi khoản, giữ qua version | thêm cột, BR10 | Kế toán (Lane 1) | Có (P4-1) |
| Q4 (= Q-R0-7) | Thêm route tra trạng thái theo danh sách `docKey`? | Không có route; bridge lọc phía máy khách | A route mới / B đối soát theo ngày | A | worker gọn, bridge cũng dùng | Lane 1 open-ketoan | Có (P4-2) |
| Q5 (= Q-R0-5) | Mở resolver Store Day gộp `pos:` + `kiot.sale:` | Cổng có mã, chưa bật (L1-H4) | thời điểm, sau UAT | Có, sau L1-H4 | đơn Kiot nằm `SD-HOLD` | chủ dự án + Lane 1 | Không (P4 chạy được khi chưa bật) |
| Q6 (= Q-R0-4) | Nâng lõi 0.9.15 + sửa `opensilk.lock.json` trước P3-2? | lock 0.8.1 ≠ package 0.9.0 | thứ tự | Có, trước P3-2 | `pnpm kiem-loi` đạt lại | chủ dự án | Có (P3-2) |
| Q7 (= Q-R0-1) | Ghi Q11 vào ADR-0006, thêm LICENSE ở open-pos? | Q11 = A ngày 01/12 (`docs/phases/CAU-HOI-P0.md:21`) | ghi vào ADR + LICENSE tại nguồn | Có | được chép mã model | chủ dự án | Có (chép mã P3-2) |
| Q8 (= Q-R0-10) | Công tắc "shop đã chuyển sang Kiot" ở Kế toán | chưa có | ai làm, ở đâu | Lane 2 + Lane 1, trước P8 | một người ghi | chủ dự án | Không (P8) |

## 20. Bàn giao Silk và nguồn

```yaml
silk_handoff:
  intent: Bán tại quầy một cửa hàng, từ tìm hàng tới gửi chứng từ sang Open-Kế toán, quầy vẫn bán khi Kế toán tắt
  decision: EVOLVE   # chỉ phần tiền, sau khi Q1 và Q2 có trả lời; phần luồng là ứng viên CREATE, chưa tạo
  existing: [{id: retail.line-money, version: 0.1.0, repo: hoanganh8389/open-kiot, commit: 790f56ed911a886d798e26d745c17d96dbb396a8}]
  candidate: [retail.counter-checkout, retail.accounting-delivery, retail.one-writer-cutover]   # đề xuất, chưa tạo
  base_commit: open-kiot 49cdb73, đọc 26/12/2026
  rules: [R01, R02, R03, R04, R05, BR01, BR02, BR03, BR04, BR05, BR06, BR07, BR08, BR09, BR10, BR11, BR12, BR13, BR14]
  invariants: [INV01, INV02, INV03, INV04, INV05, INV06, INV07]
  exceptions: [EX01, EX02, EX03, EX04, EX05, EX06, EX07, EX08, EX09]
  requirements: [FR01, FR02, FR03, FR04, FR05, FR06, FR07, FR08, FR09, FR10, FR11, FR12, FR13]
  uat: [UAT01, UAT02, UAT03, UAT04, UAT05, UAT06, UAT07, UAT08, UAT09, UAT10, UAT11, UAT12, UAT13, UAT14, UAT15, UAT16, UAT17]
  confirmed: [ADR-0001, ADR-0006, ADR-0007, ADR-0008, ADR-0009, ADR-0010, ADR-0011 Chấp nhận 01/12/2026; CAU-HOI-P0 Q11 = A 01/12/2026]
  open_decisions: [Q1, Q2, Q3, Q4, Q5, Q6, Q7, Q8]
  blocking: [Q1, Q2, Q3, Q4, Q6, Q7]
  sources: [docs/adr/, docs/research/02-retail-business-canon.md, docs/contracts/ACCOUNTING-PORT-v0-DRAFT.md, docs/research/07-golden-test-catalog.md, open-ketoan@f17bb61 modules/pos, open-pos@4fe8adb react/]
  contributors: []
  sharing: private
```

Nguồn chính: open-kiot@49cdb73 (`apps/api/src/actions/ban-hang.ts`, `db/migrations/0202_kiot_ban_hang.sql`, `packages/retail-kernel/src/money.ts`, `bizcity.authz.json`, `docs/adr/`), open-ketoan@f17bb61 (`modules/pos/api/domain/order.ts`, `modules/pos/api/ghi-so.ts`, `packages/kernel/src/modules/store-day/gate.ts`, `packages/kernel/src/modules/documents/`), open-silk@1fd75d9 (`packages/contracts/src/documents.ts`), open-pos@4fe8adb (`react/src/features/checkout/useCheckout.ts`, `react/src/features/returns/refund.ts`).

Đưa tệp này cho Claude, Codex hoặc Cursor đang mở repo và nói: *Triển khai nghiệp vụ này* — chỉ sau khi các câu ở `blocking` đã có trả lời.
