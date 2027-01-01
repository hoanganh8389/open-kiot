# Bán khi mất mạng: hợp đồng máy bán ↔ máy chủ, v1

<!-- [2026-12-28 10:22 PM Johnny Chu - Chu Hoàng Anh] P-OFF-MAY-CHU — hợp đồng API của P-OFF, chốt trước khi viết mã để Lane 1 làm phần máy bán -->

<!-- [2026-12-30 06:02 PM Johnny Chu - Chu Hoàng Anh] P-OFF-SUA — MM-2, MM-3, MM-5: ca tính theo giờ lập, thêm SHIFT_MISSING; số trên phiếu khách cầm tra được ở mọi chỗ; chia tiền giảm theo chương trình -->

<!-- [2026-12-31 07:14 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET — chủ dự án quyết 30/12/2026: người bán không tự duyệt, cửa hàng trưởng khác hoặc kế toán duyệt; thêm can_approve, after_close -->

Trạng thái: **PROPOSED**. Đã có mã phía máy chủ: mục 1 đến 8. Căn cứ: ADR-0007 phần bổ sung 28/12/2026 (PR #304).

Nguồn luật: `open-ketoan@e387cf7f4:modules/pos/api/domain/offline-review.ts` (lý do chờ duyệt), `open-ketoan@e387cf7f4:docs/nghiem-thu/ban-hang/NT-BH-077-ban-khi-mat-mang.md` (đã chốt 01/12/2026), `open-pos@104b3075:react/src/features/fallback/` (hàng đợi, dải số).

## 1. Quy ước

- Tiền và số lượng là chuỗi thập phân. Giờ là ISO 8601 có múi giờ. Tiền tố đường dẫn: `/api/v1/kiot/ban-mat-mang`.
- Phong bì trả lời như các action khác: `{ ok, data }` hoặc `{ ok: false, error: { code, message, details } }`. Mã nghiệp vụ ở `error.details.code`.
- Mọi lệnh ở đây kiểm quyền, đơn vị, phạm vi chi nhánh và danh sách người đứng quầy như bán có mạng.
- Công tắc của cửa hàng `bizcity.kiot.offline_sale`, mặc định **tắt**. Máy bán đọc ở `kiot.shop-info.get`, trường `offline_sale`.
- Tắt công tắc thì không lấy được gói và dải số mới (`409 OFFLINE_OFF`). **Gửi bù vẫn nhận**, vì hàng đã giao cho khách.

| Action | Đường dẫn | Quyền |
|---|---|---|
| `kiot.offline.rule.get` / `.set` | `GET` / `PUT /cong-tac` | `kiot:cau-hinh-xem` / `kiot:cau-hinh-sua` |
| `kiot.offline.bundle` | `GET /goi` | `kiot:ban-hang-lap` |
| `kiot.offline.range` | `POST /dai-so` | `kiot:ban-hang-lap` |
| `kiot.offline.submit` | `POST /don` | `kiot:ban-hang-lap` |
| `kiot.offline.find` | `GET /don/theo-khoa` | `kiot:ban-hang-xem` |
| `kiot.offline.list` | `GET /don` | `kiot:ban-hang-xem` |
| `kiot.offline.approve` | `POST /don/duyet` | `kiot:mat-mang-duyet` (vai quản lý cửa hàng `kiot_quan_ly` và kế toán `kiot_ke_toan`) |
| `kiot.ca.get` | `GET /api/v1/kiot/ca/xem` (không theo tiền tố trên) | `kiot:ban-hang-xem` |

`PUT /cong-tac` nhận `{ on, reason }`, lý do từ 3 ký tự.

## 2. Khoá ý định, dùng chung cho cả hai đường

- `intent_key`: chính là `Idempotency-Key` máy bán đã sinh khi thu ngân bấm trả tiền. Đơn lập mới lúc mất mạng dùng UUID v7. Dài 8 đến 128 ký tự, theo giới hạn của lõi.
- `kiot.sale.confirm` ghi khoá này vào đơn. `kiot.offline.submit` cũng ghi vào cùng cột. Mỗi cửa hàng chỉ có **một** đơn cho một khoá (ràng buộc duy nhất), hai yêu cầu cùng khoá tới một lúc thì xếp hàng chờ nhau.

| Tình huống | Kết quả |
|---|---|
| Confirm đã ghi, gửi bù tới sau | `200`, `outcome: "already_recorded"`, trả đơn confirm đã lập, không đưa vào diện chờ duyệt. `printed_no` khác `sale_no` thì máy chủ nhớ số đó cho đơn, chỉ lần đầu; ngoài ra không ghi gì |
| Confirm còn đang chạy, gửi bù tới | Gửi bù chờ, rồi theo dòng trên hoặc ghi mới nếu confirm hỏng |
| Gửi bù đã ghi, confirm cũ mới tới | Confirm trả `409 SALE_ALREADY_RECORDED` kèm `sale_id`, `sale_no`. Không ghi thêm |
| Gửi bù lại cùng khoá, cùng nội dung | `200`, `replayed: true`, đúng đơn lần trước; `review_status` là trạng thái hiện tại |
| Gửi bù lại cùng khoá, khác nội dung | `409 OFFLINE_KEY_REUSED`, giữ đơn đã ghi |

`kiot.offline.submit` **không** cần header `Idempotency-Key`; đừng gửi. So nội dung bỏ qua `sent_at`, vì trường này đổi theo mỗi lần gửi.

## 3. Gói dữ liệu lưu trên máy: `GET /goi`

Vào: `quay`; `have?` (phiên bản máy đang giữ); `version?` và `cursor?` (lấy trang tiếp theo); `limit?` (mặc định 1000, tối đa 2000 mặt hàng một trang).

- `have` còn đúng ⇒ `{ unchanged: true, version, server_time, live }`.
- `live: { shift | null, remaining: { [program_id]: Remaining } }` có ở mọi lần trả lời: ca đang mở và hạn mức còn lại, để máy cập nhật mà không tải lại gói.
- Trang đầu có `head` và `items`; trang sau chỉ có `items`. Mọi trang cùng `version`. Dữ liệu đổi giữa chừng ⇒ `409 BUNDLE_CHANGED`: bỏ các trang đã lấy, làm lại từ đầu.
- Máy chỉ thay bản đang dùng khi đã nhận đủ các trang.
- Đổi giá, thuế, danh mục, chương trình, cài đặt, quầy ⇒ đổi `version`. **Tồn, ca đang mở và hạn mức còn lại không làm đổi `version`.**

```
{ unchanged: false, version, server_time, live, next_cursor | null, total_items,
  head?: {
    counter: { code, name, branch, kho }, shop: <như kiot.shop-info.get>,
    shift: { ca_id, opened_at, opened_by_name } | null, require_shift: bool,
    stock_policy: "block" | "allow_negative", min_total: string, sale_window: { open, close },
    sources: [{ code, name, kind, is_default }], gift_kho: { kho, separate } | null,
    payment_methods: ["TM", "CK", "POS"],
    programs: [{ program: <PromoProgram của retail-kernel>, version, hash, remaining | null, require_customer: CustomerField[], offline: bool, offline_reason: string }],
    limits: { max_age_hours: 168, future_minutes: 5 }
  },
  items: [{ item_id, sku, name, barcodes: [], main_unit | null, units: [{ unit, ratio, decimal: bool }],
    shop_prices: { [unit]: string }, company_prices: { [unit]: string },
    is_main, tax_code | null, send_tax, no_sale, internal, stock, stock_at }] }
```

- `gift_kho` khác `null` ⇒ mỗi mặt hàng có thêm `gift_stock`: tồn ở kho quà, dùng để xét quà. `barcodes` gồm cả mã vạch theo lô.
- `head.shop` không có `online_left`.
- `items` đủ trường để chạy `quoteSale` của `retail-kernel`. `tax_code` trống ⇒ chưa bán được. Hàng nội bộ đã có giá `0` sẵn ở mọi ĐVT.
- `programs[].offline = false`: chương trình cần máy chủ, **không áp lúc mất mạng**. Gồm mã giảm giá, voucher, ưu đãi theo hạng, theo ngày sinh, theo lô hoặc hạn dùng, có hạn mức lượt, cần hồ sơ khách (địa chỉ, MST, email, ngày sinh). Chỉ cần SĐT hoặc tên thì áp được, máy kiểm theo `require_customer`. Chương trình có hạn mức số lượng áp được theo `remaining`. `offline_reason` là câu để hiện.
- Báo giá có mạng (`kiot.sale.quote`) sẽ thêm `version`, `hash` vào `promo.applied[]`, để máy kiểm kết quả đã lưu còn đúng bản hay không. Kết quả lưu dùng tối đa 60 phút, cùng ngày bán (NT-BH-077 S1).

## 4. Dải số phiếu: `POST /dai-so`

Vào: `{ quay, count (1–50), device (mã máy, tối đa 64 ký tự), return_codes?: string[] (tối đa 50) }`, header `Idempotency-Key` bắt buộc. Gửi lại cùng khoá ⇒ đúng dải cũ.

Ra: `{ range_id, quay, codes: string[], issued_at, expires_at, cashier: { id, name }, ca_id | null }`.

- Dải thuộc về **một quầy, một người lập**, do máy chủ ghi lúc cấp. Đơn gửi bù chỉ nêu `range_id`; máy chủ lấy người lập từ đây, không nhận từ máy bán. `ca_id` của dải chỉ cho biết ca **lúc cấp**; ca của đơn tính theo giờ lập (mục 8).
- Đổi người hoặc đổi ca thì xin dải mới. `return_codes` là các số máy chưa gắn vào đơn nào; máy chủ chuyển sang dải mới, đỡ nhảy số. `count` gồm cả số trả lại: xin 50, trả 12 số hợp lệ thì dải mới có 50 số, trong đó 12 số cũ; trả nhiều hơn `count` thì phần dư bị bỏ. Số đã dùng, số đã in trên phiếu của một đơn, hoặc số của quầy khác thì bị bỏ qua, không báo lỗi. Máy **không** được trả số đang nằm trong hàng đợi.
- Cửa hàng bắt buộc mở ca mà chưa mở ⇒ `409 SHIFT_REQUIRED`.
- `expires_at` là 7 ngày sau khi cấp, nhưng không quá hết ngày 31/12, vì số `HD-<năm>-…` theo năm. Hết hạn thì máy bỏ số còn lại.
- Số cấp ra là số thật của quầy. Số không dùng thì bỏ, dãy số nhảy cách (ADR-0007, đã chấp nhận).
- Hết số: in mã tạm `DP` + 8 ký tự cuối của khoá, viết hoa. Máy chủ cấp số thật lúc gửi bù.
- Máy phải có ít nhất một dải thì mới bán được khi mất mạng.

## 5. Gửi bù một đơn: `POST /don`

```
{ intent_key, range_id, seq, bundle_version, created_at, sent_at,
  sale_no | null, printed_no, seller_unverified?: bool,
  cart: { quay, lines, promo?, partner_code?, partner_phone?, partner_name?, source?, note? },
  result: { lines: [{ line_key, item_id, unit, unit_ratio, qty, unit_price_gross, discount_gross, tax_code, is_gift, bill_z, manual_reason?, program_ids: [] }],
            programs: [{ program_id, version, hash }], total },
  payments: [{ method: "TM" | "CK" | "POS", amount, tendered?, reference? }] }
```

- `cart` giống thân `kiot.sale.quote`: giỏ trước khuyến mại, dùng để máy chủ tính lại. `result` là đúng những gì đã in và đã thu, đóng băng từ lúc chốt.
- `created_at` là giờ in trên phiếu. Sớm hơn giờ máy chủ tới 5 phút (đồng hồ máy bán chạy nhanh) thì đơn mang giờ máy chủ lúc nhận, để không rơi ra ngoài ca đang mở. Đơn bán có mạng chưa rõ kết quả rồi chuyển sang dự phòng: là lúc thu ngân bấm "Bán dự phòng", giữ nguyên khoá ý định.
- `created_at`, `sent_at` đã chỉnh theo độ lệch giờ máy tính từ `server_time` lần đồng bộ gần nhất.
- `seq` là số tăng dần trên máy, theo thứ tự lập. Gửi theo thứ tự này. Máy chủ không từ chối khi thiếu một số ở giữa.
- `sale_no` là số lấy từ dải, `null` khi in mã tạm. `printed_no` là chữ đã in trên bill.
- `seller_unverified: true`: đơn lập sau khi tải lại trang lúc mất mạng, dưới tên người đăng nhập gần nhất, chưa kiểm được mật khẩu. Không gửi thì coi như đã kiểm. Dấu này chỉ để soát, tự nó không đưa đơn vào diện chờ duyệt.
- Đơn lưu **cả hai người**: người lập (lấy từ dải số) và người gửi bù (tài khoản đang gọi).
- Khách mới gõ số điện thoại: có khách thì gắn đúng khách; chưa có thì thêm, tên trống thành "Khách <SĐT>".

Ra (`200`):

```
{ intent_key, sale_id, sale_no, printed_no, version, total, ca_id | null, received_at,
  cashier: { id, name }, sent_by: { id, name }, seller_unverified: bool,
  outcome: "posted" | "pending_approval" | "already_recorded", replayed: bool,
  reasons: [{ reason, message, items? }], review_status: "" | "pending" | "approved" }
```

`sale_no` có thể khác `printed_no`; tra đơn bằng số nào cũng ra: danh sách đơn, trả và đổi hàng, danh sách phiếu trả, hoá đơn điện tử, sổ chăm sóc khách. `kiot.sale.list` trả thêm `printed_no` ở mỗi dòng. Trùng một số trên phiếu của hai đơn thì trả hàng báo `409 SALE_NO_AMBIGUOUS` kèm các số đơn. `outcome: "already_recorded"` thì `cashier` là người đã chốt đơn có mạng.

### 5.1. Máy chủ tính lại

1. Dựng lại báo giá từ `cart` theo dữ liệu **tại `created_at`**, so với `result`: từng dòng (đơn giá, giảm, quà, mã thuế, tỉ lệ ĐVT) và tổng.
2. Khớp hết ⇒ ghi như đơn thường, `outcome: "posted"`, chứng từ sang Kế toán như thường.
3. Có bất kỳ lý do nào ở 5.2 ⇒ ghi đơn theo `result`, **đúng số đã thu**, `outcome: "pending_approval"`. Tồn trừ ngay, điểm tích ngay. Chưa phát sự kiện `kiot.sale.confirmed`, nên chưa có chứng từ nào sang Kế toán.
   Khác `bill_z` ở dòng quà không phải lý do chờ duyệt: máy bán không biết tuổi sản phẩm nên máy chủ tự xếp quà của hàng dưới 24 tháng vào bill Z.
   Đơn ghi theo `result` mà một dòng có nhiều `program_ids`: tiền giảm của dòng chia đều cho các chương trình, tròn đồng, phần dư vào chương trình đầu. Chương trình được chia 0 đồng thì không ghi vào đơn.
4. Thuế của dòng tách theo mã thuế trên máy chủ tại `created_at`; tổng tiền không đổi. Khác mã thuế máy đã dùng ⇒ `TAX_MISMATCH`. Máy chủ không có thì dùng mã của máy, kèm lý do.
5. Ngày bán là ngày Việt Nam của `created_at`.

**Lịch sử giá và khuyến mại.** Đã đọc mã ở `4960488c`: `kiot_gia`, `kiot_hang_ban` và `kiot_khuyen_mai` chỉ giữ giá trị hiện hành, sửa là ghi đè. Chương trình có số `version` nhưng không giữ nội dung bản cũ. Vì vậy hiện chưa thể tính theo giờ lập đơn. Cách làm:

- Migration 0286 thêm ba bảng lịch sử chỉ ghi thêm, do trigger ghi mỗi khi giá, thuế hoặc chương trình đổi hay bị xoá, kể cả khi nhập tệp.
- Dòng đang có được chép sang với mốc hiệu lực là `updated_at` của nó, vì từ lúc đó giá trị chưa đổi.
- Giờ lập đơn trước mốc đầu tiên của lịch sử ⇒ máy chủ không đoán: tính bằng dữ liệu đầu tiên đang có và thêm lý do `HISTORY_MISSING`.
- **Không có lịch sử, dùng giá trị lúc nhận đơn:** tên và trạng thái mặt hàng, tỉ lệ ĐVT, tồn, kho quà, hạn mức đã dùng, hạng khách, khung giờ bán, mức tối thiểu. Lệch thì vào diện chờ duyệt, không từ chối.

### 5.2. Lý do chờ duyệt

| `reason` | Khi nào |
|---|---|
| `PRICE_MISMATCH` | Đơn giá, giảm giá dòng khác kết quả tính lại, hoặc chưa có giá |
| `TOTAL_MISMATCH` | Tổng khác |
| `TAX_MISMATCH` | Mã thuế khác, hoặc máy chủ chưa khai thuế |
| `UNIT_MISMATCH` | Tỉ lệ ĐVT khác, hoặc ĐVT không còn |
| `PROMO_VERSION_STALE` | Bản chương trình máy dùng không phải bản hiệu lực lúc lập đơn |
| `PROMO_MISMATCH` | Tiền giảm hoặc quà của chương trình khác |
| `PROMO_QUOTA` | Phiếu đã in giảm hoặc tặng quá phần hạn mức còn lại lúc nhận đơn; đi kèm `PROMO_MISMATCH`. Máy đã kẹp đúng phần còn lại thì không có lý do này <!-- [2027-01-01 02:19 PM Johnny Chu - Chu Hoàng Anh] L2-HAN-MUC-GUI-BU --> |
| `STOCK_SHORT` | Bán quá tồn. Luôn xét, kể cả khi cửa hàng cho bán âm |
| `QTY_DECIMAL` | Số lượng lẻ không hợp lệ với ĐVT |
| `MANUAL_NO_RIGHT` | Giảm tay hoặc quà tay mà người lập không có quyền, hay thiếu lý do |
| `ITEM_NOT_SELLABLE` | Mặt hàng đã ngừng hoặc không được bán |
| `HISTORY_MISSING` | Chưa có lịch sử giá tại giờ lập đơn |
| `SALE_NO_INVALID` | Số phiếu không thuộc dải, đã dùng hoặc hết hạn. Máy chủ cấp số khác, giữ `printed_no` |
| `CLOCK_SKEW` | `sent_at` lệch giờ máy chủ quá 5 phút |
| `CASHIER_NO_RIGHT` | Người lập không còn được đứng quầy lúc nhận đơn |
| `COUNTER_CLOSED` | Quầy đã tắt bán, hoặc đang ở trạng thái chuyển đổi không cho Kiot bán |
| `SALE_RULE` | Ngoài khung giờ, dưới mức tối thiểu, kho còn lệch tồn chưa giải trình, kho quà khai sai, nguồn bán đã ngừng, bill Z sai luật |
| `BOOK_CLOSED` | Chi nhánh đã khoá sổ qua giờ lập đơn |
| `SHIFT_MISSING` | Cửa hàng bắt buộc mở ca mà lúc lập đơn quầy không có ca nào mở |

## 6. Lỗi, và máy bán phải làm gì

`error.details.queue` cho biết việc cần làm khi lỗi do action này trả ra. Lỗi không có trường này thì theo mã HTTP: `401`, `403` ⇒ `login`; `400` ⇒ `hold`; còn lại (mất mạng, hết giờ, `429`, `5xx`) ⇒ `retry`.

| `queue` | Máy bán làm | Mã |
|---|---|---|
| `retry` | Dừng hàng đợi, thử lại sau | `OFFLINE_TIME_FUTURE` (409): `created_at` quá giờ máy chủ 5 phút |
| `login` | Dừng, đăng nhập lại bằng người có quyền rồi gửi tiếp. Không xoá hàng đợi | Mọi `401`, `403` (thiếu quyền, sai chi nhánh, không được đứng quầy) |
| `hold` | Giữ đơn này để xử lý tay, **đi tiếp đơn sau** | Các mã dưới đây |

Mã `hold`, trả `400` nếu không ghi khác:

| Mã | Nghĩa |
|---|---|
| `OFFLINE_TIME_TOO_OLD` | Lập quá 7 ngày (168 giờ) |
| `OFFLINE_TIME_BEFORE_RANGE` | Lập trước lúc cấp dải quá 5 phút |
| `OFFLINE_RANGE_UNKNOWN` (404) | Không có dải này, hoặc dải của quầy khác. Dải hết hạn hoặc hết số vẫn được nhận, kèm `sale_no = null` |
| `OFFLINE_PAYMENT_METHOD` | Hình thức không phải trả ngay: QR, voucher, ghi nợ |
| `OFFLINE_PAYMENT_MISMATCH` | Tổng thu khác `result.total`, hoặc tiền khách đưa ít hơn số thu |
| `OFFLINE_RESULT_BROKEN` | Các dòng cộng lại không ra `result.total`. Đây là lỗi máy, không phải lệch giá |
| `OFFLINE_ITEM_UNKNOWN` | Mã hàng không có trong cửa hàng |
| `OFFLINE_NOT_ALLOWED` | Đơn có đổi điểm, voucher, mã giảm giá, ghi nợ, thu hộ ship, đơn online |
| `VALIDATION_ERROR` | Thiếu trường, sai kiểu |
| `OFFLINE_KEY_REUSED` (409) | Cùng khoá, khác nội dung hoặc khác quầy |
| `BAD_PHONE` | SĐT khách không đủ 10 số, đầu 0 |
| `QUAY_NO_KHO` | Quầy chưa khai kho xuất |

**Vì sao chọn 7 ngày:** OpenPOS không giới hạn. Kiot cần một mức để chặn đơn cũ gửi nhầm; 7 ngày đủ cho đợt nghỉ dài hoặc máy hỏng chờ sửa, và bằng hạn của dải số. Đơn quá hạn vẫn nằm trên máy, quản lý lập lại bằng tay.

## 7. Tra, liệt kê, duyệt

- `GET /don/theo-khoa?quay&intent_key` ⇒ cùng hình với mục 5, tìm cả đơn lập bằng confirm. Không có ⇒ `404`.
- `GET /don?status=pending|approved|all&unverified=true|false&from&to&branch&q&limit&cursor` ⇒ `{ items, next_cursor, pending }`. Mỗi dòng: `sale_id, sale_no, printed_no, quay, branch, business_date, created_at, received_at, cashier_name, sent_by_name, seller_unverified, total, recomputed_total | null, reasons, review_status, decided_by_name, decided_at, note, can_approve`. `can_approve`: người gọi duyệt được đơn này ngay lúc này; màn dùng để ẩn hoặc khoá nút, máy chủ vẫn kiểm lại. Đơn chờ duyệt đứng trước. `status=all` gồm cả đơn gửi bù khớp, không cần duyệt. Không gửi `status` ⇒ `pending`. `limit` mặc định 50, tối đa 200.
  - Phạm vi: người có quyền `kiot:mat-mang-duyet` thấy mọi quầy trong phạm vi chi nhánh của mình. Người khác chỉ thấy quầy mình được đứng.
  - `pending` là số đơn đang chờ duyệt trong phạm vi đó, không theo bộ lọc, dùng cho số đếm trên nút.
- `kiot.sale.get` thêm `offline: { created_at, received_at, printed_no, cashier_name, sent_by_name, seller_unverified, reasons, review_status } | null`.
- `POST /don/duyet` nhận `{ sale_id, note? }`. Duyệt là xác nhận đã xem và chấp nhận số đã thu. Không có "từ chối", vì khách đã cầm hàng (NT-BH-077 S2); cần điều chỉnh thì lập phiếu trả sau khi duyệt. Duyệt xong mới phát `kiot.sale.confirmed`, đúng một lần. Duyệt lại ⇒ kết quả cũ, ghi chú gửi lần sau không ghi đè. Trả về một dòng cùng hình với danh sách. Đơn gửi bù khớp ⇒ `409 OFFLINE_NOT_PENDING`; đơn có mạng ⇒ `404`. Người duyệt cần đúng chi nhánh, không cần đứng quầy.
- **Người bán không duyệt đơn của mình**, dù có quyền duyệt, dù người khác gửi bù hộ ⇒ `403`, `details.code` là `OFFLINE_SELF_APPROVE`. Người bán là người lập ghi ở dải số (`cashier`), không phải người gửi bù (`sent_by`). Cửa hàng trưởng khác hoặc kế toán có đơn trong phạm vi chi nhánh thì duyệt được. Cửa hàng chỉ có một cửa hàng trưởng tự đứng bán thì phải có kế toán duyệt.
- Vai `kiot_ke_toan` chỉ có hai quyền: xem đơn bán và duyệt đơn lập lúc mất mạng. Không bán, không mở ca, không trả hàng.
- Khi còn chờ duyệt, đơn xem và in được. Trả, đổi, huỷ, sửa hình thức thu, chuyển bill Z, phát hành, gửi lại, sửa số hoá đơn điện tử ⇒ `409 SALE_PENDING_REVIEW`. `kiot.return.prepare` có `quay` thì báo trước ở `blocks`, `code` là `SALE_PENDING_REVIEW`. Sửa ghi chú vẫn được.

## 8. Ca bán

- Đơn mang giờ lập, nên tính vào ca đang mở lúc lập, không phải ca lúc cấp dải số.
- Lúc lập không có ca nào của quầy: cửa hàng bắt buộc mở ca thì đơn chờ duyệt với lý do `SHIFT_MISSING`; cửa hàng không bắt buộc thì ghi như bán có mạng, `ca_id` là `null`. Luật bắt buộc lấy theo lúc máy chủ nhận đơn. Đơn không vào ca mở sau đó.
- `kiot.ca.close` thêm trường `offline_pending?: { count, total, reason }`. `count > 0` thì `reason` bắt buộc, 3 đến 300 ký tự. Số này do máy bán khai, máy chủ không tự biết. Biên bản ca lưu lại cả ba. `count` là 0 hoặc không gửi ⇒ biên bản ghi `null`.
- **Gửi bù sau khi ca đã chốt:** đơn vẫn gắn ca lúc bán. Biên bản đã chốt **không đổi**, đơn cũng không vào ca đang mở. Thêm action đọc `kiot.ca.get` (`GET /api/v1/kiot/ca/xem?ca_id`) trả biên bản đã chốt kèm `late_offline: { count, total, by_payment }` để quản lý đối chiếu két với phần đã khai lúc chốt. Tính cả đơn đang chờ duyệt, vì tiền đã thu. Ca chưa chốt ⇒ `409 SHIFT_NOT_CLOSED`.
- **Lập sau khi chốt ca, trước khi mở ca mới:** `kiot.ca.get` của ca vừa chốt có thêm `after_close: { count, total, by_payment }`, cùng hình với `late_offline`. Có cả khi cửa hàng không bắt buộc mở ca. Các đơn này không thuộc ca nào, nên không nằm trong `late_offline`.
- `kiot.ca.closed` (`GET /api/v1/kiot/ca/da-chot?quay&late=true|false&limit&cursor`) ⇒ `{ items, next_cursor }`: các ca đã chốt, mới nhất trước, mỗi dòng có `ca_id` để mở `kiot.ca.get`, chênh lệch két, phần thu ngân khai còn trên máy, `late_offline` và `after_close` (số đơn, tổng tiền). `late=true` chỉ lấy ca có một trong hai phần đó. Phạm vi như danh sách đơn ở mục 7.
- Chốt ca đúng lúc đơn đang gửi về: chốt ca chờ đơn ghi xong. Đơn chỉ nằm ở một nơi, trong biên bản hoặc ở `late_offline`.

## 9. Chưa làm ở v1

- Trả hàng, đổi hàng, QR, ghi nợ, voucher, đổi điểm, thu hộ ship lúc mất mạng (ADR-0007).
- Báo cáo số phiếu đã cấp mà không dùng.
- Đơn có mạng dùng số trong dải: đơn có mạng vẫn lấy số ở máy chủ.
