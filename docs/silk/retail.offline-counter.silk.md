---
silk: bizcity_silk_thread@1
id: retail.offline-counter
title: Bán hàng khi máy bán mất mạng
intent: Quầy vẫn bán được khi không tới được máy chủ; đơn nằm bền trên máy, mỗi đơn một khoá, có mạng thì gửi bù theo thứ tự lập mà không mất đơn và không tạo đơn thứ hai.
keywords: [mất mạng, bán dự phòng, gửi bù, hàng đợi trên máy, dải số phiếu, offline sale, outbox, POS]
version: 0.6.0
language: vi
repo: hoanganh8389/open-kiot
commit: f7b0c83a593a124636e140de644eeb3172d02620
updated: 2027-01-01
origin: native
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.checkout-attempt, retail.document-number, retail.shift-cash]
---

<!-- [2026-12-28 10:30 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-1 — phần thuần của máy bán, chưa nối vào màn; trạng thái để mức thấp nhất -->

<!-- [2026-12-28 10:57 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-2 — đọc lại và ghim ea0ed819d: thêm gói lưu trên máy, báo giá và lập đơn trên máy -->
<!-- [2026-12-28 11:16 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-1 — đổi tên từ retail.offline-sale: tên đó là sợi phía máy chủ của Lane 2 -->

<!-- [2026-12-28 11:25 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3 — đọc lại và ghim c70abb822: nối phần tính trên máy vào màn bán, thêm R13–R19 -->
<!-- [2026-12-28 11:29 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3 — đọc lại và ghim 12774306f: thêm ca vé bị thu hồi sau khi mất mạng -->
<!-- [2026-12-30 05:58 PM Johnny Chu - Chu Hoàng Anh] MM-4 — đọc lại và ghim 31d97f51c: thêm R20 -->
<!-- [2026-12-31 07:07 PM Johnny Chu - Chu Hoàng Anh] MM-4 — đọc lại và ghim b486835a1: sửa R20, mọi lỗi 4xx của riêng một đơn theo luật ba lần -->

<!-- [2026-12-30 06:00 PM Johnny Chu - Chu Hoàng Anh] MM-4 — đọc lại và ghim 770f53bb5: gộp phần sửa của #307 -->
<!-- [2026-12-31 07:10 PM Johnny Chu - Chu Hoàng Anh] MM-4 — đọc lại và ghim 4395c5c63: gộp phần sửa của #307 -->
<!-- [2026-12-31 09:14 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3, MM-5, MM-6 — đọc lại và ghim bab28cff4: thêm R21–R26 -->
<!-- [2027-01-01 05:44 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — đọc lại và ghim f7b0c83a: thêm R27, R28 -->

# Silk — Bán hàng khi máy bán mất mạng

## Ý định

Quầy vẫn bán được khi không tới được máy chủ; đơn nằm bền trên máy, mỗi đơn một khoá, có mạng thì gửi bù theo thứ tự lập mà không mất đơn và không tạo đơn thứ hai.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Dự phòng chỉ bật khi cửa hàng mở công tắc: tự bật sau ba lỗi chưa rõ liên tiếp, hoặc bật tay. Tự bật thì tắt khi máy chủ trả lời và hết đơn chờ; bật tay chỉ tắt bằng tay; còn đơn chờ thì chưa tắt được | `apps/web/src/model/offline/mode.ts#noteFailure` · `apps/web/src/model/offline/mode.ts#noteSuccess` · `apps/web/src/model/offline/mode.ts#turnOff` |
| R02 | Đơn chỉ rời hàng đợi khi có biên nhận mang mã đơn; gửi theo thứ tự lập, đúng khoá và nội dung lúc bán; lỗi tạm thì dừng cả hàng đợi, giữ nguyên | `apps/web/src/model/offline/queue.ts#replay` |
| R03 | Hết phiên hoặc thiếu quyền thì dừng, giữ hàng đợi, không tính là một lần thử; gửi tiếp sau khi đăng nhập lại | `apps/web/src/model/offline/queue.ts#verdictOf` |
| R04 | Đơn máy chủ từ chối hẳn thì giữ lại kèm lý do và đi tiếp đơn sau; không tự gửi lại, chỉ gửi khi thu ngân bấm; vẫn tính vào số tiền chưa gửi khi chốt ca | `apps/web/src/model/offline/queue.ts#replay` · `apps/web/src/model/offline/queue.ts#leftOf` |
| R20 | Máy chủ có trả lời mà không nhận một đơn và không từ chối hẳn (mọi lỗi 4xx của riêng đơn đó, kể cả giờ lập ở tương lai, và 5xx): đủ ba lần thì gửi tiếp đơn sau; chỉ khi có đơn sau được nhận, và thử lại đơn đó vẫn lỗi, mới chuyển nó sang xử lý tay. Mọi đơn đều lỗi thì coi là máy chủ hỏng, không đánh dấu đơn nào. Không có trả lời, 408, 429, hết phiên thì dừng và không tính là một lần thử | `apps/web/src/model/offline/queue.ts#replay` |
| R05 | Hai cửa sổ thì một cửa sổ gửi; cùng một khoá không xếp hàng hai lần | `apps/web/src/model/offline/queue.ts#replay` · `apps/web/src/core-candidate/outbox-store.ts#openOutboxStore` |
| R06 | Mỗi dải số thuộc một quầy, một người, một ca, có hạn riêng; lấy số là bỏ khỏi dải ngay nên không in trùng; hết số hoặc hết hạn thì in mã tạm nhưng vẫn nêu dải; đổi người hoặc ca thì trả số chưa dùng | `apps/web/src/model/offline/code-pool.ts#codePool` |
| R07 | Lúc mất mạng không đổi hàng, ghi nợ, thu hộ ship, đổi điểm, voucher, QR | `apps/web/src/model/offline/allowed.ts#offlineBlock` |
| R08 | Tìm hàng trên máy ra cùng thứ tự với máy chủ: trùng mã, mã bắt đầu bằng, tên bắt đầu bằng, có chứa; hai mặt hàng cùng mã vạch thì để thu ngân chọn | `apps/web/src/model/offline/catalog.ts#searchLocal` |
| R09 | Bản dữ liệu đang dùng chỉ bị thay khi đã nhận đủ các trang của cùng một phiên bản; máy chủ đổi giữa chừng thì tải lại từ đầu; phiên bản chưa đổi thì cập nhật giờ xác nhận, ca và hạn mức; quá 30 phút thì tải lại cả gói để có tồn mới | `apps/web/src/model/offline/bundle.ts#bundleStore` |
| R10 | Giá, thuế, khuyến mại, làm tròn trên máy do chính retail-kernel tính, không viết luật riêng; tồn trừ phần các đơn chưa gửi đã bán; chương trình cần máy chủ thì không áp và nêu lý do | `apps/web/src/model/offline/local-quote.ts#localQuote` · `packages/retail-kernel/src/promo/order.ts#promoteOrder` |
| R11 | Chương trình lưu trên máy chỉ dùng khi máy chủ xác nhận cùng ngày bán và không quá 60 phút; quá thì bán giá thường, không quà | `apps/web/src/model/offline/local-quote.ts#promoFresh` |
| R12 | Đơn dự phòng lấy đúng số khách đã thấy lúc trả tiền: bill, đơn gửi bù và tiền thu là một số, kể cả khi dữ liệu trên máy đã khác; đơn sai luật bán thì không lập | `apps/web/src/model/offline/local-order.ts#sellOffline` |
| R13 | Có mạng thì hỏi máy chủ; máy chủ không trả lời thì trả lời bằng gói trên máy; máy chủ trả lời là không thì hiện đúng câu đó, không thay bằng số tính trên máy | `apps/web/src/model/offline/offline-api.ts#offlineApi` |
| R14 | Biên nhận chỉ có sau khi đơn nằm trong hàng đợi trên đĩa; cùng khoá thì trả lại đúng tờ đã lưu; đơn sai luật không tốn số phiếu | `apps/web/src/model/offline/engine.ts#offlineEngine` |
| R15 | Đơn đã rời máy mà chưa rõ kết quả thì lời từ chối của máy bán không mở khoá giỏ | `apps/web/src/model/offline/engine.ts#localRefusal` · `apps/web/src/model/sale/attempt.ts#classify` |
| R16 | Đơn có phần chỉ máy chủ làm được (QR, ghi nợ, voucher, điểm, ship, đơn online, mã giảm giá) thì chờ mạng, không lập trên máy | `apps/web/src/model/offline/offline-api.ts#needsServer` |
| R17 | Không hỏi được máy chủ lúc làm mới vé thì ở lại màn; chỉ hết phiên khi máy chủ từ chối | `apps/web/src/model/session.ts#createSessionCall` |
| R18 | Khoá của lần trả tiền là UUID v7: xếp theo khoá là xếp theo giờ lập | `apps/web/src/model/http.ts#saleKey` |
| R19 | Tắt công tắc cửa hàng thì thôi bán dự phòng ngay, đơn đã lập vẫn gửi; đổi quầy thì gói của quầy cũ không dùng cho quầy mới | `apps/web/src/model/offline/engine.ts#offlineEngine` |
| R21 | Đơn chờ của mọi quầy cùng đơn vị trên máy đều hiện và được gửi, quầy đang đứng gửi trước; người đang đăng nhập không đứng được quầy nào thì đơn quầy đó ở lại và báo cần đúng người; đơn của đơn vị khác không hiện, không gửi | `apps/web/src/model/offline/engine.ts#offlineEngine` · `apps/web/src/core-candidate/outbox-store.ts#openOutboxStore` |
| R22 | Máy chủ ghi đơn bằng số khác số đã in thì báo thu ngân cả hai số; danh sách đơn hiện cả số trên phiếu nên tìm bằng số nào cũng ra; gửi lại khoá đã gửi xong thì trả lại đúng tờ cũ | `apps/web/src/model/offline/engine.ts#offlineEngine` · `apps/web/src/model/orders/list.ts#codeText` |
| R23 | Máy chưa có gói thì không vào dự phòng dù còn đơn chờ; máy chủ có trả lời mà ba lần chưa nhận một đơn thì nêu số phiếu và câu của máy chủ | `apps/web/src/model/offline/engine.ts#offlineEngine` |
| R24 | Dải số thuộc người lập theo đúng mã máy chủ ghi (`user:<id>`), không so với id trần của phiên | `apps/web/src/model/offline/engine.ts#offlineEngine` |
| R25 | Người bán của đơn là người xin dải số: đổi người đứng quầy thì xin dải mới và trả số chưa dùng; mất mạng mà chưa có dải của mình thì không bán bằng dải của người cũ | `apps/web/src/model/offline/code-pool.ts#codePool` · `apps/web/src/model/offline/engine.ts#offlineEngine` |
| R26 | Chốt ca khi máy còn đơn mất mạng của ca: gửi bù trước, hoặc khai số đơn, tổng tiền và lý do từ 3 ký tự; số đơn đọc lại lúc bấm chốt; đơn của ca trước không khai lại | `apps/web/src/model/offline/queue.ts#owedOf` · `apps/web/src/model/shift/count.ts#closeBody` · `apps/web/src/controller/shift/useShift.ts#useShift` |
| R27 | Tải lại trang lúc máy chủ không trả lời: có bản lưu cùng ngày bán thì vào thẳng quầy đang đứng ở chế độ dự phòng, dưới tên người đăng nhập gần nhất, đơn mang dấu chưa kiểm được người bán. Bản lưu không giữ vé hay mật khẩu; khác ngày, đã đăng xuất hoặc cửa hàng tắt công tắc thì không dùng; có mạng mà vé là của người khác thì mở lại trang | `apps/web/src/model/offline/boot-snapshot.ts#bootSnapshot` · `apps/web/src/model/offline/engine.ts#offlineEngine` |
| R28 | Mất mạng thì ghi khách theo SĐT đủ 10 số, tên không bắt buộc; máy chủ gắn khách đã có hoặc thêm khách mới lúc gửi bù, rồi tích điểm | `apps/web/src/controller/sale/useCustomer.ts#useCustomer` |

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/web/test/offline.test.ts` | tự bật thì máy chủ trả lời và hết đơn chờ mới tắt; bật tay chỉ tắt bằng tay; còn đơn chờ thì chưa tắt được |
| R01 | negative | `apps/web/test/offline.test.ts` | ba lỗi liên tiếp mới tự bật; có một lần trả lời ở giữa thì đếm lại; cửa hàng không mở công tắc thì không bao giờ bật |
| R02 | positive | `apps/web/test/offline.test.ts` | gửi theo thứ tự lập, đúng khoá và nội dung cũ; máy chủ lỗi thì dừng, đơn còn nguyên, lần sau gửi tiếp cùng khoá |
| R02 | negative | `apps/web/test/offline.test.ts` | trả lời 200 mà không có mã đơn (trang chào wifi) thì đơn không rời hàng đợi |
| R03 | negative | `apps/web/test/offline.test.ts` | hết phiên thì dừng, giữ nguyên hàng đợi và không tính là một lần thử |
| R03 | positive | `apps/web/test/offline.test.ts` | làm theo details.queue của máy chủ; không có thì 401, 403 phải đăng nhập lại, 400 của Kiot là từ chối, còn lại là tạm thời |
| R04 | negative | `apps/web/test/offline.test.ts` | máy chủ từ chối hẳn một đơn: giữ đơn đó kèm lý do, gửi tiếp đơn sau; không tự gửi lại, chỉ gửi khi thu ngân bấm |
| R04 | positive | `apps/web/test/offline.test.ts` | đơn bị từ chối vẫn nằm trong số tiền chưa gửi khi chốt ca; ghi chú ca không quá 500 ký tự |
| R05 | negative | `apps/web/test/offline.test.ts` | cửa sổ khác đang gửi thì không gửi; cùng khoá không xếp hàng hai lần; đơn chờ duyệt được đếm kèm lý do |
| R06 | positive | `apps/web/test/offline.test.ts` | chưa có dải thì xin 50, còn từ 20 số thì thôi, còn 19 thì xin thêm cho đủ 50; mất trả lời thì gửi lại đúng khoá cũ |
| R06 | negative | `apps/web/test/offline.test.ts` | hai cửa sổ cùng lấy thì không ai trùng số; hết số hoặc dải hết hạn thì in mã tạm nhưng vẫn nêu dải; quầy khác, người khác không lấy được |
| R06 | detects | `apps/web/test/offline.test.ts` | đổi người hoặc đổi ca: số còn lại của dải cũ được rút ra trả, không ai lấy được nữa; mất trả lời rồi lại đổi người thì vẫn trả đủ |
| R07 | negative | `apps/web/test/offline.test.ts` | bán dự phòng chặn đổi hàng, ghi nợ, ship thu hộ, đổi điểm, voucher, QR; tiền mặt, thẻ, chuyển khoản thì bán được |
| R08 | positive | `apps/web/test/offline.test.ts` | trùng mã đứng đầu, rồi mã bắt đầu bằng, tên bắt đầu bằng, tên hoặc mã có chứa; gõ không dấu vẫn thấy |
| R08 | detects | `apps/web/test/offline.test.ts` | một ô mã vạch nhiều mã thì mã nào cũng quét được; hai mặt hàng cùng mã vạch thì trả cả hai để thu ngân chọn |
| R09 | positive | `apps/web/test/offline-order.test.ts` | nhận đủ các trang mới thay bản đang dùng; mất mạng giữa chừng thì bản cũ còn nguyên |
| R09 | negative | `apps/web/test/offline-order.test.ts` | dữ liệu đổi giữa chừng thì bỏ các trang đã lấy, tải lại từ đầu; đổi mãi thì báo lỗi |
| R09 | detects | `apps/web/test/offline-order.test.ts` | phiên bản còn đúng thì chỉ ghi giờ xác nhận, ca và hạn mức mới, không ghi lại danh mục |
| R09 | limit | `apps/web/test/offline-order.test.ts` | gói quá 30 phút thì tải lại cả gói để lấy tồn mới; bản lưu của phiên bản cũ thì coi như chưa có |
| R10 | positive | `apps/web/test/offline-order.test.ts` | giá, thuế, khuyến mại ra như máy chủ; hàng tìm được có ĐVT bán chính đứng đầu và tồn đã trừ đơn chưa gửi |
| R10 | positive | `apps/web/test/offline-order.test.ts` | chọn quà: dòng quà 0đ không gửi thuế nằm ở bill Z; tồn quà tính cả đơn chưa gửi, kho quà riêng thì theo tồn kho quà |
| R10 | negative | `apps/web/test/offline-order.test.ts` | chương trình cần máy chủ thì không áp và nêu lý do; mã giảm giá báo chưa dùng được; thiếu thông tin khách thì báo |
| R10 | limit | `packages/retail-kernel/test/promo-don.test.ts` | hạn mức còn 0 thì chương trình coi như không áp |
| R11 | negative | `apps/web/test/offline-order.test.ts` | chương trình lưu quá 60 phút hoặc sang ngày khác thì bán giá thường, không quà |
| R12 | positive | `apps/web/test/offline-order.test.ts` | bill, đơn gửi bù và tiền thu là một số; lựa chọn khuyến mại gửi kèm để máy chủ tính lại |
| R12 | negative | `apps/web/test/offline-order.test.ts` | đơn sai luật thì không lập: ngoài khung giờ, dưới mức tối thiểu, thu thiếu, sai hình thức, giá đã đổi, có phần chỉ làm được khi có mạng |
| R12 | detects | `apps/web/test/offline-order.test.ts` | đơn gửi mạng chưa rõ kết quả: giữ đúng số khách đã thấy dù giá trên máy khác; không dựng lại được thì vẫn nêu chương trình |
| R01 | positive | `apps/web/test/offline-engine.test.ts` | một lần không trả lời thì trả lời bằng gói trên máy; ba lần liền thì tự bật và không hỏi máy chủ nữa |
| R13 | positive | `apps/web/test/offline-engine.test.ts` | có mạng: xin gói và dải số trước; chưa mất mạng thì đơn đi thẳng máy chủ |
| R13 | negative | `apps/web/test/offline-engine.test.ts` | máy chủ trả lời là không thì hiện đúng câu của máy chủ, không tính bằng gói trên máy |
| R14 | positive | `apps/web/test/offline-engine.test.ts` | đơn dự phòng nằm trong hàng đợi rồi mới có biên nhận; gửi lại đúng khoá thì trả lại tờ cũ, không lấy số mới; tồn trừ phần đã bán |
| R14 | negative | `apps/web/test/offline-engine.test.ts` | không ghi được xuống máy thì không có biên nhận; đơn sai luật thì không tốn số phiếu |
| R14 | detects | `apps/web/test/offline-engine.test.ts` | bấm hai lần cùng lúc cùng khoá: một đơn, hai lần đều cầm đúng tờ đã lưu |
| R14 | limit | `apps/web/test/offline-engine.test.ts` | chưa có gói thì mất mạng cũng không tự bật; có gói mà chưa có dải số thì không lập đơn |
| R15 | negative | `apps/web/test/offline-engine.test.ts` | đơn đã rời máy mà chưa rõ kết quả: máy từ chối lập đơn thì giỏ vẫn khoá, không mở ra để thu tiền lần nữa |
| R16 | negative | `apps/web/test/offline-engine.test.ts` | đơn có phần chỉ máy chủ làm được thì chờ mạng, không lập trên máy |
| R17 | negative | `apps/web/test/session.test.ts` | hỏi vé mới mà máy chủ không trả lời thì ở lại màn, có mạng lại thì gọi được; máy chủ từ chối mới là hết phiên |
| R18 | positive | `apps/web/test/offline-engine.test.ts` | khoá đơn do máy bán sinh là UUID v7: xếp theo khoá là xếp theo giờ lập |
| R19 | negative | `apps/web/test/offline-engine.test.ts` | cửa hàng tắt công tắc: không xin gói, không xin số, mất mạng thì lỗi như cũ; đơn đã lập vẫn được gửi |
| R19 | detects | `apps/web/test/offline-engine.test.ts` | gói của quầy cũ về muộn không lọt sang quầy mới; nhịp giữ gói hỏng ba lần cũng tự bật |
| R17 | detects | `apps/web/test/session.test.ts` | mất mạng lúc làm mới vé, có mạng lại mà vé đã bị thu hồi thì vẫn về màn đăng nhập, kèm đúng lý do |
| R20 | positive | `apps/web/test/offline.test.ts` | một đơn luôn lỗi: hai lần đầu dừng, từ lần thứ ba thì gửi đơn sau; đơn sau đã nhận mới chuyển đơn lỗi sang xử lý tay |
| R20 | negative | `apps/web/test/offline.test.ts` | máy chủ hỏng: mọi đơn đều lỗi thì không đơn nào bị đánh dấu dù thử bao nhiêu lần; sống lại giữa lượt thì đơn lỗi được thử lại trước khi đánh dấu |
| R20 | limit | `apps/web/test/offline.test.ts` | không có trả lời, hết giờ, 429, hết phiên, máy chủ bảo thử lại sau: dừng, không tính là một lần thử, không bỏ qua đơn |
| R21 | positive | `apps/web/test/offline-nhieu-quay.test.ts` | đổi quầy: thấy và gửi được đơn của quầy cũ, quầy đang đứng gửi trước; tắt công tắc cửa hàng vẫn vậy |
| R21 | negative | `apps/web/test/offline-nhieu-quay.test.ts` | đơn của đơn vị khác trên cùng máy: không hiện, không gửi, kể cả khi mã đơn vị này là phần đầu của mã kia |
| R21 | limit | `apps/web/test/offline-nhieu-quay.test.ts` | 403 ở quầy khác: để lại, báo cần người đứng được quầy đó, không tự gửi lại mãi; 401 thì dừng hết và báo đăng nhập lại |
| R22 | positive | `apps/web/test/offline-nhieu-quay.test.ts` | gửi đúng số đã in; máy chủ ghi số khác thì báo thu ngân cả hai số, giữ tới khi bấm OK |
| R22 | detects | `apps/web/test/offline-nhieu-quay.test.ts` | đơn đã gửi xong rồi mới bấm gửi lại cùng khoá: trả đúng phiếu cũ, không lập phiếu thứ hai, kể cả sau khi mở lại trang |
| R22 | positive | `apps/web/test/order-list.test.ts` | mã đơn kèm +Z và trạng thái; khách không tên lấy số điện thoại; hình thức nối bằng dấu cộng |
| R23 | negative | `apps/web/test/offline-engine.test.ts` | còn đơn chờ mà máy chưa có gói: vẫn bán có mạng bình thường, không vào dự phòng rồi báo lỗi |
| R23 | positive | `apps/web/test/offline-engine.test.ts` | máy chủ có trả lời mà mãi không nhận một đơn: từ lần thứ ba nêu số phiếu và câu của máy chủ |
| R24 | positive | `apps/web/test/offline-engine.test.ts` | đơn dự phòng nằm trong hàng đợi rồi mới có biên nhận; gửi lại đúng khoá thì trả lại tờ cũ, không lấy số mới; tồn trừ phần đã bán |
| R25 | positive | `apps/web/test/offline-nhieu-quay.test.ts` | người mới xin dải mới, trả lại số người cũ chưa dùng; đơn của mỗi người gửi về đúng dải của người đó |
| R25 | negative | `apps/web/test/offline-nhieu-quay.test.ts` | đổi người khi đang mất mạng: chưa có dải của mình thì không bán bằng dải của người cũ |
| R26 | positive | `apps/web/test/offline-nhieu-quay.test.ts` | đếm đơn của quầy từ lúc mở ca, cả khi màn bán đã đóng; đơn ca trước không tính; gửi bù ngay mở lại được quầy |
| R26 | limit | `apps/web/test/offline.test.ts` | đơn bị từ chối vẫn nằm trong số tiền chưa gửi khi chốt ca; ghi chú ca không quá 500 ký tự |
| R01 | positive | `apps/web/e2e/mat-mang-du-phong.e2e.ts` | đơn đang chờ máy chủ: nhiều lỗi liên tiếp thì máy bật dự phòng và mời bấm Bán dự phòng; bấm là chốt đúng đơn đó, biên nhận ghi rõ, có mạng gửi bù thành một đơn |
| R28 | positive | `apps/web/e2e/mat-mang-du-phong.e2e.ts` | mất mạng vẫn ghi được khách theo SĐT, tên không bắt buộc: gửi bù thì vào đúng khách đã có, khách chưa có thì thêm mới, cả hai được tích điểm |
| R06 | positive | `apps/web/e2e/mat-mang-du-phong.e2e.ts` | chốt lúc mất mạng: hoá đơn trống và sẵn bán tiếp, số phiếu đã dùng bỏ khỏi dải, còn từ 10 số thì ghi "sắp hết", có mạng lại thì xin bù cho đủ 50 |
| R06 | limit | `apps/web/e2e/mat-mang-du-phong.e2e.ts` | hết số phiếu dự trữ: máy báo bill in mã tạm DP, vẫn bán được; gửi bù thì máy chủ cấp số và máy nêu cả hai số |
| R11 | negative | `apps/web/e2e/mat-mang-khuyen-mai.e2e.ts` | chương trình đổi ở máy chủ thì máy tải lại theo nhịp; mất mạng giỏ tính theo bản lưu và ghi giờ lưu; bản lưu quá cũ thì bán giá thường và nói rõ |
| R09 | detects | `apps/web/e2e/mat-mang-khuyen-mai.e2e.ts` | không tải được danh mục mới thì báo đang dùng bản lưu lúc mấy giờ và thử lại mỗi 60 giây; tải được thì về nhịp 2 phút |
| R01 | positive | `apps/web/e2e/mat-mang-khuyen-mai.e2e.ts` | thu ngân bật dự phòng bằng tay rồi tắt: lúc bật giỏ tính theo bản lưu, tắt xong giỏ do máy chủ tính lại ngay |
| R10 | limit | `apps/web/e2e/mat-mang-khuyen-mai.e2e.ts` | mất mạng dùng hạn mức đã lưu: còn mấy suất thì giảm mấy suất; hết suất thì coi như không áp, đơn gửi bù không mang chương trình |
| R27 | positive | `apps/web/e2e/mat-mang-tai-lai.e2e.ts` | tải lại trang lúc mất mạng: vào thẳng quầy đang đứng ở chế độ dự phòng, giỏ còn nguyên, bán được; có mạng thì gửi đúng người, đúng số và tự tắt dự phòng |
| R27 | limit | `apps/web/e2e/mat-mang-tai-lai.e2e.ts` | bản lưu của hôm trước: tải lại trang lúc mất mạng không vào được màn bán; bản lưu không giữ vé hay mật khẩu |
| R27 | negative | `apps/web/e2e/mat-mang-tai-lai.e2e.ts` | cửa hàng tắt công tắc hoặc thu ngân đăng xuất thì máy bỏ bản lưu: lúc mất mạng người sau không vào được bằng tên người trước |
| R27 | positive | `apps/web/test/offline-mo-lai.test.ts` | đủ người, quầy, thông tin cửa hàng thì lưu; mở lại trang thì trả lời bằng bản lưu, không hỏi máy chủ, tới khi có vé |
| R27 | negative | `apps/web/test/offline-mo-lai.test.ts` | thiếu một phần, khác ngày bán, bản hỏng, cửa hàng tắt công tắc, đã đăng xuất: không dùng bản lưu |
| R27 | limit | `apps/web/test/offline-mo-lai.test.ts` | máy để mở qua đêm: gói dữ liệu còn được máy chủ trả thì bản lưu sang ngày mới |
| R27 | detects | `apps/web/test/offline-mo-lai.test.ts` | có mạng lại mà vé là của người khác thì báo để mở lại trang |
| R27 | detects | `apps/web/test/offline-mo-lai.test.ts` | bảng tuyến: máy chủ không trả lời đúng thì lấy bản lưu; chưa có bản lưu thì báo lỗi như cũ |
| R27 | positive | `apps/web/test/offline-mo-lai.test.ts` | vào thẳng dự phòng dù chưa có lỗi nào; đơn mang dấu chưa kiểm được người bán; máy chủ nhận ra rồi thì đơn sau không mang dấu. Chưa có gói thì không vào |

## Nguồn

- Hợp đồng máy bán và máy chủ BAN-MAT-MANG-v1 của Lane 2 (nhánh feat/lane2-ban-mat-mang, b9b04c8f, chưa ở main)
- `open-pos@104b3075:react/src/features/fallback/store.ts`
- `open-pos@104b3075:react/src/features/fallback/bootSnapshot.ts`
- `open-pos@104b3075:react/src/features/sale/legacy/LegacyCustomerSearch.tsx`
- `open-pos@104b3075:react/src/features/fallback/codePool.ts`
- `open-pos@104b3075:react/src/features/catalog/searchCatalog.ts`
- `open-pos@104b3075:react/src/features/promotions/offlinePromo.ts`
- `open-pos@104b3075:react/src/features/fallback/localOrder.ts`

## Lịch sử

- 2027-01-01: 0.6.0, thêm R27, R28: tải lại trang lúc mất mạng, ghi khách theo SĐT; thêm ca màn hình cho R01, R06, R10, R11, R14 (L2-CA-MAT-MANG).
- 2026-12-31: 0.5.0, thêm R21–R26: đơn quầy khác, số trên phiếu, chưa có gói, người lập dải số, đổi người, chốt ca (MM-5, MM-6).
- 2026-12-31: 0.2.2, gộp R20 đã sửa của #307 (MM-4).
- 2026-12-31: 0.1.2, R20 gồm mọi lỗi 4xx của riêng một đơn, kể cả giờ lập ở tương lai (MM-4).
- 2026-12-28: 0.3.0, thêm R13–R19: nối vào màn bán; đổi tên từ retail.offline-sale (L1-MAT-MANG-3).
- 2026-12-28: 0.2.0, thêm R09–R12: gói lưu trên máy, báo giá và lập đơn trên máy (L1-MAT-MANG-2).
- 2026-12-30: 0.1.1, thêm R20: một đơn luôn lỗi không chặn cả hàng đợi (MM-4).
- 2026-12-28: 0.1.0, lập từ L1-MAT-MANG-1.
