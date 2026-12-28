---
silk: bizcity_silk_thread@1
id: retail.order-list
title: Danh sách đơn hàng để đối chiếu
intent: Người quản lý lọc được đơn theo ngày, trạng thái, nguồn bán và từng cột, thấy đúng tiền đã thu và còn nợ của phần đang lọc, và lấy đúng phần đó ra Excel.
keywords: [danh sách đơn hàng, xuất Excel đơn hàng, lọc đơn, đã thu còn nợ, dòng cộng]
version: 0.2.0
language: vi
repo: hoanganh8389/open-kiot
commit: cc9c2bae69a387a4e3b2a6ddf6489fa6ab27df10
updated: 2026-12-28
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L2-DHQL); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Danh sách đơn hàng để đối chiếu

## Ý định

Người quản lý lọc được đơn theo ngày, trạng thái, nguồn bán và từng cột, thấy đúng tiền đã thu và còn nợ của phần đang lọc, và lấy đúng phần đó ra Excel.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Đã thu là tổng tiền trừ phần còn phải thu; còn phải thu là nợ còn lại sau các lần thu cộng phần chuyển khoản chưa về; đơn huỷ thì cả hai bằng 0 | `apps/web/src/model/orders/list.ts#paidOf` · `apps/web/src/model/orders/list.ts#owedOf` |
| R02 | Dòng cộng và tệp Excel chỉ tính các đơn đang lọc, cộng bằng số nguyên trên chuỗi tiền của máy chủ | `apps/web/src/model/orders/list.ts#sumsOf` · `apps/web/src/model/orders/list.ts#orderSheet` |
| R03 | Trong tệp Excel, chữ người dùng gõ luôn là ô chữ, không bao giờ thành công thức; số điện thoại giữ số 0 đầu; tiền là ô số cộng được | `apps/web/src/model/xlsx.ts#writeBook` |
| R04 | Khoảng ngày nhiều đơn hơn mức tải thì nói rõ có bao nhiêu đơn và mới tải bao nhiêu | `apps/web/src/model/orders/api.ts#ordersApi` |
| R05 | Nút hoá đơn điện tử chỉ có ở đơn đã hoàn tất và khi Kiot phát hành; Kế toán phát hành thì không có nút; đã lên thuế thì chỉ còn xem | `apps/web/src/model/orders/list.ts#saleTaxOf` · `apps/web/src/view/orders/OrderTax.tsx#OrderTax` |
| R06 | Phiếu bán lẻ kế toán lập và đã duyệt của chi nhánh hiện cùng danh sách, chỉ để xem; không vào ca, két, báo cáo, tồn kho, dòng cộng hay tổng Excel, và luôn nói rõ có bao nhiêu phiếu không cộng | `apps/web/src/model/orders/list.ts#sumsOf` · `apps/web/src/model/orders/ledger.ts#ledgerRow` · `apps/api/src/don-ke-toan/phieu.ts#ledgerSale` |
| R07 | Bản sao phiếu giữ đúng 92 ngày; phiếu bỏ duyệt ở Kế toán thì lượt đọc kế tiếp có chứa ngày phiếu đó sẽ xoá; Kế toán không trả lời thì giữ bản đang có và nêu lý do, đơn của quầy vẫn hiện đủ | `apps/api/src/don-ke-toan/keo.ts#pullSales` · `apps/web/src/model/orders/ledger.ts#ledgerNote` |

## Khác biệt đã biết

<!-- [2026-12-28 12:54 AM Johnny Chu - Chu Hoàng Anh] L2-DHQL -->
- R06: OpenPOS đọc bản sao do cầu nối đẩy sang ngay khi duyệt. Kiot tự hỏi Kế toán 5 phút một lần cho 7 ngày gần nhất và mỗi ngày một lần cho đủ 92 ngày, nên phiếu mới hoặc vừa bỏ duyệt có thể chậm.
- R06: OpenPOS im lặng khi không đọc được phiếu kế toán; Kiot hiện một dòng báo nhỏ. Nút Bán tiếp chỉ có khi khách của phiếu đã ở danh mục khách của Kiot.
- R06: phiếu ghi lùi ngày xếp theo ngày phiếu, giờ là giờ lập. Dòng có tiền trước thuế bằng 0 thì đơn giá hiện đúng số Kế toán gửi, chưa cộng thuế.
- Hoá đơn đang chạy ngầm thì OpenPOS vẫn hiện nút gửi lại; Kiot hiện dấu đang gửi để không bấm gửi hai lần.
- Hộp hoá đơn mở chồng lên chi tiết đơn; bản PDF xem trong hộp đó, không có nút PDF riêng ở chi tiết đơn.

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-pos@104b3075

## Lịch sử

- 2026-12-28: 0.2.0, thêm R06, R07 — hồi cứu từ hoanganh8389/open-pos@104b3075 (react/src/api/ketoanOrders.ts và lớp REST phiếu kế toán); không tính là bằng chứng native (UIU-05b).
- 2026-12-28: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/web/e2e/don-hang-ql.e2e.ts` | nguồn bán, +Z, thu nợ vào cột đã thu; Excel đúng dòng đang lọc và dòng tổng; không có dòng thì báo |
| R01 | negative | `apps/web/test/order-list.test.ts` | đã thu và nợ: thu nợ sau tính vào đã thu, chuyển khoản chưa về là còn phải thu, đối trừ hàng trả là đã thu, đơn huỷ bằng 0 |
| R02 | positive | `apps/web/test/order-list.test.ts` | tệp Excel đúng các dòng đưa vào và dòng tổng; mã số 0 đầu còn nguyên, chữ như công thức vẫn là chữ, số lẻ không làm tròn |
| R02 | negative | `apps/web/e2e/don-hang-ql.e2e.ts` | nguồn bán, +Z, thu nợ vào cột đã thu; Excel đúng dòng đang lọc và dòng tổng; không có dòng thì báo |
| R03 | positive | `apps/web/test/order-list.test.ts` | tệp Excel đúng các dòng đưa vào và dòng tổng; mã số 0 đầu còn nguyên, chữ như công thức vẫn là chữ, số lẻ không làm tròn |
| R03 | negative | `apps/web/test/order-list.test.ts` | ô số chỉ nhận chuỗi số; tên tệp theo khoảng ngày và giờ xuất, ngày bỏ trống thì bỏ |
| R04 | positive | `apps/web/e2e/don-hang-ql.e2e.ts` | quá nhiều đơn: báo tổng số đơn và số đã tải |
| R04 | negative | `apps/web/test/order-list.test.ts` | gửi nguồn bán cho máy chủ ở mọi trang, giữ tổng số đơn của cả bộ lọc |
| R05 | positive | `apps/web/e2e/don-hang-ql.e2e.ts` | hoá đơn từ chi tiết đơn: gửi, người mua sai thì sửa ngay trong hộp, xong có dấu; Kế toán phát hành thì không có nút |
| R05 | negative | `apps/web/test/order-list.test.ts` | nút hoá đơn: chỉ khi Kiot phát hành; đã xong thì không còn nút gửi |
| R06 | positive | `apps/web/e2e/don-ke-toan.e2e.ts` | phiếu kế toán hiện mờ cạnh đơn của quầy, không cộng vào chân bảng; lọc riêng nguồn Kế toán; trạng thái khác Hoàn tất thì không có |
| R06 | positive | `apps/api/test/don-ke-toan.test.ts` | nối rồi: kéo đủ 92 ngày, chỉ phiếu bán lẻ đã duyệt; nháp, bán buôn, phiếu trả bị loại dù đầu kia có đưa sang |
| R06 | negative | `apps/web/test/order-ledger.test.ts` | dòng cộng và tổng Excel không có tiền phiếu kế toán, nhưng nói rõ có bao nhiêu phiếu; tệp vẫn có dòng đó |
| R06 | negative | `apps/web/e2e/don-ke-toan.e2e.ts` | chi tiết chỉ xem: có câu dặn, dòng hàng, đã thu; không có nút thao tác nào ngoài Đóng; phiếu đã bỏ duyệt thì nói rõ |
| R07 | positive | `apps/api/test/don-ke-toan.test.ts` | năm phút mới hỏi lại; lượt 7 ngày xoá phiếu bỏ duyệt trong khoảng đó và không đụng phiếu cũ hơn; lượt 92 ngày mới xoá phiếu cũ |
| R07 | negative | `apps/api/test/don-ke-toan.test.ts` | khoá thiếu quyền, Kế toán chưa bật phân hệ, phiếu sai khuôn: giữ bản đang có và nêu lý do; hết lỗi thì câu báo hết |
| R07 | negative | `apps/web/e2e/don-ke-toan.e2e.ts` | không hỏi được phiếu kế toán: đơn của quầy vẫn đủ, có câu báo nhỏ |

## Nguồn

- `apps/web/src/model/orders/list.ts`
- `apps/web/src/model/xlsx.ts`
- `apps/web/src/model/orders/api.ts`
- `apps/web/src/view/orders/OrderTax.tsx`
