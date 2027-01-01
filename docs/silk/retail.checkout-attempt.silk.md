---
silk: bizcity_silk_thread@1
id: retail.checkout-attempt
title: Một ý định trả tiền ở màn bán
intent: Mỗi lần thu ngân xác nhận trả tiền là một ý định có một khoá và một nội dung; màn bán giữ nguyên cả hai qua mất mạng, hết giờ, tải lại trang cho tới khi máy chủ trả lời dứt khoát, để không bán trùng và không mất đơn.
keywords: [ý định trả tiền, chống bấm đôi, gửi lại cùng khoá, chưa rõ đơn đã tạo hay chưa, khoá giỏ, checkout attempt, idempotency key, POS]
version: 0.5.0
language: vi
repo: hoanganh8389/open-kiot
commit: 2eff7203b776b1fa38f40a54f7a269728b8f01b7
updated: 2026-12-27
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.store-cutover]
---

<!-- sinh bằng silk.mjs new (việc P3-2); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->
<!-- [2026-12-27 12:02 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — ghim lại e81d68024: tệp nguồn đổi nhưng không chạm quy tắc nào (silk reconcile) -->
<!-- [2026-12-27 12:26 PM Johnny Chu - Chu Hoàng Anh] L1-KHACH — đọc lại và ghim e3ecaae18: R01, R02 giữ nguyên, nội dung chốt thêm khách, ghi nợ, giảm tay; vẫn một khoá và một nội dung -->
<!-- [2026-12-27 12:38 PM Johnny Chu - Chu Hoàng Anh] L1-QR — đọc lại và ghim 0500c9a41: R01, R02 giữ nguyên, nội dung chốt thêm cờ chờ tiền QR; nhận tiền về chỉ thay số trên biên nhận đang hiện -->
<!-- [2026-12-27 01:20 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — ghim lại 984d2a9e7: tệp nguồn đổi nhưng không chạm quy tắc nào (silk reconcile) -->

<!-- [2026-12-27 04:42 PM Johnny Chu - Chu Hoàng Anh] L1-BAN2 — đọc lại và ghim 2cc4e5616: nội dung chốt lúc bấm có thêm ghi chú và nguồn, vẫn một khoá một nội dung (R01); thứ tự ghi kho bền rồi mới gửi giữ nguyên (R02) -->

<!-- [2026-12-27 05:29 PM Johnny Chu - Chu Hoàng Anh] L1-KIEM-GIO — đọc lại và ghim 999767c53: thêm R06 kiểm giỏ trước khi thu tiền; R01–R05 không đổi. -->

<!-- [2026-12-27 06:01 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-TRA-LOI — đọc lại và ghim 683a1b1e5: thêm R07 cho mọi hộp ghi tiền, ghi kho ngoài màn bán; R01–R06 không đổi. -->

<!-- [2026-12-27 06:29 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-TRA-LOI — đọc lại và ghim 570ad68d4: gộp main (#149, #151, #152, #153); phần gửi lại của giỏ và của các hộp ghi không đổi. -->

<!-- [2026-12-28 03:23 AM Johnny Chu - Chu Hoàng Anh] L1-HET-GIO — đọc lại và ghim 9a51a453b: R01–R07 giữ nguyên; hết giờ chờ được đọc là mất kết nối, thêm một ca cho R03. -->

<!-- [2026-12-28 07:43 PM Johnny Chu - Chu Hoàng Anh] L1-HOI-HINH-THUC — đọc lại và ghim 57b50d4fa: thêm R08 hỏi lại hình thức thu; luật cũ không đổi -->

<!-- [2026-12-28 10:36 PM Johnny Chu - Chu Hoàng Anh] L1-DON-DA-GHI — đọc lại và ghim c85ef1d57: R03 thêm trường hợp máy chủ báo khoá đã có đơn -->

# Silk — Một ý định trả tiền ở màn bán

## Ý định

Mỗi lần thu ngân xác nhận trả tiền là một ý định có một khoá và một nội dung; màn bán giữ nguyên cả hai qua mất mạng, hết giờ, tải lại trang cho tới khi máy chủ trả lời dứt khoát, để không bán trùng và không mất đơn.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Một lần xác nhận chốt một khoá và nguyên nội dung đơn; bấm đôi không sinh ý định thứ hai; mọi lần gửi lại (tự động, bấm tay, sau khi làm mới vé) dùng đúng khoá và nội dung đó; ý định sau là khoá mới | `apps/web/src/model/sale/attempt.ts#newAttempt` · `apps/web/src/controller/sale/useCheckout.ts#useCheckout` · `apps/web/src/model/http.ts#httpCall` |
| R02 | Ý định nằm trong kho bền của máy bán trước khi yêu cầu rời máy; mở lại màn thì còn nguyên và chờ thu ngân bấm Gửi lại; hạn dọn giỏ không được xoá ý định chưa rõ kết quả | `apps/web/src/controller/sale/useCheckout.ts#useCheckout` · `apps/web/src/model/sale/cart.ts#reviveCart` |
| R03 | Ý định chỉ kết thúc khi có biên nhận hoặc khi máy chủ chắc chắn không tạo đơn; lỗi mạng, 5xx, và ở lần gửi lại cả lỗi trả trước lớp chống trùng (vé, quyền, khuôn đầu vào) đều là chưa rõ, phải giữ khoá. Máy chủ báo khoá này đã có đơn thì là đã bán: mở đúng đơn đó làm biên nhận, không mở lại giỏ; chưa đọc được đơn thì giỏ vẫn khoá | `apps/web/src/model/sale/attempt.ts#classify` · `apps/web/src/model/sale/attempt.ts#recordedSale` |
| R04 | Hoá đơn đang chờ xác nhận bị khoá: không thêm, sửa, đổi hình thức, đóng; thu ngân mở hoá đơn khác để bán tiếp | `apps/web/src/model/sale/cart.ts#isLocked` |
| R05 | Quá hạn máy chủ giữ khoá thì cùng khoá sẽ tạo đơn mới, nên màn bán không gửi lại nữa mà buộc tra đơn trước khi bỏ chờ | `apps/web/src/model/sale/attempt.ts#isExpired` |
| R06 | Bấm thanh toán thì hỏi tồn, ĐVT, giá, thuế mới nhất của giỏ trước khi mở hộp trả tiền; sửa được thì sửa, báo cũ và mới rồi chờ thu ngân bấm lại; chỉ chặn khi không bán được; hỏi không được thì cảnh báo và vẫn cho bán vì máy chủ kiểm lần cuối lúc chốt | `apps/web/src/model/sale/verify.ts#verifyCart` · `apps/web/src/controller/sale/useVerify.ts#useVerify` · `apps/api/src/actions/ban-hang-doc.ts#saleItemsNowAction` |
| R07 | Mọi hộp ghi tiền hoặc ghi kho ngoài màn bán (quỹ, chuyển tiền, hoàn hàng, thu nợ, chuyển kho) giữ khoá và nội dung xuống máy trước khi gửi, theo đơn vị, người, loại việc và chứng từ (chứng từ có bản thì kèm số bản); còn lần gửi chưa rõ kết quả thì mở lại hộp thấy đúng nội dung đó, không sửa được, chỉ Gửi lại; đóng hộp thì đọc lại số liệu | `apps/web/src/controller/useSend.ts#useSend` · `apps/web/src/model/intent.ts#reviveIntent` |
| R08 | Hình thức thu có câu hỏi lại do cửa hàng khai thì không bao giờ được dùng khi chưa hỏi: tick, gõ tiền vào dòng chưa tick, hay hộp mở thẳng vào hình thức đó đều hỏi trước; Huỷ thì không chọn; bỏ tick thì không hỏi; hình thức không có câu thì không hỏi | `apps/web/src/model/sale/split.ts#askFirst` · `apps/web/src/view/sale/SplitSheet.tsx#SplitSheet` · `apps/api/src/ban-hang/cai-dat.ts#methodAsks` |

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/web/test/sale-checkout.test.ts` | chốt khoá và nội dung lúc bấm; đếm lần gửi không đổi hai thứ đó |
| R01 | negative | `apps/web/e2e/ban-hang.e2e.ts` | bấm đôi Xác nhận và Enter dồn dập: một lần gửi, một đơn |
| R01 | detects | `apps/web/e2e/ban-hang.e2e.ts` | đứt mạng sau khi máy chủ đã ghi: tự gửi lại cùng khoá, một đơn; bán đơn sau là khoá mới |
| R02 | positive | `apps/web/e2e/ban-hang.e2e.ts` | tải lại trang khi đang xác nhận: Gửi lại dùng đúng khoá và nội dung cũ, vẫn một đơn |
| R02 | negative | `apps/web/test/sale-cart.test.ts` | mở lại sau 8 giờ: bỏ giỏ cũ nhưng giữ hoá đơn chưa rõ kết quả |
| R03 | positive | `apps/web/test/sale-checkout.test.ts` | máy chủ từ chối dứt khoát ở lần đầu ⇒ mở giỏ |
| R03 | negative | `apps/web/test/sale-checkout.test.ts` | gửi lại mà bị chặn TRƯỚC lớp chống trùng (vé, quyền, khuôn) thì lần trước vẫn có thể đã tạo đơn ⇒ giữ khoá |
| R04 | negative | `apps/web/test/sale-cart.test.ts` | hoá đơn chờ máy chủ xác nhận: không thêm, sửa, đổi hình thức, đóng |
| R05 | negative | `apps/web/test/sale-checkout.test.ts` | quá hạn giữ khoá của máy chủ ⇒ không gửi lại |
| R04 | negative | `apps/web/test/sale-cart.test.ts` | hàng, quà, khách, giảm tay vào hoá đơn đã nhắm chứ không phải hoá đơn đang mở; hoá đơn đã đóng, đã bán hoặc đang chờ thì không đổi gì |
| R01 | positive | `apps/web/e2e/quay-ban.e2e.ts` | mạng chập chờn: gửi lại sau 0,5 rồi 1 rồi 2 giây cùng một khoá, có câu báo từng lần, chỉ một đơn |
| R04 | positive | `apps/web/e2e/quay-ban.e2e.ts` | đóng hoá đơn còn hàng phải xác nhận; còn một hoá đơn hoặc hoá đơn đang gửi thì không có nút đóng; xoá giỏ hỏi lại rồi mới xoá |
| R06 | positive | `apps/web/e2e/kiem-gio.e2e.ts` | tồn không đủ: kẹp số lượng, rồi hạ ĐVT; giỏ được sửa và phải bấm thanh toán lần nữa |
| R06 | negative | `apps/web/e2e/kiem-gio.e2e.ts` | hàng vừa hết: chặn thanh toán, nêu tên và lý do; bấm bỏ các dòng không bán được thì bán tiếp phần còn lại |
| R06 | detects | `apps/web/test/verify.test.ts` | mọi giỏ, mọi mức tồn: sau khi tự sửa, tổng lượng gốc của hoá đơn không vượt tồn trừ phần hoá đơn khác giữ, hoặc có lý do chặn |
| R07 | positive | `apps/web/e2e/mat-tra-loi.e2e.ts` | khoản quỹ: đóng hộp rồi ghi lại, kể cả sau khi tải lại trang, vẫn đúng một khoản; khoản sau là khoản mới |
| R07 | negative | `apps/web/e2e/mat-tra-loi.e2e.ts` | hoàn hàng: đóng hộp rồi hoàn lại vẫn đúng một phiếu, kể cả khi lần trước đã hoàn hết đơn |
| R07 | detects | `apps/web/e2e/mat-tra-loi.e2e.ts` | nhận thiếu hàng chuyển kho: đóng hộp hỏi rồi nhận lại không cộng tồn hai lần; phần còn lại vẫn nhận được |
| R03 | detects | `apps/web/e2e/het-gio.e2e.ts` | thu tiền mà cả bốn lần gửi đều hết giờ: báo chưa rõ đơn đã tạo hay chưa, giỏ khoá; Gửi lại ra đúng một đơn |
| R08 | positive | `apps/web/e2e/hoi-hinh-thuc.e2e.ts` | chuyển khoản có câu hỏi: tick, gõ tiền hay bấm F8 đều hỏi trước; Huỷ thì không chọn, đồng ý mới dùng; hình thức không có câu thì không hỏi |
| R08 | negative | `apps/web/test/sale-money.test.ts` | hộp mở thẳng vào hình thức có câu hỏi thì chưa tick, chờ trả lời; đồng ý thì nhận cả tổng; hình thức khác thì mở như cũ |
| R08 | positive | `apps/api/test/hoi-hinh-thuc.test.ts` | chưa khai thì không có câu nào; khai từng hình thức, câu khác giữ nguyên; bỏ trống là xoá; công tắc khác không đổi |
| R08 | negative | `apps/api/test/hoi-hinh-thuc.test.ts` | thu ngân không đổi được; câu quá dài hoặc không có gì để đổi thì từ chối, câu đang có còn nguyên |
| R03 | negative | `apps/web/test/sale-checkout.test.ts` | máy chủ báo khoá này đã có đơn ⇒ không phải từ chối, dù là lần gửi đầu; nêu mã đơn thì mở đúng đơn đó |
| R03 | detects | `apps/web/e2e/don-da-ghi.e2e.ts` | khoá đã có đơn: mở đúng đơn đã ghi, giỏ trống, không trả tiền lần hai; chưa đọc được đơn thì giỏ vẫn khoá |
| R04 | negative | `apps/web/e2e/soat-cheo-3.e2e.ts` | hoá đơn đang chờ máy chủ xác nhận: nút Thanh toán khoá kèm lý do, F7 không mở hộp; xác nhận xong thì hoá đơn sau thanh toán được |

## Nguồn

- `apps/web/src/model/sale/attempt.ts`
- `apps/web/src/controller/sale/useCheckout.ts`
- `apps/web/src/model/http.ts`
- `apps/web/src/model/sale/cart.ts`
- `apps/web/src/controller/useSend.ts`
- `apps/web/src/model/intent.ts`

## Phạm vi và chỗ dùng lại

- Phía máy chủ (cùng khoá thì không nhân đôi đơn) là luật của lõi, không lập lại ở đây: `hoanganh8389/open-silk@e9e180991:docs/silk/trust.idempotency.silk.md` 0.1.0 (declared: phạm vi đã kiểm của sợi đó là Event Engine, chưa phủ action HTTP).
- Bài học lõi đã dùng: L-27 (một lần bấm = một khoá), L-29 (gửi lại sau mất mạng phải giữ khoá cũ; lõi còn mở, màn bán tự đưa khoá vào).
- Hồi cứu từ OpenPOS: giữ khoá và nguyên đơn trong giỏ, chờ bấm Gửi lại, khoá giỏ (`hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586:react/src/features/cart/cartLogic.ts`, `hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586:react/src/features/checkout/useCheckout.ts`). Phần chưa rõ khi gửi lại bị chặn trước lớp chống trùng (R03) và hạn giữ khoá (R05) là của Kiot.
