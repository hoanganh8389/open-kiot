---
silk: bizcity_silk_thread@1
id: retail.sale-receipt
title: Bill bán hàng in từ đơn đã lưu
intent: Bill in lúc bán và in lại sau này cùng một nội dung, lấy từ số tiền máy chủ đã lưu của đơn, để khách, quầy và kế toán nhìn cùng một con số.
keywords: [bill, in lại bill, phiếu bán hàng, biên lai, receipt, thuế theo thuế suất, che số điện thoại, còn nợ, đối trừ, POS]
version: 0.1.0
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
related: [retail.line-money, retail.sell-on-credit]
---

<!-- sinh bằng silk.mjs new (việc L1-BILL); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 01:35 PM Johnny Chu - Chu Hoàng Anh] L1-CA — đọc lại và ghim fed4cb7b4: R01, R03, R05 giữ nguyên: bill thêm dòng chờ chuyển khoản, tiêu đề đơn huỷ, tên người lập do máy chủ lưu -->

<!-- [2026-12-27 04:42 PM Johnny Chu - Chu Hoàng Anh] L1-BAN2 — đọc lại và ghim 2cc4e5616: bill thêm dòng Ghi chú lấy từ đơn đã lưu (R01); cách in nợ không đổi (R03) -->

<!-- [2026-12-27 05:06 PM Johnny Chu - Chu Hoàng Anh] L1-BILLZ — đọc lại và ghim e043d189c: bill chính bỏ dòng bill Z (0đ), thêm phiếu bill Z, vẫn dựng từ đơn đã lưu (R01); phần tiền trả của R03 không đổi. -->

<!-- [2026-12-27 08:40 PM Johnny Chu - Chu Hoàng Anh] L1-IN-BILL — đọc lại và ghim 79ac109ef: R01, R05 giữ nguyên: bill vẫn dựng từ đơn đã lưu; thêm R06 về lệnh in -->

# Silk — Bill bán hàng in từ đơn đã lưu

## Ý định

Bill in lúc bán và in lại sau này cùng một nội dung, lấy từ số tiền máy chủ đã lưu của đơn, để khách, quầy và kế toán nhìn cùng một con số.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Bill và bill in lại dựng từ đơn đã lưu, không tính lại theo giá hay danh mục hiện tại | `apps/web/src/model/print/bill.ts#buildBill` · `apps/web/src/controller/print/useBill.ts#useBill` |
| R02 | Thuế in gộp theo từng thuế suất tăng dần, cộng các dòng bằng tổng thuế của đơn; 0% và không chịu thuế không in | `apps/web/src/model/print/bill.ts#taxRows` |
| R03 | Đơn ghi nợ in phần đã trả và Còn nợ, không in tiền trả lại; hàng trả đối trừ là một dòng riêng; chỉ ghi Chưa thanh toán khi không thu và không đối trừ gì | `apps/web/src/model/print/bill.ts#buildBill` |
| R04 | Số điện thoại khách trên bill chỉ hiện 4 số cuối | `apps/web/src/model/print/bill.ts#maskPhone` |
| R05 | Tên thu ngân trên bill in lại là người đã lập đơn; không biết chắc thì bỏ dòng, không ghi tên người đang in | `apps/web/src/controller/print/useBill.ts#cashierOf` |
| R06 | Lệnh in sau bán không gắn với hộp kết quả: đóng hộp trước khi bill về vẫn in đúng đơn đã bấm, đang chờ thì bấm nữa không in thêm bản; in hỏng thì báo số đơn và cho in lại | `apps/web/src/controller/print/print-jobs.ts#printJobs` · `apps/web/src/controller/print/useBill.ts#useBill` |

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/web/test/bill.test.ts` | tiền trên bill là số của đơn đã lưu: hàng, giảm, tổng, khách đưa, trả lại |
| R01 | detects | `apps/web/e2e/don-hang.e2e.ts` | đơn hàng: danh sách đúng quầy có dòng cộng, mở đơn, tải lại vẫn đúng đơn, in lại đúng số đã lưu dù giá đã đổi |
| R02 | positive | `apps/web/test/bill.test.ts` | thuế gộp theo thuế suất tăng dần, cộng bằng tổng thuế của đơn; 0% và không chịu thuế không in |
| R03 | negative | `apps/web/test/bill.test.ts` | ghi nợ: in phần đã trả và còn nợ, không in tiền trả lại; nợ cả đơn in chưa thanh toán |
| R03 | positive | `apps/web/test/bill.test.ts` | đơn đổi hàng: tiền hàng trả đối trừ là một dòng, đối trừ hết thì không ghi chưa thanh toán |
| R04 | negative | `apps/web/test/bill.test.ts` | số điện thoại khách chỉ hiện 4 số cuối; khách lẻ không có dòng khách |
| R05 | negative | `apps/web/e2e/don-hang.e2e.ts` | người khác in lại: không ghi tên thu ngân thay người bán; đơn không có thì báo không tìm thấy |
| R01 | positive | `apps/web/test/extras.test.ts` | L1-BAN2 bill in ghi chú khi có, không có thì không để dòng trống |
| R01 | positive | `apps/web/test/bill-z.test.ts` | đơn có hàng bill Z ra hai phiếu: bill chính không còn dòng quà và không tính giá quà vào giảm giá; phiếu Z không có tiền |
| R06 | positive | `apps/web/test/print-jobs.test.ts` | hai đơn cùng chờ: mỗi đơn in đúng bill của mình, đơn nào có bill trước in trước |
| R06 | negative | `apps/web/test/print-jobs.test.ts` | đang chờ bill mà bấm nữa thì vẫn in một bản; in xong bấm nữa là in lại |
| R06 | detects | `apps/web/e2e/in-bill.e2e.ts` | bấm P rồi Enter khi bill còn đang tải: đơn mới mở ngay, bill của đơn trước vẫn in đúng một bản, đơn sau không bị in theo |
| R06 | detects | `apps/web/e2e/in-bill.e2e.ts` | không đọc lại được đơn thì in từ biên nhận; máy in lỗi thì báo đúng số đơn ở màn bán, vẫn bán tiếp được, In lại thì hết báo |

## Nguồn

- `apps/web/src/model/print/bill.ts`
- `apps/web/src/controller/print/useBill.ts`
- `apps/web/src/controller/print/print-jobs.ts`

## Phạm vi và chỗ dùng lại

- Hồi cứu từ OpenPOS: `hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586:react/src/core/receipt.ts` (R02, R03, R04) và `hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586:react/src/features/receipt/printReceipt.ts` (khổ 80 mm đo theo chiều cao).
- R01 và R05 là của Kiot: đơn đọc lại qua `kiot.sale.get`; máy chủ mới trả mã người lập, chưa trả tên.
- Tiền dòng và làm tròn không lập lại ở đây: `retail.line-money`.
