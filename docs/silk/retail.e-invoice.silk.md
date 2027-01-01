---
silk: bizcity_silk_thread@1
id: retail.e-invoice
title: Hoá đơn điện tử của đơn bán tại cửa hàng
intent: Hoá đơn khai đúng số khách đã trả, đúng người mua, và không khai hàng không gửi thuế; thiếu thông tin thì báo đúng ô phải sửa trước khi phát hành.
keywords: [hoá đơn điện tử, HĐĐT, mã số thuế, người mua, số khai, e-invoice, bill Z]
version: 0.12.0
language: vi
repo: hoanganh8389/open-kiot
commit: 7e96d5e8c6d24290b880fbca3d38e96c39d45120
updated: 2027-01-01
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.line-money, retail.bill-z]
contributors: [gh:H-Joyy]
---

<!-- [2026-12-27 05:09 PM Johnny Chu - Chu Hoàng Anh] P5-HDDT; trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 07:10 PM Johnny Chu - Chu Hoàng Anh] L1-HOA-DON — đọc lại và ghim da519e29b: màn bán dùng R07, R08; luật không đổi -->

<!-- [2026-12-27 10:05 PM Johnny Chu - Chu Hoàng Anh] L1-HOA-DON — đọc lại và ghim 4fb8cbcc9: gộp bản 0.4.1 của main, mã máy chủ không đổi thêm; thêm ba ca sau thu tiền ở màn bán -->

<!-- [2026-12-27 11:33 PM Johnny Chu - Chu Hoàng Anh] L1-HOA-DON — đọc lại và ghim 30e1d61c1: gộp main (PDF, email, tra MST của #189); nhánh này chỉ gắn hộp vào màn bán, câu luật giữ nguyên. -->

<!-- [2026-12-27 11:37 PM Johnny Chu - Chu Hoàng Anh] L1-HOA-DON — đọc lại và ghim 23960fa5a: gộp main bản 0.6.0 (hàng dưới 24 tháng); hộp sau thu tiền dùng chung bước xác nhận mới, câu luật giữ nguyên. -->

<!-- [2026-12-28 12:50 AM Johnny Chu - Chu Hoàng Anh] L1-HOA-DON — đọc lại và ghim f54644d48: gộp main bản 0.7.0; hộp sau thu tiền không đổi luật. -->

# Silk — Hoá đơn điện tử của đơn bán tại cửa hàng

## Ý định

Hoá đơn khai đúng số khách đã trả, đúng người mua, và không khai hàng không gửi thuế; thiếu thông tin thì báo đúng ô phải sửa trước khi phát hành.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Số khai một dòng tính theo ĐVT bán: đơn giá chưa thuế 2 số lẻ, tiền chưa thuế là đơn giá nhân số lượng tròn đồng, gồm thuế đúng bằng số khách trả, thuế nhận phần lệch; có thể lệch sổ sách 1 đồng tiền hàng | `packages/retail-kernel/src/hoa-don.ts#invoiceLine` |
| R02 | Hàng thuế 0% hoặc không chịu thuế thì đơn giá làm tròn lên, hoá đơn không khai thấp hơn số đã thu | `packages/retail-kernel/src/hoa-don.ts#invoiceLine` |
| R03 | Có mã số thuế thì phải có tên người mua thật và địa chỉ; mã 12 số phải có email; không có mã thì không đòi gì; xét theo thứ tự ô để sửa từ trên xuống | `packages/retail-kernel/src/hoa-don.ts#buyerProblem` |
| R04 | Hàng không gửi thuế, quà của hàng dưới 24 tháng và quà cả đơn khi đơn có hàng đó thì không lên hoá đơn và không bật lại được; dòng có tiền luôn lên; quà chưa rõ hàng chính thì không tự bỏ | `packages/retail-kernel/src/hoa-don.ts#reviewLine` |
| R05 | Mỗi đơn một bản ghi hoá đơn, một mã giao dịch dùng mãi. Lần gọi trước chưa rõ kết quả thì tra theo mã đó trước, có rồi thì lấy số đó; chưa tra được thì không phát hành thêm, không cho sửa nội dung | `apps/api/src/hoa-don/gui.ts#issueStep` |
| R06 | Hoá đơn đã có số mà cơ quan thuế chưa nhận thì gửi lại chỉ gửi thuế, không phát hành lại, không sửa được người mua và dòng | `apps/api/src/hoa-don/ghi.ts#nextOf` |
| R07 | Một cửa hàng chỉ một nơi phát hành: Kiot, Kế toán, hoặc chưa dùng. Kế toán phát hành thì Kiot chỉ lưu người mua và dòng bỏ. Xét lại đúng lúc sắp phát hành | `apps/api/src/hoa-don/gui.ts#stopReason` |
| R08 | Bấm phát hành trả về ngay, phần gọi nhà cung cấp chạy ngầm; mỗi lời gọi có hạn chờ, quá hạn coi là chưa rõ kết quả và không giữ chân cửa hàng khác; đơn không còn dòng phải khai thì không gửi; dòng có tiền không bỏ được | `apps/api/src/hoa-don/actions.ts#einvoiceIssueAction` |
| R09 | Nhà cung cấp giả lập không bao giờ dùng ở bản chạy thật | `apps/api/src/hoa-don/nha-cung-cap.ts#defaultProvider` |
| R10 | Khách trả hàng thì hoá đơn điều chỉnh giảm đúng tiền hoàn của phiếu đó; phiếu làm khách nhận lại đủ số đã trả thì nhận hết phần còn lại của dòng, nên trả hết hàng là hoá đơn về 0 cả tiền hàng lẫn thuế. Phiếu nào gửi trước cũng ra cùng số | `packages/retail-kernel/src/hoa-don-dieu-chinh.ts#invoiceReductions` |
| R11 | Trả hàng không chờ và không tự gửi hoá đơn: người dùng xem trước rồi bấm. Mỗi phiếu trả một hoá đơn điều chỉnh; hoá đơn gốc được cơ quan thuế nhận rồi mới gửi được; đơn gốc chưa xuất hoá đơn hoặc hàng trả không có trên hoá đơn thì không điều chỉnh | `apps/api/src/hoa-don/dieu-chinh.ts#einvoiceAdjustmentIssueAction` |
| R12 | Hoá đơn đã lập tay bên nhà cung cấp: tra số đó có thật mới gắn vào đơn, không gửi lại; khác tổng tiền thì gắn và nhắc. Tra theo mã giao dịch chỉ đọc, không bao giờ phát hành | `apps/api/src/hoa-don/gui.ts#searchStep` |
| R13 | Một số hoá đơn chỉ thuộc một chứng từ của cửa hàng. Nhà cung cấp trả đúng số đã ghi ở chứng từ khác thì dừng ở lỗi, nói rõ số và chứng từ đang giữ; hoá đơn đó có thật nên gửi lại chỉ tra, không phát hành thêm | `apps/api/src/hoa-don/ghi.ts#numberHolder` |
| R14 | Tự ghi số thay thế hoặc sửa ngày cần quyền riêng và lý do; nhật ký giữ số cũ, số mới; ngày bán của đơn không đổi | `apps/api/src/hoa-don/sua-so.ts#einvoiceAmendAction` |
| R15 | Hoá đơn bán vừa được cơ quan thuế nhận thì tự gửi cho khách một lần, email trống thì thôi, hoá đơn điều chỉnh thì không; thư hỏng không đổi trạng thái hoá đơn mà báo ở hộp để gửi tay | `apps/api/src/hoa-don/gui.ts#mailBuyer` |
| R16 | Gửi tay cho nhiều địa chỉ: bỏ trùng, sai một địa chỉ thì không gửi cho ai; chỉ khi hoá đơn đã được cơ quan thuế nhận | `apps/api/src/hoa-don/giay.ts#einvoiceEmailAction` |
| R17 | Bản PDF là của nhà cung cấp, Kiot không tự vẽ; phiếu trả chỉ xem được qua đúng đơn gốc của nó | `apps/api/src/hoa-don/giay.ts#einvoicePdfAction` |
| R18 | Tra mã số thuế: mã chi nhánh tra theo 10 số đầu, căn cước không đem tra, chỉ nhớ kết quả tra ra trong 24 giờ; tra không được thì gõ tay, không bao giờ chặn gửi hoá đơn | `apps/api/src/hoa-don/tra-mst.ts#lookupTaxpayer` |
| R19 | Hàng dưới 24 tháng khai theo mã, dùng chung mọi chi nhánh; một mã lạ thì không ghi mã nào. Quà của chương trình khai theo mặt hàng thì xét đúng mặt hàng làm phát sinh quà; quà cả đơn, quà tay, quà đổi điểm thì xét cả đơn; quà tự nó dưới 24 tháng không làm đơn thành đơn dưới 24 tháng | `apps/api/src/hoa-don/duoi-24.ts#ageView` |
| R20 | Đơn có hàng bán dưới 24 tháng do Kiot phát hành thì phải xác nhận lần hai mới gửi; Kế toán phát hành thì không hỏi | `apps/api/src/hoa-don/actions.ts#einvoiceIssueAction` |
| R21 | Hoá đơn đã gửi hoặc chưa rõ kết quả thì hiện đúng dòng đã gửi, dù danh sách mã đổi sau đó | `apps/api/src/hoa-don/xem-truoc.ts#isFrozen` |
| R22 | Kế toán phát hành thì máy bán không có màn Gửi thuế: mục trên đầu trang ẩn, mở thẳng địa chỉ thì về màn bán; nơi phát hành đổi ở Thiết lập, kèm lý do | `apps/api/src/cua-hang/thong-tin-in.ts` · `apps/web/src/view/einvoice/EinvoicesPage.tsx` |
| R23 | Hộp hoá đơn kèm chứng từ gốc: phiếu bán đủ giờ, khách, thu ngân, thanh toán, hàng không gửi thuế ở bill Z riêng; phiếu trả đủ mọi dòng khách trả dù không có trên hoá đơn | `apps/api/src/hoa-don/actions.ts#einvoiceGetAction` · `apps/web/src/view/einvoice/DocCard.tsx` |
| R24 | Việc làm được với một hoá đơn theo trạng thái là do máy chủ cho; đã có số thì xem PDF, sửa số, xong hẳn mới gửi email; lỗi vì người mua thì sửa ô rồi gửi, không có nút gửi lại y nguyên. Gửi lại không nói gì thêm thì dùng đúng dòng và người mua lần đầu | `apps/web/src/model/einvoice/api.ts#docActions` · `apps/api/src/hoa-don/actions.ts#einvoiceRetryAction` |
| R25 | Trước khi gửi, người bán thấy bản xem trước theo đúng ô đang gõ và dòng đang chọn; có mã số thuế mà chưa có tên người mua thật thì bản xem trước nói thiếu tên | `apps/web/src/model/einvoice/api.ts#previewBuyer` |
| R26 | Không gọi nhà cung cấp trong giao dịch cơ sở dữ liệu: gửi email tay chỉ ghi việc rồi vòng nền gửi; PDF và tra mã số thuế chờ ngắn, chưa xong thì trả lời đang làm và lần hỏi sau đọc kết quả | `apps/api/src/hoa-don/thu.ts#sendMails` · `apps/api/src/hoa-don/cho-ngan.ts#shortWait` |
| R27 | Không rõ thư đã đi hay chưa (nhà cung cấp không trả lời, tiến trình chết) thì không tự gửi lại, báo người bán hỏi khách trước | `apps/api/src/hoa-don/thu.ts#sendMails` |
| R28 | Mã bill Z trên giấy dẫn về đơn bán gốc: tìm bằng mã đó ra đúng một đơn, cột Ghi chú nói đó là phiếu mã Z, không lên hoá đơn | `apps/api/src/hoa-don/doc.ts#einvoiceListAction` · `apps/web/src/model/einvoice/api.ts#relatedKey` |
| R29 | Đơn đã đóng vì lỗi kỹ thuật thì vẫn chưa có hoá đơn và gửi lại được từ màn Đơn hàng hoặc màn Gửi thuế; đơn đã có số thì xem PDF ngay từ chi tiết đơn | `apps/web/src/view/orders/OrderTax.tsx#OrderTax` |
| R30 | Quà không rõ của hàng nào (hàng chính đã ghi không có trong đơn, hoặc quà không có chương trình, lý do hay phần thưởng) thì không tự bỏ khỏi hoá đơn, kể cả khi đơn có hàng dưới 24 tháng; hộp hoá đơn nêu tên dòng để người lập tự quyết. Đã gửi hoặc đơn đã khoá thì thôi báo | `apps/api/src/hoa-don/duoi-24.ts#ageOf` · `apps/api/src/hoa-don/xem-truoc.ts` |
| R31 | Hoá đơn lỗi còn dòng đã sang bill Z thì không gửi lại nguyên bản cũ: không có nút Gửi lại, máy chủ từ chối, việc đang chờ thì dừng trước khi gọi nhà cung cấp; lập lại từ các dòng còn phải khai. Lần gửi trước chưa rõ kết quả thì vẫn tra trước, có hoá đơn thì nhận số đó | `apps/api/src/hoa-don/xem-truoc.ts#staleZ` · `apps/api/src/hoa-don/gui.ts#stopReason` · `apps/api/src/hoa-don/actions.ts#einvoiceRetryAction` |

## Khác biệt đã biết

- POS cũ tính số thực rồi bù sai số; Kiot tính số nguyên. 3.000 dòng do mã PHP của hệ cũ tính ra cùng số.
- Hàng không gửi thuế mà có thu tiền cũng không lên hoá đơn (như `hoanganh8389/open-ketoan:sales.no-invoice-lines`); POS cũ chỉ cho mã này đi với giá 0 đồng.
- Mới có nhà cung cấp giả lập, chưa nối nhà cung cấp thật nào. PDF, email và tra mã số thuế cũng chỉ chạy với bản giả lập. Quà của hàng dưới 24 tháng chỉ bị bỏ khỏi hoá đơn; chưa tự tách sang bill Z lúc chốt đơn như hệ cũ. Quà do nhiều mặt hàng cùng làm phát sinh thì chỉ cần một mặt hàng dưới 24 tháng là bị bỏ; hệ cũ gắn mỗi quà với một dòng hàng.
- Hệ cũ hỏi một mật khẩu chung khi nhập hoá đơn thay thế hoặc sửa ngày; Kiot dùng quyền `kiot:hoa-don-sua` và bắt ghi lý do.
- Ở hệ cũ tra theo mã giao dịch là một nút riêng do người bấm; Kiot tự tra trước mỗi lần gửi lại.
- Cửa hàng đổi nơi phát hành sang Kế toán sau khi Kiot đã phát hành thì Kế toán chưa được báo là đơn đã có hoá đơn.
- Hệ cũ để máy bán gửi email và tra mã số thuế thẳng từ trình duyệt khi máy chủ hỏng; Kiot chỉ làm ở máy chủ. Tiến trình chết đúng lúc hoá đơn vừa xong thì thư tự động không đi.

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-pos@104b3075

## Lịch sử

- 2027-01-01: 0.12.0, thêm R31 (L2-GUI-LAI-Z) — theo hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586 (chặn gửi lại khi đơn có mã Z ở `react/src/features/einvoice/TaxStatusDetailDialog.tsx:72`).
- 2026-12-28: 0.11.0, thêm R30 — hồi cứu từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586 (`PLAN_TAX_GIFT_PARENT_LINK_UNDER24.md:108-117`; mã POS đang chạy chưa có câu báo này); không tính là bằng chứng native (UIU-05b).
- 2026-12-28: 0.10.0, thêm R28, R29.
- 2026-12-28: 0.9.0, thêm R26, R27; thư gửi tay và bản PDF không còn giữ giao dịch trong lúc chờ nhà cung cấp.
- 2026-12-28: 0.8.0, thêm R24, R25; câu lỗi dễ hiểu đủ các loại của hệ cũ.
- 2026-12-27: 0.7.0, thêm R22–R23. Ghim lại `658369674`.
- 0.6.0 (2026-12-27): thêm R19–R21, hàng dưới 24 tháng.
- 0.5.1 (2026-12-27): nhận bản sửa R13 của 0.4.1.
- 0.5.0 (2026-12-27): thêm R15–R18, email, PDF, tra mã số thuế.
- 0.4.1 (2026-12-27): R13 thêm cách dừng khi số nhà cung cấp trả đã có ở chứng từ khác.
- 0.4.0 (2026-12-27): thêm R12–R14, tra số, gắn số, sửa số và ngày.
- 0.3.0 (2026-12-27): thêm R10, R11, hoá đơn điều chỉnh của phiếu trả.
- 0.2.1 (2026-12-27): R08 thêm hạn chờ lời gọi nhà cung cấp.
- 0.2.0 (2026-12-27): thêm R05–R09, phát hành ở máy chủ.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `packages/retail-kernel/test/hoa-don.test.ts` | khớp từng đồng 3.000 dòng do mã PHP của hệ cũ tính |
| R01 | positive | `packages/retail-kernel/test/hoa-don.test.ts` | đơn giá 2 số lẻ, chưa thuế dựng lại từ đơn giá, thuế nhận phần lệch |
| R01 | positive | `packages/retail-kernel/test/hoa-don.test.ts` | khai theo ĐVT bán: một vỉ 4 là một, không quy ra hộp |
| R02 | positive | `packages/retail-kernel/test/hoa-don.test.ts` | thuế 0% và không chịu thuế: đơn giá làm tròn lên, không khai thấp hơn số đã thu |
| R03 | positive | `packages/retail-kernel/test/hoa-don.test.ts` | không mã số thuế: không đòi gì, chỉ báo email gõ sai |
| R03 | negative | `packages/retail-kernel/test/hoa-don.test.ts` | có mã: thiếu tên thật, thiếu địa chỉ, xét theo thứ tự ô |
| R03 | negative | `packages/retail-kernel/test/hoa-don.test.ts` | căn cước 12 số bắt buộc email; doanh nghiệp thì không, nhưng gõ là phải đúng |
| R04 | negative | `packages/retail-kernel/test/hoa-don.test.ts` | hàng không gửi thuế: bỏ và khoá, kể cả có tiền |
| R04 | positive | `packages/retail-kernel/test/hoa-don.test.ts` | quà gắn với hàng dưới 24 tháng: bỏ và khoá; chưa rõ hàng chính thì không tự bỏ |
| R04 | positive | `packages/retail-kernel/test/hoa-don.test.ts` | dòng 0 đồng khác: bật tắt được, nhớ lần trước; dòng có tiền luôn gửi |
| R05 | negative | `apps/api/test/hoa-don.test.ts` | hai người cùng bấm: một người được, một người báo đang phát hành; hai tiến trình cùng chạy vẫn một lần phát hành |
| R05 | positive | `apps/api/test/hoa-don.test.ts` | đã phát hành mà mất trả lời: lần sau tra ra số cũ, không phát hành lần hai |
| R05 | positive | `apps/api/test/hoa-don.test.ts` | tiến trình chết ngay sau khi gọi: việc được nhận lại sau hạn giữ và cũng tra trước |
| R05 | negative | `apps/api/test/hoa-don.test.ts` | nhà cung cấp tắt mãi: dừng sau 6 lần, không cho sửa nội dung; gửi lại thì tra trước rồi mới phát hành |
| R06 | positive | `apps/api/test/hoa-don.test.ts` | có số mà cơ quan thuế từ chối: giữ số, gửi lại chỉ gửi thuế |
| R07 | positive | `apps/api/test/hoa-don.test.ts` | Kế toán phát hành: chỉ lưu người mua; việc đang chờ mà đổi sang Kế toán thì dừng, trừ khi đã lỡ phát hành |
| R08 | positive | `apps/api/test/hoa-don.test.ts` | cửa hàng chưa bật thì không phát hành; bật rồi thì bấm xong trả về ngay, chạy ngầm ra số và gửi thuế |
| R08 | negative | `apps/api/test/hoa-don.test.ts` | dòng có tiền không bỏ được; quà 0đ thì bỏ được và được nhớ; đơn không còn dòng phải khai thì không gửi |
| R08 | negative | `apps/api/test/hoa-don-treo.test.ts` | phát hành treo: vòng nền vẫn xong, mỗi vòng chỉ treo một lời gọi, cửa hàng khác ra hoá đơn; lượt sau tra trước |
| R09 | negative | `apps/api/test/hoa-don.test.ts` | quầy còn chạy hệ thống cũ thì Kiot không phát hành; bản chạy thật không dùng nhà cung cấp giả lập |
| R10 | positive | `packages/retail-kernel/test/hoa-don-dieu-chinh.test.ts` | trả một phần: giảm đúng tiền hoàn, tách thuế theo thuế suất; trả nốt thì nhận phần còn lại, tổng về đúng hoá đơn gốc |
| R10 | negative | `packages/retail-kernel/test/hoa-don-dieu-chinh.test.ts` | hoàn vượt số khách đã trả hoặc số âm thì báo lỗi, không khai |
| R10 | positive | `packages/retail-kernel/test/hoa-don-dieu-chinh.test.ts` | 20.000 cách chia ngẫu nhiên: mỗi lần tiền hàng cộng thuế bằng tổng, không số nào âm; trả đủ thì hết hoá đơn |
| R10 | positive | `apps/api/test/hoa-don-dieu-chinh.test.ts` | trả một phần rồi trả nốt: mỗi phiếu một hoá đơn điều chỉnh, giảm đúng tiền hoàn; cộng lại đúng bằng hoá đơn gốc |
| R11 | negative | `apps/api/test/hoa-don-dieu-chinh.test.ts` | hoá đơn gốc chưa xong thì chờ; đơn chưa xuất hoá đơn hoặc trả hàng không gửi thuế thì không điều chỉnh |
| R11 | negative | `apps/api/test/hoa-don-dieu-chinh.test.ts` | hai người cùng bấm: một hoá đơn; mất trả lời thì tra lại, không phát hành lần hai; bị từ chối thì gửi lại được |
| R12 | positive | `apps/api/test/hoa-don-sua-so.test.ts` | tra số theo mã giao dịch: có thì lấy số đó, chưa có thì báo; không bao giờ phát hành |
| R12 | positive | `apps/api/test/hoa-don-sua-so.test.ts` | gắn số đã lập bên nhà cung cấp: tra có thật mới gắn, không gửi lại; đơn chưa từng gửi cũng gắn được; khác tổng tiền thì nhắc |
| R12 | negative | `apps/api/test/hoa-don-sua-so.test.ts` | chưa liên lạc được khi gắn số: lần trước chưa rõ kết quả thì vẫn giữ là chưa rõ, không cho sửa nội dung rồi phát hành |
| R13 | negative | `apps/api/test/hoa-don-sua-so.test.ts` | gắn số đã lập bên nhà cung cấp: tra có thật mới gắn, không gửi lại; đơn chưa từng gửi cũng gắn được; khác tổng tiền thì nhắc |
| R13 | negative | `apps/api/test/hoa-don-sua-so.test.ts` | nhà cung cấp cấp đúng số đã ghi nhầm ở đơn khác: dừng ở lỗi nói rõ số và đơn đang giữ, đơn sau vẫn chạy, gửi lại không phát hành thêm; sửa đơn kia xong thì lấy được số |
| R13 | negative | `apps/api/test/hoa-don-sua-so.test.ts` | tự ghi số và nhà cung cấp trả số cùng lúc: chỉ một đơn giữ số, không lượt nào hỏng |
| R14 | negative | `apps/api/test/hoa-don-sua-so.test.ts` | hoá đơn thay thế, sửa ngày: quản lý, có lý do, không ngày tương lai, không trùng số; nhật ký ghi số cũ và số mới |
| R24 | positive | `apps/api/test/hoa-don-nut.test.ts` | chưa gửi, đang gửi, lỗi phát hành, lỗi gửi thuế, xong: máy chủ cho đúng việc của trạng thái đó; sửa số chỉ dành cho quản lý |
| R24 | positive | `apps/api/test/hoa-don-nut.test.ts` | gửi lại không nói gì thêm thì dùng đúng dòng và người mua của lần đầu |
| R25 | positive | `apps/web/test/einvoice.test.ts` | bản xem trước: ô trống không hiện; không tên không mã số thuế thì in "Bán cho người tiêu dùng"; có mã số thuế mà chưa có tên thật thì báo thiếu tên |
| R08 | positive | `apps/web/e2e/hoa-don-sau-ban.e2e.ts` | Kiot phát hành: thu tiền xong tự mở hộp hoá đơn; gửi thì in bill ngay và chạy ngầm; người mua sai thì tự mở lại để sửa; chi tiết đơn ghi đã lên thuế |
| R07 | positive | `apps/web/e2e/hoa-don-sau-ban.e2e.ts` | Kế toán phát hành thì vẫn hỏi người mua nhưng màn kết quả không có nút; chưa bật hoặc chưa đọc được nơi phát hành thì không hỏi gì, in bill bình thường |
| R05 | detects | `apps/web/e2e/hoa-don-sau-ban.e2e.ts` | máy chủ đã nhận lệnh gửi mà mất trả lời: bấm lại thì in bill và đóng, không gửi hai lần, không nhắc gửi lại |
| R26 | positive | `apps/api/test/hoa-don-thu.test.ts` | bấm gửi email: chỉ ghi việc, chưa gọi nhà cung cấp; hộp hoá đơn báo đang gửi; vòng nền gửi rồi ghi nhật ký kèm tên người bấm |
| R26 | negative | `apps/api/test/hoa-don-thu.test.ts` | lúc nhà cung cấp đang gửi thư không có giao dịch nào giữ dòng hoá đơn; hai vòng nền chạy cùng lúc chỉ gửi một lần |
| R26 | limit | `apps/api/test/hoa-don-thu.test.ts` | PDF chậm: trả lời sớm là đang lấy, lần xem sau có tệp, nhà cung cấp chỉ bị gọi một lần; lỗi thì báo và lần sau hỏi lại |
| R27 | negative | `apps/api/test/hoa-don-thu.test.ts` | không rõ thư đã đi chưa thì không tự gửi lại: nhà cung cấp treo, hoặc tiến trình chết giữa chừng; người bán gửi tay lần nữa thì được |
| R28 | positive | `apps/web/test/einvoice.test.ts` | cột Ghi chú nói chứng từ liên quan, cột Lỗi nói lỗi; hai cột không lẫn nhau |
| R28 | positive | `apps/web/e2e/hoa-don-gui-lai.e2e.ts` | tìm bằng mã trên bill Z: ra đơn bán gốc và nói đó là phiếu mã Z; tìm số đơn thì nói đơn có bill Z |
| R29 | positive | `apps/web/e2e/hoa-don-gui-lai.e2e.ts` | không đọc được đơn thì In bill và đóng; hết lỗi thì gửi lại được ở màn Đơn hàng và ở màn Gửi thuế |
| R30 | positive | `apps/api/test/hoa-don-duoi-24.test.ts` | quà không rõ hàng chính: không tự bỏ dù đơn có hàng dưới 24 tháng, báo rõ dòng nào, người lập bỏ được; quà rõ nguồn thì không báo; gửi rồi thì thôi báo |
| R30 | positive | `apps/web/e2e/thue-duoi-24.e2e.ts` | quà không rõ của hàng nào: hộp nêu tên quà, không tự bỏ; bỏ chọn rồi gửi thì quà không lên hoá đơn |
| R31 | positive | `apps/api/test/hoa-don-gui-lai-z.test.ts` | quà trên hoá đơn lỗi đã sang bill Z: không gửi lại được và không có gì tới nhà cung cấp; bấm Gửi thuế thì hoá đơn không còn dòng đó |
| R31 | negative | `apps/api/test/hoa-don-gui-lai-z.test.ts` | hoá đơn lỗi, chưa có dòng nào sang bill Z: gửi lại được nguyên bản cũ |
| R31 | positive | `apps/api/test/hoa-don-gui-lai-z.test.ts` | chuyển sang bill Z lúc hoá đơn còn chờ gửi: việc ngầm dừng lại, không phát hành bản cũ |
| R31 | limit | `apps/api/test/hoa-don-gui-lai-z.test.ts` | lần gửi trước chưa rõ kết quả: Gửi lại vẫn tra trước; có hoá đơn thì nhận số đó, không có thì dừng vì bill Z |
| R31 | positive | `apps/web/e2e/hoa-don-gui-lai-z.e2e.ts` | hoá đơn lỗi có quà, quà sang bill Z: nút Gửi lại mất, gọi thẳng máy chủ cũng bị chặn; Gửi thuế thì hoá đơn không có quà đó |

## Nguồn

- `packages/retail-kernel/src/hoa-don.ts`, `packages/retail-kernel/src/hoa-don-dieu-chinh.ts`, `apps/api/src/hoa-don/`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:react/packages/pos-core/src/tax.ts` (số khai), `hoanganh8389/open-pos@104b3075:react/packages/pos-core/src/einvoice.ts` (người mua, dòng gửi thuế), `hoanganh8389/open-pos@104b3075:react/scripts/spike-thue/php-results.json` (số đối chứng)
| R15 | positive | `apps/api/test/hoa-don-giay.test.ts` | xuất xong thì tự gửi email cho khách một lần; email trống thì thôi; gửi lại sau khi cơ quan thuế từ chối cũng chỉ gửi khi xong |
| R15 | negative | `apps/api/test/hoa-don-giay.test.ts` | thư hỏng hoặc treo không đổi trạng thái hoá đơn; báo lại ở hộp để gửi tay |
| R16 | negative | `apps/api/test/hoa-don-giay.test.ts` | gửi tay tới nhiều email: bỏ trống, bỏ trùng, sai một địa chỉ thì không gửi gì; gửi lại cùng khoá không gửi hai lần |
| R17 | positive | `apps/api/test/hoa-don-giay.test.ts` | PDF: đúng hoá đơn của đơn, chỉ khi đã có số; hoá đơn điều chỉnh của phiếu trả có bản riêng; đơn khác, chi nhánh khác, cửa hàng khác không xem được |
| R18 | positive | `apps/api/test/hoa-don-giay.test.ts` | tra mã số thuế: ra tên và địa chỉ, chi nhánh theo 10 số đầu, nhắc đơn vị ngừng hoạt động; căn cước không đem tra; nguồn hỏng thì gõ tay; có nhớ |
| R04 | positive | `apps/api/test/hoa-don-duoi-24.test.ts` | quà của hàng dưới 24 tháng bị bỏ và khoá; quà của hàng thường trong cùng đơn vẫn bật tắt được |
| R19 | negative | `apps/api/test/hoa-don-duoi-24.test.ts` | có một mã lạ thì không ghi mã nào và nói rõ mã đó; thu ngân không sửa được |
| R19 | positive | `apps/api/test/hoa-don-duoi-24.test.ts` | quà không gắn mặt hàng nào: bỏ và khoá khi đơn có hàng dưới 24 tháng; mã quà nằm trong danh sách mà hàng bán thì không thì vẫn bật tắt được |
| R20 | negative | `apps/api/test/hoa-don-duoi-24.test.ts` | gửi thuế lần đầu bị hỏi lại kèm mã hàng, chưa ghi gì; xác nhận rồi mới vào hàng chờ và quà không có trên hoá đơn |
| R20 | positive | `apps/api/test/hoa-don-duoi-24.test.ts` | Kế toán phát hành thì Kiot chỉ lưu người mua, không hỏi lần hai |
| R21 | positive | `apps/api/test/hoa-don-duoi-24.test.ts` | đã gửi rồi mới khai mã: hộp vẫn hiện đúng dòng đã gửi |
| R22 | negative | `apps/web/e2e/gui-thue.e2e.ts` | dải tổng lọc danh sách, xuất Excel đúng dòng đang lọc; Kế toán phát hành thì máy bán không có màn này |
| R22 | positive | `apps/web/e2e/thue-chi-tiet.e2e.ts` | Thiết lập > Nơi phát hành: chủ đổi kèm lý do, mục Gửi thuế trên đầu trang ẩn hiện ngay; thu ngân không đổi được |
| R23 | positive | `apps/api/test/hoa-don.test.ts` | hộp hoá đơn kèm phiếu bán: giờ, khách, thu ngân, thanh toán; danh sách kèm mã bill Z của đơn có hàng không gửi thuế |
| R23 | positive | `apps/web/e2e/thue-chi-tiet.e2e.ts` | bấm một dòng: đơn bán có giờ, khách, thu ngân, thanh toán và bill Z riêng; phiếu trả có đủ hàng khách trả; cột Ghi chú nói chứng từ liên quan |
