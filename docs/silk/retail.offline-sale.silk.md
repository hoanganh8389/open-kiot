---
silk: bizcity_silk_thread@1
id: retail.offline-sale
title: Đơn bán lập lúc mất mạng
intent: Quầy vẫn bán được khi mất mạng; đơn gửi bù được tính lại theo giá, thuế, khuyến mại lúc lập đơn chứ không theo lúc máy chủ nhận.
keywords: []
version: 0.8.0
language: vi
repo: hoanganh8389/open-kiot
commit: b985b77013e5bce1e58fb6803363dae6ecc634c8
updated: 2027-01-01
origin: native
spec: mixed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
---

<!-- sinh bằng silk.mjs new (việc P-OFF-MAY-CHU); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->
<!-- [2027-01-01 05:44 PM Johnny Chu - Chu Hoàng Anh] L2-HAN-MUC-GUI-BU — đọc lại và ghim f7b0c83a: R13 nói rõ khi nào hạn mức là lý do chờ duyệt -->

# Silk — Đơn bán lập lúc mất mạng

## Ý định

Quầy vẫn bán được khi mất mạng; đơn gửi bù được tính lại theo giá, thuế, khuyến mại lúc lập đơn chứ không theo lúc máy chủ nhận.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Giá và thuế của đơn gửi bù lấy theo giá trị có hiệu lực lúc lập đơn; đổi hoặc xoá về sau không ảnh hưởng | `apps/api/src/ban-mat-mang/lich-su.ts#pricesAt` |
| R02 | Chương trình khuyến mại tính theo đúng bản đang chạy lúc lập đơn, kể cả khi đã sửa hoặc lưu trữ | `apps/api/src/ban-mat-mang/lich-su.ts#programsAt` |
| R03 | Giờ lập đơn nằm trước mốc còn lưu của giá, thuế hoặc chương trình có sẵn thì báo là không biết chắc, không coi là khớp | `apps/api/src/ban-mat-mang/lich-su.ts#historyGaps` |
| R04 | Lịch sử giá, thuế, khuyến mại chỉ thêm, không sửa; mỗi lần đổi hoặc xoá đều có một dòng | `db/migrations/0286_kiot_lich_su_gia.sql` |
| R05 | Bán khi mất mạng mặc định tắt; tắt thì không cấp gói và dải số mới | `apps/api/src/ban-mat-mang/cong-tac.ts#assertOfflineOn` |
| R06 | Dải số lấy từ đúng bộ đếm của đơn có mạng, thuộc một quầy, một máy, một người lập, ghi ca lúc cấp; không số nào nằm ở hai dải | `apps/api/src/ban-mat-mang/dai-so.ts#offlineRangeAction` · `db/migrations/0287_kiot_dai_so.sql` |
| R07 | Chỉ nhận lại số của chính máy đó ở quầy đó, cùng năm, chưa có đơn dùng | `apps/api/src/ban-mat-mang/dai-so.ts#offlineRangeAction` |
| R08 | Dải sống 7 ngày, không sang năm sau vì số phiếu đếm theo năm | `apps/api/src/ban-mat-mang/dai-so.ts#expiryOf` |
| R09 | Giá, thuế, danh mục, chương trình hoặc cấu hình quầy đổi thì phiên bản gói đổi; bán hàng làm đổi tồn thì không | `apps/api/src/ban-mat-mang/goi.ts#offlineBundleAction` |
| R10 | Mã giảm giá và chương trình theo hạng, sinh nhật, lô, lượt, hồ sơ khách không áp lúc mất mạng | `apps/api/src/ban-mat-mang/chuong-trinh.ts#onlineOnly` |
| R11 | Một khoá ý định chỉ ra một đơn, dù chốt có mạng hay gửi bù, dù gửi bao nhiêu lần cùng lúc | `apps/api/src/ban-mat-mang/y-dinh.ts#lockIntent` · `db/migrations/0288_kiot_don_mat_mang.sql` |
| R12 | Đơn gửi bù khớp với kết quả tính lại thì ghi như đơn thường, mang giờ lập và người lập của dải số | `apps/api/src/ban-mat-mang/nhan-don.ts#recordOffline` |
| R13 | Lệch giá, thuế, khuyến mại hoặc thiếu tồn thì ghi đúng số đã thu, trừ tồn, chờ duyệt; chưa phát sự kiện nào cho Kế toán. Hạn mức số lượng chỉ là lý do khi phiếu đã in vượt phần còn lại; máy đã kẹp đúng thì đơn khớp | `apps/api/src/ban-mat-mang/nhan-don.ts#recordOffline` · `apps/api/src/ban-mat-mang/phieu-in.ts#printedQuote` |
| R14 | Giờ lập ở tương lai quá 5 phút, quá 7 ngày, hoặc trước lúc cấp dải thì từ chối | `apps/api/src/ban-mat-mang/nhan-don.ts#recordOffline` |
| R15 | Chỉ nhận tiền mặt, chuyển khoản, quẹt thẻ thu đủ; ghi nợ, voucher, đổi điểm, mã giảm giá thì từ chối | `apps/api/src/ban-mat-mang/phieu-in.ts#settle` · `apps/api/src/ban-mat-mang/phieu-in.ts#assertAllowed` |
| R16 | Người gửi phải đứng được quầy; người lập mất quyền, giảm tay không quyền, quầy tắt thì đơn chờ duyệt | `apps/api/src/ban-mat-mang/nhan-don.ts#recordOffline` |
| R17 | Đơn chờ duyệt: người có quyền duyệt trong chi nhánh duyệt xong thì Kế toán mới nhận, đúng một lần, đúng số đã thu; không có từ chối | `apps/api/src/ban-mat-mang/duyet.ts#offlineApproveAction` |
| R18 | Còn chờ duyệt thì không trả, đổi, huỷ, sửa hình thức thu, chuyển bill Z, gửi thuế | `apps/api/src/ban-mat-mang/cho-duyet.ts#assertReviewed` |
| R19 | Danh sách xếp đơn chờ duyệt trước; người duyệt thấy mọi quầy trong chi nhánh, người khác chỉ thấy quầy mình được đứng | `apps/api/src/ban-mat-mang/duyet.ts#offlineListAction` |
| R20 | Chốt ca khi máy còn đơn chưa gửi thì phải khai số đơn, tổng tiền và lý do | `apps/api/src/ban-mat-mang/ly-do.ts#offlinePending` |
| R21 | Đơn gửi bù sau khi ca đã chốt không đổi biên bản, không vào ca mới; xem ở phần gửi sau. Chốt ca chờ đơn đang ghi dở | `apps/api/src/ban-mat-mang/ca-luc-ban.ts#shiftAt` · `db/migrations/0289_kiot_don_mat_mang_ca.sql` |
| R22 | Phiếu có một dòng nhiều chương trình: tiền giảm chia đều theo đồng, phần dư vào chương trình đầu; phần 0 đồng không ghi, đơn không bị từ chối vì thế | `apps/api/src/ban-mat-mang/phieu-in.ts#printedUses` |
| R23 | Ca của đơn tính theo giờ lập, không theo ca lúc cấp dải; cửa hàng bắt buộc mở ca mà lúc lập không có ca thì chờ duyệt | `apps/api/src/ban-mat-mang/ca-luc-ban.ts#shiftAt` · `apps/api/src/ban-mat-mang/nhan-don.ts#recordOffline` |
| R24 | Số trên phiếu khách cầm khác số đơn thì nhớ lại, chỉ lần đầu, kể cả đơn đã ghi bằng đường có mạng; tra bằng số nào cũng ra đơn, số đó không cấp lại | `apps/api/src/ban-hang/so-phieu.ts#noLike` · `apps/api/src/ban-mat-mang/don.ts#offlineSubmitAction` |
| R25 | Người bán không tự duyệt đơn của mình, dù có quyền duyệt hay người khác gửi bù hộ; cửa hàng trưởng khác hoặc kế toán duyệt (chủ dự án quyết 30/12/2026) | `apps/api/src/ban-mat-mang/duyet.ts#offlineApproveAction` · `apps/api/src/authz.ts#KIOT_ROLES` |
| R26 | Đơn lập sau khi chốt ca, trước khi mở ca mới không thuộc ca nào; báo ở biên bản ca vừa chốt, kể cả khi cửa hàng không bắt buộc mở ca | `apps/api/src/ban-mat-mang/ca.ts#caGetAction` |
| R27 | Danh sách ca đã chốt cho ra mã ca, kèm phần thu ngân khai còn trên máy, đơn gửi về sau khi chốt và đơn lập khi chưa mở ca mới; phạm vi như danh sách đơn | `apps/api/src/ban-mat-mang/ca.ts#caClosedAction` |
| R28 | Mục duyệt và số đơn đang chờ chỉ hiện với người có quyền duyệt; người chỉ duyệt, không bán thì mở máy là vào thẳng màn duyệt, không phải chọn quầy | `apps/web/src/model/offline-review/api.ts#reviewOnly` · `apps/web/src/controller/offline-review/useLanding.ts#useReviewLanding` |
| R29 | Mỗi mã lý do chờ duyệt có tên ngắn và câu giải thích ở cả hai tiếng; mã màn chưa biết thì hiện câu của máy chủ, không ẩn | `apps/web/src/model/offline-review/api.ts#reasonText` |
| R30 | Không có nút từ chối. Người bán thấy nút khoá kèm lý do và ai duyệt được; người khác vừa duyệt, mất trả lời hay bấm hai lần thì đơn vẫn chỉ sang Kế toán một lần | `apps/web/src/view/offline-review/ReviewSheet.tsx#ReviewSheet` · `apps/web/src/controller/offline-review/useReview.ts#useApprove` |
| R31 | **Đã duyệt 01/01/2027, chưa có mã.** Mất mạng thì quầy được bán tiếp tối đa 12 giờ kể từ lần kiểm quyền gần nhất, chỉ bán và thu tiền; không trả hàng, không sửa giá. Đơn bán sau lúc người đó bị thu hồi quyền vẫn nhận về và chờ duyệt | `docs/phases/P9-QUAN-TRI-CUA-HANG/70-CAU-HOI-CHU-DU-AN.md` (V2-C-4) |

## Lịch sử

- 2027-01-01: 0.8.0 (EVOLVE, biên nhận `L2-HAN-MUC-GUI-BU`): R13 nói rõ khi nào hạn mức số lượng là lý do chờ duyệt; thêm hai ca kiểm. <!-- [2027-01-01 06:54 PM Johnny Chu - Chu Hoàng Anh] L2-HAN-MUC-GUI-BU — ca kiểm hạn mức -->
- 2027-01-01: 0.7.1: R31 nằm nhầm ở bảng Kiểm chứng nên công cụ không đọc ra, dời về bảng luật; dẫn nơi ghi quyết định. Nội dung luật không đổi. <!-- [2027-01-01 07:19 PM Johnny Chu - Chu Hoàng Anh] P9-CHOT-14 — sửa theo lượt soát độc lập -->
- 2027-01-01: 0.7.0 (EVOLVE, biên nhận `P9-CHOT-14`): thêm R31 theo quyết định của chủ dự án. Chưa đổi mã. <!-- [2027-01-01 05:41 PM Johnny Chu - Chu Hoàng Anh] P9-CHOT-14 — hạn bán khi mất mạng -->

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/mat-mang-lich-su.test.ts` | giá đổi rồi vẫn đọc lại được giá lúc lập đơn |
| R01 | limit | `apps/api/test/mat-mang-lich-su.test.ts` | giá riêng của cửa hàng đã xoá vẫn đúng ở giờ trước khi xoá |
| R01 | negative | `apps/api/test/mat-mang-lich-su.test.ts` | chưa khai giá và thuế ở giờ hỏi thì không có, không mượn giá về sau |
| R01 | positive | `apps/api/test/mat-mang-lich-su.test.ts` | thuế suất đổi sau khi lập đơn: đơn cũ giữ thuế cũ |
| R02 | positive | `apps/api/test/mat-mang-lich-su.test.ts` | chương trình sửa hoặc lưu trữ sau giờ lập đơn: tính theo bản lúc đó |
| R03 | limit | `apps/api/test/mat-mang-lich-su.test.ts` | nội dung có từ trước khi mở lịch sử: trước mốc còn lưu thì báo không biết chắc |
| R04 | negative | `apps/api/test/mat-mang-lich-su.test.ts` | lịch sử không sửa được, và cửa hàng khác không đọc được |
| R05 | negative | `apps/api/test/mat-mang-dai-so.test.ts` | mặc định tắt: máy bán thấy là tắt, không lấy được gói và dải số |
| R06 | positive | `apps/api/test/mat-mang-dai-so.test.ts` | dải số là số thật của quầy: hai dải và đơn có mạng không trùng nhau; gửi lại cùng khoá ra đúng dải cũ |
| R06 | limit | `apps/api/test/mat-mang-dai-so.test.ts` | hai yêu cầu cùng lúc không nhận chung số nào |
| R06 | negative | `apps/api/test/mat-mang-dai-so.test.ts` | người không được gán đứng quầy và người chi nhánh khác không lấy được dải số, gói |
| R06 | negative | `apps/api/test/mat-mang-dai-so.test.ts` | bắt buộc mở ca mà chưa mở thì không cấp; mở rồi thì dải ghi đúng ca |
| R07 | negative | `apps/api/test/mat-mang-dai-so.test.ts` | số trả lại được dùng tiếp; số đã có đơn, của máy khác, của quầy khác thì bỏ qua |
| R08 | limit | `apps/api/test/mat-mang-dai-so.test.ts` | hạn dải không vượt sang năm sau |
| R09 | positive | `apps/api/test/mat-mang-dai-so.test.ts` | phiên bản đổi khi giá đổi, không đổi khi bán hàng; đang tải dở mà giá đổi thì phải tải lại |
| R09 | limit | `apps/api/test/mat-mang-dai-so.test.ts` | gói đủ hàng, giá theo ĐVT, thuế, tồn, và chia trang cùng một phiên bản |
| R10 | negative | `apps/api/test/mat-mang-dai-so.test.ts` | chương trình thường áp được lúc mất mạng; mã giảm giá, sinh nhật, hạng, lô, hạn mức lượt thì không |
| R11 | positive | `apps/api/test/mat-mang-don.test.ts` | gửi lại cùng khoá: trả đúng đơn cũ, không trừ tồn lần hai; khác nội dung thì giữ lại |
| R11 | limit | `apps/api/test/mat-mang-don.test.ts` | hai yêu cầu cùng khoá tới cùng lúc chỉ ra một đơn |
| R11 | negative | `apps/api/test/mat-mang-don.test.ts` | đơn có mạng đã ghi: gửi bù cùng khoá trả đơn đó. Gửi bù đã ghi: chốt có mạng cùng khoá bị từ chối |
| R12 | positive | `apps/api/test/mat-mang-don.test.ts` | khớp: ghi như đơn thường với giờ lập, người lập và số phiếu đã in; Kế toán nhận sự kiện một lần |
| R12 | limit | `apps/api/test/mat-mang-don.test.ts` | giá đổi sau khi lập đơn: tính theo giờ lập nên vẫn khớp |
| R13 | negative | `apps/api/test/mat-mang-don.test.ts` | giá lệch: ghi đúng số đã thu, trừ tồn, chờ duyệt và chưa phát gì cho Kế toán |
| R13 | limit | `apps/api/test/mat-mang-don.test.ts` | bán quá tồn thì vẫn ghi, tồn âm, chờ duyệt |
| R13 | negative | `apps/api/test/mat-mang-don.test.ts` | chương trình: khớp thì ghi quà và tiền giảm; bản cũ hoặc bỏ quà thì chờ duyệt, ghi theo phiếu đã in |
| R14 | negative | `apps/api/test/mat-mang-don.test.ts` | giờ lập ở tương lai, quá 7 ngày, trước lúc cấp dải: từ chối, không ghi gì |
| R15 | negative | `apps/api/test/mat-mang-don.test.ts` | chỉ nhận trả ngay; tiền không khớp, dòng cộng sai, mã lạ, voucher và ghi nợ: giữ lại |
| R16 | negative | `apps/api/test/mat-mang-don.test.ts` | người gửi phải đứng được quầy; người lập mất quyền, giảm tay không quyền, quầy tắt, đồng hồ lệch thì chờ duyệt |
| R17 | positive | `apps/api/test/mat-mang-duyet.test.ts` | chưa duyệt thì Kế toán chưa nhận gì; duyệt xong nhận đúng một lần, đúng số đã thu; duyệt lại không gửi thêm |
| R17 | negative | `apps/api/test/mat-mang-duyet.test.ts` | chỉ quản lý trong chi nhánh duyệt được; đơn khớp và đơn có mạng không có gì để duyệt |
| R18 | negative | `apps/api/test/mat-mang-duyet.test.ts` | chờ duyệt thì xem được nhưng không trả, đổi, huỷ, sửa hình thức, chuyển bill Z, gửi thuế; duyệt xong làm được |
| R19 | positive | `apps/api/test/mat-mang-duyet.test.ts` | danh sách: chờ duyệt đứng trước, lật trang đủ, lọc theo trạng thái, người bán chưa kiểm, chữ tìm và phạm vi |
| R20 | negative | `apps/api/test/mat-mang-duyet.test.ts` | chốt ca còn đơn chưa gửi phải khai lý do; đơn gửi bù sau khi chốt không đổi biên bản, không vào ca mới |
| R21 | positive | `apps/api/test/mat-mang-duyet.test.ts` | giờ máy bán nhanh vài phút: đơn vẫn nằm trong ca đang mở |
| R21 | limit | `apps/api/test/mat-mang-duyet.test.ts` | gửi bù và chốt ca cùng lúc: đơn nằm trong biên bản hoặc ở phần gửi sau, không mất, không tính hai lần |
| R21 | limit | `apps/api/test/mat-mang-duyet.test.ts` | đơn đang ghi dở lúc chốt ca: chốt ca chờ rồi tính cả đơn đó |
| R22 | positive | `apps/api/test/mat-mang-phieu.test.ts` | một dòng nhiều chương trình mà giá lệch: vẫn ghi đúng số đã thu; tiền giảm chia theo chương trình, phần bằng 0 thì bỏ |
| R23 | negative | `apps/api/test/mat-mang-phieu.test.ts` | bắt buộc mở ca: lập trong ca thì thuộc ca đó, lập lúc không có ca nào thì chờ duyệt; không bắt buộc thì như bán có mạng |
| R24 | positive | `apps/api/test/mat-mang-phieu.test.ts` | số trên phiếu khách cầm khác số đơn: tra bằng số nào cũng ra đơn, chỉ lưu lần đầu, số đó không cấp lại |
| R24 | negative | `apps/api/test/mat-mang-phieu.test.ts` | đơn in mã tạm DP: tìm trong danh sách, trả hàng và danh sách phiếu trả đều nhận mã tạm |
| R25 | negative | `apps/api/test/mat-mang-nguoi-duyet.test.ts` | người bán không tự duyệt đơn của mình, kể cả khi là cửa hàng trưởng và nhờ người khác gửi bù; cửa hàng trưởng khác duyệt được |
| R25 | positive | `apps/api/test/mat-mang-nguoi-duyet.test.ts` | kế toán duyệt được trong chi nhánh mình, xem được danh sách, nhưng không bán và không trả hàng |
| R25 | limit | `apps/api/test/mat-mang-nguoi-duyet.test.ts` | cửa hàng trưởng gửi bù hộ thu ngân thì vẫn duyệt được, vì không phải người bán |
| R25 | negative | `apps/api/test/mat-mang-nguoi-duyet.test.ts` | thu ngân khác, người ngoài chi nhánh và cửa hàng khác không duyệt được |
| R26 | positive | `apps/api/test/mat-mang-nguoi-duyet.test.ts` | đơn lập sau khi chốt ca, trước khi mở ca mới: hiện ở biên bản ca vừa chốt; bắt buộc mở ca thì còn chờ duyệt |
| R27 | positive | `apps/api/test/mat-mang-nguoi-duyet.test.ts` | đơn lập sau khi chốt ca, trước khi mở ca mới: hiện ở biên bản ca vừa chốt; bắt buộc mở ca thì còn chờ duyệt |
| R27 | positive | `apps/web/e2e/duyet-mat-mang-ca.e2e.ts` | ca đã chốt: thấy đơn gửi về sau khi chốt và đơn lập khi chưa mở ca mới, ở màn duyệt và ở màn Ca bán |
| R28 | positive | `apps/web/test/offline-review.test.ts` | vai nào thấy mục này: cửa hàng trưởng và kế toán; chỉ kế toán vào thẳng màn duyệt |
| R28 | positive | `apps/web/e2e/duyet-mat-mang.e2e.ts` | vai kế toán: vào thẳng màn duyệt, không kẹt ở bước chọn quầy, duyệt được; các màn khác mở ra không vỡ |
| R29 | positive | `apps/web/test/offline-review.test.ts` | mọi mã lý do của máy chủ đều có tên và câu giải thích ở cả hai tiếng; mã lạ thì dùng câu của máy chủ |
| R30 | positive | `apps/web/e2e/duyet-mat-mang.e2e.ts` | đơn lệch giá: thu ngân không thấy mục; cửa hàng trưởng khác duyệt, bấm hai lần vẫn sang Kế toán đúng một lần |
| R30 | negative | `apps/web/e2e/duyet-mat-mang.e2e.ts` | người bán là cửa hàng trưởng: nút khoá và nói rõ ai duyệt được; máy chủ vẫn chặn nếu màn đang cũ |
| R30 | limit | `apps/web/e2e/duyet-mat-mang.e2e.ts` | người khác vừa duyệt, và mất trả lời khi đang duyệt: báo rõ, bấm lại không gửi Kế toán hai lần |
| R13 | limit | `apps/api/test/mat-mang-don.test.ts` | hạn mức số lượng: máy đã kẹp đúng phần còn lại thì đơn khớp, hết suất thì không áp và vẫn khớp; giảm quá phần còn lại thì chờ duyệt |
| R13 | positive | `apps/web/e2e/mat-mang-khuyen-mai.e2e.ts` | mất mạng dùng hạn mức đã lưu: còn mấy suất thì giảm mấy suất; hết suất thì coi như không áp, đơn gửi bù không mang chương trình |

## Nguồn

- `open-pos@104b3075:react/src/features/promotions/promoLimits.ts`
- `apps/api/src/ban-mat-mang/lich-su.ts`
- `db/migrations/0286_kiot_lich_su_gia.sql`
- `apps/api/src/ban-mat-mang/cong-tac.ts`
- `apps/api/src/ban-mat-mang/dai-so.ts`
- `apps/api/src/ban-mat-mang/goi.ts`
- `apps/api/src/ban-mat-mang/chuong-trinh.ts`
- `db/migrations/0287_kiot_dai_so.sql`
- `apps/api/src/ban-mat-mang/nhan-don.ts`
- `apps/api/src/ban-mat-mang/tinh-lai.ts`
- `apps/api/src/ban-mat-mang/phieu-in.ts`
- `apps/api/src/ban-mat-mang/don.ts`
- `apps/api/src/ban-mat-mang/y-dinh.ts`
- `apps/api/src/ban-hang/ghi-don.ts`
- `db/migrations/0288_kiot_don_mat_mang.sql`
- `apps/api/src/ban-mat-mang/duyet.ts`
- `apps/api/src/ban-mat-mang/ca.ts`
- `apps/api/src/ban-mat-mang/ca-luc-ban.ts`
- `apps/api/src/ban-hang/so-phieu.ts`
- `apps/api/src/authz.ts`
- `apps/web/src/model/offline-review/api.ts`
- `apps/web/src/controller/offline-review/useLanding.ts`
- `apps/web/src/controller/offline-review/useReview.ts`
- `apps/web/src/view/offline-review/ReviewSheet.tsx`
