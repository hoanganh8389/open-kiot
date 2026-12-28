---
silk: bizcity_silk_thread@1
id: retail.sale-group-notice
title: Báo đơn bán vào nhóm chat của kế toán
intent: Kế toán biết ngay từng đơn đã lên hoá đơn hay chưa ở nhóm chat của chi nhánh, mà việc báo không bao giờ làm chậm hay hỏng việc bán và phát hành hoá đơn.
keywords: [báo đơn Zalo, nhóm kế toán, tin gửi thuế, sale-group-notice]
version: 0.1.0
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
related: [retail.e-invoice, retail.bill-z]
contributors: [gh:Thuy2k]
---

# Silk — Báo đơn bán vào nhóm chat của kế toán

## Ý định

Kế toán biết ngay từng đơn đã lên hoá đơn hay chưa ở nhóm chat của chi nhánh, mà việc báo không bao giờ làm chậm hay hỏng việc bán và phát hành hoá đơn.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Báo khi lượt gửi thuế đã ngã ngũ, thành công hay lỗi, hoặc khi đơn không có dòng phải khai; chi nhánh chưa chọn nhóm thì không ghi gì | `apps/api/src/bao-zalo/gui.ts#queueBill` · `apps/api/src/hoa-don/gui.ts#issueDue` · `apps/api/src/hoa-don/actions.ts#einvoiceIssueAction` |
| R02 | Một đơn, một trạng thái thuế chỉ báo một lần trong hai ngày | `apps/api/src/bao-zalo/gui.ts#queueBill` |
| R03 | Nội dung đọc lại từ sổ lúc gửi: bill chính, bill Z kèm lý do từng dòng, hàng dưới 24 tháng, số hoá đơn hoặc lý do hỏng | `apps/api/src/bao-zalo/noi-dung.ts#billText` · `apps/api/src/bao-zalo/noi-dung.ts#taxLine` |
| R04 | Gọi ra ngoài sau khi giao dịch đã đóng; bên nhận hỏng không đổi trạng thái hoá đơn; chưa rõ tin đã tới chưa thì không tự gửi lại | `apps/api/src/bao-zalo/gui.ts#sendDue` |

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586

## Lịch sử

- 2026-12-28: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586; không tính là bằng chứng native (UIU-05b).

## Nguồn

- `apps/api/src/bao-zalo/gui.ts`
- `apps/api/src/bao-zalo/noi-dung.ts`
- `apps/api/src/hoa-don/gui.ts`
- `apps/api/src/hoa-don/actions.ts`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:functions/ajax/class-tgs-pos-ajax-sale-bill-zalo.php:76` (một phiếu một trạng thái một tin), `:183` (lý do dòng bill Z), `:232` (trạng thái thuế đọc từ sổ)

## Khác hệ cũ

- OpenPOS để trình duyệt gọi báo sau khi gửi thuế; đóng trang là mất tin. Kiot ghi việc ở máy chủ, cùng giao dịch với kết quả hoá đơn.
- OpenPOS chỉ phát sự kiện, plugin khác dựng tin và gửi. Kiot tự dựng tin; cách bày tin không lấy từ plugin đó.
- Chưa có: báo đơn của cửa hàng không dùng hoá đơn điện tử (no_review; màn React của OpenPOS không gọi trạng thái này) và đường dẫn tra cứu hoá đơn trong tin.
- Mới chạy với đầu Zalo giả lập, chưa gửi tới Zalo thật.

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/bao-zalo.test.ts` | gửi thuế xong thì báo một tin vào nhóm của chi nhánh, số hoá đơn đọc từ sổ; chi nhánh chưa chọn nhóm thì không |
| R01 | positive | `apps/api/test/bao-zalo.test.ts` | đơn không còn dòng phải khai: báo ngay, không phát hành; bấm lại không báo thêm |
| R01 | negative | `apps/api/test/bao-zalo.test.ts` | chưa chọn nhóm: phát hành bình thường, không ghi tin nào; thu ngân không đổi được nhóm; mã nhóm lạ bị từ chối |
| R02 | limit | `apps/api/test/bao-zalo.test.ts` | nhà cung cấp từ chối thì vẫn báo, kèm lý do; gửi lại thành công trong hai ngày không báo thêm, quá hai ngày thì báo lại |
| R03 | positive | `apps/api/test/bao-zalo.test.ts` | tin gồm cả bill Z: hàng dưới 24 tháng có nhãn, từng dòng bill Z ghi vì sao nằm ở đó |
| R04 | negative | `apps/api/test/bao-zalo.test.ts` | Zalo hỏng không chặn hoá đơn: từ chối thì ghi lỗi, treo thì chưa rõ và không tự gửi lại; bỏ nhóm giữa chừng thì không gửi |
