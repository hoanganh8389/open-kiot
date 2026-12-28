---
silk: bizcity_silk_thread@1
id: retail.sale-return
title: Phiếu trả hàng tại quầy
intent: Khách trả hàng ở quầy: hoàn đúng tiền đã trả cho phần hàng trả, tách chưa thuế / thuế, lần trả nốt khớp đúng tiền dòng, hàng về kho, quá hạn phải có người duyệt — cùng số với module pos của open-ketoan và luật hoàn hàng của open-pos.
keywords: [trả hàng, hoàn tiền, hạn đổi trả, quà tặng, return, refund]
version: 0.5.0
language: vi
repo: hoanganh8389/open-kiot
commit: c0ee75ba91167aec21cb69df4c7270ded4a7cdf1
updated: 2026-12-28
origin: native
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
extends: [hoanganh8389/open-ketoan:sales.pos-line-money]
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc POS-TR); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 02:41 PM Johnny Chu - Chu Hoàng Anh] L1-TRA — đọc lại và ghim 4721bd5a6: thêm test màn hoàn hàng cho R01, R03, R04, R05, R09; mã máy chủ không đổi -->

<!-- [2026-12-27 02:55 PM Johnny Chu - Chu Hoàng Anh] L1-DOI — đọc lại và ghim 6c1e8da1c: thêm test đổi hàng ở màn bán cho R07; mã máy chủ không đổi -->

<!-- [2026-12-27 03:59 PM Johnny Chu - Chu Hoàng Anh] L1-CHUYEN-KHO — đọc lại và ghim 701391f99: chỉ ghim lại sau khi gộp main, mã luật không đổi -->

# Silk — Phiếu trả hàng tại quầy

## Ý định

Khách trả hàng ở quầy: hoàn đúng tiền đã trả cho phần hàng trả, tách chưa thuế / thuế, lần trả nốt khớp đúng tiền dòng, hàng về kho, quá hạn phải có người duyệt — cùng số với module pos của open-ketoan và luật hoàn hàng của open-pos.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Tiền hoàn một dòng theo `hoanganh8389/open-ketoan:sales.pos-line-money` R03, không đổi (REUSE 0.1.1) | `packages/retail-kernel/src/returns.ts#refundFor` |
| R02 | Tách chưa thuế / thuế của tiền hoàn theo `hoanganh8389/open-ketoan:sales.pos-line-money` R04, không đổi (REUSE 0.1.1) | `packages/retail-kernel/src/returns.ts#splitRefund` |
| R03 | SL trả mỗi dòng > 0 và không vượt số còn trả được (đã bán − đã trả); thiếu lý do hoặc không chọn dòng ⇒ từ chối | `packages/retail-kernel/src/returns.ts#computeReturn` |
| R04 | Hạn trả tính theo ngày lịch từ ngày bán (cài đặt, mặc định 3; chi nhánh khai riêng được); quá hạn thì ai cũng phải có yêu cầu do người khác duyệt (`hoanganh8389/open-kiot:retail.return-approval` R01), phiếu ghi người duyệt và ghi chú | `packages/retail-kernel/src/returns.ts#daysSince` · `packages/retail-kernel/src/returns.ts#returnDeadline` · `apps/api/src/ban-hang/lap-phieu-tra.ts#createReturn` |
| R05 | Quà tay: còn giữ hàng mua thì giữ hết quà; trả hết hàng mua thì phải trả hết quà còn giữ | `packages/retail-kernel/src/returns.ts#requiredGiftReturns` |
| R06 | Một phiếu trả ghi trong một giao dịch có khoá đơn gốc: hai phiếu trả cùng đơn ghi lần lượt; hàng về kho quầy nhận trả; đơn gốc thành trả một phần / đã trả; đơn huỷ không trả được | `apps/api/src/actions/tra-hang.ts#returnCreateAction` |
| R07 | Đổi hàng là phiếu trả (không chi tiền) và đơn mới đối trừ phiếu trả trong một giao dịch, một bên lỗi thì không ghi gì; đối trừ đúng bằng tiền hàng trả, đối trừ + đã thu + còn nợ = tổng đơn mới; đơn mới không rẻ hơn hàng trả; khách của đơn mới là khách đơn gốc; không trả riêng bằng QR | `packages/retail-kernel/src/exchange.ts#settleExchange` · `apps/api/src/actions/doi-hang.ts#exchangeCreateAction` · `db/migrations/0211_kiot_doi_hang.sql` |
| R08 | Tiền trả khách của phiếu trả có mã khoản hoàn duy nhất theo doanh nghiệp; phiếu trả của đổi hàng ghi hình thức DOI_TRU, không có mã và không vào két | `db/migrations/0211_kiot_doi_hang.sql` · `packages/retail-kernel/src/shift.ts#shiftNumbers` |
| R09 | Quà theo chương trình: suất còn được giữ là phần nguyên của quà đã tặng nhân hàng mua khách còn giữ chia hàng mua đã bán; giữ quá suất thì phải trả phần vượt, dòng quà đầu trước | `packages/retail-kernel/src/returns.ts#requiredGiftReturns` |
| R10 | Hàng mua của chương trình là danh sách chụp lúc bán, trống nghĩa là cả đơn; sửa chương trình sau đó không đổi quà phải trả của đơn cũ | `apps/api/src/khuyen-mai/nap.ts#loadPrograms` · `apps/api/src/ban-hang/tra-hang-nap.ts#loadLines` |
| R11 | Phiếu trả chỉ hiện với người thuộc chi nhánh của quầy lập phiếu, và quầy đã gán người thì phải có tên; mở thẳng phiếu ngoài phạm vi trả 404 như không có | `apps/api/src/actions/phieu-tra-doc.ts#returnListAction` · `apps/api/src/actions/phieu-tra-doc.ts#returnGetAction` |
| R12 | Tiền trả khách ghi cùng giao dịch với phiếu trả, mỗi phiếu đúng một khoản bằng tiền hoàn; không lập phiếu chi sau nên không trả hai lần được; phiếu của lần đổi hàng chỉ đối trừ, không chi tiền | `apps/api/src/ban-hang/lap-phieu-tra.ts#createReturn` · `apps/api/src/actions/phieu-tra-doc.ts#returnGetAction` |
| R13 | Khách đã tiêu bớt điểm của đơn trả thì trừ hết phần còn lại và phiếu nói còn thiếu bao nhiêu điểm; không chặn trả hàng | `apps/api/src/diem/so-diem.ts#reverseForReturn` · `apps/api/src/actions/phieu-tra-doc.ts#returnListAction` |
| R14 | Chứng từ trả gửi Kế toán nêu kho hàng trả lại ở dòng hàng lỗi, hết hạn; dòng nguyên vẹn không nêu kho, Kế toán dùng kho mặc định của chi nhánh | `apps/api/src/ke-toan/chung-tu.ts#toSaleReturnDocument` · `apps/api/src/ke-toan/nap-chung-tu.ts#loadDocument` |

## Lịch sử

<!-- [2026-12-28 Johnny Chu - Chu Hoàng Anh] L3-TRA-QL -->
- 2026-12-28: 0.5.0, thêm R12–R14 và sửa R04 theo luật duyệt bằng yêu cầu — hồi cứu (retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586 và hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b). Ghim lại `b9c9f1917`.
- 2026-12-27: 0.4.0, thêm R11 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b). Ghim lại `355acc76b`.
- 2026-12-27: 0.3.0, thêm R09–R10 — hồi cứu (retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586; không tính là bằng chứng native (UIU-05b). Ghim lại `bc5d6c568`.
- 2026-12-27: đọc lại ở 0.2.0 sau khi nguồn đổi (`shift.ts` bỏ đơn chờ tiền khỏi doanh thu, tiền hoàn trong ca không đổi); luật không đổi. Ghim lại `3eaf2afb7`.
<!-- [2026-12-27 11:46 AM Johnny Chu - Chu Hoàng Anh] L2-DH — bỏ trùng luật tiền hoàn với sợi nguồn của open-ketoan -->
- 2026-12-27: R01, R02 thôi chép lại câu luật, trỏ về sợi nguồn; mã và số tiền không đổi.
- 2026-12-27: 0.2.0, thêm R07–R08 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@d49c93631e28b02179dcfc5dbef044dd0b0569a1; không tính là bằng chứng native (UIU-05b). Ghim lại `8b5227e84`.

## Khác biệt đã biết

<!-- [2026-12-27 02:22 PM Johnny Chu - Chu Hoàng Anh] L2-TQ -->
- POS chia tỉ lệ theo số lượng ĐVT bán. Kiot đếm hàng mua theo ĐVT gốc nên bán lẫn hộp và gói lẻ vẫn đúng tỉ lệ; bán một loại ĐVT thì hai bên cùng số.
- OpenPOS lập phiếu chi BT… riêng sau phiếu hoàn và tính lại phần còn nợ trước khi chi; Kiot không có trạng thái còn nợ tiền hoàn (R12).
- Mã kho hàng trả lại khai ở Kiot phải trùng mã kho ở Kế toán; Kiot chưa kiểm được mã đó có ở Kế toán hay không.

## Ghi công

- gh:H-Joyy — làm ra R07–R08 trong hoanganh8389/open-ketoan@d49c93631e28b02179dcfc5dbef044dd0b0569a1
- gh:H-Joyy — làm ra R09–R10 trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586
- gh:H-Joyy — làm ra R11 trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `packages/retail-kernel/test/returns.test.ts` | dòng 100đ bán 3 (KCT): 33 · 33 · 34; KCT thì chưa thuế = tiền hoàn |
| R02 | positive | `packages/retail-kernel/test/returns.test.ts` | trả 1 + 1 + 1 của dòng 108.000 (8%): tiền hoàn 36.000 mỗi lần, lần nốt nhận chưa thuế còn lại, cộng lại đúng dòng |
| R03 | negative | `packages/retail-kernel/test/returns.test.ts` | trả vượt số còn trả được, dòng không có, SL 0 ⇒ RETURN_QTY |
| R07 | positive | `apps/api/test/doi-hang.test.ts` | trả 1 hộp 324.000, lấy 2 gói 430.000, thu thêm 106.000: đúng số của Kế toán, két chỉ thêm 106.000 |
| R07 | negative | `apps/api/test/doi-hang.test.ts` | một bên lỗi thì không ghi gì: đơn mới rẻ hơn, thu lệch phần chênh, chỉ trả QR, trả quá số còn lại, thiếu tồn |
| R08 | positive | `apps/api/test/doi-hang.test.ts` | phiếu trả thường có mã khoản hoàn; phiếu của đổi hàng thì không; một phiếu trả chỉ đối trừ một đơn |
| R08 | negative | `packages/retail-kernel/test/exchange.test.ts` | ca: phiếu trả của đổi hàng không phải tiền chi ra khỏi két |
| R09 | positive | `packages/retail-kernel/test/tra-qua.test.ts` | mua 2 tặng 1, đã mua 4: giữ 3 còn 1 suất, giữ 2 còn 1 suất, trả hết thì trả hết quà; hàng ngoài chương trình không đòi quà |
| R09 | negative | `apps/api/test/tra-qua.test.ts` | mua 4 tặng 2: màn trả thấy quà của chương trình nào; trả 1 phải kèm 1 quà, trả tiếp 2 kèm quà còn lại; tiền hoàn chỉ của hàng mua, quà về kho |
| R10 | positive | `apps/api/test/tra-qua.test.ts` | quà theo tổng đơn: chương trình có phạm vi mã thì chỉ xét các mã đó, không có thì xét cả đơn |
| R10 | detects | `apps/api/test/tra-qua.test.ts` | chương trình sửa sau khi bán không đổi luật trả của đơn cũ |
| R03 | positive | `apps/web/test/returns.test.ts` | kẹp trong 0..còn trả được; chữ lạ, số âm là 0; hàng bán số nguyên thì bỏ phần lẻ |
| R04 | negative | `apps/web/e2e/hoan-hang.e2e.ts` | quá hạn: quản lý cũng phải gửi yêu cầu, chưa duyệt thì không có phiếu; đơn huỷ không hoàn được; mã lạ thì báo |
| R04 | positive | `apps/api/test/tra-hang.test.ts` | quá hạn: chưa có yêu cầu được duyệt thì ai cũng 400 RETURN_EXPIRED; người khác duyệt rồi mới 201, phiếu ghi người duyệt và ghi chú |
| R12 | positive | `apps/api/test/tra-quan-ly.test.ts` | tiền trả khách ghi cùng phiếu, đúng một khoản: trả lần hai chỉ thêm phần của lần đó, hết hàng thì không trả tiền thêm được; đổi hàng là đối trừ, không chi tiền |
| R12 | negative | `apps/web/e2e/hoan-hang.e2e.ts` | phiếu hoàn đã ghi mà trả lời bị mất: bấm lại cùng khoá, vẫn một phiếu |
| R13 | positive | `apps/api/test/tra-quan-ly.test.ts` | khách đã tiêu bớt điểm của đơn trả: phiếu nói còn thiếu bao nhiêu điểm; còn đủ thì để trống |
| R14 | positive | `apps/api/test/tra-quan-ly.test.ts` | chứng từ trả gửi Kế toán: dòng hàng lỗi nêu kho hàng trả lại, dòng nguyên vẹn không nêu kho |
| R14 | negative | `apps/api/test/ke-toan-chung-tu.test.ts` | dòng trả hàng lỗi mang kho hàng trả lại, dòng nguyên vẹn không nêu kho; khuôn nhận chứng từ của Kế toán chấp nhận |
| R05 | positive | `apps/web/test/returns.test.ts` | còn giữ hàng mua thì quà ở lại; trả hết hàng mua thì quà tự vào phiếu với tiền hoàn 0 |
| R09 | positive | `apps/web/e2e/hoan-hang.e2e.ts` | quà của chương trình: trả một phần hàng mua thì số quà phải trả theo tự điền theo tỉ lệ, máy chủ nhận đúng số đó |
| R01 | detects | `apps/web/test/returns.test.ts` | dòng 100.000 bán 3, trả từng cái: 33.333 · 33.333 · 33.334, cộng lại đúng tiền dòng và khớp máy chủ từng lần |
| R07 | positive | `apps/web/e2e/doi-hang.e2e.ts` | đổi sang món đắt hơn: thiếu lý do thì báo, khách chỉ trả phần chênh, chặn QR, một lần ghi cả phiếu hoàn và đơn mới |
| R07 | negative | `apps/web/e2e/doi-hang.e2e.ts` | hàng mới chưa đủ bù thì không thanh toán được; đủ đúng giá thì xong không thu tiền; Bỏ phần hoàn thì thành đơn bán thường |
| R07 | detects | `apps/web/e2e/doi-hang.e2e.ts` | khách quen đổi hàng: đơn mới giữ khách của đơn gốc, ghi nợ phần chênh; mất trả lời rồi gửi lại vẫn một phiếu hoàn, một đơn |
| R11 | negative | `apps/api/test/doc-cho-man.test.ts` | chi nhánh khác, người không đứng quầy, cửa hàng khác: không thấy ở danh sách, mở thẳng thì 404 |
| R11 | positive | `apps/api/test/doc-cho-man.test.ts` | chi tiết: từng dòng đúng tiền của phiếu lúc lập, đơn gốc, ghi chú; phiếu của lần đổi hàng chỉ ra đơn mới |

## Nguồn

- `packages/retail-kernel/src/returns.ts`
- `apps/api/src/actions/tra-hang.ts`
- `packages/retail-kernel/src/exchange.ts`
- `apps/api/src/actions/doi-hang.ts`
- `db/migrations/0211_kiot_doi_hang.sql`
- `packages/retail-kernel/src/shift.ts`
- `apps/api/src/khuyen-mai/nap.ts`
- `apps/api/src/ban-hang/tra-hang-nap.ts`
- `apps/api/src/actions/phieu-tra-doc.ts`
- `apps/api/src/ban-hang/lap-phieu-tra.ts`
- `apps/api/src/diem/so-diem.ts`
- `apps/api/src/ke-toan/chung-tu.ts`
- `apps/api/src/ke-toan/nap-chung-tu.ts`
