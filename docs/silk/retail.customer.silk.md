---
silk: bizcity_silk_thread@1
id: retail.customer
title: Khách hàng tại quầy: tìm, kiểm trùng, lịch sử mua
intent: Thu ngân gõ SĐT hoặc tên là ra đúng khách với số lần mua và khoản đã ghi nợ; một SĐT không thành hai khách; khách mới không cần khai trước khi bán.
keywords: [khách hàng, tìm khách, số điện thoại, lịch sử mua, khách quen, trùng SĐT]
version: 0.3.0
language: vi
repo: hoanganh8389/open-kiot
commit: c0ee75ba91167aec21cb69df4c7270ded4a7cdf1
updated: 2026-12-27
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L2-KH); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 01:47 PM Johnny Chu - Chu Hoàng Anh] L1-KH2 — đọc lại và ghim 260573252: luật và mã máy chủ không đổi; thêm ca kiểm ở màn cho R03, R04 -->

<!-- [2026-12-27 06:47 PM Johnny Chu - Chu Hoàng Anh] L1-KHACH-QUAY — đọc lại và ghim 87aa8d43b: màn bán có hộp thêm và sửa khách; mã máy chủ của các luật không đổi, chỉ gắn thêm ca E2E -->

<!-- [2026-12-27 08:53 PM Johnny Chu - Chu Hoàng Anh] L1-TRA-CUU — đọc lại và ghim efbc0a1d5: thêm R09 tra lịch sử mọi chi nhánh; luật cũ không đổi -->

<!-- [2026-12-28 09:02 AM Johnny Chu - Chu Hoàng Anh] L1-KHACH-HANG — đọc lại và ghim bd691cea3: thêm R10 hạng trong danh sách khách; luật cũ không đổi -->

<!-- [2026-12-28 05:04 PM Johnny Chu - Chu Hoàng Anh] L1-KHACH-HANG — đọc lại và ghim 3959ecbd2: gộp nhánh tích hợp, luật không đổi -->

<!-- [2026-12-28 05:47 PM Johnny Chu - Chu Hoàng Anh] L1-TIEN-SHIP — đọc lại và ghim 79c6fecaf: gộp hai nhánh cùng ghim, luật hai bên đủ -->

# Silk — Khách hàng tại quầy: tìm, kiểm trùng, lịch sử mua

## Ý định

Thu ngân gõ SĐT hoặc tên là ra đúng khách với số lần mua và khoản đã ghi nợ; một SĐT không thành hai khách; khách mới không cần khai trước khi bán.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Khách tra được ở quầy gồm khách đang dùng trong danh mục và người đã mua kèm SĐT mà chưa vào danh mục; nhà cung cấp, khách đã lưu trữ và khách lẻ không ra | `apps/api/src/ban-hang/khach.ts#findCustomers` |
| R02 | Ô tìm trống ra khách mua gần nhất; gõ toàn số thì tìm theo một phần SĐT, SĐT trùng đúng đứng đầu; gõ chữ thì tìm tên không dấu đủ mọi từ, hoặc mã | `apps/api/src/ban-hang/khach.ts#findCustomers` · `apps/api/src/ban-hang/khach.ts#fold` |
| R03 | Số đơn, tiền đã mua và lần mua gần nhất chỉ tính đơn hoàn tất, không tính đơn chờ tiền và đơn đã huỷ; đơn huỷ vẫn hiện trong lịch sử nhưng không còn nợ | `apps/api/src/ban-hang/khach.ts#findCustomers` · `apps/api/src/ban-hang/khach.ts#customerOrders` |
| R04 | Mỗi SĐT là một khách: SĐT đã có thì mở khách cũ và giữ tên cũ; SĐT của nhà cung cấp hoặc khách đã lưu trữ thì báo, không tạo | `apps/api/src/actions/khach.ts#customerCheckAction` · `apps/api/src/ban-hang/khach.ts#blockedPartner` |
| R05 | Khách mới có mã bằng SĐT 10 số bắt đầu bằng 0; bước kiểm không ghi gì, khách được lưu cùng đơn đầu tiên hoặc khi thu ngân bấm thêm | `apps/api/src/actions/khach.ts#customerCheckAction` · `packages/retail-kernel/src/quote.ts#resolveBuyer` |
| R06 | Thu ngân thêm được khách khi chưa có đơn: SĐT đã có thì trả khách cũ và không đổi thông tin, kể cả hai quầy cùng thêm một lúc; khách chỉ có trên đơn cũ thì giữ tên cũ và nhận thông tin mới | `apps/api/src/actions/khach-sua.ts#customerCreateAction` · `apps/api/src/ban-hang/ho-so-khach.ts#addCustomer` |
| R07 | Sửa khách tại quầy chỉ khi cửa hàng bật; không đổi SĐT, ô trống giữ giá trị cũ, đơn đã bán giữ tên lúc bán | `apps/api/src/actions/khach-sua.ts#customerUpdateAction` · `apps/api/src/ban-hang/ho-so-khach.ts#editCustomer` |
| R08 | Danh mục đối tác là chủ: trường nào danh mục đổi sau lần quầy sửa thì lấy theo danh mục, trường khác vẫn theo quầy | `apps/api/src/ban-hang/ho-so-khach.ts#profiles` |
| R09 | Tra lịch sử mọi chi nhánh do máy chủ cộng: số đơn không tính đơn huỷ, tiền chỉ cộng đơn hoàn tất, nơi mua gần nhất đứng trước; lọc một chi nhánh chỉ đổi danh sách đơn, không đổi số tổng | `apps/api/src/actions/khach-tra-cuu.ts#customerLookupAction` |
| R10 | Danh sách khách ghi tên hạng theo tổng điểm đã tích, không theo số dư; khách chưa tích điểm nào ở hạng đầu; cửa hàng chưa khai chương trình điểm thì để trống | `apps/api/src/diem/so-diem.ts#tierNames` · `packages/retail-kernel/src/points.ts#tierOf` |

## Khác biệt đã biết

<!-- [2026-12-27 12:59 PM Johnny Chu - Chu Hoàng Anh] L2-KH -->
- Khoản nợ hiện ở thẻ khách là tổng ghi nợ trên các đơn của Kiot, chưa trừ các lần thu. Số dư công nợ thuộc Kế toán (`retail.sell-on-credit`).
- SĐT: module `pos` và cổng thêm khách của open-pos đều chỉ nhận 10 số. Hộp ghi nợ (`CashDialog.tsx:36`) và màn đơn online của OpenPOS cho gõ 11 số nhưng máy chủ POS vẫn từ chối; Kiot giữ 10 số.
- Module `pos` cho khách đang khoá hoặc nhà cung cấp trùng SĐT đi qua bước kiểm; Kiot báo ngay như cổng thêm khách của open-pos.
- Khách quầy thêm hoặc sửa nằm ở bảng `kiot_khach` của Kiot, chưa chép sang danh mục đối tác của lõi: lõi chưa cho module này gọi action ghi của module khác, và danh mục của lõi chưa nhận MST 12 số (căn cước). POS ghi thẳng sang Kế toán.

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705
- gh:H-Joyy — làm ra R06–R08 trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586

## Lịch sử

- 2026-12-27: 0.2.0, thêm R06–R08 — hồi cứu (retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586; không tính là bằng chứng native (UIU-05b). Ghim lại `d8b6d6807`.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/khach.test.ts` | SĐT: một phần, có dấu ngăn, +84; trùng đúng đứng đầu; khách chỉ có trên đơn cũng ra |
| R01 | negative | `apps/api/test/khach.test.ts` | tên không dấu đủ mọi từ, không kể hoa thường; mã; bỏ nhà cung cấp và khách đã lưu trữ |
| R02 | positive | `apps/api/test/khach.test.ts` | SĐT: một phần, có dấu ngăn, +84; trùng đúng đứng đầu; khách chỉ có trên đơn cũng ra |
| R02 | detects | `apps/api/test/khach.test.ts` | ô trống: khách mua gần nhất trước; số đơn, tiền, nợ chỉ tính đơn hoàn tất; khách lẻ không có |
| R03 | positive | `apps/api/test/khach.test.ts` | ô trống: khách mua gần nhất trước; số đơn, tiền, nợ chỉ tính đơn hoàn tất; khách lẻ không có |
| R03 | negative | `apps/api/test/khach.test.ts` | mới nhất trước, đủ mọi đơn của khách qua các trang; đơn huỷ có trong danh sách nhưng không cộng tiền, không còn nợ |
| R04 | positive | `apps/api/test/khach.test.ts` | SĐT đã có trong danh mục hoặc trên đơn cũ: mở khách cũ, giữ tên cũ; mã trùng SĐT được ưu tiên |
| R04 | negative | `apps/api/test/khach.test.ts` | từ chối: SĐT không đủ 10 số, 11 số, thiếu tên, SĐT của nhà cung cấp hoặc khách đã lưu trữ |
| R05 | positive | `apps/api/test/khach.test.ts` | SĐT mới: trả khách mã = SĐT để chọn vào đơn, chưa ghi gì; đơn đầu tiên xong thì tra ra khách đó |
| R05 | negative | `apps/api/test/khach.test.ts` | từ chối: SĐT không đủ 10 số, 11 số, thiếu tên, SĐT của nhà cung cấp hoặc khách đã lưu trữ |
| R04 | detects | `apps/web/e2e/khach-man.e2e.ts` | khách mới: SĐT vừa thuộc về khách khác thì báo và dùng khách cũ; SĐT của nhà cung cấp thì không dùng được |
| R03 | detects | `apps/web/e2e/khach-man.e2e.ts` | màn Khách hàng: tìm không dấu và theo số, lọc cột, lịch sử mua có tổng chi và nợ, mở phiếu rồi quay lại vẫn đúng khách, bán tiếp |
| R06 | positive | `apps/api/test/khach-sua.test.ts` | khách mới: mã = SĐT, tra ra ngay khi chưa mua gì, bán ghi nợ theo mã không phải nhập lại; danh mục của lõi không đổi |
| R06 | positive | `apps/api/test/khach-sua.test.ts` | SĐT đã có: trả khách cũ, không đổi gì; khách chỉ có trên đơn thì giữ tên cũ và nhận thông tin mới |
| R06 | detects | `apps/api/test/khach-sua.test.ts` | hai quầy thêm cùng SĐT một lúc: một khách, nơi sau nhận khách đã có |
| R04 | negative | `apps/api/test/khach-sua.test.ts` | từ chối: thiếu tên, SĐT sai, MST sai, email sai, ngày sinh không có thật, SĐT của nhà cung cấp hoặc khách đã lưu trữ |
| R07 | positive | `apps/api/test/khach-sua.test.ts` | cửa hàng chưa bật thì không sửa được; bật rồi: ô trống giữ giá trị cũ, SĐT không đổi, đơn sau mang tên mới còn đơn cũ giữ tên cũ |
| R07 | negative | `apps/api/test/khach-sua.test.ts` | sửa được khách chỉ có trên đơn; từ chối khách lẻ, mã lạ, thiếu tên, nhà cung cấp, khách đã lưu trữ, khách của cửa hàng khác |
| R08 | positive | `apps/api/test/khach-sua.test.ts` | quản lý sửa trong danh mục sau đó: trường vừa sửa theo danh mục, trường khác vẫn theo quầy |
| R08 | positive | `apps/api/test/khach-sua.test.ts` | khách quầy khai rồi được đưa vào danh mục: danh mục quyết định tên, thông tin danh mục còn trống lấy của quầy |
| R06 | positive | `apps/web/e2e/khach-quay.e2e.ts` | thêm khách khi chưa có đơn: điền sẵn chữ đang gõ, sai ô nào báo ô đó, mất trả lời bấm lại vẫn một khách; bán ngay cho khách vừa thêm |
| R06 | negative | `apps/web/e2e/khach-quay.e2e.ts` | gõ SĐT đã có khách: hộp chuyển sang khách đó; chưa bật sửa thì chỉ xem và chọn, đổi sang số khác thì về thêm khách mới |
| R07 | positive | `apps/web/e2e/khach-quay.e2e.ts` | cửa hàng bật sửa khách: sửa ngay ở khối khách và ở màn Khách hàng, ô trống giữ giá trị cũ, SĐT không đổi |
| R09 | positive | `apps/api/test/khach-tra-cuu.test.ts` | cộng theo từng chi nhánh, nơi mua gần nhất đứng trước; đơn huỷ không tính vào số đơn, đơn chờ tiền không cộng tiền |
| R09 | positive | `apps/api/test/khach-tra-cuu.test.ts` | lọc một chi nhánh (kể cả chi nhánh chưa đặt mã) chỉ đổi danh sách đơn; chia trang không sót |
| R09 | negative | `apps/api/test/khach-tra-cuu.test.ts` | không tra được khách của cửa hàng khác, mã lạ, hoặc khi không có quyền bán |
| R09 | detects | `apps/web/e2e/tra-cuu.e2e.ts` | tra khách ở mọi chi nhánh: câu báo khi gõ thiếu, chọn trong nhiều khách khớp, thẻ khách, Shop đã mua lọc đơn, mở chi tiết rồi quay lại, Bán tiếp |
| R10 | positive | `apps/api/test/diem.test.ts` | danh sách khách ghi tên hạng theo tổng đã tích; khách chưa tích thì hạng đầu; cửa hàng chưa khai chương trình thì để trống |
| R10 | check | `apps/web/e2e/doi-diem.e2e.ts` | màn Khách hàng: có cột hạng và lọc theo hạng, Excel chỉ gồm dòng đang lọc, mở khách thấy điểm hiện có và hạng |

## Nguồn

- `apps/api/src/ban-hang/khach.ts`
- `apps/api/src/actions/khach.ts`
- `packages/retail-kernel/src/quote.ts`
- `apps/api/src/actions/khach-sua.ts`
- `apps/api/src/actions/khach-tra-cuu.ts`
- `apps/api/src/ban-hang/ho-so-khach.ts`
- `apps/api/src/diem/so-diem.ts`
