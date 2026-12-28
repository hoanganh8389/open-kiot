---
silk: bizcity_silk_thread@1
id: retail.min-sale-total
title: Tổng tối thiểu của một đơn bán
intent: Không để đơn 0đ hoặc vài trăm đồng ra khỏi quầy rồi vướng khi gửi thuế; đơn chỉ có hàng tặng thì thu ngân biết phải thêm một món có tiền.
keywords: [đơn tối thiểu, đơn 0 đồng, đơn chỉ có quà, min-sale-total]
version: 0.2.0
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
related: [retail.sale-window, retail.bill-z]
contributors: [gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new (việc P5-TT); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-28 06:22 PM Johnny Chu - Chu Hoàng Anh] L1-TOI-THIEU — đọc lại và ghim 3423805ba: thêm mức theo chi nhánh và báo trước ở quầy (R05); R01–R04 giữ nguyên -->

# Silk — Tổng tối thiểu của một đơn bán

## Ý định

Không để đơn 0đ hoặc vài trăm đồng ra khỏi quầy rồi vướng khi gửi thuế; đơn chỉ có hàng tặng thì thu ngân biết phải thêm một món có tiền.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Tổng thanh toán dưới mức tối thiểu thì không ra đơn, không trừ tồn; mặc định 1.000đ, đặt 0 là tắt | `apps/api/src/khung-gio/tong-toi-thieu.ts#assertMinTotal` |
| R02 | Xét tổng tiền hàng của đơn sau khuyến mại, đổi điểm và voucher cửa hàng; hàng trả đối trừ là cách trả tiền nên không trừ | `apps/api/src/khung-gio/tong-toi-thieu.ts#assertMinTotal` |
| R03 | Gửi lại đúng khoá của đơn đã ghi thì trả đơn cũ dù mức đã nâng | `apps/api/src/khung-gio/tong-toi-thieu.ts#assertMinTotal` |
| R04 | Mức là cài đặt của cửa hàng; chỉ người có quyền sửa cấu hình mới đổi được | `apps/api/src/khung-gio/tong-toi-thieu.ts#minTotalSetAction` |
| R05 | Chi nhánh đặt được mức riêng, không đặt thì theo mức chung, đặt 0 thì chi nhánh đó không xét; màn bán đọc mức hiệu lực ở quầy và báo trước khi mở hộp thu tiền, chưa đọc được thì không chặn | `apps/api/src/khung-gio/tong-toi-thieu.ts#minAt` · `apps/web/src/controller/sale/useMinSale.ts#useMinSale` |

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586

## Lịch sử

- 2026-12-28: 0.2.0, thêm R05 (L1-TOI-THIEU) từ hoanganh8389/open-pos@104b3075:react/src/features/checkout/checkout.ts:45; hồi cứu, không tính là bằng chứng native (UIU-05b).
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586; không tính là bằng chứng native (UIU-05b).

## Nguồn

- `apps/api/src/khung-gio/tong-toi-thieu.ts`
- `apps/api/src/khung-gio/toi-thieu-chi-nhanh.ts`
- `apps/web/src/controller/sale/useMinSale.ts`
- `db/migrations/0312_kiot_toi_thieu_chi_nhanh.sql`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:functions/class-tgs-pos-order-handler.php:283` (mức và câu báo), `hoanganh8389/open-pos@104b3075:functions/ajax/class-tgs-pos-ajax-order.php:390` (đổi hàng chỉ trừ ở phần phải thu)

## Khác hệ cũ

- OpenPOS đổi mức bằng bộ lọc trong mã. Kiot cho đổi ở màn Thiết lập.
- Đơn chỉ có quà bill Z trước đây báo thiếu hàng mua; nay dừng ở mức tối thiểu trước, đúng thứ tự của OpenPOS. Đặt mức 0 thì luật bill Z vẫn chặn.

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | limit | `apps/api/test/don-toi-thieu.test.ts` | mặc định 1.000đ: 999đ bị chặn, đúng 1.000đ thì bán được; bị chặn thì không có đơn, không trừ tồn |
| R01 | negative | `apps/api/test/don-toi-thieu.test.ts` | đơn chỉ có hàng tặng bị chặn và báo thêm món có tiền; thêm một món có tiền thì bán được |
| R01 | negative | `apps/web/e2e/thiet-lap-toi-thieu.e2e.ts` | đơn tối thiểu: dưới mức thì báo số tiền cần có, giỏ còn nguyên, không có đơn; hạ mức rồi thu lại được |
| R02 | positive | `apps/api/test/don-toi-thieu.test.ts` | đổi hàng ngang giá: khách không trả thêm đồng nào vẫn ra đơn, vì xét tổng đơn mới chứ không xét phần chênh |
| R03 | positive | `apps/api/test/don-toi-thieu.test.ts` | gửi lại khoá của đơn đã ghi trước khi nâng mức thì vẫn trả đơn cũ |
| R04 | negative | `apps/api/test/don-toi-thieu.test.ts` | 0 là tắt; mức sai và người không có quyền bị từ chối; cửa hàng khác không đổi |
| R05 | positive | `apps/api/test/don-toi-thieu.test.ts` | chi nhánh đặt mức riêng: quầy của chi nhánh đó theo mức riêng, bỏ đi thì theo mức chung; thu ngân đọc được mức ở quầy của mình mà không sửa được; chi nhánh lạ và cửa hàng khác không đổi |
| R05 | positive | `apps/web/e2e/thiet-lap-toi-thieu.e2e.ts` | mức riêng của chi nhánh: quầy chi nhánh đó báo sớm và không mở hộp tiền, chi nhánh khác theo mức chung; để trống thì về mức chung |
| R05 | negative | `apps/web/e2e/thiet-lap-toi-thieu.e2e.ts` | đơn tối thiểu: dưới mức thì báo số tiền cần có, giỏ còn nguyên, không có đơn; hạ mức rồi thu lại được |
