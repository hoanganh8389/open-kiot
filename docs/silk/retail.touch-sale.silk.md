---
silk: bizcity_silk_thread@1
id: retail.touch-sale
title: Màn bán cho màn chạm
intent: Cầm điện thoại hay máy tính bảng vẫn bán được đủ một đơn, từng bước, nút to; đơn ra giống hệt đơn bán ở quầy vì chỉ khác cách bày.
keywords: [man-cham, dien-thoai, may-tinh-bang, cach-bay, touch-sale]
version: 0.1.0
language: vi
repo: hoanganh8389/open-kiot
commit: 99a965479caf925757b1dcb9f61efd20739281c0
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

## Nguồn

- `apps/web/src/model/sale/layout.ts`
- `apps/web/src/controller/sale/useSaleLayout.ts`
- `apps/api/src/ban-hang/cai-dat.ts`
- `apps/web/src/view/sale/SalePage.tsx`
- `apps/web/src/view/sale/touch/TouchBody.tsx`
- `apps/web/src/view/sale/touch/TouchCart.tsx`
- `apps/web/src/view/sale/touch/TouchAsk.tsx`
