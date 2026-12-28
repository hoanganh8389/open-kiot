---
silk: bizcity_silk_thread@1
id: retail.return-approval
title: Duyệt trả hàng quá hạn và nơi được nhận trả
intent: Hàng trả trễ hạn hoặc mua ở cửa hàng khác vẫn nhận được khi có người thứ hai duyệt đúng món, đúng số; hàng lỗi không quay lại kệ bán; đơn đã lên hoá đơn công ty thì kế toán xử lý.
keywords: [trả quá hạn, duyệt trả hàng, trả khác cửa hàng, mã số thuế, hàng lỗi, kho hàng trả lại]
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

<!-- sinh bằng silk.mjs new (việc L2-TRA-DUYET); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Duyệt trả hàng quá hạn và nơi được nhận trả

## Ý định

Hàng trả trễ hạn hoặc mua ở cửa hàng khác vẫn nhận được khi có người thứ hai duyệt đúng món, đúng số; hàng lỗi không quay lại kệ bán; đơn đã lên hoá đơn công ty thì kế toán xử lý.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Trả quá hạn, hoặc trả ở chi nhánh không nhận đơn của cửa hàng khác, thì gửi yêu cầu; người khác có quyền duyệt mới quyết được, người gửi không tự duyệt hay từ chối; từ chối phải có lý do | `apps/api/src/tra-hang/yeu-cau.ts#decideRequest` · `apps/api/src/tra-hang/yeu-cau-actions.ts#returnRequestCreateAction` |
| R02 | Phiếu trả theo yêu cầu phải đúng đơn, đúng chi nhánh, đúng từng dòng, số lượng, tình trạng đã duyệt; mỗi yêu cầu dùng một lần, trong cùng giao dịch với phiếu trả | `apps/api/src/tra-hang/yeu-cau.ts#requestForReturn` · `apps/api/src/tra-hang/yeu-cau.ts#markUsed` · `packages/retail-kernel/src/return-gate.ts#sameReturnLines` |
| R03 | Một đơn ở một chi nhánh nhận trả chỉ có một yêu cầu còn mở; đơn còn hạn và chi nhánh nhận được thì không cho gửi | `apps/api/src/tra-hang/yeu-cau.ts#openRequest` |
| R04 | Trả đơn của cửa hàng khác chỉ khi hai chi nhánh cùng mã số thuế; thiếu mã một bên là không cùng, và không ai duyệt bỏ qua được | `packages/retail-kernel/src/return-gate.ts#otherShopBlock` · `packages/retail-kernel/src/return-gate.ts#sameTaxCode` |
| R05 | Hàng lỗi hoặc hết hạn về kho hàng trả lại của chi nhánh, không về kho đang bán; chi nhánh chưa khai kho đó thì không nhận hàng lỗi | `apps/api/src/tra-hang/luat.ts#badKhoOf` · `packages/retail-kernel/src/return-gate.ts#conditionsOf` |
| R06 | Đơn đã lên hoá đơn có mã số thuế người mua thì máy bán không trả, không đổi, không xin duyệt; người có quyền kế toán lập phiếu trả kèm hoá đơn điều chỉnh; hoá đơn chưa rõ đã phát hành hay chưa cũng coi như đã có | `apps/api/src/tra-hang/luat.ts#blocksOf` |
| R07 | Hạn trả theo chi nhánh nhận trả, 0 đến 60 ngày; chi nhánh không khai thì theo hạn chung của cửa hàng | `apps/api/src/tra-hang/luat.ts#ruleOf` |
| R08 | Đổi hàng theo đúng luật duyệt của trả hàng: chưa duyệt thì không mở được hoá đơn đổi; hoá đơn đổi mang mã yêu cầu và tình trạng từng dòng; yêu cầu hết hiệu lực lúc thanh toán thì không ghi đơn nào và báo lý do | `apps/api/src/actions/doi-hang.ts#exchangeCreateAction` · `apps/web/src/model/returns/errors.ts#saleError` |

## Khác biệt đã biết

<!-- [2026-12-28 12:22 AM Johnny Chu - Chu Hoàng Anh] L2-TRA-DUYET -->
- Kế toán có một công tắc chung cộng danh sách chi nhánh không nhận; Kiot chỉ có công tắc của từng chi nhánh.
- Quà nguyên vẹn khách trả lại vẫn về kho bán; Kế toán có kho quà riêng (NT-BH-035), Kiot chưa có.
- Chứng từ trả gửi Kế toán đã nêu kho nhận hàng lỗi (`hoanganh8389/open-kiot:retail.sale-return` R14); mã kho khai ở Kiot phải trùng mã kho ở Kế toán.
- Yêu cầu đã duyệt mà không dùng thì vẫn còn mở, chưa có nút thu hồi (Kế toán cũng vậy).

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705

## Lịch sử

- 2026-12-28: 0.2.0, thêm R08: đổi hàng dùng chung khung duyệt — hồi cứu (retrospective) từ hoanganh8389/open-pos@104b3075 react/src/features/returns/ReturnDialog.tsx:153; không tính là bằng chứng native (UIU-05b).
<!-- [2026-12-28 Johnny Chu - Chu Hoàng Anh] L3-TRA-QL -->
- 2026-12-28: 0.1.1, màn trả hàng đã gửi yêu cầu nên không còn đường ghi chú duyệt tại chỗ; thêm bằng chứng của màn. Luật không đổi. Ghim lại `b9c9f1917`.
- 2026-12-28: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/duyet-tra.test.ts` | gửi yêu cầu, người khác duyệt, lập phiếu đúng nội dung; dùng xong thì không dùng lại |
| R01 | negative | `apps/api/test/duyet-tra.test.ts` | người gửi không tự duyệt hay từ chối; từ chối phải có lý do; đã quyết thì thôi; sau khi bị từ chối gửi lại được |
| R02 | positive | `packages/retail-kernel/test/return-gate.test.ts` | khớp theo dòng, số lượng, tình trạng; thứ tự, cách tách dòng và cách viết số không tính |
| R02 | negative | `apps/api/test/duyet-tra.test.ts` | chi nhánh tắt nhận đơn ngoài: gửi yêu cầu, duyệt rồi trả được; duyệt quá hạn không mở được công tắc này |
| R03 | positive | `apps/api/test/duyet-tra.test.ts` | hai người cùng gửi, rồi cùng lập phiếu theo một yêu cầu: mỗi thứ chỉ một |
| R03 | negative | `apps/api/test/duyet-tra.test.ts` | còn trong hạn thì không cho gửi; đơn huỷ, trả quá số còn lại, thiếu lý do thì từ chối ngay lúc gửi; yêu cầu của đơn khác không dùng được |
| R04 | positive | `packages/retail-kernel/test/return-gate.test.ts` | cùng cửa hàng thì luôn nhận; khác cửa hàng thì phải cùng mã số thuế và chi nhánh nhận đơn ngoài |
| R04 | negative | `apps/api/test/duyet-tra.test.ts` | cùng mã số thuế mới nhận; thiếu hoặc khác mã thì không ai duyệt bỏ qua được |
| R05 | positive | `apps/api/test/duyet-tra.test.ts` | hàng lỗi về kho hàng trả lại, hàng nguyên vẹn về kho bán; tiền hoàn như nhau; chưa khai kho thì không nhận hàng lỗi |
| R05 | negative | `packages/retail-kernel/test/return-gate.test.ts` | không ghi tình trạng là nguyên vẹn; một dòng hai tình trạng trong một phiếu thì từ chối |
| R06 | negative | `apps/api/test/duyet-tra.test.ts` | đơn đã lên hoá đơn có mã số thuế: quản lý không trả, không xin duyệt được; kế toán trả được; hoá đơn khách lẻ, hoá đơn bị từ chối thì trả như thường |
| R07 | positive | `apps/api/test/duyet-tra.test.ts` | chi nhánh có hạn trả riêng thì theo hạn đó, kể cả 0 ngày; bỏ khai thì về hạn chung |
| R01 | positive | `apps/web/e2e/hoan-hang-quan-ly.e2e.ts` | quá hạn: gửi yêu cầu, người gửi không tự duyệt được, chủ duyệt, quản lý lập phiếu đúng nội dung đã khoá |
| R06 | negative | `apps/web/e2e/hoan-hang-quan-ly.e2e.ts` | đơn đã lên hoá đơn có mã số thuế: quản lý thấy câu chuyển kế toán và không lập được phiếu |
| R08 | positive | `apps/web/e2e/doi-hang-duyet.e2e.ts` | đơn cửa hàng khác: chưa duyệt thì không đổi được; duyệt rồi đổi đúng dòng, đúng tình trạng, hàng lỗi về kho hàng trả lại |
| R08 | negative | `apps/web/e2e/doi-hang-duyet.e2e.ts` | đơn quá hạn: đang đổi dở mà yêu cầu đã dùng ở máy khác thì báo rõ và chỉ lối làm lại, không ghi đơn nào |
| R08 | positive | `apps/api/test/duyet-tra.test.ts` | duyệt hàng lỗi thì phải trả đúng hàng lỗi; đổi hàng: hàng lỗi về kho hàng trả lại, đơn mới lấy từ kho bán |

## Nguồn

- `apps/api/src/tra-hang/yeu-cau.ts`
- `apps/api/src/tra-hang/yeu-cau-actions.ts`
- `packages/retail-kernel/src/return-gate.ts`
- `apps/api/src/tra-hang/luat.ts`
- `apps/web/src/model/returns/errors.ts`
- `apps/api/src/actions/doi-hang.ts`
