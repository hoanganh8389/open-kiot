---
silk: bizcity_silk_thread@1
id: retail.offline-counter
title: Bán hàng khi máy bán mất mạng
intent: Quầy vẫn bán được khi không tới được máy chủ; đơn nằm bền trên máy, mỗi đơn một khoá, có mạng thì gửi bù theo thứ tự lập mà không mất đơn và không tạo đơn thứ hai.
keywords: [mất mạng, bán dự phòng, gửi bù, hàng đợi trên máy, dải số phiếu, offline sale, outbox, POS]
version: 0.2.2
language: vi
repo: hoanganh8389/open-kiot
commit: 4395c5c63882675f794a23a0bccbc0bb5839b4d2
updated: 2026-12-31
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

<!-- [2026-12-30 05:58 PM Johnny Chu - Chu Hoàng Anh] MM-4 — đọc lại và ghim 31d97f51c: thêm R20 -->
<!-- [2026-12-31 07:07 PM Johnny Chu - Chu Hoàng Anh] MM-4 — đọc lại và ghim b486835a1: sửa R20, mọi lỗi 4xx của riêng một đơn theo luật ba lần -->

<!-- [2026-12-30 06:00 PM Johnny Chu - Chu Hoàng Anh] MM-4 — đọc lại và ghim 770f53bb5: gộp phần sửa của #307 -->
<!-- [2026-12-31 07:10 PM Johnny Chu - Chu Hoàng Anh] MM-4 — đọc lại và ghim 4395c5c63: gộp phần sửa của #307 -->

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
| R20 | positive | `apps/web/test/offline.test.ts` | một đơn luôn lỗi: hai lần đầu dừng, từ lần thứ ba thì gửi đơn sau; đơn sau đã nhận mới chuyển đơn lỗi sang xử lý tay |
| R20 | negative | `apps/web/test/offline.test.ts` | máy chủ hỏng: mọi đơn đều lỗi thì không đơn nào bị đánh dấu dù thử bao nhiêu lần; sống lại giữa lượt thì đơn lỗi được thử lại trước khi đánh dấu |
| R20 | limit | `apps/web/test/offline.test.ts` | không có trả lời, hết giờ, 429, hết phiên, máy chủ bảo thử lại sau: dừng, không tính là một lần thử, không bỏ qua đơn |

## Nguồn

- Hợp đồng máy bán và máy chủ BAN-MAT-MANG-v1 của Lane 2 (nhánh feat/lane2-ban-mat-mang, b9b04c8f, chưa ở main)
- `open-pos@104b3075:react/src/features/fallback/store.ts`
- `open-pos@104b3075:react/src/features/fallback/codePool.ts`
- `open-pos@104b3075:react/src/features/catalog/searchCatalog.ts`
- `open-pos@104b3075:react/src/features/promotions/offlinePromo.ts`
- `open-pos@104b3075:react/src/features/fallback/localOrder.ts`

## Lịch sử

- 2026-12-31: 0.2.2, gộp R20 đã sửa của #307 (MM-4).
- 2026-12-31: 0.1.2, R20 gồm mọi lỗi 4xx của riêng một đơn, kể cả giờ lập ở tương lai (MM-4).
- 2026-12-28: 0.2.0, thêm R09–R12: gói lưu trên máy, báo giá và lập đơn trên máy (L1-MAT-MANG-2).
- 2026-12-30: 0.1.1, thêm R20: một đơn luôn lỗi không chặn cả hàng đợi (MM-4).
- 2026-12-28: 0.1.0, lập từ L1-MAT-MANG-1.
