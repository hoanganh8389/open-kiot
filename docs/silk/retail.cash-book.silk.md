---
silk: bizcity_silk_thread@1
id: retail.cash-book
title: Sổ quỹ két của cửa hàng
intent: Biết ngay lúc này trong két phải có bao nhiêu tiền mặt: khoản ghi tay cộng trừ từ đầu, tiền bán và hoàn tự cộng trừ từ ngày mở sổ.
keywords: [so-quy, quy-ket, cash-fund, ghi-tay, nop-ngan-hang, ngay-mo-so, thu-no, phieu-chuyen-tien]
version: 0.9.0
language: vi
repo: hoanganh8389/open-kiot
commit: c0ee75ba91167aec21cb69df4c7270ded4a7cdf1
updated: 2026-12-28
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.shift-cash]
contributors: [gh:Thuy2k, gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L4-QUY); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 03:05 PM Johnny Chu - Chu Hoàng Anh] L1-QUY — đọc lại và ghim cc663a2ff: thêm test màn Quản lý quỹ cho R01, R04–R08, R13; mã máy chủ không đổi -->

<!-- [2026-12-27 03:30 PM Johnny Chu - Chu Hoàng Anh] L1-CHUYEN-TIEN — đọc lại và ghim b61a57dfe: chỉ gắn ba ca E2E màn Phiếu chuyển tiền; mã máy chủ không đổi -->

# Silk — Sổ quỹ két của cửa hàng

## Ý định

Biết ngay lúc này trong két phải có bao nhiêu tiền mặt: khoản ghi tay cộng trừ từ đầu, tiền bán và hoàn tự cộng trừ từ ngày mở sổ.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Số dư bằng tổng tiền vào trừ tổng tiền ra; khoản ghi tay tính từ đầu kể cả trước ngày mở sổ, số tự động chỉ tính từ ngày mở sổ; ngày không phát sinh không có dòng | `packages/retail-kernel/src/quy.ts#cashBook` |
| R02 | Lần đầu xem sổ thì chốt ngày mở sổ là hôm nay; đổi được về quá khứ (kéo theo doanh thu các ngày đó), không đặt ở tương lai | `apps/api/src/quy/nap.ts#openSo` · `apps/api/src/quy/actions.ts#quyCaiDatAction` |
| R03 | Tiền bán và tiền hoàn thuộc ngày lập phiếu thu, phiếu chi theo giờ Việt Nam; chỉ tiền mặt đã trừ thối, không tính QR hay đơn huỷ | `apps/api/src/quy/nap.ts#cashDaily` |
| R04 | Khoản ghi tay thuộc một trong năm loại, số nguyên đồng lớn hơn 0, chia hết cho 1.000, không ghi ngày ở tương lai; nộp ngân hàng ghi tay nằm ở cột nộp, không nằm ở chi khác | `packages/retail-kernel/src/quy.ts#checkFundEntry` · `packages/retail-kernel/src/quy.ts#FUND_ENTRY_TYPES` |
| R05 | Khoản đã ghi không sửa, chỉ xoá mềm một lần, không bắt buộc lý do; thu ngân xem, ghi, xoá và cài đặt được như người dùng OpenPOS | `db/migrations/0250_kiot_quy.sql#kiot_quy_khoan_chi_xoa_mem` · `apps/api/src/quy/actions.ts#quyXoaAction` |
| R06 | Mỗi chi nhánh một sổ, gồm mọi quầy của chi nhánh; cửa hàng một chi nhánh thì không phải chọn, nhiều chi nhánh thì phải chọn, ngoài phạm vi thì 403 | `apps/api/src/quy/nap.ts#fundBranch` |
| R07 | Tình trạng quỹ theo thứ tự: âm, vượt mốc tiền (mặc định 20 triệu), quá số ngày chưa nộp (mặc định 3, tối đa 60), còn lại tốt; chỉ nhắc, không chặn | `packages/retail-kernel/src/quy.ts#fundStatus` |
| R08 | Gửi lại cùng khoá nhận đúng khoản cũ; cửa hàng đang để Open POS ghi thì Kiot chỉ xem; sự kiện mang ledger post hoặc hold cho bên gửi Kế toán, Kiot không tự ghi bút toán | `apps/api/src/quy/actions.ts#quyGhiAction` · `apps/api/src/quy/nap.ts#fundLedger` |
| R09 | Phiếu chuyển tiền do chi nhánh này gửi mà không chọn ngân hàng gửi thì rút két ngay khi lập, vào cột nộp, và là một lần nộp; rút từ ngân hàng không đụng két; ngày phiếu luôn là hôm nay | `apps/api/src/quy/chuyen-tien-nap.ts#cashOut` · `apps/api/src/quy/chuyen-tien.ts#chuyenTienLapAction` |
| R10 | Chi nhánh gửi và nhận khác nhau, có trong danh mục Kế toán; ngân hàng và lý do cũng vậy; chưa có danh mục thì không lập được; số tiền nguyên đồng lớn hơn 0, không áp bước 1.000 | `packages/retail-kernel/src/quy.ts#checkCashTransfer` · `apps/api/src/quy/chuyen-tien-nap.ts#pick` |
| R11 | Chỉ bên gửi sửa, trong ngày lập, khi Kế toán chưa xác nhận; sửa giữ mã và số, tăng version, mỗi version một sự kiện | `apps/api/src/quy/chuyen-tien.ts#chuyenTienSuaAction` · `db/migrations/0251_kiot_quy_chuyen_tien.sql#kiot_quy_chuyen_khoa` |
| R12 | Xác nhận đã nhận tiền là việc của Kế toán, không vai nào của cửa hàng có; đúng version mới nhận; khi đó két bên nhận tiền mặt mới tăng và phiếu khoá; bỏ xác nhận thì trừ lại | `apps/api/src/quy/chuyen-tien-ke-toan.ts#chuyenTienXacNhanAction` · `apps/api/src/quy/chuyen-tien-nap.ts#cashIn` |
| R13 | Tệp Excel sổ quỹ lấy cùng số với màn sổ quỹ, cùng kỳ, cùng phạm vi chi nhánh; chữ người dùng gõ không thành thẻ HTML hay công thức | `apps/api/src/quy/xuat-excel.ts#quyXuatAction` |
| R14 | Mỗi phiên bản phiếu chuyển tiền vào hàng đợi gửi Kế toán một lần, đúng nội dung của phiên bản đó, trạng thái luôn là đã gửi chứ không phải đã nhận; bản mới thay bản cũ dưới cùng mã, sự kiện lặp hay ngược thứ tự không đưa bản cũ đi; phiếu lập khi Kiot chưa được ghi sổ thì không gửi bù, kể cả bản sửa | `apps/api/src/ke-toan/chuyen-tien.ts#toCashTransferDocument` · `apps/api/src/ke-toan/ban-ke-tiep.ts#enqueueVersion` |
| R15 | Tiền mặt thu nợ khách vào cột doanh thu tiền mặt của ngày lập phiếu thu, thuộc chi nhánh của quầy đã thu, không phải chi nhánh đã bán; chuyển khoản và thẻ không vào; phần bán chịu chưa thu không vào | `apps/api/src/quy/nap.ts#cashDaily` |
| R16 | Sổ quỹ tính theo hình thức đang có hiệu lực của khoản đã thu: sửa hay chia tiền mặt sang hình thức khác thì sổ quỹ giảm đúng phần đó, vẫn ở ngày thu gốc, bằng két phải có của ca đang mở | `apps/api/src/quy/nap.ts#cashDaily` · `db/migrations/0222_kiot_sua_hinh_thuc.sql` |
| R17 | Danh mục chi nhánh, ngân hàng, lý do của phiếu chuyển tiền lấy từ Kế toán; đọc lỗi thì giữ danh mục đang có. Xác nhận đã nhận tiền chỉ tính cho đúng phiên bản Kế toán đang giữ và còn khớp nội dung; Kế toán bỏ xác nhận thì phiếu mở khoá, còn đọc lỗi thì không coi là bỏ | `apps/api/src/ke-toan/keo-ve.ts#readCatalog` · `apps/api/src/quy/chuyen-tien-ke-toan.ts#setConfirmation` |
| R18 | Quầy chưa khai chi nhánh là một chi nhánh rỗng: chọn nó khác với chưa chọn, màn vẫn mở được và nói rõ vì sao chưa có phiếu chuyển tiền; muốn lập phiếu phải khai mã chi nhánh trước | `apps/web/src/model/http.ts#keepBlankBranch` · `apps/api/src/quy/chuyen-tien.ts` |
| R19 | Sổ quỹ tắt, bật theo từng chi nhánh, mặc định bật; chỉ người sửa được cấu hình. Tắt thì xem, xuất, ghi, xoá, cài đặt đều 403 `FUND_OFF`, số liệu giữ nguyên, bán hàng và chuyển tiền không bị ảnh hưởng; bật lại thì sổ gồm cả tiền trong lúc tắt | `apps/api/src/quy/nap.ts#chanTat` · `apps/api/src/quy/bat-tat.ts#quyBatTatAction` · `db/migrations/0291_kiot_quy_bat_tat.sql` |
| R20 | Tiền ship thu hộ khách trả bằng tiền mặt nằm trong két nên vào cột doanh thu tiền mặt của ngày bán, thuộc chi nhánh của quầy; phần ship trả bằng hình thức khác và tiền thối không vào; huỷ đơn thì cả phần ship rời sổ | `apps/api/src/quy/nap.ts#cashDaily` · `db/migrations/0281_kiot_ship_thu_ho.sql` |

## Ghi công

- gh:Thuy2k, gh:H-Joyy — làm ra luật trong hoanganh8389/open-pos@6c155449 (sổ quỹ), hoanganh8389/open-pos@0cbfaaa8 (màn React)

## Lịch sử

- 2026-12-28: 0.9.0, thêm R20 (tiền ship thu hộ bằng tiền mặt) để sổ quỹ khớp két phải có của ca.
- 2026-12-28: 0.8.0, thêm R19 (tắt, bật sổ quỹ từng chi nhánh) từ hoanganh8389/open-pos@104b3075.
- 2026-12-27: 0.5.0 thêm R15 tiền mặt thu nợ khách, R16 hình thức đã sửa (L4-QUY-NO) từ hoanganh8389/open-pos@104b3075, không phải bằng chứng native.
- 2026-12-27: 0.6.0, thêm R17 (kéo danh mục và xác nhận nhận tiền từ Kế toán) — hồi cứu từ hoanganh8389/open-pos@104b3075, hoanganh8389/open-ketoan@e387cf7f4; không tính là bằng chứng native (UIU-05b).
- 2026-12-27: 0.4.0, thêm R14 (gửi phiếu chuyển tiền sang Kế toán) — hồi cứu từ hoanganh8389/open-pos@104b3075; không tính là bằng chứng native (UIU-05b).
- 2026-12-27: 0.3.0 thêm R13 xuất Excel từ hoanganh8389/open-pos@104b3075.
- 2026-12-27: 0.2.0 thêm R09–R12 phiếu chuyển tiền / nộp ngân hàng (L4-CHUYEN-TIEN), từ OpenPOS, không phải bằng chứng native.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@6c155449 (sổ quỹ), hoanganh8389/open-pos@0cbfaaa8 (màn React); không tính là bằng chứng native (UIU-05b).
- 2026-12-27: 0.7.0 thêm R18: xem được sổ của quầy chưa khai chi nhánh khi cửa hàng có nhiều chi nhánh (L4-QUY-R).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `packages/retail-kernel/test/quy.test.ts` | 200 sổ ngẫu nhiên: từng dòng và tồn đầu khớp daily_book / balance_before của open-pos |
| R01 | negative | `packages/retail-kernel/test/quy.test.ts` | phiếu chuyển tiền rút két vào cột nộp ngân hàng, cùng cột với khoản nộp ghi tay; phiếu trước ngày mở sổ bỏ |
| R02 | positive | `apps/api/test/quy.test.ts` | xem lần đầu: chốt ngày mở sổ = hôm nay, số dư 0, tình trạng tốt, 30 ngày tới hôm nay, đủ năm loại khoản |
| R02 | negative | `apps/api/test/quy.test.ts` | cài đặt: ngày mở sổ tương lai ⇒ 400, không lưu gì; 0 bỏ qua; quá 60 ngày lấy 60; vượt mốc tiền ⇒ too_much; nộp ngân hàng ghi tay vào cột nộp |
| R03 | positive | `apps/api/test/quy-mot-cua-hang.test.ts` | hai quầy vào chung một sổ, không cần chọn chi nhánh; phiếu thu 23:30 và 00:30 giờ Việt Nam thuộc hai ngày, dù đơn cùng ngày kinh doanh |
| R03 | negative | `apps/api/test/quy.test.ts` | tiền mặt ở quầy thuộc chi nhánh tự cộng; QR, quầy chi nhánh khác, đơn trước ngày mở sổ không; hoàn tiền mặt trừ |
| R04 | positive | `packages/retail-kernel/test/quy.test.ts` | năm loại khoản đúng chiều của open-pos |
| R04 | negative | `packages/retail-kernel/test/quy.test.ts` | số tiền > 0, chia hết 1.000, không ngày tương lai, loại phải có trong danh mục |
| R05 | positive | `apps/api/test/quy.test.ts` | xoá mềm không cần lý do; số dư tính lại, quỹ âm báo; xoá lần hai ⇒ 404; CSDL chặn sửa khoản đã ghi |
| R05 | negative | `apps/api/test/quy.test.ts` | không có quyền kiot:quy-* ⇒ 403 cả bốn việc; phạm vi chi nhánh khác ⇒ 403 BRANCH_OUT_OF_SCOPE |
| R06 | positive | `apps/api/test/quy-mot-cua-hang.test.ts` | hai quầy vào chung một sổ, không cần chọn chi nhánh; phiếu thu 23:30 và 00:30 giờ Việt Nam thuộc hai ngày, dù đơn cùng ngày kinh doanh |
| R06 | negative | `apps/api/test/quy.test.ts` | nhiều chi nhánh mà không chọn ⇒ 400 BRANCH_REQUIRED; chi nhánh không có quầy ⇒ 404 |
| R07 | positive | `packages/retail-kernel/test/quy.test.ts` | âm ⇒ negative; ≥ mốc tiền ⇒ too_much; ≥ số ngày chưa nộp ⇒ stale; còn lại good |
| R08 | positive | `apps/api/test/quy.test.ts` | ghi tay: sai bước 1.000 / tương lai / ngày không có / loại lạ ⇒ 400; thu ngân ghi công ty cấp quỹ ngày trước; gửi lại cùng khoá ⇒ cùng khoản |
| R08 | negative | `apps/api/test/quy.test.ts` | Open POS đang ghi (legacy) ⇒ Kiot chỉ xem, không ghi / xoá khoản (một người ghi) |
| R09 | positive | `apps/api/test/quy-chuyen-tien.test.ts` | nộp tiền mặt ⇒ quỹ giảm ngay vào cột nộp, số lẻ vẫn nhận, gửi lại cùng khoá ⇒ một phiếu; rút từ ngân hàng không đụng két |
| R09 | negative | `apps/api/test/quy-chuyen-tien.test.ts` | phiếu nộp là lần nộp gần nhất: đã quá số ngày nhắc ⇒ stale; phiếu trước ngày mở sổ không trừ quỹ nhưng vẫn hiện trong kỳ |
| R10 | positive | `apps/api/test/quy-chuyen-tien.test.ts` | chưa có danh mục Kế toán ⇒ 400 CATALOG_EMPTY; danh mục chỉ khoá máy nạp được; gửi lại không đổi, mã vắng mặt ngưng dùng |
| R10 | negative | `apps/api/test/quy-chuyen-tien.test.ts` | thiếu / trùng chi nhánh, số tiền 0, mã lạ ⇒ 400; không quyền, sai chi nhánh ⇒ 403; không phiếu nào được ghi |
| R11 | positive | `apps/api/test/quy-chuyen-tien.test.ts` | sửa trong ngày: cùng mã, version + 1, quỹ theo số mới; bản cũ ⇒ 409; chi nhánh nhận hoặc ngoài phạm vi không sửa được |
| R11 | negative | `apps/api/test/quy-chuyen-tien.test.ts` | lọc danh sách không phân biệt dấu, hoa thường; mới nhất trước; cửa hàng khác không thấy; Open POS đang ghi ⇒ 409 |
| R12 | positive | `apps/api/test/quy-chuyen-tien.test.ts` | Kế toán xác nhận ⇒ két bên nhận tiền mặt cộng, phiếu khoá; nhận hai lần không cộng hai; bỏ xác nhận ⇒ trừ lại, sửa được |
| R12 | negative | `packages/retail-kernel/test/quy.test.ts` | tiền mặt nhận từ chi nhánh khác vào cột thu tay, chỉ từ ngày mở sổ |
| R13 | positive | `apps/api/test/chuyen-kho-nhat-ky.test.ts` | xuất sổ quỹ ra Excel: ba bảng khớp số trên màn, chữ người dùng gõ không thành thẻ HTML hay công thức |
| R01 | positive | `apps/web/e2e/quy.e2e.ts` | khoản ghi cho ngày trước kỳ nằm trong tồn đầu ngày; nút nhanh đổi khoảng; xoá có hỏi lại và tính lại số dư; Excel cùng số |
| R04 | negative | `apps/web/e2e/quy.e2e.ts` | chọn chi nhánh một lần; tiền bán, tiền hoàn tự vào sổ; ghi tay sai thì báo; ghi đúng thì số dư, sổ theo ngày và lịch sử đổi theo |
| R05 | positive | `apps/web/e2e/quy.e2e.ts` | khoản ghi cho ngày trước kỳ nằm trong tồn đầu ngày; nút nhanh đổi khoảng; xoá có hỏi lại và tính lại số dư; Excel cùng số |
| R06 | positive | `apps/web/e2e/quy.e2e.ts` | chọn chi nhánh một lần; tiền bán, tiền hoàn tự vào sổ; ghi tay sai thì báo; ghi đúng thì số dư, sổ theo ngày và lịch sử đổi theo |
| R07 | positive | `apps/web/e2e/quy.e2e.ts` | cài đặt mốc nhắc đổi tình trạng quỹ; màn tự làm mới mỗi phút; ghi mà mất trả lời rồi bấm lại vẫn một khoản |
| R08 | detects | `apps/web/e2e/quy.e2e.ts` | cài đặt mốc nhắc đổi tình trạng quỹ; màn tự làm mới mỗi phút; ghi mà mất trả lời rồi bấm lại vẫn một khoản |
| R13 | positive | `apps/web/e2e/quy.e2e.ts` | khoản ghi cho ngày trước kỳ nằm trong tồn đầu ngày; nút nhanh đổi khoảng; xoá có hỏi lại và tính lại số dư; Excel cùng số |
| R14 | positive | `apps/api/test/ke-toan-chuyen-tien.test.ts` | sửa sau khi đã gửi: bản 2 cùng mã thay bản 1; sự kiện giao lặp không sinh việc nữa |
| R14 | positive | `apps/api/test/ke-toan-chuyen-tien.test.ts` | nộp ngân hàng: đúng nội dung máy bán OpenPOS gửi, bên nhận chờ xác nhận; màn hàng đợi hiện số phiếu |
| R14 | negative | `apps/api/test/ke-toan-chuyen-tien.test.ts` | cửa hàng chưa được Kiot ghi sổ: phiếu giữ lại; bản sửa của nó cũng không gửi bù khi chuyển sang Kiot |
| R09 | positive | `apps/web/e2e/chuyen-tien.e2e.ts` | nộp ngân hàng từ màn quỹ: form điền sẵn, kiểm từng ô, lưu xong thì két giảm ngay và phiếu hiện ở cả hai màn |
| R10 | negative | `apps/web/e2e/chuyen-tien.e2e.ts` | chưa nối Kế toán thì màn và form đều báo thiếu danh mục, không lập được phiếu |
| R11 | positive | `apps/web/e2e/chuyen-tien.e2e.ts` | sửa trong ngày: giữ số phiếu, mất trả lời bấm lại vẫn một lần sửa; Kế toán xác nhận thì khoá, mở lại chỉ lập được phiếu mới |
| R15 | positive | `apps/api/test/quy-thu-no.test.ts` | phần bán chịu chưa vào quỹ; thu nợ bằng tiền mặt vào doanh thu tiền mặt của ngày, chuyển khoản và thẻ thì không; số dư sổ quỹ bằng két phải có của ca |
| R15 | positive | `apps/api/test/quy-thu-no.test.ts` | thu ở quầy nào thì vào quỹ chi nhánh của quầy đó, dù đơn bán ở chi nhánh khác; cửa hàng khác không thấy |
| R03 | negative | `apps/api/test/quy-thu-no.test.ts` | tính theo ngày lập phiếu thu, giờ Việt Nam, không theo ngày bán; phiếu lập trước ngày mở sổ không vào, lùi ngày mở sổ thì vào |
| R16 | positive | `apps/api/test/quy-thu-no.test.ts` | đổi tiền mặt sang chuyển khoản thì sổ quỹ giảm đúng số đó, chia thì giữ lại phần tiền mặt, đổi lại thì tăng lại; luôn khớp két của ca |
| R17 | positive | `apps/api/test/ke-toan-keo-ve.test.ts` | chưa nối thì không kéo gì; nối rồi kéo về là lập được phiếu, đúng loại, bỏ mã ngừng dùng và mã không giữ được |
| R17 | positive | `apps/api/test/ke-toan-keo-ve.test.ts` | chưa tới Kế toán thì chưa hỏi; xác nhận về một lần, phiếu khoá sửa; Kế toán bỏ xác nhận thì sửa lại được |
| R17 | negative | `apps/api/test/ke-toan-keo-ve.test.ts` | phiếu vừa sửa, bản mới chưa tới Kế toán: xác nhận của bản cũ không khoá bản mới; sửa đúng lúc đang hỏi cũng vậy |
| R17 | negative | `apps/api/test/ke-toan-keo-ve.test.ts` | Kế toán hỏng lúc hỏi: xác nhận đã có giữ nguyên, không bị coi là bỏ xác nhận |
| R18 | positive | `apps/web/test/http-branch.test.ts` | GET gửi chi_nhanh rỗng nguyên nghĩa; chưa chọn thì không gửi; ô lọc rỗng khác vẫn bỏ; lệnh ghi giữ nội dung |
| R19 | positive | `apps/api/test/quy-bat-tat.test.ts` | tắt: xem, xuất Excel, ghi, xoá, cài đặt đều 403 FUND_OFF và không đổi gì; chi nhánh khác, cửa hàng khác, bán hàng, chuyển tiền vẫn chạy; bật lại thì đủ số cũ và tiền bán lúc tắt |
| R19 | negative | `apps/api/test/quy-bat-tat.test.ts` | chỉ người có quyền sửa cấu hình, trong phạm vi chi nhánh; bấm lại không đổi thêm; tắt trước lần xem đầu cũng được |
| R19 | positive | `apps/web/e2e/quy-bat-tat.e2e.ts` | chủ tắt sổ quỹ sau khi hỏi lại; thu ngân thấy sổ đang tắt, không có nút bật, vẫn sang Chuyển tiền; chủ bật lại thì đủ số cũ |
| R20 | positive | `apps/api/test/quy-ship.test.ts` | tiền ship thu bằng tiền mặt vào quỹ trong ngày, đúng chi nhánh của quầy; phần chuyển khoản và tiền thối thì không |
| R20 | negative | `apps/api/test/quy-ship.test.ts` | huỷ đơn thì cả tiền hàng lẫn tiền ship rời quỹ, sổ quỹ lại bằng két của ca |

## Nguồn

- `packages/retail-kernel/src/quy.ts`
- `apps/api/src/quy/nap.ts`
- `apps/api/src/quy/actions.ts`
- `db/migrations/0250_kiot_quy.sql`
- `apps/api/src/quy/chuyen-tien-nap.ts`
- `apps/api/src/quy/chuyen-tien.ts`
- `apps/api/src/quy/chuyen-tien-ke-toan.ts`
- `db/migrations/0251_kiot_quy_chuyen_tien.sql`
- `apps/api/src/quy/xuat-excel.ts`
- `apps/api/src/ke-toan/chuyen-tien.ts`
- `apps/api/src/ke-toan/ban-ke-tiep.ts`
- Nguồn luật phiếu chuyển tiền: `hoanganh8389/open-pos@104b3075:functions/class-tgs-pos-cash-transfer-service.php`, `hoanganh8389/open-pos@104b3075:react/src/features/quy/ketoanQuy.ts`
- Nguồn luật ở hệ cũ: `hoanganh8389/open-pos@104b3075:functions/class-tgs-pos-cash-fund-service.php`
- Nguồn luật thu nợ vào quỹ: `hoanganh8389/open-pos@104b3075:functions/ajax/class-tgs-pos-ajax-order.php` (dòng 6677–6698, phiếu thu loại 7), `hoanganh8389/open-pos@104b3075:functions/class-tgs-pos-cash-fund-service.php` (dòng 556–610)
- Tham khảo, chưa có trong thư viện (declared): `hoanganh8389/open-ketoan@e387cf7f4:docs/silk/cash.internal-transfer.silk.md` (tiền rời két đi ngân hàng / chi nhánh khác), `hoanganh8389/open-ketoan@e387cf7f4:docs/silk/cash.one-collection-one-entry.silk.md` (một lần thu ghi một lần)

## Khác hệ cũ

- OpenPOS chia một phiếu thu thì phần mới mang ngày sửa; Kiot giữ ngày thu gốc cho mọi phần, để sổ quỹ khớp ca đã nhận khoản đó.
- Như OpenPOS, tiền mặt của đơn còn chờ QR đã có trong sổ quỹ; ca bán thì chưa tính đơn đó, nên trong lúc chờ sổ quỹ cao hơn két phải có của ca đúng bằng số này.
- OpenPOS một site một sổ; Kiot một chi nhánh một sổ. Cửa hàng một chi nhánh cho cùng số: `apps/api/test/quy-mot-cua-hang.test.ts`.
- R08 phần "một người ghi" là luật mới của Kiot (`docs/adr/ADR-0010-chuyen-doi-tung-shop.md`), không có ở OpenPOS.
- Hai đường của OpenPOS khác nhau: máy chủ cũ không cộng tiền nhận vào quỹ, đường React nối Kế toán có cộng (`transferIn`). Kiot theo đường React.
- Khoản thu, chi ghi tay (`kiot.fund.entry.*`) không gửi Kế toán: máy bán OpenPOS nối Kế toán không lập loại này, thu chi tiền mặt khác lập phiếu ở Kế toán (`open-pos@104b3075:react/src/features/quy/ketoanQuy.ts:14-17`). Kế toán chưa có khuôn nhận qua cửa này nên Kiot không tự đặt.
- OpenPOS đường React không kiểm bản đang sửa; Kiot trả 409 khi phiếu vừa được sửa ở nơi khác. OpenPOS cũ lập phiếu thay cho chi nhánh khác; Kiot chỉ cho chi nhánh trong phạm vi của người lập.
- Open POS tắt bật sổ quỹ bằng option WordPress và một bộ lọc trong mã đang ép bật cho mọi cửa hàng; Kiot có nút tắt, bật cho người sửa được cấu hình. Menu Quản lý quỹ vẫn hiện khi sổ tắt, màn nói sổ đang tắt.
