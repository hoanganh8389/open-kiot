---
silk: bizcity_silk_thread@1
id: retail.online-order
title: Đơn online từ bot tới hoá đơn
intent: Khách chốt đơn qua bot hoặc điện thoại; cửa hàng xác nhận, giao, thu tiền; việc của khách không mất, không làm hai lần, và ai hay bom hàng thì cửa hàng nào cũng biết.
keywords: [đơn online, bot bán hàng, khách bom hàng, chia đơn, yêu cầu sửa huỷ, khiếu nại, báo chuyển khoản, hẹn lại, gửi lại không trùng]
version: 0.6.0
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
contributors: [gh:Thuy2k, gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L2-ONLINE); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Đơn online từ bot tới hoá đơn

## Ý định

Khách chốt đơn qua bot hoặc điện thoại; cửa hàng xác nhận, giao, thu tiền; việc của khách không mất, không làm hai lần, và ai hay bom hàng thì cửa hàng nào cũng biết.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Đơn online đi một chiều Mới, Đã xác nhận, Đang giao, Hoàn tất; chỉ thành Hoàn tất khi đã lập hoá đơn, trong cùng giao dịch với hoá đơn; hai máy cùng thu thì một máy được | `packages/retail-kernel/src/online.ts#onlineMayGo` · `apps/api/src/don-online/noi-don.ts#claimOnline` · `apps/api/src/don-online/noi-don.ts#finishOnline` |
| R02 | Khách huỷ trước khi giao không tính bom; hàng đã đi mà khách không nhận là bom, đếm theo số điện thoại ở mọi cửa hàng | `packages/retail-kernel/src/online.ts#onlineCancelKinds` · `packages/retail-kernel/src/online.ts#onlineAcceptedCancel` · `apps/api/src/don-online/ghi.ts#cancelOnline` |
| R03 | Hàng đang giao thì khách chỉ xin sửa hoặc huỷ; cửa hàng duyệt mới đổi đơn, mỗi yêu cầu duyệt một lần | `apps/api/src/don-online/ghi.ts#updateOnline` · `apps/api/src/don-online/ghi.ts#resolveRequest` |
| R04 | Bot gửi lại cùng mã đơn thì không có đơn thứ hai, cùng mã sự kiện thì không làm lại; mã sự kiện của đơn khác thì từ chối | `apps/api/src/don-online/ghi.ts#createOnline` · `apps/api/src/don-online/ghi.ts#updateOnline` |
| R05 | Đơn chờ chia chưa thuộc cửa hàng nào: không xác nhận, không thu tiền được; người điều phối chia hoặc bật tự chia | `apps/api/src/don-online/noi-don.ts#assignOnline` · `apps/api/src/don-online/noi-don.ts#placeOf` |
| R06 | Huỷ hoá đơn còn chờ chuyển khoản thì đơn online trở về đúng bước trước khi thu, thu lại được | `apps/api/src/don-online/noi-don.ts#reopenOnline` |
| R07 | Khách báo đã chuyển khoản chỉ để đối chiếu, không ghi là đã thu; tệp nhận theo nội dung, chỉ đọc được qua đúng đơn của nó | `apps/api/src/don-online/ghi.ts#paymentOnline` · `apps/api/src/don-online/tep.ts#readFile` |
| R08 | Khiếu nại chỉ nhận khi hàng đã đi; đóng phải ghi kết quả | `apps/api/src/don-online/tep.ts#complain` · `apps/api/src/don-online/tep.ts#handleComplaint` |
| R09 | Sửa đơn chỉ gửi phần đã đổi, nên nhật ký và tin báo khách nói đúng điều vừa sửa | `apps/web/src/model/online/form.ts#patchOf` |
| R10 | Tạm tính hỏi giá và khuyến mại của cửa hàng ở máy chủ theo đúng kênh của đơn; giá bot báo khách chỉ để đối chiếu, lệch thì nói rõ | `apps/web/src/model/online/form.ts#askOf` · `apps/web/src/model/online/form.ts#estimateOf` |
| R11 | Điền sẵn hoá đơn chỉ lấy mã có trong danh mục, nêu các mã bị bỏ; không còn mã nào thì không lập | `apps/web/src/model/online/fill.ts#onlineFill` |
| R12 | Bot hỏi "có gì mới" theo mốc xếp đúng thứ tự commit, không theo số cấp lúc ghi: việc commit trễ vẫn tới bot, đúng một lần | `db/migrations/0282_kiot_don_online_moc.sql` · `apps/api/src/don-online/actions-bot.ts#botUpdatesAction` |
| R13 | Đơn online mở ở hoá đơn trống hoặc hoá đơn mới, không đè hoá đơn đang có hàng; bấm lại thì về hoá đơn đã mở; đủ số hoá đơn thì không mở | `apps/web/src/model/online/bill.ts#openOnline` · `apps/web/src/controller/online/useOnlineBill.ts#useOnlineBill` |
| R14 | Cửa hàng tắt Đơn online thì không nhận đơn mới từ bot lẫn nhân viên, máy bán bỏ tab và mục menu khi đã hết đơn dở; đơn đã có mà bot gửi lại thì vẫn trả đơn cũ; mặc định bật | `apps/api/src/don-online/ghi.ts#createOnline` · `apps/web/src/model/page-tabs.ts#pinIf` |
| R15 | Một phản hồi của khách chỉ báo một lần, dù màn Đơn online hay tab ghim là nơi hỏi máy chủ; đổi quầy thì tính lại từ đầu | `apps/web/src/controller/online/counts.ts#onlineCounts` · `apps/web/src/controller/shell/useOnlineBadge.ts#useOnlineBadge` |
| R16 | Tắt Đơn online mà còn đơn chưa xong, hay còn yêu cầu, khiếu nại mở, ở chi nhánh người xem đứng được thì tab và mục menu vẫn hiện để giao, thu tiền, huỷ; Thiết lập báo số đơn dở | `apps/api/src/don-online/doc.ts#onlineLeft` · `apps/web/src/model/print/shop.ts#onlineShown` |

## Khác biệt đã biết

<!-- [2026-12-27 11:40 PM Johnny Chu - Chu Hoàng Anh] L2-ONLINE -->
- Bot chỉ là phần giả lập trong test; chưa nối bot thật nào.
- Kế toán mặc định tắt Đơn online và khi tắt thì chặn mọi việc với đơn; Kiot mặc định bật vì màn đã có sẵn, và khi tắt chỉ chặn đơn mới.
- Kế toán để đơn online nằm ở Hoàn tất khi hoá đơn chờ tiền bị huỷ; Kiot mở lại.
- Kế toán tải ảnh theo đường dẫn bot gửi; Kiot bắt bot gửi nội dung tệp để máy chủ không phải mở đường dẫn lạ.

## Ghi công

- gh:Thuy2k, gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705

## Lịch sử

- 2026-12-28: 0.6.0, thêm R16: tắt công tắc không làm mất đường vào đơn đang dở (việc L2-ONLINE-CON-DO).
- 2026-12-28: 0.5.0, thêm R14, R15: công tắc của cửa hàng, số việc và lời báo ở tab ghim — hồi cứu từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586 (`react/src/api/hooks`); không tính là bằng chứng native (UIU-05b).
- 2026-12-28: 0.4.0, thêm R13: nút Hoàn tất đổ đơn vào màn bán — hồi cứu từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586 (`react/src/features/cart`); không tính là bằng chứng native (UIU-05b).
- 2026-12-28: 0.3.0, thêm R12; bản 0.2.0 lấy mốc bằng id nên mất việc khi hai giao dịch đan nhau (người điều phối đọc mã thấy).
- 2026-12-28: 0.2.0, thêm R09, R10, R11 và màn `#/don-online` — hồi cứu từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586 (`react/src/features/online`); không tính là bằng chứng native (UIU-05b).
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R14 | positive | `apps/api/test/don-online.test.ts` | mặc định bật; tắt thì không nhận đơn mới từ bot lẫn nhân viên, gửi lại đơn đã có vẫn được; thu ngân không đổi được; bật lại thì nhận |
| R14 | positive | `apps/web/e2e/online-tab.e2e.ts` | cửa hàng tắt đơn online: tab và mục menu mất ngay, địa chỉ cũ về màn bán; bật lại thì có |
| R15 | positive | `apps/web/test/online-counts.test.ts` | lần hỏi đầu không báo; tăng thì báo phần tăng một lần; giảm rồi tăng lại vẫn báo; đổi quầy thì tính lại từ đầu |
| R16 | positive | `apps/web/e2e/online-tab.e2e.ts` | tắt khi còn đơn đang xử lý: báo số đơn, tab vẫn còn để mở và huỷ đơn; xử lý hết thì lần mở sau mất tab |
| R16 | positive | `apps/api/test/don-online.test.ts` | mặc định bật; tắt thì không nhận đơn mới từ bot lẫn nhân viên, gửi lại đơn đã có vẫn được; thu ngân không đổi được; bật lại thì nhận |
| R13 | positive | `apps/web/test/online-bill.test.ts` | bấm lại thì về hoá đơn đã mở, giữ phần thu ngân vừa sửa; đơn khác thì hoá đơn khác |
| R13 | negative | `apps/web/test/online-bill.test.ts` | đủ 10 hoá đơn: không đổ; hoá đơn đang mở còn trống thì vẫn dùng được |
| R13 | positive | `apps/web/e2e/online-ban.e2e.ts` | giỏ đang có hàng: mở hoá đơn khác, bấm lại không mở thêm; đủ 10 hoá đơn thì chặn; không mã nào bán được thì chặn |
| R01 | negative | `apps/web/e2e/online-ban.e2e.ts` | quầy khác đã thu đơn: chốt bị từ chối, không có hoá đơn thứ hai; mở lại thì báo đơn đã hoàn tất |
| R12 | positive | `apps/api/test/don-online-moc.test.ts` | việc có id nhỏ hơn mà commit sau: bot đọc qua việc kia rồi vẫn nhận được, đúng một lần |
| R12 | detects | `apps/api/test/don-online-moc.test.ts` | giao dịch bỏ dở không để lại lỗ làm bot dừng; việc của cửa hàng khác không chờ nhau |
| R01 | positive | `apps/api/test/don-online.test.ts` | thu tiền thì đơn online hoàn tất, đúng một hoá đơn dù hai máy cùng thu; sai cửa hàng thì từ chối |
| R01 | negative | `packages/retail-kernel/test/online.test.ts` | bước đi tới: đơn mới được đi tắt, không lùi, đơn đã đóng đứng yên |
| R02 | positive | `apps/api/test/don-online.test.ts` | khách bom đếm theo số điện thoại ở mọi cửa hàng, không đếm chính đơn đó; khách huỷ thì không đếm |
| R02 | negative | `packages/retail-kernel/test/online.test.ts` | loại huỷ: chưa xác nhận thì chưa có bom, đang giao thì không còn là khách huỷ |
| R03 | positive | `apps/api/test/don-online.test.ts` | đang giao: sửa, huỷ thành yêu cầu; cửa hàng nhận sửa thì đơn đổi, nhận huỷ thì là khách bom; gửi lại cùng sự kiện không làm lại |
| R04 | positive | `apps/api/test/don-online.test.ts` | gửi lại cùng mã đơn: một đơn, chỉ thêm tin nhắn mới; tám lần cùng lúc cũng một đơn |
| R04 | negative | `apps/api/test/don-online.test.ts` | chưa giao thì bot sửa, huỷ được ngay; báo chuyển khoản có ảnh; mã sự kiện của đơn khác thì từ chối |
| R05 | positive | `apps/api/test/don-online.test.ts` | chờ chia: cửa hàng chưa thấy, chưa làm gì được; quản lý chia, chuyển; bật tự chia thì vào thẳng |
| R06 | positive | `apps/api/test/don-online.test.ts` | huỷ hoá đơn còn chờ chuyển khoản: đơn online về đúng bước trước, thu lại được |
| R07 | negative | `apps/api/test/don-online.test.ts` | chưa giao thì bot sửa, huỷ được ngay; báo chuyển khoản có ảnh; mã sự kiện của đơn khác thì từ chối |
| R08 | negative | `apps/api/test/don-online.test.ts` | khiếu nại chỉ nhận khi hàng đã đi; đóng phải ghi kết quả; bot hỏi "có gì mới" chỉ thấy việc của cửa hàng |
| R09 | positive | `apps/web/test/online.test.ts` | chưa sửa gì thì không gửi gì, kể cả phí ship có số lẻ .00; sửa thì chỉ gửi phần đổi |
| R10 | positive | `apps/web/test/online.test.ts` | hỏi giá theo kênh của đơn, bỏ mã không có trong danh mục; bot báo khác giá cửa hàng thì đánh dấu |
| R10 | positive | `apps/web/e2e/don-online.e2e.ts` | đơn bot gửi: tạm tính theo giá cửa hàng, đi từng bước, khách không nhận thì tính bom |
| R11 | positive | `apps/web/test/online.test.ts` | hàng có trong danh mục, khách, kênh, phí ship, ghi chú; mã lạ báo riêng; không còn hàng nào thì không lập |
| R02 | positive | `apps/web/e2e/don-online.e2e.ts` | đơn bot gửi: tạm tính theo giá cửa hàng, đi từng bước, khách không nhận thì tính bom |
| R03 | positive | `apps/web/e2e/don-online.e2e.ts` | khách phản hồi: dấu đỏ, lọc, mở ra là đã xem; duyệt yêu cầu, xử lý khiếu nại, nhắn câu mẫu |
| R05 | positive | `apps/web/e2e/don-online.e2e.ts` | chia đơn: thu ngân không có nút; quản lý chia rồi cửa hàng kia mới thấy; bật tự chia |

## Nguồn

- `packages/retail-kernel/src/online.ts`
- `apps/web/src/model/online/bill.ts`
- `apps/web/src/model/page-tabs.ts`
- `apps/api/src/don-online/doc.ts`
- `apps/web/src/model/print/shop.ts`
- `apps/web/src/controller/online/counts.ts`
- `apps/web/src/controller/shell/useOnlineBadge.ts`
- `apps/api/src/don-online/noi-don.ts`
- `apps/api/src/don-online/ghi.ts`
- `apps/api/src/don-online/tep.ts`
- `db/migrations/0282_kiot_don_online_moc.sql`
- `apps/api/src/don-online/actions-bot.ts`
