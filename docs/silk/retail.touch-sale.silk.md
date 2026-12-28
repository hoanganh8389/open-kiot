---
silk: bizcity_silk_thread@1
id: retail.touch-sale
title: Màn bán cho màn chạm
intent: Cầm điện thoại hay máy tính bảng vẫn bán được đủ một đơn, từng bước, nút to; đơn ra giống hệt đơn bán ở quầy vì chỉ khác cách bày.
keywords: [man-cham, dien-thoai, may-tinh-bang, cach-bay, touch-sale]
version: 0.1.0
language: vi
repo: hoanganh8389/open-kiot
commit: 9ce248c6ba55d67941cdbbf104b5aa5c956b7551
updated: 2026-12-28
origin: native
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.counter-landing]
contributors: [gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new (việc L4-MAN-CHAM); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Màn bán cho màn chạm

## Ý định

Cầm điện thoại hay máy tính bảng vẫn bán được đủ một đơn, từng bước, nút to; đơn ra giống hệt đơn bán ở quầy vì chỉ khác cách bày.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Màn hẹp hơn 1024 điểm ảnh bày màn chạm, mặc định bật; máy tính bày bảng hàng, chỉ đổi sang màn chạm khi cửa hàng bật riêng, mặc định tắt; đổi khổ màn hay đổi công tắc giữa chừng thì giỏ, khách giữ nguyên | `apps/web/src/model/sale/layout.ts#layoutOf` · `apps/web/src/controller/sale/useSaleLayout.ts#useSaleLayout` · `apps/api/src/ban-hang/cai-dat.ts#TOUCH_SALE_KEY` |
| R02 | Hai cách bày dùng chung một giỏ, báo giá, khối khách và khối thanh toán của màn bán: cùng hàng, cùng cách trả tiền thì đơn ghi ra như nhau; không có đường bán thứ hai | `apps/web/src/view/sale/SalePage.tsx#SalePage` · `apps/web/src/view/sale/touch/TouchBody.tsx#TouchBody` |
| R03 | Màn chạm đi bốn bước Chọn hàng, Giỏ hàng, Khách hàng, Thanh toán; phím tắt hay nút nhắc đưa con trỏ vào khối đang khuất thì màn chuyển tới bước đó; bán xong về bước Chọn hàng; tổng tiền luôn ở đáy màn | `apps/web/src/view/sale/touch/TouchBody.tsx#TouchBody` · `apps/web/src/view/sale/touch/TouchCart.tsx#TouchCart` |
| R04 | Địa chỉ màn bán có man-cham=bat hoặc tat đổi màn chạm trên máy tính cho cả cửa hàng: phải bấm xác nhận và phải có quyền sửa cấu hình, xong thì về địa chỉ sạch; man-cham=xem chỉ xem thử trên máy đó | `apps/web/src/view/sale/touch/TouchAsk.tsx#TouchAsk` · `apps/web/src/model/sale/layout.ts#touchAskOf` |

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-pos@104b3075

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/web/test/sale-layout.test.ts` | màn hẹp hơn 1024 dùng màn chạm khi công tắc bật; máy tính chỉ dùng khi cửa hàng bật riêng; hai công tắc không lẫn nhau |
| R01 | negative | `apps/web/test/sale-layout.test.ts` | chưa đọc được cài đặt thì theo mặc định của máy chủ |
| R01 | positive | `apps/web/e2e/man-cham.e2e.ts` | đổi khổ màn giữa chừng: giỏ và khách giữ nguyên ở cả hai cách bày |
| R01 | negative | `apps/web/e2e/man-cham.e2e.ts` | Thiết lập: tắt màn chạm thì điện thoại về bảng hàng ngay trên máy này; bật lại thì có |
| R02 | positive | `apps/web/e2e/man-cham.e2e.ts` | điện thoại: bấm hàng ở lưới, sửa số ở thẻ, chọn khách, thu tiền theo từng bước; đơn ghi ra trùng với đơn bán từ bảng |
| R03 | positive | `apps/web/e2e/man-cham.e2e.ts` | điện thoại: bấm hàng ở lưới, sửa số ở thẻ, chọn khách, thu tiền theo từng bước; đơn ghi ra trùng với đơn bán từ bảng |
| R03 | positive | `apps/web/test/sale-layout.test.ts` | nút dưới đáy đi Chọn hàng, Giỏ hàng, Thanh toán; đang ở Khách hàng thì sang Thanh toán |
| R04 | positive | `apps/web/e2e/man-cham.e2e.ts` | máy tính: tham số địa chỉ hỏi lại trước khi đổi cho cả cửa hàng, người không có quyền không đổi được; xem thử không lưu; tắt thì về bảng |
| R04 | negative | `apps/web/e2e/man-cham.e2e.ts` | máy tính: tham số địa chỉ hỏi lại trước khi đổi cho cả cửa hàng, người không có quyền không đổi được; xem thử không lưu; tắt thì về bảng |
| R04 | negative | `apps/web/test/sale-layout.test.ts` | địa chỉ xem thử thì bày màn chạm dù mọi công tắc tắt; bat, tat chưa đổi gì khi chưa xác nhận; giá trị lạ và màn khác thì bỏ qua |

## Nguồn

- `apps/web/src/model/sale/layout.ts`
- `apps/web/src/controller/sale/useSaleLayout.ts`
- `apps/api/src/ban-hang/cai-dat.ts`
- `apps/web/src/view/sale/SalePage.tsx`
- `apps/web/src/view/sale/touch/TouchBody.tsx`
- `apps/web/src/view/sale/touch/TouchCart.tsx`
- `apps/web/src/view/sale/touch/TouchAsk.tsx`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-mobile-v2.php`, `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-shop-theme.php:54`, `hoanganh8389/open-pos@104b3075:templates/front/partials/mobile-v2/vo-man.php`, `hoanganh8389/open-pos@104b3075:templates/front/partials/mobile-v2/man-ban-hang-pc.php`

## Khác hệ cũ

- Open POS lưu theo từng website (một cửa hàng); Kiot lưu theo cửa hàng, áp cho mọi chi nhánh.
- Open POS cho mọi người dùng được máy bán đổi màn chạm trên máy tính; Kiot cần quyền sửa cấu hình và hỏi lại trước khi lưu.
- Khuyến mại nằm trong bước Thanh toán, không phải một bước riêng; màn tổng quan, kiểm hàng của bản màn chạm Open POS không dựng lại vì Kiot đã có màn Tổng quan và Kiểm kê.
- Lưới hàng chưa có ảnh: mặt hàng của Kiot chưa mang ảnh. Nền và hiệu ứng theo mùa không hiện ở màn chạm.
