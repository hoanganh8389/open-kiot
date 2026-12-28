---
silk: bizcity_silk_thread@1
id: retail.sales-report
title: Báo cáo bán hàng của chi nhánh
intent: Mọi báo cáo bán hàng đọc cùng một sổ bán đã ghi của Kiot nên số khớp nhau: hàng trả trừ lại đúng dấu, đơn chưa thu tiền và đơn đã huỷ không lọt vào, người xem chỉ thấy chi nhánh của mình và không thấy giá vốn.
keywords: [bao-cao-ban-hang, doanh-thu, thu-tien, danh-muc, doanh-so-theo-ngay, sales-report]
version: 0.5.0
language: vi
repo: hoanganh8389/open-kiot
commit: cc9c2bae69a387a4e3b2a6ddf6489fa6ab27df10
updated: 2026-12-27
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.stock-report, retail.counter-scope]
contributors: [gh:Thuy2k, gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L4-BCB-1); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Báo cáo bán hàng của chi nhánh

## Ý định

Mọi báo cáo bán hàng đọc cùng một sổ bán đã ghi của Kiot nên số khớp nhau: hàng trả trừ lại đúng dấu, đơn chưa thu tiền và đơn đã huỷ không lọt vào, người xem chỉ thấy chi nhánh của mình và không thấy giá vốn.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Đơn còn chờ tiền và đơn đã huỷ không nằm trong báo cáo nào; ngày của báo cáo là ngày kinh doanh của phiếu | `apps/api/src/bao-cao/nap.ts` |
| R02 | Phiếu trả là dòng riêng ở ngày trả: số lượng và thành tiền ghi số dương, doanh thu ghi số âm; tổng doanh thu là bán trừ trả | `apps/api/src/bao-cao/nap.ts#dong` |
| R03 | Tổng ở chân báo cáo tính trên cả khoảng lọc, không phụ thuộc trang đang xem | `apps/api/src/bao-cao/nap.ts#dongBan` · `apps/api/src/bao-cao/ban-hang.ts` |
| R04 | Khoảng ngày thiếu, ngược hoặc quá 92 ngày tính cả hai đầu thì bị từ chối trước khi đọc sổ | `packages/retail-kernel/src/bao-cao-ban.ts#reportRangeProblem` |
| R05 | Người bị giới hạn chi nhánh chỉ xem chi nhánh của mình, làm một chi nhánh thì khỏi chọn; không báo cáo nào trả giá vốn | `apps/api/src/bao-cao/ban-hang.ts` |
| R06 | Còn nợ của phiếu là nợ lúc bán trừ phần khách đã trả sau; phiếu trả không còn nợ | `apps/api/src/bao-cao/nap.ts#phieu` |
| R07 | Báo cáo thu tiền gồm tiền thu lúc bán và phiếu thu nợ theo ngày thu; đối trừ đổi hàng và phần ghi nợ không phải tiền thu; tổng từng hình thức không đổi khi đang lọc một hình thức | `apps/api/src/bao-cao/thu-tien.ts#khoanThu` |
| R08 | Chọn nhóm hàng cha gồm mọi nhóm con cháu; không chọn nhóm nào là mọi hàng, kể cả hàng chưa phân nhóm | `packages/retail-kernel/src/bao-cao-ban.ts#expandGroups` · `packages/retail-kernel/src/bao-cao-ban.ts#groupPath` |
| R09 | Doanh số theo ngày có đủ mọi ngày trong khoảng; tỉ trọng tính trên doanh thu cả khoảng, doanh thu 0 thì tỉ trọng 0 | `packages/retail-kernel/src/bao-cao-ban.ts#dailyRows` |
| R10 | Lọc trên cột chỉ lọc các dòng của trang đang xem; khi đó chân bảng cộng các dòng đang hiện, không lọc thì lấy tổng của cả khoảng do máy chủ tính | `apps/web/src/model/report/grid.ts#footOf` · `apps/web/src/model/report/grid.ts#filterRows` |
| R11 | Xuất Excel lấy mọi trang của khoảng lọc theo đúng thứ tự; quá 20.000 dòng thì không xuất và báo thu hẹp khoảng ngày | `apps/web/src/model/report/grid.ts#loadAll` |
| R12 | Địa chỉ trang giữ khoảng ngày, loại, từ tìm và trang; giá trị lạ trở về mặc định là hôm nay, hàng bán, trang một | `apps/web/src/model/report/route.ts#queryHash` |
| R13 | Sổ chăm sóc khách hàng chỉ có dòng hàng của phiếu bán đã ghi, số lượng theo ĐVT cơ bản; địa chỉ và ngày sinh lấy từ hồ sơ khách, tên và số điện thoại là của phiếu; phải có quyền lập đơn mới xem được | `apps/api/src/bao-cao/cskh.ts` |
| R14 | Chính sách đang chạy là chương trình bật, áp ở chi nhánh, còn hiệu lực trong hôm nay theo giờ cửa hàng và có áp cho đơn lẻ; ngày cuối là ngày còn áp dụng | `apps/api/src/bao-cao/chinh-sach.ts` |
| R15 | Chương trình có luật không đọc được hoặc nêu mặt hàng không còn trong danh mục vẫn hiện, kèm câu báo lỗi, không làm hỏng cả màn | `apps/api/src/bao-cao/chinh-sach.ts` |
| R16 | Còn từ 3 ngày trở xuống là sắp hết hạn; chương trình không có ngày cuối là không thời hạn | `apps/web/src/model/report/policy.ts#expiryOf` |
| R17 | Tiền thực nhận là tiền thu lúc bán trừ tiền thật đã trả khách; phần ghi nợ và phần đối trừ đổi hàng hiện riêng, không cộng, không trừ | `apps/api/src/bao-cao/tong-quan.ts` · `apps/web/src/model/report/overview.ts#paymentRows` |
| R18 | Hàng trả tính vào kênh bán của đơn gốc, ở ngày trả; kênh chỉ có hàng trả vẫn hiện và thuần là số âm | `apps/api/src/bao-cao/tong-quan.ts` · `apps/web/src/model/report/overview.ts#channelRows` |
| R19 | Kỳ so cùng tháng trước hoặc năm trước giữ ngày cuối tháng; kỳ liền trước dài đúng bằng kỳ đang xem | `apps/web/src/model/report/overview.ts#compareRange` |
| R20 | Giờ cao điểm theo giờ cửa hàng: giờ nhiều đơn nhất, bằng nhau thì giờ nhiều tiền hơn; không có đơn thì không có giờ cao điểm | `apps/web/src/model/report/overview.ts#peakHour` |
| R21 | Điều kiện lô, kênh bán và thông tin khách bắt buộc của chương trình hiện đủ ở màn chính sách; nhiều điều kiện lô thì lô phải khớp cả | `apps/web/src/model/report/policy.ts#lotsText` · `apps/web/src/model/report/policy.ts#channelsOf` |
| R22 | Cột Ngân hàng ở báo cáo thu tiền là tài khoản đang khai cho hình thức đó: khai của chi nhánh trước, rồi khai chung; riêng QR chưa khai thì lấy tài khoản ở Cấu hình QR đã duyệt; tiền mặt để trống | `apps/api/src/bao-cao/tai-khoan-thu.ts#taiKhoanThu` · `db/migrations/0267_kiot_tai_khoan_thu.sql` |

## Ghi công

- gh:Thuy2k, gh:H-Joyy — làm ra luật trong hoanganh8389/open-pos@104b3075

## Lịch sử

- 2026-12-27: 0.5.0 thêm R22: cột Ngân hàng của báo cáo thu tiền (L4-NH), từ hoanganh8389/open-ketoan@e387cf7f4:modules/pos/api/sales-report.ts.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075; không tính là bằng chứng native (UIU-05b).
- 2026-12-27: 0.2.0 thêm R10–R12 của năm màn báo cáo (L4-BCB-2).
- 2026-12-27: 0.3.0 thêm R13–R16 của sổ chăm sóc khách hàng và chính sách bán hàng (L4-BCB-3).
- 2026-12-27: 0.3.1 thêm R21: màn chính sách ghi điều kiện lô, kênh bán, thông tin khách bắt buộc (L4-BCB-3).
- 2026-12-27: 0.4.0 thêm R17–R20 của màn Tổng quan (L4-TQ).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | negative | `apps/api/test/bao-cao-ban.test.ts` | một dòng một mặt hàng: bán, trả, tất cả; dòng trả ghi số dương nhưng doanh thu âm; đơn huỷ, đơn chờ tiền và đơn chi nhánh khác không có; tổng tính trên cả khoảng lọc |
| R01 | positive | `apps/api/test/bao-cao-ban.test.ts` | theo danh mục và theo ngày: số lượng quy về ĐVT nhỏ nhất, đã trừ hàng trả; chọn nhóm cha gồm nhóm con; ngày không bán vẫn có dòng |
| R02 | positive | `apps/api/test/bao-cao-ban.test.ts` | một dòng một mặt hàng: bán, trả, tất cả; dòng trả ghi số dương nhưng doanh thu âm; đơn huỷ, đơn chờ tiền và đơn chi nhánh khác không có; tổng tính trên cả khoảng lọc |
| R03 | positive | `apps/api/test/bao-cao-ban.test.ts` | tìm theo phiếu, mã, tên, khách trên cả khoảng; ký tự đại diện là chữ thường; chia trang nối tiếp, tổng không đổi theo trang |
| R04 | positive | `packages/retail-kernel/test/bao-cao-ban.test.ts` | 92 ngày tính cả hai đầu thì được, 93 ngày thì báo kèm số ngày; thiếu ngày, ngày không có thật, đến trước từ đều chặn |
| R04 | negative | `apps/api/test/bao-cao-ban.test.ts` | bỏ trống ngày là hôm nay; khoảng sai chặn: thiếu, ngược, quá 92 ngày |
| R05 | negative | `apps/api/test/bao-cao-ban.test.ts` | chỉ xem chi nhánh mình: chi nhánh khác 403, quản lý phải chọn chi nhánh, thiếu quyền 403, cửa hàng khác không thấy gì |
| R06 | positive | `apps/api/test/bao-cao-ban.test.ts` | một dòng một phiếu: còn nợ đã trừ phần khách trả sau; phiếu trả ghi tổng âm, không còn nợ; đơn có quà tặng tay được đánh dấu |
| R07 | positive | `apps/api/test/bao-cao-ban.test.ts` | thu tiền: mỗi hình thức một dòng, phiếu thu nợ vào ngày thu, phần ghi nợ không phải tiền thu; lọc hình thức vẫn thấy tổng mọi hình thức |
| R07 | negative | `apps/api/test/bao-cao-ban.test.ts` | đổi hàng: phần đối trừ là đã trả nhưng không phải tiền thu; dòng đi bill Z mang số bill Z; sửa hình thức thu thì báo cáo theo hình thức mới |
| R08 | positive | `packages/retail-kernel/test/bao-cao-ban.test.ts` | chọn cha lấy cả con cháu; cây xếp cha rồi con, cùng cấp theo tên có số, cha đã mất thì con lên gốc |
| R08 | negative | `packages/retail-kernel/test/bao-cao-ban.test.ts` | đường nhóm từ gốc xuống; mã lạ hiện chính mã; chưa phân nhóm là chuỗi rỗng; cha trỏ vòng không treo |
| R09 | positive | `packages/retail-kernel/test/bao-cao-ban.test.ts` | đủ mọi ngày kể cả ngày không bán; tỉ trọng trên doanh thu cả khoảng, làm tròn 2 số lẻ |
| R09 | negative | `packages/retail-kernel/test/bao-cao-ban.test.ts` | trả hàng bằng bán thì tỉ trọng 0, không chia cho 0; ngày âm giữ dấu |
| R10 | positive | `apps/web/test/report.test.ts` | chân bảng lấy tổng máy chủ của cả khoảng; đang lọc cột thì cộng các dòng đang hiện; cột SL theo ĐVT bán không cộng |
| R10 | negative | `apps/web/test/report.test.ts` | ô chữ bỏ dấu và chứa là khớp; ô số chỉ so chữ số nên gõ 150.000 vẫn khớp, gõ chữ thì không khớp dòng nào |
| R11 | positive | `apps/web/test/report.test.ts` | tải đủ mọi trang theo thứ tự; quá 20.000 dòng thì dừng ngay ở trang đầu, đúng 20.000 thì vẫn xuất |
| R12 | positive | `apps/web/test/report.test.ts` | địa chỉ giữ đủ ô lọc để F5 và quay lại vẫn đúng; phần lạ về mặc định |
| R13 | positive | `apps/api/test/chinh-sach-cskh.test.ts` | một dòng một mặt hàng đã bán, số lượng quy về ĐVT cơ bản, kèm địa chỉ và ngày sinh trong hồ sơ; phiếu trả, đơn chờ tiền và chi nhánh khác không có |
| R13 | negative | `apps/api/test/chinh-sach-cskh.test.ts` | có thông tin khách nên cần quyền lập đơn; chi nhánh khác 403; cửa hàng khác không thấy gì |
| R14 | positive | `apps/api/test/chinh-sach-cskh.test.ts` | chỉ chương trình bật, đúng chi nhánh, còn hiệu lực trong hôm nay theo giờ cửa hàng, có áp cho đơn lẻ; ưu tiên trước |
| R14 | positive | `apps/api/test/chinh-sach-cskh.test.ts` | kết thúc đúng 0 giờ thì ngày cuối là hôm trước |
| R14 | negative | `apps/api/test/chinh-sach-cskh.test.ts` | chi nhánh khác 403, thiếu quyền 403, cửa hàng khác không thấy gì |
| R15 | negative | `apps/api/test/chinh-sach-cskh.test.ts` | luật không đọc được hoặc mặt hàng không còn trong danh mục thì vẫn hiện chương trình kèm mã lỗi, không ném lỗi |
| R16 | positive | `apps/web/test/report-policy.test.ts` | hạn: còn từ 3 ngày trở xuống là sắp hết; ngày cuối ghi hết hôm nay; không có ngày cuối là không thời hạn |
| R17 | positive | `apps/web/test/overview.test.ts` | tiền thanh toán: ghi nợ và đối trừ hiện riêng, không cộng vào tiền thực nhận; chỉ trừ tiền thật đã trả khách |
| R17 | negative | `apps/api/test/tong-quan.test.ts` | hàng trả vào kênh của đơn gốc, kể cả đơn gốc của chi nhánh khác; đổi hàng thì phần đối trừ không phải tiền trả khách |
| R18 | positive | `apps/api/test/tong-quan.test.ts` | hàng trả vào kênh của đơn gốc, kể cả đơn gốc của chi nhánh khác; đổi hàng thì phần đối trừ không phải tiền trả khách |
| R18 | positive | `apps/web/test/overview.test.ts` | theo kênh: thuần trừ hàng trả, trung bình trên đơn, tỉ trọng, phần trăm so kỳ trước; kênh chỉ có ở kỳ so vẫn hiện; nhiều nhất trước |
| R19 | positive | `apps/web/test/overview.test.ts` | kỳ so sánh: tháng trước, năm trước giữ ngày cuối tháng; kỳ liền trước cùng số ngày |
| R20 | positive | `apps/web/test/overview.test.ts` | đủ 24 giờ; giờ cao điểm là giờ nhiều đơn nhất, bằng nhau thì nhiều tiền hơn; không có đơn thì không có giờ cao điểm |
| R20 | positive | `apps/api/test/tong-quan.test.ts` | theo giờ cửa hàng, theo kênh, theo chương trình kèm số quà, 10 mặt hàng bán chạy theo tiền |
| R21 | positive | `apps/web/test/report-policy.test.ts` | điều kiện lô, kênh bán, thông tin khách bắt buộc đều hiện; khai nhiều điều kiện lô thì ghi đủ; kênh lạ ghi mã |
| R21 | positive | `apps/api/test/chinh-sach-cskh.test.ts` | điều kiện lô, kênh bán và thông tin khách bắt buộc tới màn nguyên vẹn |
| R22 | positive | `apps/api/test/bao-cao-ban.test.ts` | cột Ngân hàng: tài khoản khai cho chi nhánh, chưa khai thì theo khai chung; tiền mặt để trống; QR chưa khai thì lấy cấu hình QR đã duyệt; khai trùng bị từ chối |
| R22 | positive | `apps/web/e2e/bao-cao-ban.e2e.ts` | thu tiền bán hàng: tiền thu lúc bán và thu nợ, tổng từng hình thức, bấm để lọc; Excel; bấm dòng xem đơn |

## Nguồn

- `packages/retail-kernel/src/bao-cao-ban.ts`
- `apps/api/src/bao-cao/nap.ts`
- `apps/api/src/bao-cao/thu-tien.ts`
- `apps/api/src/bao-cao/ban-hang.ts`
- `apps/web/src/model/report/route.ts`
- `apps/web/src/model/report/grid.ts`
- `apps/web/src/model/report/columns.ts`
- `apps/web/src/view/report/ReportsPage.tsx`
- `apps/api/src/bao-cao/cskh.ts`
- `apps/api/src/bao-cao/chinh-sach.ts`
- `apps/web/src/model/report/policy.ts`
- `apps/api/src/bao-cao/tong-quan.ts`
- `apps/web/src/model/report/overview.ts`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:functions/class-tgs-pos-bctk-sales-service.php`, `hoanganh8389/open-pos@104b3075:react/src/features/reports/salesFacts.ts`, `hoanganh8389/open-ketoan@e387cf7f4:modules/pos/api/sales-report.ts`, `hoanganh8389/open-pos@104b3075:react/src/features/backoffice/policyRows.ts`, `hoanganh8389/open-pos@104b3075:react/src/features/overview/overview.ts`
- `apps/api/src/bao-cao/tai-khoan-thu.ts`
- `modules/quay/tai-khoan-thu.ts`

## Khác hệ cũ

- OpenPOS trừ nợ trên phiếu theo số liệu lúc bán ở màn React và theo số còn lại ở màn PHP; Kiot theo màn PHP: Còn nợ đã trừ phần khách trả sau.
- Báo cáo thu tiền của màn React chỉ có tiền thu lúc bán; Kiot thêm phiếu thu nợ vào ngày thu.
- Đơn chờ tiền chuyển khoản chưa về không tính vào báo cáo.
- Doanh số theo ngày hỏi thẳng một khoảng ngày thay vì từng tháng.
- Tài khoản ngân hàng của hình thức thu: OpenPOS lấy ở danh mục hình thức thanh toán của Kế toán; Kiot khai ở màn Tài khoản nhận tiền, có thể khác nhau theo chi nhánh. Cả hai đều theo khai báo hiện tại, không lưu theo từng lần thu.
- Chưa có giá vốn.
- Màn Chính sách bán hàng đọc chương trình khuyến mại của Kiot, không đọc từ kế toán; Excel có số bản nhưng không có mã băm nội dung vì Kiot không lưu băm.
- Màn Tổng quan: OpenPOS bản React trừ toàn bộ tiền hàng trả vào tiền thực nhận, kể cả đơn đổi hàng; Kiot theo bản PHP, chỉ trừ tiền thật đã trả khách. Kiot đọc thẳng sổ bán, không nhớ đệm và không có số phiên bản đệm.
