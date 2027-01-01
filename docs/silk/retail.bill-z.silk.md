---
silk: bizcity_silk_thread@1
id: retail.bill-z
title: Bill Z: hàng tặng không lên hoá đơn thuế
intent: Hàng tặng 0đ bằng mã không gửi thuế in thành phiếu riêng đi kèm đơn, để hoá đơn thuế chỉ có hàng khách mua và tồn thuế không lệch.
keywords: [bill Z, hàng tặng, quà không gửi thuế, hoá đơn thuế, tồn thuế]
version: 0.5.2
language: vi
repo: hoanganh8389/open-kiot
commit: 6325a35d595a5ffe32fd91662168d2e0a5ce2b44
updated: 2027-01-01
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L2-Z); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 05:06 PM Johnny Chu - Chu Hoàng Anh] L1-BILLZ — đọc lại và ghim e043d189c: loadDocument thêm nhánh phiếu thu nợ (#136), không đụng mã dòng không lên hoá đơn của R08; gắn ca màn hình cho R04, R05. -->

<!-- [2026-12-27 06:20 PM Johnny Chu - Chu Hoàng Anh] L1-BILLZ-DON — đọc lại và ghim 7a5777ce2: luật không đổi; thêm màn gọi moveLineToZ, gắn ca màn hình cho R06. -->

# Silk — Bill Z: hàng tặng không lên hoá đơn thuế

## Ý định

Hàng tặng 0đ bằng mã không gửi thuế in thành phiếu riêng đi kèm đơn, để hoá đơn thuế chỉ có hàng khách mua và tồn thuế không lệch.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Dòng đi bill Z là dòng không gửi thuế, căn cứ duy nhất là cờ của mặt hàng hoặc cờ của dòng quà, không đọc chữ cuối mã | `packages/retail-kernel/src/bill-z.ts#splitBillZ` |
| R02 | Có một dòng không gửi thuế mà thu tiền thì cả đơn không tách bill Z; dòng đó ở bill chính và không lên hoá đơn | `packages/retail-kernel/src/bill-z.ts#splitBillZ` |
| R03 | Chỉ quà 0đ được đưa sang bill Z, và đơn có hàng tặng Z phải có hàng mua có tiền | `packages/retail-kernel/src/bill-z.ts#assertBillZ` |
| R04 | Mã bill Z là mã đơn cộng chữ Z, không lấy số mới | `packages/retail-kernel/src/bill-z.ts#billZCode` |
| R05 | Quà dùng mã còn gửi thuế thì báo thu ngân; cửa hàng bật chặn thì không chốt được đơn | `apps/api/src/ban-hang/bill-z.ts#checkBillZ` · `packages/retail-kernel/src/bill-z.ts#giftTaxOffenders` |
| R06 | Sau khi bán, dòng 0đ của đơn đã hoàn tất chuyển được sang bill Z, một chiều, có vết người chuyển; tiền và tồn không đổi | `apps/api/src/ban-hang/bill-z.ts#moveLineToZ` |
| R07 | Dòng vừa chuyển sang bill Z phát đúng một sự kiện cho bên gửi Kế toán, cùng giao dịch với việc chuyển; gọi lại, bị từ chối hay dòng đã ở bill Z từ lúc bán thì không phát; phiên bản đơn không đổi | `apps/api/src/actions/bill-z.ts#saleMoveToZAction` · `apps/api/src/ban-hang/bill-z.ts#moveLineToZ` |
| R08 | Chứng từ sang Kế toán nêu mã các dòng không lên hoá đơn; dòng không lên hoá đơn mà có thu tiền thì cả tiền gồm thuế vào doanh thu, thuế 0; phiếu trả của dòng đó cũng thuế 0; tổng thanh toán không đổi | `apps/api/src/ke-toan/chung-tu.ts#toSaleDocument` · `apps/api/src/ke-toan/chung-tu.ts#toSaleReturnDocument` · `apps/api/src/ke-toan/nap-chung-tu.ts#loadDocument` |
| R09 | Đơn đã gửi Kế toán rồi mới chuyển dòng sang bill Z thì gửi phiên bản kế tiếp của cùng chứng từ, có mã dòng, tiền không đổi; chưa gửi thì bản đầu tiên đã có mã dòng; sự kiện lặp không sinh bản thừa; trả lời muộn của bản cũ không chốt đè bản mới | `apps/api/src/ke-toan/ban-ke-tiep.ts#contentChanged` · `apps/api/src/ke-toan/ban-ke-tiep.ts#supersede` |
| R10 | Quà 0đ của chương trình gắn với một mặt hàng dưới 24 tháng thì bỏ cờ gửi thuế ngay lúc chốt nên sang bill Z; tiền, tồn, công nợ không đổi. Quà cả đơn, quà tay, quà đổi điểm ở lại bill chính. Mã quà còn gửi thuế thì vẫn báo hoặc chặn như R05 | `apps/api/src/ban-hang/bill-z.ts#splitYoungGifts` · `apps/api/src/hoa-don/duoi-24.ts#ageOf` |
| R11 | Trả hàng của bill Z không lập hoá đơn điều chỉnh, vì dòng đó chưa từng lên hoá đơn; trả cùng hàng chính thì hoá đơn điều chỉnh chỉ có hàng chính | `apps/api/src/hoa-don/dieu-chinh.ts#loadAdjustment` |

## Việc mở

- R08, dòng có thu tiền mà không lên hoá đơn: chủ dự án đồng ý hướng **vẫn tách thuế theo loại hàng** (01/01/2027), **chờ kế toán trưởng ký**. Ký xong thì sửa cùng lúc ở Kế toán. Tới lúc đó mã vẫn theo R08.

## Khác biệt đã biết

<!-- [2026-12-27 01:57 PM Johnny Chu - Chu Hoàng Anh] L2-Z -->
- Module `pos` có chế độ `any` cho dòng thu tiền vào bill Z. Kiot không có: dòng đã thu tiền luôn ở bill chính.
- R09: module `pos` ghi sổ ngay trong lần chuyển, sổ không ghi được thì huỷ cả lần chuyển (`open-ketoan@e387cf7f4:modules/pos/api/actions/order-move-to-z.ts:73-82`). Kiot xếp hàng gửi sau, quầy không chờ Kế toán; kỳ đã khoá thì dòng vẫn chuyển và bản gửi báo lỗi ở màn hàng đợi.
- R09: cửa hàng đã trả quyền ghi sổ cho hệ khác, hoặc bản cũ đang chờ người sửa, thì không tự xếp bản mới. Bấm Gửi lại sẽ dựng lại nội dung.
- R08: module `pos` gửi phiếu trả của dòng không lên hoá đơn với thuế khác 0 (`open-ketoan@e387cf7f4:modules/pos/api/domain/returns.ts:478-482`), nên Kế toán ghi giảm 33311 dù lúc bán không ghi. Kiot gửi thuế 0.
- Chưa có: chương trình khuyến mại tự đánh dấu quà đi bill Z (Xuất VAT của chương trình).
- R10: đơn toàn 0đ thì không tách, vì bill chính sẽ không còn dòng có tiền (R03). POS có đường lùi cho giỏ hàng bản cũ không ghi quà thuộc hàng nào; ở Kiot quà như vậy ở lại bill chính và được nêu tên lúc gửi thuế (`retail.e-invoice` R30).
- Tài liệu cũ của POS đọc đuôi Z của mã hàng; mã nguồn POS đang chạy chỉ đọc cờ. Kiot theo mã nguồn (`react/src/core/zBill.ts:20-31` so với `docs/bill-z-va-hang-tang.md:48-63`).

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586
- gh:H-Joyy — làm ra R07, R08, R09 trong hoanganh8389/open-ketoan@e387cf7f4

## Lịch sử

- 2027-01-01: 0.5.2, thêm Việc mở cho R08. Luật không đổi. <!-- [2027-01-01 05:41 PM Johnny Chu - Chu Hoàng Anh] P9-CHOT-14 — chờ kế toán trưởng -->
- 2026-12-28: 0.5.1, thêm ca cho R01: mã đuôi Z còn gửi thuế thì ở bill chính (POS-RULE-135). Luật không đổi.
- 2026-12-28: 0.5.0, thêm R11 — hồi cứu từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586 (POS-RULE-126); luật đã chạy từ P5-HDDT-DC, lần này thêm ca kiểm; không tính là bằng chứng native (UIU-05b).
- 2026-12-27: 0.4.0, thêm R10 — hồi cứu từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586 (`functions/class-tgs-pos-order-handler.php:49-96,148-213`); dùng chung luật xét tuổi với `retail.e-invoice`; không tính là bằng chứng native (UIU-05b).
- 2026-12-27: 0.3.1, R06 có màn: nút Sang bill Z ở chi tiết đơn (L1-BILLZ-DON). Luật không đổi.
- 2026-12-27: 0.3.0, thêm R08, R09 — hồi cứu từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705 (`sales.no-invoice-lines` R01, R05; hành động chuyển dòng của module `pos`); không tính là bằng chứng native (UIU-05b).
- 2026-12-27: 0.2.0, thêm R07 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@e387cf7f4; không tính là bằng chứng native (UIU-05b). Ghim lại `f5c0aecf2`.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `packages/retail-kernel/test/bill-z.test.ts` | dòng 0đ không gửi thuế sang bill Z; mã nào cũng được, không đọc chữ cuối mã; mã phiếu là mã đơn + Z |
| R01 | positive | `apps/api/test/bill-z.test.ts` | quà mã không gửi thuế sang bill Z: đơn, xem đơn và danh sách cùng một mã; vẫn trừ tồn; tổng tiền không đổi |
| R01 | negative | `apps/api/test/bill-z.test.ts` | mã đuôi Z còn gửi thuế thì ở bill chính, mã không đuôi Z mà không gửi thuế thì sang bill Z; bill Z luôn đi kèm bill chính cùng đơn |
| R02 | positive | `apps/api/test/bill-z.test.ts` | bán có tiền mã không gửi thuế: nhận, không lên hoá đơn, và cả đơn không tách bill Z |
| R02 | negative | `packages/retail-kernel/test/bill-z.test.ts` | có dòng không gửi thuế mà thu tiền thì không tách dòng nào |
| R03 | positive | `packages/retail-kernel/test/bill-z.test.ts` | chỉ nhận quà 0đ vào bill Z, và phải có hàng mua có tiền; đơn không có hàng tặng Z thì không xét |
| R03 | negative | `apps/api/test/bill-z.test.ts` | thu ngân đưa quà mã gửi thuế sang bill Z; không đưa được dòng thu tiền; đơn chỉ có quà Z thì từ chối, không ghi gì |
| R04 | positive | `apps/api/test/bill-z.test.ts` | quà mã không gửi thuế sang bill Z: đơn, xem đơn và danh sách cùng một mã; vẫn trừ tồn; tổng tiền không đổi |
| R05 | positive | `packages/retail-kernel/test/bill-z.test.ts` | chỉ dòng quà dùng mã còn gửi thuế, gộp số lượng theo mã |
| R05 | negative | `apps/api/test/bill-z.test.ts` | tặng mã còn gửi thuế: mặc định báo và vẫn bán; cửa hàng bật chặn thì không chốt được, báo giá vẫn xem được |
| R06 | positive | `apps/api/test/bill-z.test.ts` | dòng quà 0đ chuyển được, gọi lại không đổi gì; tiền và tồn giữ nguyên; danh sách hiện mã bill Z |
| R06 | negative | `apps/api/test/bill-z.test.ts` | từ chối: dòng đã thu tiền, dòng không có, đơn đang chờ tiền, đơn đã huỷ, chi nhánh khác, cửa hàng khác |
| R07 | positive | `apps/api/test/bill-z-su-kien.test.ts` | mỗi dòng chuyển thật phát đúng một sự kiện, gọi lại không phát; phiên bản đơn không đổi |
| R07 | negative | `apps/api/test/bill-z-su-kien.test.ts` | máy khác vừa chuyển xong cùng dòng: chờ, rồi thấy dòng đã chuyển, không lỗi và không phát lại |
| R07 | negative | `apps/api/test/bill-z-su-kien.test.ts` | hai máy cùng chuyển một dòng: một sự kiện; bị từ chối hoặc dòng đã ở bill Z từ lúc bán: không phát |
| R08 | positive | `apps/api/test/ke-toan-doi-chung-pos.test.ts` | thu tiền mà không lên hoá đơn: cả thuế vào doanh thu, thuế 0; mã dòng vào zLines; tổng tiền không đổi |
| R08 | positive | `apps/api/test/ke-toan-khong-hoa-don.test.ts` | bán có tiền mã không gửi thuế rồi trả: doanh thu gồm cả thuế, thuế 0 ở cả hai chứng từ; khai lại mã sau đó không đổi đơn cũ |
| R08 | negative | `apps/api/test/ke-toan-doi-chung-pos.test.ts` | dòng lên hoá đơn: không có zLines, thuế giữ nguyên |
| R09 | positive | `apps/api/test/ke-toan-z-sau-gui.test.ts` | đơn đã vào sổ: bản kế tiếp cùng docKey thêm mã dòng, tiền và dòng không đổi; giao lặp không sinh bản nữa; chuyển tiếp dòng khác thì thêm một bản |
| R09 | negative | `apps/api/test/ke-toan-z-sau-gui.test.ts` | bản cũ đang trên đường gửi thì trả lời của nó không chốt đè bản mới; Kế toán giữ bản mới |
| R09 | negative | `apps/api/test/ke-toan-z-sau-gui.test.ts` | worker mới nhận việc, chưa gửi: thu lại việc, bản đầu tiên đã đúng nên không có bản thừa |
| R04 | positive | `apps/web/e2e/bill-z.e2e.ts` | quà không gửi thuế: màn kết quả báo bill Z, xem trước hai phiếu, P in cả hai trong một lượt, in lại cũng đủ hai |
| R05 | positive | `apps/web/e2e/bill-z.e2e.ts` | tặng mã còn gửi thuế: vẫn ra đơn, không có bill Z, báo đúng mã cho thu ngân |
| R06 | positive | `apps/web/e2e/chi-tiet-don.e2e.ts` | dòng 0đ sang bill Z: hỏi lại trước, chỉ dòng 0đ có nút, mất trả lời thì gửi lại đúng một lần, bill in thành hai phiếu |
| R10 | positive | `apps/api/test/bill-z-duoi-24.test.ts` | hàng dưới 24 tháng tặng chính nó: chỉ dòng quà sang bill Z, dòng bán cùng mã ở bill chính; tiền, tồn, công nợ như đơn không tách |
| R10 | positive | `apps/api/test/bill-z-duoi-24.test.ts` | đơn mới của đổi hàng cũng tách |
| R10 | negative | `apps/api/test/bill-z-duoi-24.test.ts` | xét hàng mua chứ không xét mã quà: quà của hàng thường trong đơn có sữa, và quà là sữa của hàng thường, đều ở bill chính |
| R10 | negative | `apps/api/test/bill-z-duoi-24.test.ts` | quà theo tổng đơn và quà tay ở lại bill chính dù đơn có sữa |
| R10 | negative | `apps/api/test/bill-z-duoi-24.test.ts` | đơn toàn 0đ thì không tách, vẫn chốt được như trước |
| R05 | negative | `apps/api/test/bill-z-duoi-24.test.ts` | mã quà vẫn là mã gửi thuế: vẫn báo thu ngân, cửa hàng bật chặn thì vẫn chặn |
| R08 | positive | `apps/api/test/bill-z-duoi-24.test.ts` | Kế toán phát hành: chứng từ gửi đi nêu dòng quà là dòng không lên hoá đơn, tiền không đổi |
| R11 | positive | `apps/api/test/hoa-don-tra-z.test.ts` | trả riêng quà bill Z: không cần điều chỉnh, bấm gửi bị từ chối và không có tờ nào; trả cùng hàng chính thì chỉ điều chỉnh hàng chính |
| R11 | negative | `apps/api/test/hoa-don-tra-z.test.ts` | trả riêng quà bill Z: không cần điều chỉnh, bấm gửi bị từ chối và không có tờ nào; trả cùng hàng chính thì chỉ điều chỉnh hàng chính |

## Nguồn

- `packages/retail-kernel/src/bill-z.ts`
- `apps/api/src/ban-hang/bill-z.ts`
- `apps/api/src/actions/bill-z.ts`
- `apps/api/src/hoa-don/dieu-chinh.ts`
- `apps/api/src/ke-toan/chung-tu.ts`
- `apps/api/src/ke-toan/ban-ke-tiep.ts`
- `apps/api/src/ke-toan/nap-chung-tu.ts`
