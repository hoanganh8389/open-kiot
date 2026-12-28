---
silk: bizcity_silk_thread@1
id: retail.awaiting-transfer
title: Đơn chờ tiền chuyển khoản và huỷ đơn chờ
intent: Bán bằng QR khi tiền chưa về: đơn giữ hàng nhưng chưa ghi thu phần QR; tiền về thì hoàn tất, khách không trả thì huỷ và hàng về kho. Đơn đã thu xong không huỷ, phải lập phiếu trả.
keywords: [QR, chuyển khoản, chờ tiền, awaiting payment, huỷ đơn, cancel order, báo có]
version: 0.4.0
language: vi
repo: hoanganh8389/open-kiot
commit: 3b620646c9ebf199bdc92ee322fd0f672d6ff325
updated: 2026-12-28
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.sell-on-credit, retail.shift-cash, retail.sale-return]
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L2-HUY); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 12:38 PM Johnny Chu - Chu Hoàng Anh] L1-QR — đọc lại và ghim 0500c9a41: R06 chỉ thêm quyền chuyển kho, R07 chỉ thêm tên người lập đơn -->

<!-- [2026-12-27 12:49 PM Johnny Chu - Chu Hoàng Anh] L1-QR — đọc lại và ghim a3a86967b: R06 không đổi, authz chỉ thêm quyền khác -->

<!-- [2026-12-27 04:42 PM Johnny Chu - Chu Hoàng Anh] L1-BAN2 — đọc lại và ghim 2cc4e5616: chỉ dời dòng, không đổi luật -->

<!-- [2026-12-27 05:05 PM Johnny Chu - Chu Hoàng Anh] L1-BILLZ — đọc lại và ghim fd2f5c076: loadDocument thêm nhánh phiếu thu nợ (#136), đường phiếu bán và phiếu thu QR của R08 không đổi. -->

<!-- [2026-12-28 01:51 AM Johnny Chu - Chu Hoàng Anh] L1-KHOA-QR — đọc lại và ghim 8c4a906c0: thêm R10; luật cũ không đổi, ca QR của màn bán chỉ đổi cách chọn hình thức -->

<!-- [2026-12-28 01:55 AM Johnny Chu - Chu Hoàng Anh] L1-KHOA-QR — đọc lại và ghim 98d08dd14: R10 thêm đơn đổi hàng giữ Chuyển khoản -->

<!-- [2026-12-28 01:59 AM Johnny Chu - Chu Hoàng Anh] L1-LECH-GIO — đọc lại và ghim 0bc06245e: thêm R11 -->

# Silk — Đơn chờ tiền chuyển khoản và huỷ đơn chờ

## Ý định

Bán bằng QR khi tiền chưa về: đơn giữ hàng nhưng chưa ghi thu phần QR; tiền về thì hoàn tất, khách không trả thì huỷ và hàng về kho. Đơn đã thu xong không huỷ, phải lập phiếu trả.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Đơn có phần QR chưa thấy tiền là đơn chờ: hàng đã trừ kho, phần QR không phải tiền đã thu và không có dòng thu; đã thu + nợ + QR chờ = tổng đơn | `packages/retail-kernel/src/awaiting.ts#splitWaiting` · `db/migrations/0212_kiot_don_cho_tien.sql` |
| R02 | Tiền về phải đúng số phần QR; dòng thu dùng mã khoản thu đã cấp lúc bán; báo lần hai không ghi thêm và giữ nguồn báo đầu tiên | `packages/retail-kernel/src/awaiting.ts#refuseReceived` · `apps/api/src/actions/cho-tien.ts#qrConfirmAction` |
| R03 | Thu ngân xác nhận tay và gia hạn mã chỉ trong ngày bán; ngân hàng báo có thì ngày nào cũng nhận vì khách đã trả | `packages/retail-kernel/src/awaiting.ts#refuseReceived` · `packages/retail-kernel/src/awaiting.ts#refuseRenew` |
| R04 | Chỉ huỷ được đơn đang chờ; đơn đã thu xong, kể cả đã trả một phần, phải lập phiếu trả (409 CANCEL_COMPLETED); đơn đã huỷ không nhận tiền nữa | `packages/retail-kernel/src/awaiting.ts#refuseCancel` |
| R05 | Huỷ đơn chờ đưa đúng số hàng về đúng kho đã xuất, một lần; phần đã thu bằng hình thức khác phải trả lại khách; huỷ và nhận tiền cùng lúc thì chỉ một việc được làm | `apps/api/src/ban-hang/ghi.ts#putBackSale` · `apps/api/src/actions/cho-tien.ts#saleCancelAction` |
| R06 | Huỷ đơn cần quyền quản lý; ngân hàng báo có chỉ nhận từ khoá máy của cổng thanh toán | `apps/api/src/actions/cho-tien.ts#qrReceivedAction` · `apps/api/src/authz.ts#KIOT_PERMISSIONS` |
| R07 | Đổi hàng không để đơn chờ: huỷ đơn sẽ bỏ mất tiền hàng trả đã đối trừ | `apps/api/src/ban-hang/lap-don.ts#confirmSale` |
| R08 | Chứng từ bán gửi Kế toán chỉ khai tiền đã thu lúc bán, phần QR là công nợ mở, nội dung không đổi khi tiền về; tiền về thành đúng một phiếu thu mã cố định theo đơn, đối trừ đúng phiếu bán, gửi sau phiếu bán | `apps/api/src/ke-toan/nap-chung-tu.ts#loadDocument` · `apps/api/src/ke-toan/su-kien.ts#registerAccountingEvents` · `apps/api/src/ke-toan/thu-tien.ts#toCustomerPaymentDocument` |
| R09 | Huỷ đơn chờ: chưa phiên bản nào gửi Kế toán thì rút khỏi hàng đợi; đã gửi bất kỳ phiên bản nào thì báo huỷ và không gửi lại đơn; chỉ là đã huỷ khi Kế toán xác nhận, đề xuất huỷ còn chờ duyệt thì vẫn là chờ; từ lúc báo huỷ tới khi có trả lời là chưa rõ, không còn được báo đã ghi sổ | `apps/api/src/ke-toan/hang-doi.ts#claim` · `apps/api/src/ke-toan/huy.ts#withdraw` · `apps/api/src/ke-toan/huy.ts#settleCancel` |
| R10 | Cửa hàng nhận được QR thì màn bán ẩn Chuyển khoản, phần chênh dồn vào QR, rồi thẻ, rồi tiền mặt; chưa nhận được thì khoá QR kèm lý do, không lập đơn chờ; hỏi không được thì không khoá; đơn đổi hàng không có QR nên giữ Chuyển khoản | `apps/web/src/model/sale/split.ts#payMethods` · `apps/web/src/model/sale/split.ts#balanceOf` · `apps/web/src/controller/sale/useShift.ts#useShift` |
| R11 | Hạn mã đếm theo giờ máy chủ, đo bằng header Date của mỗi trả lời (mốc giữa lúc gửi và lúc nhận); máy bán lệch quá 1 phút thì cảnh báo ở màn bán và hộp chờ chuyển khoản | `apps/web/src/model/clock.ts#measureSkew` · `apps/web/src/controller/orders/useQr.ts#useQr` |

## Khác với module `pos`

<!-- [2026-12-27 12:10 PM Johnny Chu - Chu Hoàng Anh] L2-HUY -->
- R06: ở module `pos`, ai có quyền bán cũng gửi được `source: bank`, nên né được hạn trong ngày bán. Kiot tách thành action riêng cho khoá máy.
- R07: máy chủ `pos` cho đổi hàng chia tiền có phần QR rồi huỷ đơn mới, phiếu trả đối trừ thì vẫn còn: khách mất tiền hàng trả. Kiot chặn từ lúc lập.
- Màn bán chưa gửi `qr_wait` thì QR vẫn là hình thức thu ngay như trước (phương án C, CAU-HOI-P0 câu 6).

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705
- gh:H-Joyy — làm ra R08–R09 trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705

## Lịch sử

- 2026-12-28: 0.4.0, thêm R11 — đếm hạn mã theo giờ máy chủ (L1-LECH-GIO).
- 2026-12-28: 0.3.0, thêm R10 — hình thức thanh toán ở màn bán theo cấu hình QR của cửa hàng (L1-KHOA-QR).
- 2026-12-27: 0.2.2, R09 nói rõ trường hợp bản cũ đã gửi, bản thay thế chưa gửi: vẫn phải báo huỷ (P4-3, lỗi thấy khi viết gửi lại).
- 2026-12-27: 0.2.1, R09 nói rõ khoảng từ lúc báo huỷ tới khi có trả lời (bản 0.2.0 vẫn báo `posted` khi mất trả lời). Lỗi do Kiot tự tìm ra bằng test ngẫu nhiên.
- 2026-12-27: 0.2.0, thêm R08–R09 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b). Ghim lại `ca0ba802b` sau khi gộp main; phần đổi từ #91–#93 không đụng nguồn của R01–R07.
- 2026-12-27: đọc lại ở 0.1.0 sau khi nguồn đổi (mã bán thêm tên người lập, `authz.ts` thêm quyền của lane khác); luật không đổi. Ghim lại `3eaf2afb7`.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/cho-tien.test.ts` | bán chờ QR: đơn chờ, hàng đã trừ kho, phần QR chưa ghi thu, ca chưa tính, bản chứng từ đánh dấu khoản chờ |
| R01 | negative | `apps/api/test/cho-tien.test.ts` | CSDL: đơn chờ phải có phần QR chờ; tổng phải khớp; huỷ hai lần không thêm chuyển động kho |
| R02 | negative | `packages/retail-kernel/test/awaiting.test.ts` | nhận tiền: sai số tiền, đơn đã huỷ, bấm tay sau ngày bán đều từ chối; ngân hàng báo có sau ngày bán vẫn nhận |
| R02 | positive | `apps/api/test/cho-tien.test.ts` | bán chờ QR: đơn chờ, hàng đã trừ kho, phần QR chưa ghi thu, ca chưa tính, bản chứng từ đánh dấu khoản chờ |
| R03 | positive | `apps/api/test/cho-tien.test.ts` | sau ngày bán: không gia hạn, không bấm tay; ngân hàng báo có vẫn nhận; huỷ vẫn được |
| R04 | negative | `apps/api/test/cho-tien.test.ts` | đơn đã thu xong, đơn đã có phiếu trả: 409 CANCEL_COMPLETED, tồn và tiền giữ nguyên; đơn chờ thì chưa trả hàng được |
| R05 | positive | `apps/api/test/cho-tien.test.ts` | huỷ đơn chờ: hàng về kho, ca và sổ quỹ không còn phần tiền mặt, trả lại khách 30.000; gọi lại không đổi gì |
| R05 | detects | `apps/api/test/cho-tien.test.ts` | huỷ và nhận tiền đến cùng lúc: mỗi đơn chỉ một việc được làm, tồn và tiền khớp trạng thái |
| R06 | negative | `apps/api/test/cho-tien.test.ts` | G25: thu ngân không huỷ được đơn; chỉ khoá cổng thanh toán báo có được; chi nhánh khác, cửa hàng khác không đụng được |
| R07 | negative | `apps/api/test/cho-tien.test.ts` | đổi hàng không để đơn chờ (huỷ sẽ mất tiền đối trừ): 400, cả phiếu trả cũng không ghi; không có phần QR thì không chờ được |
| R08 | positive | `apps/api/test/ke-toan-giao-qr.test.ts` | tiền về TRƯỚC khi gửi: phiếu bán không đổi nội dung, thêm một phiếu thu gửi sau phiếu bán |
| R08 | negative | `apps/api/test/ke-toan-giao-qr.test.ts` | gửi rồi tiền mới về: phiếu bán không gửi lại, phiếu thu mang ngày tiền về (giờ VN) và mã giao dịch ngân hàng |
| R09 | positive | `apps/api/test/ke-toan-giao-qr.test.ts` | gửi rồi mới huỷ: báo Kế toán huỷ đúng chứng từ; mất trả lời thì báo lại, không gửi lại đơn |
| R09 | negative | `apps/api/test/ke-toan-giao-qr.test.ts` | Kế toán chờ duyệt: huỷ là đề xuất, giữ pending tới khi người ở Kế toán duyệt huỷ |
| R01 | positive | `apps/web/e2e/qr.e2e.ts` | chia tiền có phần QR: đóng hộp thì đơn vẫn chờ, mở lại ở màn Đơn hàng; tiền được xác nhận ở máy khác thì hộp tự chốt |
| R02 | positive | `apps/web/e2e/qr.e2e.ts` | QR: lập đơn chờ, hết hạn, gia hạn, xác nhận đã nhận tiền kèm ghi chú; bấm đôi vẫn một khoản thu |
| R05 | positive | `apps/web/e2e/qr.e2e.ts` | huỷ đơn chờ: thu ngân không huỷ được, quản lý huỷ sau khi hỏi lại, hàng về kho, nhắc trả lại phần đã thu |
| R06 | negative | `apps/web/e2e/qr.e2e.ts` | huỷ đơn chờ: thu ngân không huỷ được, quản lý huỷ sau khi hỏi lại, hàng về kho, nhắc trả lại phần đã thu |
| R09 | negative | `apps/api/test/ke-toan-api.test.ts` | đơn đã huỷ: gửi lại chỉ báo huỷ lại, không gửi đơn; bản cũ từng gửi, bản mới chưa gửi vẫn phải báo huỷ |
| R09 | detects | `apps/api/test/ke-toan-huy-mat-tra-loi.test.ts` | mất trả lời: ghi là chưa rõ, vẫn giữ việc huỷ; mạng thông thì tự về đã huỷ, không cần người |
| R10 | positive | `apps/web/e2e/khoa-qr.e2e.ts` | cửa hàng đã khai QR: không có dòng Chuyển khoản, F8 lập đơn chờ QR ngay; cấu hình bị trả lại giữa ca thì khoá, nêu lý do, không lập đơn |
| R10 | negative | `apps/web/e2e/khoa-qr.e2e.ts` | cửa hàng chưa khai QR: dòng QR bị khoá kèm lý do, F8 là Chuyển khoản, hộp chia tiền không có QR và dồn phần chênh vào thẻ |
| R10 | positive | `apps/web/test/sale-money.test.ts` | dòng cân bằng nhận phần chênh: QR rồi thẻ rồi tiền mặt; đổi hàng không có dòng QR, giữ Chuyển khoản |
| R10 | negative | `apps/web/e2e/doi-hang.e2e.ts` | cửa hàng có QR: đơn đổi hàng vẫn thu phần chênh bằng Chuyển khoản, F8 mở đúng dòng đó; đơn thường thì không có Chuyển khoản |
| R11 | positive | `apps/web/e2e/lech-gio.e2e.ts` | máy bán nhanh 1 giờ: cảnh báo ở màn bán và hộp QR, mã còn hạn theo giờ máy chủ; hết hạn thật thì vẫn báo hết hạn |
| R11 | negative | `apps/web/test/clock.test.ts` | không đọc được giờ, chờ quá 10 giây hoặc đồng hồ lùi giữa chừng thì không lấy làm mốc |

## Nguồn

- `packages/retail-kernel/src/awaiting.ts`
- `db/migrations/0212_kiot_don_cho_tien.sql`
- `apps/api/src/actions/cho-tien.ts`
- `apps/api/src/ban-hang/ghi.ts`
- `apps/api/src/authz.ts`
- `apps/api/src/ban-hang/lap-don.ts`
- `apps/api/src/ke-toan/nap-chung-tu.ts`
- `apps/api/src/ke-toan/su-kien.ts`
- `apps/api/src/ke-toan/thu-tien.ts`
- `apps/api/src/ke-toan/huy.ts`
- `apps/api/src/ke-toan/hang-doi.ts`
