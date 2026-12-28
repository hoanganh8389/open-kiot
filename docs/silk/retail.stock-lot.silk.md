---
silk: bizcity_silk_thread@1
id: retail.stock-lot
title: Lô và hạn dùng của hàng tồn trong Kiot
intent: Mỗi chuyển động kho biết lấy từ lô nào, hàng gần hết hạn ra trước, hàng quay lại về đúng lô đã đi, và cửa hàng không quản lô thì không thấy gì khác.
keywords: [lo-hang, han-dung, fefo, ton-theo-lo, dem-theo-lo, sap-het-han, stock-lot]
version: 0.7.0
language: vi
repo: hoanganh8389/open-kiot
commit: c0ee75ba91167aec21cb69df4c7270ded4a7cdf1
updated: 2026-12-28
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
extends: [hoanganh8389/open-ketoan:inventory.fefo-picking]
related: [retail.stock-transfer, retail.store-cutover]
contributors: [gh:Thuy2k, gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L4-LO-1); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-28 05:53 PM Johnny Chu - Chu Hoàng Anh] L1-HANG-LO — đọc lại và ghim 0598357ea: màn bán hiện lô vừa quét, luật không đổi -->

<!-- [2026-12-28 06:09 PM Johnny Chu - Chu Hoàng Anh] L1-HANG-LO — đọc lại và ghim 1c1014fad: gộp hai nhánh cùng ghim, luật hai bên đủ -->

# Silk — Lô và hạn dùng của hàng tồn trong Kiot

## Ý định

Mỗi chuyển động kho biết lấy từ lô nào, hàng gần hết hạn ra trước, hàng quay lại về đúng lô đã đi, và cửa hàng không quản lô thì không thấy gì khác.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Phần không lô bằng tồn trừ tổng các lô, không lưu riêng; mặt hàng chưa từng có lô thì bán, trả, đếm, huỷ không ghi dòng lô nào | `packages/retail-kernel/src/chon-lo.ts#noLotQty` · `apps/api/src/ton-kho/lo.ts#phanLo` · `db/migrations/0260_kiot_lo_hang.sql` |
| R02 | Mọi nơi ghi chuyển động kho gọi cùng một hàm phân lô trong cùng giao dịch; không lô nào âm, phần lô không quá chuyển động, chỉ thêm; nhiều người bán cùng lúc không lấy trùng lô | `apps/api/src/ton-kho/lo.ts#phanLo` · `db/migrations/0260_kiot_lo_hang.sql` |
| R03 | Bán lấy hạn gần trước, cùng hạn thì lô vào trước, lô không hạn sau cùng rồi mới tới phần không lô; bỏ lô hết hạn trước ngày bán; chuyển kho và xuất điều chỉnh vẫn lấy lô quá hạn | `packages/retail-kernel/src/chon-lo.ts#pickLots` |
| R04 | Hàng quay lại về đúng lô đã đi: huỷ đơn, khách trả, huỷ phiếu xuất điều chỉnh; lô xuất trước trả trước, không quá phần của lô | `packages/retail-kernel/src/chon-lo.ts#fillLots` · `apps/api/src/ton-kho/lo.ts#phanLo` |
| R05 | Đếm tồn có thể ghi theo lô: từng lô đúng bằng số đếm, lô không khai về 0, tổng lô không quá số đếm; chỉ đếm tổng mà hụt thì trừ lô hạn gần trước | `packages/retail-kernel/src/chon-lo.ts#checkLotCount` · `apps/api/src/ton-kho/lo.ts#demLo` |
| R06 | Khi Open POS còn ghi tồn của cửa hàng, đếm theo lô chỉ nhận lần đếm đầu kỳ của mặt hàng chưa có chuyển động ở kho đó | `apps/api/src/ton-kho/lo.ts#kiemGhiLo` |
| R07 | Xem tồn từng lô theo kho, hạn gần trước, có số ngày còn lại và phần không lô; chỉ kho thuộc phạm vi chi nhánh của mình | `apps/api/src/ton-kho/lo-doc.ts` |
| R08 | Hàng sắp hết hạn: các lô còn tồn có hạn trong số ngày đã chọn, gồm cả lô đã quá hạn, gần hạn trước; 0 ngày là không giới hạn; hàng không có hạn xếp sau cùng và bỏ được bằng bộ lọc; cùng lô ở nhiều kho của chi nhánh gộp một dòng | `packages/retail-kernel/src/han-dung.ts#expiryEntries` · `apps/api/src/ton-kho/sap-het-han.ts` |
| R09 | Người lập chọn được lô cho dòng chuyển kho: chỉ lô có số, còn tồn ở kho xuất; hạn lấy theo lô; các dòng cùng lô cộng lại không quá tồn lô; lúc xuất chỉ lấy lô đã chọn, thiếu thì phần thiếu là phần không lô, không tự lấy lô khác | `packages/retail-kernel/src/chon-lo.ts#chooseLots` · `apps/api/src/ton-kho/lo-chon.ts#ganLo` · `db/migrations/0261_kiot_lo_chon.sql` |
| R10 | Màn Hàng sắp hết hạn: đỏ khi quá hạn hoặc còn tới 7 ngày, vàng khi còn tới 15 ngày; lọc theo đúng chữ hiện trên màn; tệp Excel mỗi lô một dòng của phần đang hiện | `apps/web/src/model/stock/expiry.ts` · `apps/web/src/view/stock/ExpiryTab.tsx` |
| R11 | Đơn bán có khuyến mại theo lô chỉ định lô đã tính cho từng dòng: các dòng đó được phân lô trước, lô hết hạn trước ngày bán bị bỏ qua, thiếu thì lấy theo hạn như thường; phiếu khác không dùng được | `apps/api/src/ton-kho/lo.ts#phanLo` |
| R12 | Hàng sắp hết hạn: mặt hàng thuộc nhóm chiến lược đang dùng đứng trước, theo đường dẫn của nhóm rồi theo tên; nhãn nhóm là mã và tên; trên màn chọn nhiều nhóm là lấy hàng của một trong các nhóm đó | `apps/api/src/ton-kho/nhom-chien-luoc.ts#nhomChienLuoc` · `apps/web/src/model/stock/expiry.ts#inGroups` · `db/migrations/0266_kiot_nhom_chien_luoc.sql` |
| R13 | Quét mã vạch dán theo lô ở quầy ra đúng mặt hàng kèm số lô, hạn, số ngày còn lại và tồn của lô ở kho của quầy; một lô có nhiều mã, một mã chỉ thuộc một lô và không trùng mã hàng; chỉ khớp trọn mã | `apps/api/src/ban-hang/doc.ts#findItems` · `apps/api/src/ban-hang/kiem-gia.ts#registerPriceValidators` · `modules/ban-hang/ma-vach-lo.ts#MaVachLo` |

## Ghi công

- gh:Thuy2k, gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan@e387cf7f4

## Lịch sử

- 2026-12-28: 0.7.0, thêm R13 — hồi cứu (retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586:functions/ajax/class-tgs-pos-ajax-product.php:28-139; không tính là bằng chứng native (UIU-05b). Ghim lại `21a70251f`.
- 2026-12-27: 0.6.0, thêm R12 (L4-HCL, nhóm hàng chiến lược) từ hoanganh8389/open-pos@104b3075:include/class-tgs-pos-expiring-products.php.
- 2026-12-27: L4-MAN-HAN thêm R10 cùng màn Hàng sắp hết hạn.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan@e387cf7f4; không tính là bằng chứng native (UIU-05b).
- 2026-12-27: 0.2.0, thêm R08 (hàng sắp hết hạn) từ hoanganh8389/open-pos@104b3075.
- 2026-12-27: 0.3.0, thêm R09 (người lập chọn lô) từ hoanganh8389/open-ketoan@e387cf7f4.
- 2026-12-27: 0.5.0, thêm R11 (lô ưu tiên của đơn có khuyến mại theo lô), việc L2-KM5; 0.4.0 / R10 ở việc của Lane 4.

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | negative | `apps/api/test/lo-hang.test.ts` | mặt hàng chưa từng có lô: đếm, bán, trả, huỷ không sinh dòng lô nào, không có trong tồn theo lô |
| R01 | positive | `packages/retail-kernel/test/chon-lo.test.ts` | phần không lô = tồn − các lô; âm khi bán quá phần lô còn hạn |
| R02 | positive | `apps/api/test/lo-hang.test.ts` | mọi nơi ghi kiot_stock_move đều gọi phanLo; chỉ một tệp ghi kiot_lot_move |
| R02 | positive | `apps/api/test/lo-hang.test.ts` | tám thu ngân bán cùng lúc: không lô nào bị lấy quá, mỗi đơn đủ lô, tổng khớp |
| R02 | negative | `apps/api/test/lo-hang.test.ts` | CSDL chặn: lô âm, phần lô ngược chiều hoặc quá chuyển động, dòng lô không gắn chuyển động, sửa, xoá |
| R03 | positive | `apps/api/test/lo-hang.test.ts` | bán: hạn gần trước, qua nhiều lô; hết hạn hôm nay vẫn bán, hết hạn hôm qua thì bỏ; lô không hạn sau cùng rồi tới phần không lô |
| R03 | positive | `apps/api/test/lo-hang.test.ts` | xuất điều chỉnh lấy cả lô quá hạn trước; huỷ phiếu thì về đúng lô |
| R03 | positive | `packages/retail-kernel/test/chon-lo.test.ts` | ví dụ của sợi FEFO: ngày 14/12 cần 8; bán bỏ lô quá hạn, chuyển kho vẫn lấy |
| R03 | positive | `packages/retail-kernel/test/chon-lo.test.ts` | hết hạn đúng ngày bán vẫn lấy; cùng hạn thì lô vào trước, rồi lô khai trước; số lẻ cộng đúng |
| R04 | positive | `apps/api/test/lo-hang.test.ts` | trả hàng: về đúng lô đã bán, lô xuất trước trả trước, nhiều lần trả không quá phần của lô; phần bán không lô thì trả về không lô |
| R04 | positive | `apps/api/test/lo-hang.test.ts` | huỷ đơn chờ chuyển khoản: trả đúng các lô của đơn, kể cả khi lô khác đã đổi; đổi hàng: hàng trả về lô cũ rồi đơn mới lấy hạn gần trước |
| R04 | positive | `apps/api/test/lo-hang.test.ts` | hai dòng cùng mã trong một đơn lấy nối tiếp nhau; dòng nào trả về lô của dòng đó |
| R05 | positive | `apps/api/test/lo-hang.test.ts` | đếm theo lô: từng lô đúng số đếm, phần không khai là không lô; đếm lại thì lô vắng về 0, tổng tồn không đổi cũng ghi được; đếm tổng bị hụt thì trừ lô hạn gần trước |
| R05 | negative | `apps/api/test/lo-hang.test.ts` | đếm theo lô sai: không số không hạn, trùng lô, tổng lô vượt số đếm, ngày không có thật ⇒ 400, tồn không đổi |
| R06 | negative | `apps/api/test/lo-hang.test.ts` | Open POS đang ghi (ADR-0010): đếm theo lô chỉ nhận lần đầu kỳ của mặt hàng; đếm tổng như cũ |
| R07 | positive | `apps/api/test/lo-hang.test.ts` | tồn theo lô: hạn gần trước, có số ngày còn lại; tìm theo mã, tên; chi nhánh khác 403, cửa hàng khác không thấy; ký tự % không phải ký tự đại diện |
| R08 | positive | `apps/api/test/sap-het-han.test.ts` | mặc định: mọi hàng còn tồn, gồm hàng không hạn; mỗi hàng các lô gần hạn trước, cùng lô ở hai kho của chi nhánh gộp lại; hết tồn thì không có; xếp theo tên |
| R08 | positive | `apps/api/test/sap-het-han.test.ts` | 30 ngày, chỉ hàng có hạn: gồm hàng đã quá hạn, bỏ lô xa và hàng không hạn; đúng 31 ngày thì có khi hỏi 31; số tổng theo phần đang hiện |
| R08 | positive | `apps/api/test/sap-het-han.test.ts` | có định mức tồn đang áp dụng của các kho; bán hết lô thì lô rời danh sách; kho bán quá phần lô còn hạn không trừ vào phần không lô của kho kia |
| R08 | negative | `apps/api/test/sap-het-han.test.ts` | một kho; chi nhánh khác 403, cửa hàng khác không thấy; số ngày ngoài 0–365 hoặc bộ lọc lạ ⇒ 400 |
| R08 | positive | `packages/retail-kernel/test/han-dung.test.ts` | lọc số ngày: còn đúng 7 ngày thì có, 8 ngày thì không; quá hạn và hết hạn hôm nay vẫn có; 0 = không giới hạn |
| R08 | positive | `packages/retail-kernel/test/han-dung.test.ts` | hàng không hạn: lọc "tất cả" thì có dù đặt số ngày, xếp sau cùng, phần không lô trước lô có số; "chỉ hàng có hạn" thì bỏ |
| R09 | positive | `apps/api/test/lo-chon.test.ts` | đề nghị chọn lô hạn xa: hạn lấy theo lô, hai bên đều thấy số lô và hạn, bên nhận không thấy tồn; duyệt, xuất, nhận đều đúng lô đó; dòng để tự động thì không có trường lô và lấy hạn gần trước |
| R09 | negative | `apps/api/test/lo-chon.test.ts` | chỉ chọn được lô còn tồn ở kho xuất: lô lạ, sai hạn, lô của kho khác, hai dòng cùng lô cộng lại vượt tồn lô ⇒ 400; gõ hạn mà không có số lô thì coi như tự động; dòng tự động nhường lô đã chọn |
| R09 | positive | `apps/api/test/lo-chon.test.ts` | cùng số lô hai hạn: gửi hạn thì đúng lô đó, không gửi thì hạn gần nhất, null là lô không hạn |
| R09 | negative | `apps/api/test/lo-chon.test.ts` | lô đã chọn bị bán bớt trước lúc xuất: phần thiếu là không lô, không tự lấy lô khác; phiếu trả về vẫn theo lô đã nhận |
| R09 | positive | `packages/retail-kernel/test/chon-lo.test.ts` | lô đã chọn: chỉ lấy lô đó dù có lô hạn gần hơn; thiếu thì thôi, không lấy lô khác |
| R09 | negative | `packages/retail-kernel/test/chon-lo.test.ts` | kiểm lô chọn: không phân biệt hoa thường, hạn theo lô; cộng các dòng cùng lô; lô không số không chọn được |
| R08 | positive | `apps/web/e2e/kho-han.e2e.ts` | hàng sắp hết hạn: tô theo ngày còn lại, chọn khoảng ngày, lọc cột, xem từng lô, Excel theo phần đang hiện |
| R10 | positive | `apps/web/e2e/kho-han.e2e.ts` | hàng sắp hết hạn: tô theo ngày còn lại, chọn khoảng ngày, lọc cột, xem từng lô, Excel theo phần đang hiện |
| R10 | positive | `apps/web/test/expiry.test.ts` | ngưỡng như OpenPOS: quá hạn tới 7 ngày là gấp, 8 tới 15 ngày là sắp tới, xa hơn hoặc không hạn thì thường |
| R10 | negative | `apps/web/test/expiry.test.ts` | lọc theo chữ hiện trên màn, không dấu: tiền và số có dấu chấm, ngày kiểu Việt, câu còn lại |
| R11 | positive | `apps/api/test/khuyen-mai-lo-chot.test.ts` | dòng có lô ưu tiên lấy trước dòng ghi trước nó; dòng thường nhận phần còn lại |
| R11 | negative | `apps/api/test/khuyen-mai-lo-chot.test.ts` | lô ưu tiên đã hết hạn trước ngày bán thì không xuất, lấy lô còn hạn |
| R11 | negative | `apps/api/test/khuyen-mai-lo-chot.test.ts` | không phải phiếu bán thì bỏ qua lô ưu tiên |
| R12 | positive | `apps/api/test/sap-het-han.test.ts` | hàng thuộc nhóm chiến lược đứng trước, theo đường dẫn nhóm rồi theo tên; nhóm ngừng dùng coi như không có; nhãn gồm mã và tên |
| R12 | positive | `apps/web/test/expiry.test.ts` | nhóm chiến lược: đếm theo nhóm, giữ thứ tự máy chủ; chọn nhiều nhóm là một trong các nhóm; nhóm đã chọn không còn thì lấy hết |
| R12 | positive | `apps/web/e2e/kho-han.e2e.ts` | hàng nhóm chiến lược đứng trước theo thứ tự nhóm; bấm nhóm để lọc, bấm nhiều nhóm; xoá bộ lọc thì hiện lại hết |
| R13 | positive | `apps/api/test/ma-vach-lo.test.ts` | quét mã lô: ra đúng mặt hàng, đánh dấu khớp mã, kèm số lô, hạn, số ngày còn lại và tồn của lô ở kho của quầy; nhiều mã cùng một lô |
| R13 | positive | `apps/api/test/ma-vach-lo.test.ts` | lô đã quá hạn hoặc chưa có ở kho vẫn ra mặt hàng, nói rõ số ngày âm hoặc tồn lô bằng 0 |
| R13 | negative | `apps/api/test/ma-vach-lo.test.ts` | mã lạ, mã gõ dở, mã đã ngừng dùng và cửa hàng khác: không ra; tìm theo mã hàng hay tên thì không kèm lô |
| R13 | negative | `apps/api/test/ma-vach-lo.test.ts` | khai sai: trùng mã lô, trùng mã hàng, mặt hàng lạ, không số lô không hạn, mã có khoảng trắng; thu ngân không khai được |
| R13 | positive | `apps/web/e2e/hang-lo.e2e.ts` | quét mã lô: món vào giỏ, hiện số lô, hạn dùng và tồn của lô; lô quá hạn thì cảnh báo; quét mã thường thì hết câu về lô |
| R13 | positive | `apps/web/test/lot.test.ts` | nêu số lô, hạn dùng, số ngày còn lại và tồn của lô; quá hạn hoặc hết tồn lô thì cảnh báo |

## Nguồn

- `packages/retail-kernel/src/chon-lo.ts`
- `apps/api/src/ton-kho/lo.ts`
- `db/migrations/0260_kiot_lo_hang.sql`
- `apps/api/src/ton-kho/lo-doc.ts`
- `apps/api/src/ton-kho/lo-chon.ts`
- `db/migrations/0261_kiot_lo_chon.sql`
- `packages/retail-kernel/src/han-dung.ts`
- `apps/api/src/ton-kho/sap-het-han.ts`
- `apps/web/src/model/stock/expiry.ts`
- `apps/web/src/view/stock/ExpiryTab.tsx`
- Màn: `hoanganh8389/open-pos@104b3075:templates/front/pos-expiring.php`
- Nguồn luật hàng sắp hết hạn: `hoanganh8389/open-pos@104b3075:include/class-tgs-pos-expiring-products.php`
- Nguồn luật: `hoanganh8389/open-ketoan@e387cf7f4:packages/kernel/src/modules/inventory/lot.service.ts`
- Nguồn luật chọn lô trên phiếu: `hoanganh8389/open-ketoan@e387cf7f4:modules/de-nghi-dieu-chuyen/api/service.ts`, `hoanganh8389/open-pos@104b3075:react/src/features/khoChuyen/ChonLo.tsx`
- Quyết định: `docs/adr/ADR-0012-lo-va-han-dung.md`
- `apps/api/src/ton-kho/nhom-chien-luoc.ts`
- `modules/ban-hang/nhom-chien-luoc.ts`

## Dùng lại

Thứ tự chọn lô lấy từ `hoanganh8389/open-ketoan:inventory.fefo-picking@0.3.1` (R01, R02, R05); R03 ở trên là phần áp dụng cho Kiot.

## Khác hệ cũ

- OpenPOS PHP quản mỗi đơn vị hàng một mã định danh và thu ngân quét từng mã; Kiot theo Kế toán: số lô, hạn dùng, số lượng, máy chủ tự chọn.
- Kế toán giữ sổ lô chính thức; Kiot chỉ giữ phân lô vận hành, chưa gửi lô sang Kế toán.
- Kế toán xếp lô có số không hạn chung với phần không lô theo ngày nhập; Kiot lấy lô có số trước.
- Khi hàng đã nhận bị bán mất rồi mới bỏ nhận, Kiot lấy lô khác đang có thay vì chặn; tổng tồn vẫn do chính sách tồn âm quyết định.
- Danh sách hàng sắp hết hạn của OpenPOS có ảnh, mã vạch, nhãn hàng; Kiot chưa có các dữ liệu đó.
- OpenPOS lấy nhóm chiến lược từ bảng dùng chung của mạng website; Kiot khai ở màn Nhóm hàng chiến lược và gắn mã nhóm ở màn Thuế suất mặt hàng.
- Hai lô cùng số khác hạn: Kế toán nhận lô hạn gần nhất; Kiot nhận thêm hạn dùng để chọn đúng lô.
- Chưa có: nhập ảnh tồn lô lúc cắt chuyển, chọn lô trên phiếu xuất điều chỉnh.
