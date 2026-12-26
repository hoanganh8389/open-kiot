# 02 — Canon nghiệp vụ bán lẻ (trích từ nguồn)

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0B — canon nghiệp vụ bán lẻ trích từ open-pos / backend / bridge; mỗi luật một mã KB-*, gắn bằng chứng hoặc TBD—SOURCE. -->

Mỗi luật có mã `KB-<nhóm>-<số>`. Cột **Gốc** trỏ về mã luật trong báo cáo nguồn (A = PHP, B = React, C = backend/bridge, E = Ketoan/chuẩn). Cột **Open-Kiot** ghi cách áp: `giữ` (giữ nguyên ngữ nghĩa), `đổi` (đổi có chủ đích, cần ADR) hoặc `mở` (chưa quyết). Luật nào chưa có bằng chứng thì ghi **TBD—SOURCE**.

> Ngữ nghĩa tham chiếu lấy từ đường PHP (A), vì đó là nơi luật được viết đầy đủ nhất. Đường React đang chạy dùng `@tgs/pos-core` và đã đối chiếu với PHP (B §6). Chỗ hai đường khác nhau được ghi rõ.

## 1. Chứng từ một lần bán

| Mã | Luật | Gốc | Open-Kiot |
|---|---|---|---|
| KB-SALE-01 | Một lần bán = phiếu bán (10) + phiếu thu (7, mỗi phương thức một phiếu) + phiếu xuất (2, con của 10) + dòng hàng; ghi **trong một transaction**, hook chạy **sau COMMIT** | A BR-01, BR-03 | giữ ý (một transaction: sale + dòng + thanh toán + chuyển động kho + outbox). Không giữ mã loại phiếu — xem [ADR-0002](../adr/ADR-0002-so-van-hanh-ban-le.md) |
| KB-SALE-02 | Máy chủ **bỏ qua tổng của máy khách**, tính lại từ dòng; tổng tính lại quyết định thu tiền | A BR-10; B §0 (React gửi `clientTotal`, máy chủ báo PRICE_CHANGED) | giữ |
| KB-SALE-03 | Đơn tối thiểu 1.000đ (bộ lọc, 0 = tắt); bill Z được miễn | A BR-05 | giữ dạng cấu hình shop (mặc định 1.000đ) |
| KB-SALE-04 | Kiểm tồn: khoá theo shop, cộng **cả hàng bán và hàng tặng** theo SKU, quy về ĐVT nhỏ nhất, thiếu thì báo từng SKU; có cờ tắt khẩn cấp | A BR-06, G-11 | giữ; khoá theo `(tenant, item_id)` ở PostgreSQL — [ADR-0009](../adr/ADR-0009-tham-quyen-ton-kho.md) |
| KB-SALE-05 | Mã phiếu **tạm** đến lúc ghi; ghi mới chốt số, trùng thì lấy số khác; lỗi thì nhả số | A BR-16 | giữ (số theo chuỗi của lõi `document_sequences`) |
| KB-SALE-06 | Hàng bị thiếu trong danh mục → chặn đơn | A BR-09 | giữ |
| KB-SALE-07 | Giờ bán mặc định 06:30–22:15, có cờ cho phép bán trên điện thoại | A BR-44 | giữ dạng cấu hình |
| KB-SALE-08 | Cảnh báo bán trùng: có đơn gần đây cùng tổng thì hỏi lại (nhớ 120 giây) | A BR-45 | giữ (chỉ cảnh báo, không chặn) |
| KB-SALE-09 | Huỷ / void đơn bán: **không có ở PHP**. React có huỷ đơn chờ QR (`/pos/orders/:id/cancel`) | A BR-41; B §4.3 | **mở** — cần đặc tả mới, Q-02 |
| KB-SALE-10 | Giữ đơn / nhiều tab hoá đơn: chỉ ở trình duyệt (PHP: localStorage; React: IndexedDB ≤10 tab, hạn 8 giờ) | A BR-42; B §2 | giữ ở trình duyệt; không có đơn giữ phía máy chủ trong MVP |

## 2. Tiền, thuế, làm tròn

| Mã | Luật | Gốc | Open-Kiot |
|---|---|---|---|
| KB-TIEN-01 | Giá trong bảng giá là **giá gồm VAT của cả ĐVT đó** | A BR-32; C §3.3 | giữ |
| KB-TIEN-02 | Thuế suất **chỉ lấy từ danh mục**; thiếu thuế suất thì chặn đơn; 0% là hợp lệ; **KCT khác 0%** | A BR-07, BR-08 | giữ |
| KB-TIEN-03 | Thuế tính trên phần **sau chiết khấu**; **làm tròn từng dòng rồi mới cộng** (46.000 + 36.000 + 36.000 + 64.000 gồm 8% → 182.000, cộng rồi mới tròn sẽ ra 182.001) | A §5 F-0, G-3 | giữ |
| KB-TIEN-04 | Bóc VAT từ giá gồm thuế. Có **ba cách đang cùng tồn tại**: (a) JS cũ: tròn đơn giá trước thuế về đồng, thuế gánh phần dư; (b) mapper React: `round(unitPrice/(1+t)/ratio, 4)`; (c) module `pos` của Ketoan: `gross = round(giá×SL − CK)`, `net = round(gross/(1+t))`, `thuế = gross − net` (ra đúng 398.148 + 31.852 = 430.000 của `ban-hang.json`) | A §5 F-1, F-5; E §1.5 | **đổi có chủ đích**: chọn (c), tính bằng số nguyên / thập phân — [ADR-0011](../adr/ADR-0011-dong-co-tien.md); ca lệch giữa (a)/(b)/(c) ghi thành golden |
| KB-TIEN-05 | Công thức dòng gửi kế toán của bridge (`line_money`) phụ thuộc plugin Viettel nếu có (`api_line_amounts`) | C R-B03, R-X12 | không chép; chỉ dùng làm golden đối chiếu |
| KB-TIEN-06 | Chiết khấu dòng lưu **trước thuế**; chiết khấu đầu phiếu (`local_ledger_discount`) lại là **gồm thuế** (floor tổng khuyến mại) | A §7.6 | đổi: một quy ước duy nhất (trước thuế trên dòng; đầu phiếu chỉ là tổng hiển thị) |
| KB-TIEN-07 | Tiền tệ là số nguyên đồng trong JS `number` / PHP `float`; không có thư viện thập phân | A §5; B §6 | **đổi**: `numeric(18,2)` + chuỗi thập phân / số nguyên nhỏ nhất, cấm float — ràng buộc 8 của brief |
| KB-TIEN-08 | Mã thuế: KCT, R00, R05, R08, R10; mã cũ `8` không ghi sổ được từ 2027 (hạn đổi 2026-12-31); 3,5% chưa có mã | E §1.5; OKT 10-ROADMAP | giữ |
| KB-TIEN-09 | Đoán mã thuế khi trống: tsm ra R00, bridge ra R08 (nếu có thuế) hoặc KCT | C R-X5 | **đổi**: không đoán; thiếu mã thuế là lỗi danh mục |

## 3. Thanh toán

| Mã | Luật | Gốc | Open-Kiot |
|---|---|---|---|
| KB-TT-01 | Tiền mặt: phiếu thu = **tiền thực nhận** (khách đưa − tiền thối thu ngân chọn), không phải tổng hoá đơn; ghi chênh "Thu thiếu / Thu dôi" | A BR-22, BR-27, G-7 | giữ; tách `tendered`, `change`, `collected` |
| KB-TT-02 | Gợi ý tiền khách đưa làm tròn **lên** 1.000; gợi ý tiền thối làm tròn **xuống** 1.000; tổng hoá đơn không làm tròn | A BR-27 | giữ (chỉ là gợi ý ở UI) |
| KB-TT-03 | Thanh toán hỗn hợp: bỏ dòng ≤ 0; **tối đa một dòng QR/ngân hàng**; tổng các dòng = tổng đơn (±1đ) | A BR-23 | giữ ràng buộc tổng **chính xác** (không ±1đ), cấu hình số dòng QR |
| KB-TT-04 | QR: **chưa ghi đơn** khi chưa trả; mã QR hết hạn 300 giây; ghi khi cổng báo đã trả **hoặc** thu ngân bấm xác nhận tay | A BR-25; B §3 (React tạo đơn `awaiting_payment`) | **mở** — hai đường khác nhau; Q-03 |
| KB-TT-05 | Bán nợ: phương thức `debt`, vẫn sinh **một phiếu thu 0đ mặc định** | A BR-26 | đổi: không sinh phiếu thu 0đ; trạng thái thanh toán `unpaid` |
| KB-TT-06 | Bảng ánh xạ phương thức → mã kế toán: tiền mặt→TM, QR→QR, thẻ→POS, chuyển khoản→CK, voucher→VOUCHER, công nợ→CONGNO, đối trừ→DOI_TRU | C §5.3; E §1.9 | giữ, nhưng qua bảng ánh xạ tường minh theo tenant (không slug nhãn) |
| KB-TT-07 | Kế toán **không kiểm** tổng payments = tổng đơn | E §1.5 | Open-Kiot tự kiểm trước khi gửi |

## 4. Giá, ĐVT, khuyến mại, lô

| Mã | Luật | Gốc | Open-Kiot |
|---|---|---|---|
| KB-GIA-01 | Nguồn giá: bảng giá gán cho shop → không có thì bảng `is_default` → không có thì 0 / không bán được; **không bao giờ** dùng `global_product_price` | A BR-30; C R-A06 | giữ |
| KB-GIA-02 | **Hàng chính** (`is_main`): chỉ giá công ty (đúng ĐVT → quy đổi từ ĐVT công ty có tỉ lệ lớn nhất → không có giá); **hàng thường**: chi nhánh đúng ĐVT → chi nhánh quy đổi → công ty đúng ĐVT → công ty quy đổi | A BR-31; 10 ca ở `tests/test-price-rules.php` | giữ; 10 ca thành golden [G-L05](../../tests/golden/legacy/G-L05-gia-dm14.json) |
| KB-DVT-01 | `qty` lưu theo **ĐVT nhỏ nhất**; `unitQty`/`unitRatio`/`unitName` là ĐVT bán; tỉ lệ trong (0,1) bị đảo, ≤ 0 → 1 | A BR-33; E §2.1 (QtyLine) | giữ (`qty = unitQty × unitRatio`, kiểm chặt) |
| KB-KM-01 | Luật khuyến mại (mua X tặng Y, mua bất kỳ tặng món rẻ nhất, combo, coupon, voucher) tính ở plugin ngoài / `POST /policies/evaluate` của Ketoan; POS chỉ áp kết quả | A BR-34; B §3 | **TBD—SOURCE**; MVP chỉ giảm giá tay + quà tặng; khuyến mại tự động là phase sau |
| KB-KM-02 | Quà tặng: dòng 0đ, `isGift`; SL quà quy về ĐVT nhỏ nhất; quà bị cắt theo tồn còn lại | A BR-14 | giữ |
| KB-KM-03 | **Bill Z**: dòng có SKU không gửi thuế (`send_tax=0`) hoặc quà sữa dưới 24 tháng → tách sang phiếu con `<mã>Z`, gửi kế toán với `internalOnly=true` | A BR-12; C R-A08, R-B08 | giữ ý; Q-04 (có giữ phiếu con hay chỉ cờ dòng) |
| KB-LO-01 | Lô thuộc Kế toán; dòng để trống lô thì Kế toán chọn hạn gần nhất | C R-A12 | giữ; Open-Kiot chỉ ghi số lô đã quét |

## 5. Trả hàng và đổi hàng

| Mã | Luật | Gốc | Open-Kiot |
|---|---|---|---|
| KB-TRA-01 | Trả hàng tham chiếu dòng gốc; **giá lấy từ dòng gốc, không lấy từ máy khách**; trả vượt phần còn lại thì chặn; trùng dòng nguồn thì chặn | A BR-37 | giữ |
| KB-TRA-02 | Hệ cũ: hoàn tiền **làm tròn luỹ kế** (1.330.000 trả 1+1+1 → 443.333 / 443.334 / 443.333) | A §5 F-7, G-5 | **đổi 26/12** sang luật A của Kế toán (443.333 / 443.333 / 443.334), ADR-0011 Bổ sung; golden [G-L03](../../tests/golden/legacy/G-L03-hoan-luy-ke.json) `legacy_differs` <!-- [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY --> |
| KB-TRA-03 | Thuế khi trả = thuế đã lưu × tỉ lệ (không tính lại) | A BR-37 | giữ |
| KB-TRA-04 | Hạn trả 3 ngày làm việc (đến 23:59:59); đổi hàng qua `save_order` **không** kiểm lại hạn (lỗ hổng) | A BR-38, §7.11 | giữ hạn, kiểm ở mọi đường |
| KB-TRA-05 | Trả hàng thường bị chặn với nhân viên vị trí "staff" (chỉ kế toán) | A BR-39 | đổi thành quyền `kiot:return-create` |
| KB-TRA-06 | **Đổi hàng** = trả trước, rồi bán mới với dòng thu `doi_tru` bằng tiền hoàn; khách chỉ trả phần chênh. Gửi kế toán: `offsets[{docKey, amount}]` trên `sale` mới, không phải tiền thật | A BR-29; C R-B14; E §1.7 | giữ |
| KB-TRA-07 | `sale_return`: SL / tiền dương, `docDate` = ngày trả, `payments` = tiền trả thật cho khách | E §1.7 | giữ |

## 6. Ca, quỹ, quyền, in

| Mã | Luật | Gốc | Open-Kiot |
|---|---|---|---|
| KB-CA-01 | PHP **không có** mở/đóng ca có đếm tiền; quỹ két là sổ riêng. React có `POST /pos/shifts/open {openingCash}` và `close {countedCash, force?}`, máy chủ tính tiền mong đợi | A BR-43; B §3 Shift | lấy React làm đặc tả; MVP có ca + đếm tiền |
| KB-QUYEN-01 | Lưu đơn chỉ kiểm nonce; ai có quyền `read` cũng vào được POS; xác nhận QR tay không kiểm quyền | A BR-48 | **đổi**: mọi action kiểm quyền máy chủ (`kiot:*`) |
| KB-IN-01 | In hoá đơn 80 mm qua iframe ẩn; đánh dấu đã in; bill Z in trang riêng | A BR-46; B §3 Receipt | giữ (tái dùng model + print của React) |
| KB-PHIM-01 | Phím tắt React: F2 tìm hàng, F4 khách, F7 QR, F8 chia tiền, F9 tiền mặt; máy quét kiểu bàn phím: Enter là tìm chính xác | B §3 | giữ (bản React 18) |

## 7. Danh mục và quyền chủ dữ liệu

| Mã | Luật | Gốc | Open-Kiot |
|---|---|---|---|
| KB-DM-01 | Mỗi shop một cờ chủ dữ liệu `local | ketoan`; khi `ketoan`, nhóm trường hàng / nhóm / ĐVT / mã vạch, giá và thuế bị khoá (403) ở mọi trạng thái kết nối | C R-A04, R-A05 | giữ; dùng `data_authority` của lõi — [ADR-0005](../adr/ADR-0005-tham-quyen-danh-muc.md) |
| KB-DM-02 | Đổi `local → ketoan` chỉ khi bridge báo sẵn sàng (đã kết nối, map xong, mã khớp, kéo đủ, lệch 0); `ketoan → local` cần quyền quản trị mạng | C R-A05b | giữ |
| KB-DM-03 | `item_id` ULID bất biến, do Kế toán cấp; SKU số; biến thể là trường `variant`, không phải hậu tố | C R-A08; E §2.1 | giữ |
| KB-DM-04 | Không tự tạo mặt hàng từ chứng từ; mã lạ → 422 | A (mapper); E §2.1 | giữ |

## 8. Câu hỏi mở cho chủ nghiệp vụ

| Mã | Câu hỏi | Vì sao cần |
|---|---|---|
| Q-01 | Có giữ **dạng docKey cũ** (`btsoft:{blog}:…`) cho đơn mới không, hay Open-Kiot dùng không gian khoá riêng? | Liên tục sổ Kế toán vs tách bạch người ghi; [ADR-0008](../adr/ADR-0008-cong-ke-toan.md) đề xuất khoá riêng |
| Q-02 | Chính sách huỷ / void đơn bán đã xác nhận (ai được huỷ, trong bao lâu, sau khi đã gửi kế toán thì làm gì)? | Không có nguồn (KB-SALE-09) |
| Q-03 | QR: ghi đơn khi khách đã trả (PHP) hay tạo đơn chờ trả (React)? | Hai đường khác nhau (KB-TT-04) |
| Q-04 | Bill Z: giữ chứng từ con riêng hay chỉ đánh dấu dòng `internalOnly` trên một đơn? | Ảnh hưởng mã phiếu, hoá đơn điện tử |
| Q-05 | Luật khuyến mại: lấy từ đâu cho Open-Kiot (Ketoan `/policies/evaluate` hay engine riêng)? | KB-KM-01 TBD—SOURCE |
| Q-06 | Hoá đơn điện tử Viettel: Open-Kiot phát hành hay Kế toán phát hành? | Hiện qua plugin WP ngoài repo |
