---
silk: bizcity_silk_thread@1
id: retail.counter-item
title: Mặt hàng ở quầy: tìm, đơn vị bán, giá và thuế của dòng
intent: Người bán gõ hay quét thế nào cũng ra đúng mặt hàng đứng đầu, thấy đúng đơn vị và giá bán được, và dòng hàng tự biết có lên hoá đơn hay không.
keywords: [tim-hang, ma-vach, don-vi-tinh, hang-noi-bo, khai-thue, counter-item]
version: 0.8.1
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
related: [retail.bill-z, retail.line-money]
contributors: [gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new (việc L4-DANH-MUC); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-28 02:19 AM Johnny Chu - Chu Hoàng Anh] L1-SO-LE — đọc lại và ghim d7ba282d3: thêm R06, R07; nap.ts và doc.ts không đổi luật, chỉ thêm cờ bán số lẻ vào ĐVT trả ra -->

<!-- [2026-12-28 02:31 AM Johnny Chu - Chu Hoàng Anh] L1-DONG-GIO — đọc lại và ghim a2327313c: thêm R08 ở màn bán; luật máy chủ không đổi -->

<!-- [2026-12-28 04:11 AM Johnny Chu - Chu Hoàng Anh] L1-KHONG-GIA — đọc lại và ghim 49937acfe: thêm R16; luật cũ không đổi -->

<!-- [2026-12-28 10:58 AM Johnny Chu - Chu Hoàng Anh] L1-BANG-KM — đọc lại và ghim 4b603d92d: gộp main sau #271: luật hai bên giữ nguyên, chỉ xếp lại số bản -->

<!-- [2026-12-28 05:53 PM Johnny Chu - Chu Hoàng Anh] L1-HANG-LO — đọc lại và ghim 0598357ea: màn bán chặn hàng không được bán, luật không đổi -->

<!-- [2026-12-28 06:09 PM Johnny Chu - Chu Hoàng Anh] L1-HANG-LO — đọc lại và ghim 1c1014fad: gộp hai nhánh cùng ghim, luật hai bên đủ -->

<!-- [2026-12-28 06:13 PM Johnny Chu - Chu Hoàng Anh] L1-DUYET-NHOM — đọc lại và ghim 51ab2f292: màn bán có hộp duyệt nhóm, luật R13 đến R15 không đổi -->

<!-- [2026-12-28 06:42 PM Johnny Chu - Chu Hoàng Anh] L1-BANG-HANG — đọc lại và ghim b2a1cf647: thêm R17, R18; R11, R12 giữ nguyên, chỉ thêm cột HSD và Ghi chú -->

<!-- [2026-12-28 06:48 PM Johnny Chu - Chu Hoàng Anh] L1-BANG-HANG — đọc lại và ghim 53b1e480d: đã đọc phần đổi khi gộp nền; R17, R18 giữ nguyên -->

<!-- [2026-12-28 07:00 PM Johnny Chu - Chu Hoàng Anh] L1-KIEM-GIA0 — đọc lại và ghim 9f18f0d06: R17 giữ đúng lượng gốc; các luật khác không đổi -->

# Silk — Mặt hàng ở quầy: tìm, đơn vị bán, giá và thuế của dòng

## Ý định

Người bán gõ hay quét thế nào cũng ra đúng mặt hàng đứng đầu, thấy đúng đơn vị và giá bán được, và dòng hàng tự biết có lên hoá đơn hay không.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Kết quả tìm xếp: trùng mã hoặc mã vạch, mã bắt đầu bằng chuỗi gõ, tên đủ mọi từ (tên bắt đầu bằng từ đầu đứng trước), rồi mã có chứa; không phân biệt dấu và hoa thường, mặc định tối đa 20 dòng | `apps/api/src/ban-hang/doc.ts#findItems` |
| R02 | Một mặt hàng có nhiều mã vạch, kể cả một ô ghi nhiều mã cách nhau bằng dấu gạch chéo: quét mã nào cũng khớp tuyệt đối, thiếu số thì không | `apps/api/src/ban-hang/doc.ts#findItems` |
| R03 | Đơn vị bán được gồm đơn vị gốc và các đơn vị đang dùng; chưa khai đơn vị nào thì chỉ có đơn vị gốc theo giá niêm yết | `apps/api/src/ban-hang/nap.ts#loadItemHeads` |
| R04 | Hàng nội bộ bán 0đ ở mọi đơn vị, bỏ qua giá đã khai | `apps/api/src/ban-hang/nap.ts#loadItemHeads` · `db/migrations/0262_kiot_hang_noi_bo.sql` |
| R05 | Dòng lên hoá đơn chỉ khi mặt hàng vừa gửi lên thuế vừa khai thuế; hàng nội bộ thì không | `apps/api/src/ban-hang/nap.ts#loadItemHeads` |
| R06 | Đơn vị bán xếp theo tỉ lệ tăng dần, đơn vị đánh dấu bán chính đứng đầu và được chọn sẵn; chưa đánh dấu hoặc đơn vị chính chưa có giá thì chọn đơn vị nhỏ nhất có giá; đơn vị chưa có giá vẫn có trong danh sách | `apps/api/src/ban-hang/nap.ts#loadItemHeads` · `apps/api/src/actions/ban-hang-doc.ts#saleSearchItemsAction` |
| R07 | Đơn vị nhận ra bằng tên, không bằng tỉ lệ: hai đơn vị cùng tỉ lệ giữ giá riêng, tên lạ thì từ chối | `apps/api/src/ban-hang/nap.ts#loadItemHeads` |
| R08 | Mặt hàng đánh dấu không được bán (vật tư, tài sản): tìm vẫn thấy kèm dấu; báo giá và chốt đơn chặn, kể cả khi là quà; luôn được xuất điều chỉnh dù ô cho xuất đang tắt | `packages/retail-kernel/src/quote.ts#quoteSale` · `apps/api/src/ban-hang/nap.ts#loadItemHeads` · `db/migrations/0247_kiot_hang_khong_ban.sql` |
| R09 | Tên đơn vị gửi lên so đúng từng chữ trước, rồi không phân biệt hoa thường và khoảng trắng hai đầu; đơn lưu tên của danh mục; tên lạ thì từ chối | `packages/retail-kernel/src/price-list.ts#findUnit` |
| R10 | Số lượng chỉ được lẻ, tối đa 3 chữ số, khi cửa hàng bật bán số lẻ (mặc định tắt) và đúng ĐVT đó được đánh dấu; còn lại chỉ số nguyên. Chỉ xét lúc báo giá và lập đơn mới: đơn đã lập vẫn trả, đổi, thu nợ được, gửi lại cùng khoá ra kết quả cũ | `apps/api/src/ban-hang/so-le.ts#assertQtyDecimals` · `db/migrations/0310_kiot_dvt_so_le.sql` |
| R11 | Đổi ĐVT giữ số lượng đã gõ; đang lẻ mà ĐVT mới chỉ bán số nguyên thì làm tròn xuống, tối thiểu 1, và báo. Dòng đang lẻ vượt tồn thì kẹp xuống tới 3 chữ số lẻ, không hạ ĐVT | `packages/retail-kernel/src/so-le.ts#qtyForUnit` · `apps/web/src/model/sale/verify.ts#verifyCart` |
| R12 | Hàng trong giỏ mất thuế suất hoặc mất giá thì ghi ngay ở dòng đó (chưa khai, 0 · chưa khai giá), nêu có bao nhiêu mã chưa khai thuế, và không thanh toán được | `apps/web/src/controller/sale/useUntaxed.ts#useUntaxed` · `apps/web/src/view/sale/LinesTable.tsx#LinesTable` |
| R13 | Cây nhóm hàng ở quầy chỉ gồm nhóm có hàng, nhóm cha đếm cả nhóm con; chi nhánh chọn được nhóm nào hiện, không chọn thì hiện mọi nhóm; nhóm lạ thì từ chối cả lần lưu | `packages/retail-kernel/src/browse.ts#browseTree` · `apps/api/src/duyet-nhom/actions.ts#shownGroupsSetAction` · `db/migrations/0303_kiot_nhom_hien_o_quay.sql` |
| R14 | Duyệt theo nhóm gồm nhóm con: hàng chiến lược (mặc định), dưới 24 tháng, tất cả; tồn nhiều đứng trước rồi theo tên; hàng không được bán không có trong danh sách | `apps/api/src/duyet-nhom/nap.ts#browse` |
| R15 | Bán chạy xếp theo số lượng đơn vị gốc bán ở chi nhánh từ 0 giờ của mốc, không đếm quà, đơn huỷ, đơn chờ tiền. Tồn lâu là hàng còn tồn quá 3 hoặc 7 ngày chưa bán, đọng vốn nhiều đứng trước; quá 180 ngày coi như chưa bán lần nào | `apps/api/src/duyet-nhom/nap.ts#browse` · `packages/retail-kernel/src/browse.ts#idleItems` |
| R16 | Mặt hàng không gửi lên thuế mà chưa khai giá thì bán 0đ như một dòng thường, đã khai thì theo giá khai. Hàng gửi thuế chưa khai giá thì không bán; khai giá 0 thì quầy coi như chưa có giá và không thêm vào giỏ | `packages/retail-kernel/src/sell-price.ts#sellPriceOf` · `packages/retail-kernel/src/sell-price.ts#counterPriceOf` |
| R17 | Kiểm giỏ trước khi thu tiền: ĐVT không còn trong bảng giá thì chuyển sang ĐVT bán chính và giữ đúng lượng gốc, ĐVT chính không chia đúng thì lấy ĐVT lớn nhất chia đúng; tồn không đủ một ĐVT thì hạ về ĐVT lớn nhất còn bán được; chỉ báo đổi giá khi vẫn cùng ĐVT và chênh từ 1đ | `apps/web/src/model/sale/verify.ts#verifyCart` |
| R18 | Bảng hàng ở quầy đủ 13 cột theo thứ tự của OpenPOS; ô HSD để gạch, lý do quà và lý do hạ quà nằm ở cột Ghi chú | `apps/web/src/view/sale/LinesTable.tsx#LinesTable` |

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-pos@104b3075

## Lịch sử

- 2026-12-28: 0.8.1, R17 giữ đúng lượng gốc khi ĐVT bán chính không chia đúng (L1-KIEM-GIA0).
- 2026-12-28: 0.8.0, thêm R17, R18 (L1-BANG-HANG) từ hoanganh8389/open-pos@104b3075:react/packages/pos-core/src/verify.ts:80-119 và LegacyCartTable.tsx:411; hồi cứu, không tính là bằng chứng native (UIU-05b).
- 2026-12-28: 0.6.0, thêm R13–R15 (L3-DANH-MUC-BAN) từ hoanganh8389/open-pos@104b3075:functions/ajax/class-tgs-pos-ajax-product.php:266-1290; hồi cứu, không tính là bằng chứng native (UIU-05b).
- 2026-12-28: 0.5.0, thêm R08, R09 (L3-QUET-MAY-CHU).
- 2026-12-27: 0.2.0, thêm R06, R07 (L4-DVT) từ hoanganh8389/open-pos@104b3075:react/packages/pos-core/src/units.ts.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075; không tính là bằng chứng native (UIU-05b).
- 2026-12-28: 0.3.0 thêm R10, R11 (L1-SO-LE) từ hoanganh8389/open-pos@104b3075.
- 2026-12-28: 0.4.0 thêm R12 (L1-DONG-GIO) từ hoanganh8389/open-pos@104b3075.
- 2026-12-28: 0.5.0 thêm R16 (L1-KHONG-GIA) từ hoanganh8389/open-pos@104b3075.

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/hang-o-quay.test.ts` | trùng mã, rồi mã bắt đầu bằng chuỗi gõ, rồi tên đủ mọi từ và tên bắt đầu bằng từ đầu đứng trước; không phân biệt hoa thường, dấu, thứ tự từ |
| R01 | positive | `apps/api/test/hang-o-quay.test.ts` | mặc định tối đa 20 dòng |
| R02 | positive | `apps/api/test/hang-o-quay.test.ts` | mặt hàng có nhiều mã vạch: quét mã nào cũng ra đúng hàng, kể cả khi một ô ghi hai mã cách nhau "/"; gõ thiếu số không phải là khớp |
| R03 | positive | `apps/api/test/hang-o-quay.test.ts` | ĐVT bán được gồm ĐVT gốc và các ĐVT đã khai kèm giá riêng; chưa khai ĐVT nào thì chỉ có ĐVT gốc theo giá niêm yết |
| R04 | positive | `apps/api/test/hang-o-quay.test.ts` | hàng nội bộ bán 0đ ở mọi ĐVT dù đã khai giá hay chưa, dòng không lên hoá đơn; bán chung với hàng thường được |
| R05 | negative | `apps/api/test/hang-o-quay.test.ts` | dòng lên hoá đơn chỉ khi vừa Gửi lên thuế vừa Khai thuế; bỏ một trong hai thì vẫn thu tiền nhưng không lên hoá đơn |
| R01 | positive | `apps/web/e2e/tim-hang.e2e.ts` | tìm bỏ dấu, theo từng từ, đúng thứ tự; mã vạch nào của mặt hàng cũng quét được; nội bộ 0đ ở mọi ĐVT; bỏ khai thuế thì không lên hoá đơn |
| R06 | positive | `apps/api/test/hang-o-quay.test.ts` | ĐVT xếp theo tỉ lệ tăng dần, ĐVT bán chính đứng đầu; ĐVT chưa có giá vẫn có trong danh sách; thêm lại cùng tên là sửa, không thành hai dòng |
| R06 | positive | `apps/web/e2e/tim-hang.e2e.ts` | ĐVT bán chính được chọn sẵn khi quét; đổi sang ĐVT khác thì giá theo ĐVT đó; chưa đánh dấu thì chọn ĐVT nhỏ nhất có giá |
| R07 | negative | `apps/api/test/hang-o-quay.test.ts` | hai ĐVT cùng tỉ lệ có giá riêng: bán theo tên nào lấy đúng giá tên đó; tên lạ thì từ chối chứ không đoán theo tỉ lệ |
| R08 | negative | `apps/api/test/hang-o-quay.test.ts` | mã không được bán: vẫn tìm thấy kèm dấu; báo giá và chốt đơn đều chặn, kể cả là quà; tồn không đổi; vẫn xuất điều chỉnh được dù đã tắt ô cho xuất |
| R09 | positive | `apps/api/test/hang-o-quay.test.ts` | tên ĐVT gửi lên khác hoa thường hoặc thừa khoảng trắng vẫn ra đúng ĐVT, đơn lưu tên của danh mục; tên lạ thì báo |
| R13 | positive | `apps/api/test/duyet-nhom.test.ts` | cây nhóm: nhóm cha đếm cả hàng của nhóm con, nhóm chưa có hàng không hiện; chủ chọn nhóm nào thì quầy chi nhánh đó chỉ thấy nhóm ấy, bỏ chọn hết thì thấy lại cả |
| R13 | negative | `apps/api/test/duyet-nhom.test.ts` | chọn nhóm hiện: mã lạ, chi nhánh lạ, thu ngân đều bị từ chối, lựa chọn cũ giữ nguyên |
| R13 | positive | `packages/retail-kernel/test/browse.test.ts` | đã chọn nhóm hiện: chỉ còn nhóm đó và nhóm con; chọn riêng nhóm con thì nó đứng ở gốc; mã không còn thì bỏ qua |
| R14 | positive | `apps/api/test/duyet-nhom.test.ts` | hàng của nhóm: tồn nhiều đứng trước, gồm nhóm con, chia trang; hàng không được bán không có; cùng tồn, ĐVT, giá với tìm hàng |
| R14 | positive | `apps/api/test/duyet-nhom.test.ts` | mặc định là hàng chiến lược: chỉ mặt hàng thuộc nhóm chiến lược đang dùng; dưới 24 tháng theo danh sách đã khai |
| R14 | negative | `apps/api/test/duyet-nhom.test.ts` | chi nhánh khác, cửa hàng khác không xem được hàng của quầy này; bộ lọc lạ bị từ chối |
| R15 | positive | `apps/api/test/duyet-nhom.test.ts` | bán chạy và tồn lâu: đếm theo chi nhánh của quầy, không đếm quà và đơn huỷ; mốc ngày tính từ 0 giờ; hàng vừa bán không nằm trong tồn lâu |
| R15 | negative | `packages/retail-kernel/test/browse.test.ts` | tồn lâu: đủ đúng số ngày chưa tính, quá một ngày mới tính; đọng vốn nhiều đứng trước, bằng nhau thì chưa bán lần nào đứng trước; chưa có giá thì xuống cuối; hết tồn thì bỏ |
| R10 | positive | `apps/api/test/ban-so-le.test.ts` | chỉ khi cửa hàng bật và ĐVT được đánh dấu thì bán lẻ được, tối đa 3 chữ số lẻ; còn lại chỉ số nguyên |
| R10 | positive | `apps/api/test/ban-so-le.test.ts` | đơn đã có số lẻ vẫn xem để in, trả, đổi, thu nợ được sau khi tắt; đơn mới trong phiếu đổi thì phải số nguyên |
| R10 | negative | `apps/api/test/ban-so-le.test.ts` | gửi lại cùng khoá sau khi tắt công tắc thì trả kết quả cũ, không báo lỗi, không bán lần hai |
| R10 | positive | `apps/web/e2e/so-le.e2e.ts` | mặc định chỉ gõ được số nguyên; chủ đánh dấu Kg và bật thì bán 0,3 Kg ra đúng tiền, Gam vẫn số nguyên |
| R11 | positive | `packages/retail-kernel/test/so-le.test.ts` | sang ĐVT không bán số lẻ thì bỏ phần lẻ, tối thiểu 1; được bán số lẻ hoặc đang nguyên thì giữ |
| R11 | positive | `apps/web/test/verify.test.ts` | kẹp theo tồn tới 3 chữ số lẻ, không hạ ĐVT; dòng số nguyên vẫn hạ ĐVT như cũ |
| R11 | positive | `apps/web/e2e/so-le.e2e.ts` | tồn không đủ thì kẹp số lẻ mà không hạ ĐVT; tắt công tắc lúc giỏ đang lẻ thì phải gõ lại số nguyên mới bán được |
| R12 | detects | `apps/web/e2e/dong-gio.e2e.ts` | hai mã trong giỏ vừa mất thuế suất: đếm đúng hai mã, cột thuế ghi chưa khai ở đúng dòng; khai lại thì bán được; ĐVT mất giá thì ghi chưa khai giá |
| R16 | positive | `packages/retail-kernel/test/quote.test.ts` | mã không gửi thuế chưa khai giá thì bán 0đ, đã khai thì theo giá khai; hàng gửi thuế khai giá 0 ở quầy là chưa có giá |
| R16 | negative | `apps/api/test/hang-o-quay.test.ts` | mã không gửi thuế chưa khai giá: hiện 0đ và bán kèm được; hàng gửi thuế chưa khai giá hoặc khai giá 0 thì hiện chưa có giá, chưa khai giá thì máy chủ từ chối |
| R16 | positive | `apps/web/e2e/tim-hang.e2e.ts` | mã không gửi thuế chưa khai giá vẫn vào giỏ 0đ và bán được; hàng gửi thuế khai giá 0 thì không vào giỏ; mã đó vừa phải gửi thuế thì không thanh toán được |
| R08 | negative | `apps/web/test/sale-cart.test.ts` | mặt hàng không được bán thì chặn trước mọi lý do khác, kể cả khi đủ thuế, giá và tồn |
| R08 | negative | `apps/web/e2e/hang-lo.e2e.ts` | mặt hàng không được bán: tìm vẫn thấy kèm ghi chú, không thêm được vào giỏ; bị cấm lúc đang ở giỏ thì tô dòng đó và không bán |
| R13 | positive | `apps/web/e2e/duyet-nhom.e2e.ts` | duyệt nhóm: nhóm cha gồm nhóm con, bấm món thì vào giỏ và hộp vẫn mở, hết hàng thì báo; phím bán hàng không chạy sau hộp; đóng hộp thì con trỏ về ô tìm |
| R14 | positive | `apps/web/test/browse.test.ts` | mở ra là hàng chiến lược của mọi nhóm; đổi nhóm, bộ lọc, mốc thì về trang 1; mỗi bộ lọc có mốc riêng, đúng mốc máy chủ biết |
| R15 | positive | `apps/web/e2e/duyet-nhom.e2e.ts` | Bán chạy và Tồn lâu có mốc riêng; mất mạng thì báo và thử lại được |
| R17 | positive | `apps/web/test/verify.test.ts` | đổi giá, đổi thuế: báo cũ và mới; ĐVT mất khỏi bảng giá thì chuyển ĐVT bán chính, giữ lượng gốc |
| R17 | positive | `apps/web/test/verify.test.ts` | một thùng mà tồn còn 3 lon thì bán 3 lon; tồn 35 thì xuống lốc, lấy số lốc nguyên còn đủ |
| R17 | negative | `apps/web/test/verify.test.ts` | chỉ báo đổi giá khi vẫn cùng ĐVT và chênh từ 1đ; hạ ĐVT thì không báo giá |
| R18 | positive | `apps/web/e2e/bang-hang.e2e.ts` | bảng hàng đủ 13 cột đúng thứ tự: dòng bán, dòng quà tay có lý do ở cột Ghi chú; màn hẹp vẫn xoá được dòng |
| R17 | detects | `apps/web/test/verify.test.ts` | ĐVT mất mà ĐVT bán chính không chia đúng lượng gốc thì lấy ĐVT lớn nhất chia đúng; không bao giờ tăng hay giảm lượng gốc |
| R16 | positive | `apps/web/test/verify.test.ts` | hàng bán giá 0 (nội bộ, không gửi thuế): không chặn vì giá, vẫn kẹp theo tồn và chặn khi hết |

## Nguồn

- `apps/api/src/ban-hang/doc.ts`
- `apps/api/src/ban-hang/nap.ts`
- `apps/api/src/ban-hang/so-le.ts`
- `packages/retail-kernel/src/so-le.ts`
- `db/migrations/0310_kiot_dvt_so_le.sql`
- `db/migrations/0262_kiot_hang_noi_bo.sql`
- `apps/api/src/actions/ban-hang-doc.ts`
- `packages/retail-kernel/src/price-list.ts`
- `packages/retail-kernel/src/browse.ts`
- `apps/api/src/duyet-nhom/nap.ts`
- `apps/api/src/duyet-nhom/actions.ts`
- `db/migrations/0303_kiot_nhom_hien_o_quay.sql`
- `db/migrations/0247_kiot_hang_khong_ban.sql`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:functions/class-tgs-pos-material-policy.php`, `hoanganh8389/open-pos@104b3075:react/packages/pos-core/src/units.ts`, `hoanganh8389/open-pos@104b3075:react/src/features/catalog/searchCatalog.ts`, `hoanganh8389/open-pos@104b3075:react/src/features/catalog/productUnits.ts`, `hoanganh8389/open-pos@104b3075:react/src/features/cart/cartLogic.ts`

## Khác hệ cũ

- OpenPOS tìm trên danh mục tải về máy; Kiot tìm ở máy chủ (ADR-0007: chưa bán khi mất kết nối máy chủ), nên giá và tồn trong gợi ý luôn là số hiện tại.
- Kiot còn tìm được khi chuỗi gõ nằm giữa mã hàng hoặc giữa mã vạch; các dòng đó đứng sau cùng.
- Quà của chương trình dùng mặt hàng không khai thuế: OpenPOS không xét ô Khai thuế khi cảnh báo quà còn gửi thuế; Kiot chỉ có một cờ cho dòng nên không cảnh báo.
- OpenPOS đổi dòng quy đổi có tỉ lệ nhỏ hơn 1 thành nghịch đảo và xét tỉ lệ khi không tên nào khớp; Kiot giữ đúng tỉ lệ của danh mục và chỉ nhận theo tên.
- ĐVT mất mà ĐVT bán chính lớn hơn lượng gốc: OpenPOS để dòng số lẻ (0,33 thùng); máy chủ Kiot không nhận số lẻ ở ĐVT đó nên Kiot lấy ĐVT nhỏ hơn chia đúng.
- OpenPOS chọn đơn vị bán chính cả khi chưa có giá rồi chặn; Kiot chuyển sang đơn vị nhỏ nhất có giá.
- OpenPOS lấy dấu cấm bán từ HTsoft (loại hàng 5), cửa hàng con kế thừa cài đặt của cửa hàng mẹ; Kiot đánh dấu trên từng mặt hàng ở màn Thuế suất mặt hàng, dùng chung cho mọi chi nhánh.
<!-- [2026-12-28 02:12 AM Johnny Chu - Chu Hoàng Anh] L3-DANH-MUC-BAN -->
- Duyệt theo nhóm: OpenPOS nhớ tạm kết quả 1 tới 5 phút, Kiot đọc thẳng nên bán xong là thấy. Hàng chiến lược của OpenPOS là cờ theo dõi lô, Kiot là mặt hàng thuộc nhóm chiến lược đang dùng. Doanh thu bán chạy là tiền thật của dòng, không phải giá hiện tại nhân số lượng.
- Bán số lẻ: OpenPOS chỉ khoá ở ô gõ, dòng đang lẻ khi tắt công tắc vẫn đi tiếp; Kiot chặn cả ở máy chủ nên lúc kiểm giỏ bỏ phần lẻ và báo thu ngân. Ô được gõ số lẻ hiện số không ngăn hàng nghìn, vì chấm và phẩy đều đọc là dấu thập phân.
- ĐVT chưa khai giá: OpenPOS bán giá 0 và ghi chú, Kế toán mới chặn; Kiot chặn ngay từ báo giá.
