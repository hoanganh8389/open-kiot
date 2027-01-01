---
silk: bizcity_silk_thread@1
id: retail.gift-stock
title: Kho quà riêng của chi nhánh
intent: Hàng tặng xuất và nhập ở kho quà riêng khi chi nhánh có kho đó, để tồn hàng bán và chứng từ Kế toán không lẫn hàng khuyến mại.
keywords: [kho-qua, KKM, qua-tang, khuyen-mai, ton-kho, gift-stock]
version: 0.2.0
language: vi
repo: hoanganh8389/open-kiot
commit: 7e96d5e8c6d24290b880fbca3d38e96c39d45120
updated: 2027-01-01
origin: native
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.promotion, retail.stock-transfer]
contributors: [gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new (việc L4-KHO-QUA); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Kho quà riêng của chi nhánh

## Ý định

Hàng tặng xuất và nhập ở kho quà riêng khi chi nhánh có kho đó, để tồn hàng bán và chứng từ Kế toán không lẫn hàng khuyến mại.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Chi nhánh có kho quà đang dùng thì mọi dòng quà (khuyến mại, đổi điểm, quà tay, món rẻ nhất) trừ kho quà, dòng bán trừ kho bán; không có thì tất cả trừ kho bán | `apps/api/src/kho-qua/kho.ts#khoQua` · `apps/api/src/kho-qua/tru.ts#truDon` · `db/migrations/0268_kiot_kho_qua.sql` |
| R02 | Quà khuyến mại kẹp theo tồn kho quà và không trừ số cùng mã đang bán trong giỏ; không có kho quà thì hàng cùng mã đang bán được giữ trước | `packages/retail-kernel/src/promo/gifts.ts#buildGifts` |
| R03 | Kho quà không được là kho bán của quầy hay kho hàng trả lại; khai sai thì đơn có quà và phiếu trả quà nguyên vẹn bị chặn kèm lý do, đơn không quà vẫn bán | `apps/api/src/kho-qua/kho.ts#khoQuaSai` · `apps/api/src/kho-qua/kiem.ts#registerGiftKhoValidator` |
| R04 | Huỷ đơn trả quà về đúng kho đã xuất; trả hàng thì quà nguyên vẹn về kho quà của chi nhánh nhận trả, quà lỗi về kho hàng trả lại | `apps/api/src/ban-hang/lap-phieu-tra.ts#createReturn` |
| R05 | Bán, đổi, trả, huỷ, chuyển kho khoá tồn theo cùng một thứ tự: mã kho rồi mặt hàng | `apps/api/src/kho-qua/kho.ts#canTru` |
| R06 | Người đứng quầy chuyển được hàng từ kho bán sang kho quà của chi nhánh mình: số lượng lớn hơn 0 và không quá tồn kho bán, kể cả khi cửa hàng cho bán âm; phiếu nhận luôn | `apps/api/src/kho-qua/actions.ts#giftTransferAction` |
| R07 | Chi nhánh có kho quà thì chứng từ bán nêu kho ở từng dòng, chứng từ trả nêu kho ở dòng quà và dòng hàng lỗi; đơn lập trước khi khai kho quà giữ nguyên, không nêu kho | `apps/api/src/kho-qua/kho.ts#khoSo` · `apps/api/src/ke-toan/chung-tu.ts#toSaleDocument` |
| R08 | Màn bán hiện tồn kho quà ở hộp quà tay (chưa khai kho quà thì hiện tồn kho bán); quà khuyến mại còn thiếu thì có nút chuyển, điền sẵn đúng số còn thiếu sau khi trừ tồn kho quà, và gửi lại sau khi mất trả lời không chuyển hai lần | `apps/web/src/model/sale/gift-stock.ts#giftShort` · `apps/web/src/controller/sale/useGiftStock.ts#useGiftStock` · `apps/web/src/view/sale/GiftTransferSheet.tsx#GiftTransferSheet` |

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-ketoan@e387cf7f4

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/kho-qua.test.ts` | quà của chương trình và quà tay trừ kho quà, hàng bán trừ kho bán; quà xét tồn kho quà, không trừ số đang bán; chứng từ nêu kho từng dòng |
| R01 | negative | `apps/api/test/kho-qua.test.ts` | chưa khai kho quà: quà trừ kho bán, hàng cùng mã đang bán giữ trước; chứng từ không nêu kho |
| R01 | negative | `apps/api/test/kho-qua.test.ts` | kho quà thiếu hàng: không bán dù kho bán còn, không ghi gì; kho bán thiếu thì vẫn báo kho bán |
| R02 | positive | `packages/retail-kernel/test/promo-qua.test.ts` | kho quà riêng: hàng cùng mã đang bán không trừ vào tồn quà; kho quà hết thì không tặng dù đang bán |
| R03 | negative | `apps/api/test/kho-qua.test.ts` | khai kho quà: chi nhánh phải có quầy, kho không được là kho bán; một kho chỉ thuộc một chi nhánh |
| R03 | negative | `apps/api/test/kho-qua.test.ts` | kho quà thành kho bán của một quầy: đơn có quà bị chặn kèm lý do, đơn không quà vẫn bán; tắt kho quà thì quà lại trừ kho bán |
| R04 | positive | `apps/api/test/kho-qua.test.ts` | huỷ đơn: quà về đúng kho quà, hàng bán về kho bán |
| R04 | positive | `apps/api/test/kho-qua.test.ts` | trả hàng: quà nguyên vẹn về kho quà, quà lỗi về kho hàng trả lại, hàng bán về kho bán; chứng từ trả nêu kho quà và kho lỗi |
| R05 | positive | `apps/api/test/kho-qua.test.ts` | đổi hàng khoá tồn mọi kho một lượt theo thứ tự mã kho: đang chờ kho quà thì chưa giữ kho bán |
| R05 | positive | `apps/api/test/kho-qua.test.ts` | đổi hàng có quà ở cả hai phía: từng kho đúng số; nhiều lượt bán, đổi, chuyển cùng lúc không khoá chéo và không lệch tồn |
| R06 | positive | `apps/api/test/kho-qua.test.ts` | chuyển từ kho bán sang kho quà ở quầy: thu ngân làm được, nhận luôn, tồn đổi ngay; số 0, quá tồn kho bán, quầy chi nhánh khác thì từ chối |
| R07 | positive | `apps/api/test/kho-qua-ke-toan.test.ts` | chưa có kho quà thì chứng từ không nêu kho; có kho quà thì dòng bán nêu kho bán, dòng quà nêu kho quà; phiếu trả nêu kho quà ở dòng quà |
| R08 | positive | `apps/web/test/gift-stock.test.ts` | thiếu = số tặng trừ tồn, tồn âm tính như 0, tính theo ĐVT nhỏ nhất và làm tròn lên |
| R08 | positive | `apps/web/e2e/kho-qua.e2e.ts` | quà hết ở kho quà: chuyển từ kho bán ngay trong bảng khuyến mãi; quá tồn kho bán thì chặn; mất trả lời bấm lại không chuyển hai lần |
| R08 | negative | `apps/web/e2e/kho-qua.e2e.ts` | chi nhánh không có kho quà riêng: hộp quà tay hiện tồn kho bán, quà hết tồn thì không có nút chuyển |
| R01 | positive | `apps/web/e2e/don-day-du.e2e.ts` | đơn đủ khách, khuyến mãi, quà, điểm, voucher, ghi chú bấm ở máy bán: gửi đủ, ghi đủ, quà trừ kho quà, chứng từ sang Kế toán mang mã chi nhánh của quầy |
| R07 | positive | `apps/web/e2e/don-day-du.e2e.ts` | đơn đủ khách, khuyến mãi, quà, điểm, voucher, ghi chú bấm ở máy bán: gửi đủ, ghi đủ, quà trừ kho quà, chứng từ sang Kế toán mang mã chi nhánh của quầy |

## Nguồn

- `apps/api/src/kho-qua/kho.ts`
- `apps/api/src/kho-qua/tru.ts`
- `db/migrations/0268_kiot_kho_qua.sql`
- `packages/retail-kernel/src/promo/gifts.ts`
- `apps/api/src/kho-qua/kiem.ts`
- `apps/api/src/ban-hang/lap-phieu-tra.ts`
- `apps/api/src/kho-qua/actions.ts`
- `apps/api/src/ke-toan/chung-tu.ts`
- `apps/web/src/model/sale/gift-stock.ts`
- `apps/web/src/controller/sale/useGiftStock.ts`
- `apps/web/src/view/sale/GiftTransferSheet.tsx`
- Nguồn luật: `hoanganh8389/open-ketoan@e387cf7f4:modules/pos/api/catalog.ts`, `hoanganh8389/open-ketoan@e387cf7f4:modules/pos/api/domain/order.ts`, `hoanganh8389/open-ketoan@e387cf7f4:modules/pos/api/domain/returns.ts`, `hoanganh8389/open-pos@104b3075:react/src/features/promotions/giftTransfer.ts`

## Khác hệ cũ

- Open Kế toán đòi kho quà thuộc loại KKM ở danh mục kho; Kiot không có loại kho nên chỉ chặn khi kho đang là kho bán hoặc kho hàng trả lại.
- Quà "món rẻ nhất" lấy từ kệ bán nhưng vẫn trừ kho quà như Open Kế toán; số lượng của suất này không kẹp trước theo tồn kho quà, thiếu thì chặn lúc chốt đơn.
