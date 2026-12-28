---
silk: bizcity_silk_thread@1
id: retail.stock-transfer
title: Chuyển kho giữa kho và chi nhánh của cửa hàng
intent: Hàng rời kho này sang kho kia không bao giờ mất hay nhân đôi: kho gửi giảm khi xuất, kho nhận chỉ tăng theo số thực nhận, phần chưa nhận nhìn thấy được là đang trên đường.
keywords: [chuyen-kho, dieu-chuyen, nhan-hang, hang-di-duong, kho-qua, nhan-thieu, de-nghi-dieu-chuyen, phieu-tra, bien-ban-chenh-lech, nhat-ky-chuyen-kho, stock-transfer]
version: 0.11.0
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
extends: [hoanganh8389/open-ketoan:inventory.stock-transfer]
related: [retail.counter-scope, retail.store-cutover, retail.stock-lot]
contributors: [gh:Thuy2k, gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L4-CHUYEN-KHO); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 03:57 PM Johnny Chu - Chu Hoàng Anh] L1-CHUYEN-KHO — đọc lại và ghim 79a29bdc1: chỉ gắn ca màn hình, mã máy chủ không đổi -->

<!-- [2026-12-27 03:59 PM Johnny Chu - Chu Hoàng Anh] L1-CHUYEN-KHO — đọc lại và ghim e00a2f7ea: gộp R13 (phiếu mang lô) từ main, luật và mã máy chủ không đổi so với bản 0.5.0 -->

<!-- [2026-12-27 04:13 PM Johnny Chu - Chu Hoàng Anh] L1-CHUYEN-KHO — đọc lại và ghim ef6d5ba6c: gộp main; R14 (sang Kế toán từng đầu) khớp mã, luật không đổi -->

# Silk — Chuyển kho giữa kho và chi nhánh của cửa hàng

## Ý định

Hàng rời kho này sang kho kia không bao giờ mất hay nhân đôi: kho gửi giảm khi xuất, kho nhận chỉ tăng theo số thực nhận, phần chưa nhận nhìn thấy được là đang trên đường.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Tổng tồn mọi kho cộng hàng đang trên đường cộng phần đã lập biên bản mất không đổi qua mọi thứ tự xuất, nhận, bỏ nhận, biên bản, từ chối, huỷ; số dư luôn bằng tổng chuyển động chỉ thêm | `apps/api/src/chuyen-kho/ghi.ts#dong` · `db/migrations/0252_kiot_chuyen_kho.sql` |
| R02 | Nhận theo số thực nhận từng dòng; dòng không gửi là nhận hết phần còn chờ; phần thiếu vẫn treo trên đường, phiếu ở trạng thái đang nhận; không nhận vượt số còn chờ | `packages/retail-kernel/src/chuyen-kho.ts#planReceipt` · `packages/retail-kernel/src/chuyen-kho.ts#statusOf` |
| R03 | Gửi lại cùng khoá không ghi thêm; nhiều người nhận cùng lúc chỉ một lệnh được; lệnh nhận sau khi đã đủ bị chặn | `apps/api/src/chuyen-kho/nap.ts#loadPhieu` · `apps/api/src/chuyen-kho/actions.ts#chuyenKhoNhanAction` |
| R04 | Bên gửi lập, xuất, huỷ; bên nhận nhận, bỏ nhận, từ chối; chi nhánh mỗi phía đọc từ phiếu, không từ lệnh; kho tổng không gắn quầy chỉ người không bị giới hạn chi nhánh được thao tác | `apps/api/src/chuyen-kho/nap.ts#assertSide` |
| R05 | Lập là xuất luôn; hai kho cùng chi nhánh thì nhận luôn; khác chi nhánh cần quyền duyệt xuất; nháp chưa đụng tồn, bên nhận chưa thấy, người lập và người sửa cuối không tự duyệt | `apps/api/src/chuyen-kho/actions.ts#chuyenKhoLapAction` · `packages/retail-kernel/src/chuyen-kho.ts#shipBlockedFor` |
| R06 | Bỏ nhận chỉ gỡ lần nhận cuối; từ chối chỉ khi chưa nhận lần nào; huỷ đảo mọi lần nhận rồi trả về kho gửi; hàng đã bán khỏi kho nhận thì không đảo được, trừ khi cửa hàng cho tồn âm; phiếu đã đóng không mở lại | `packages/retail-kernel/src/chuyen-kho.ts#assertStep` · `apps/api/src/chuyen-kho/ghi.ts#boNhanCuoi` |
| R07 | Đầu nào còn để Open POS ghi thì Kiot không xuất, nhận hay huỷ; mỗi bước đổi tồn một sự kiện mang ledger post hoặc hold, không mang giá vốn hay bút toán | `apps/api/src/chuyen-kho/nap.ts#khoLedger` · `apps/api/src/chuyen-kho/actions.ts` |
| R08 | Đề nghị điều chuyển không đụng tồn; bên nhận hoặc người duyệt toàn cửa hàng duyệt thì đúng một phiếu nháp được lập trong cùng giao dịch, đứng tên người đề nghị; bên gửi duyệt xuất sau, tồn kiểm lại lúc đó | `apps/api/src/de-nghi-chuyen/actions.ts#deNghiDuyetAction` · `apps/api/src/chuyen-kho/actions.ts#lapPhieu` |
| R09 | Hàng đã nhận trả lại bằng phiếu trả do bên nhận lập: nháp chuyển ngược nối phiếu gốc, mỗi dòng không quá số đã nhận trừ các phiếu trả còn hiệu lực; không tự lập phiếu trả cho phần thiếu; bỏ nhận hay huỷ phiếu gốc thì phiếu trả nháp huỷ theo, phiếu trả đã xuất thì chặn | `packages/retail-kernel/src/chuyen-kho.ts#planReturn` · `apps/api/src/chuyen-kho/actions.ts#donPhieuTra` |
| R10 | Phần chưa về đóng bằng biên bản chênh lệch của quản lý bên nhận, không quá số còn chờ, có nguyên nhân và nội dung: giao thiếu hoặc quay về thì cộng lại kho gửi; mất, quy trách nhiệm, hao hụt thì không vào tồn kho nào; cả phiếu quay về thì phải từ chối phiếu | `packages/retail-kernel/src/chuyen-kho.ts#planSettle` · `apps/api/src/chuyen-kho/ghi.ts#lapBienBan` |
| R11 | Ghi chú phiếu và ghi chú từng dòng sửa được ở cả hai phía cho tới khi phiếu đóng, kể cả sau khi xuất và nhận; không đổi mặt hàng, số lượng, tồn, không phát sự kiện, không tính là người sửa cuối khi duyệt xuất | `apps/api/src/chuyen-kho/ghi-chu.ts#chuyenKhoGhiChuAction` · `db/migrations/0257_kiot_chuyen_kho_ghi_chu.sql` |
| R12 | Nhật ký thay đổi đọc từ các bản chứng từ đã lưu trong 10 ngày, mới nhất trước: việc gì, ai làm, trước và sau; bên nhận không thấy việc làm trên phiếu nháp | `packages/retail-kernel/src/nhat-ky-chuyen.ts#transferDiff` · `apps/api/src/chuyen-kho/ghi-chu.ts#chuyenKhoNhatKyAction` |
| R13 | Phiếu chuyển mang lô: lô chốt lúc xuất, hạn gần trước, kể cả lô quá hạn; nhận, trả phần thiếu, bỏ nhận, phiếu trả đi theo đúng lô đã xuất; tổng từng lô ở kho gửi, trên đường và kho nhận không đổi, trừ phần đã lập biên bản mất | `apps/api/src/ton-kho/lo.ts#phanLo` · `apps/api/src/chuyen-kho/ghi.ts` |
| R14 | Sang Kế toán mỗi đầu một chứng từ, chỉ có lượng, kèm lô nếu người lập đã chọn: đầu xuất dùng mã phiếu, mỗi lần nhận một mã riêng theo số thực nhận và chờ đầu xuất; bỏ nhận, từ chối, huỷ thì huỷ đúng chứng từ đó; hàng chưa rời hoặc đã về kho gửi thì đầu xuất có bản kế tiếp; phần mất chờ người chọn mục đích xuất ở Kế toán, không tự đặt | `apps/api/src/ke-toan/chuyen-kho.ts#toStockTransferDocument` · `apps/api/src/ke-toan/chuyen-kho.ts#onStockTransfer` |
| R15 | Dòng đề nghị và dòng phiếu chuyển chọn được lô hoặc để tự động; lô đi từ đề nghị sang phiếu nháp rồi tới lúc xuất; đổi lô ở phiếu nháp có trong nhật ký; đã xuất thì không đổi; bên nhận thấy số lô, hạn dùng, không thấy tồn bên gửi | `apps/api/src/ton-kho/lo-chon.ts#ganLo` · `apps/api/src/de-nghi-chuyen/actions.ts` · `apps/api/src/chuyen-kho/actions.ts` |
| R16 | Form đề nghị: tổng các dòng cùng mã không quá tồn kho gửi, gõ quá thì kéo về mức còn lại và báo; chọn đơn vị lớn thì bỏ phần lẻ; sửa đề nghị thì hỏi lại tồn hiện tại | `apps/web/src/model/stock/request.ts#maxOf` · `apps/web/src/model/stock/request.ts#problemOf` |
| R17 | Nhập đề nghị từ Excel: mỗi mã khớp đúng một mặt hàng theo mã hàng hoặc mã vạch, tổng cả lưới lẫn tệp không quá tồn; còn một lỗi thì không thêm dòng nào; gộp dòng trùng mã khi cùng lô | `apps/web/src/model/stock/request-import.ts#matchImport` · `apps/api/src/de-nghi-chuyen/doc.ts` |
| R18 | Lưu đề nghị mà mất trả lời thì chỉ gửi lại được đúng nội dung và khoá đã gửi, kể cả sau khi tải lại trang; không ra đề nghị thứ hai | `apps/web/src/controller/stock/useRequestForm.ts#useRequestForm` · `apps/web/src/controller/useSend.ts#useSend` |
| R19 | Báo cáo chuyển kho nội bộ: mỗi dòng hàng một dòng, chi nhánh đối ứng tính theo phía đang xem, bên nhận không thấy phiếu nháp; giá là giá bán đang dùng ở kho gửi; mỗi trang 50 phiếu, tổng là tổng của trang | `apps/api/src/chuyen-kho/bao-cao.ts#chuyenKhoBaoCaoAction` |
| R20 | Phiếu đã xuất mà chưa nhận dòng nào quay lại chờ duyệt được: hàng về đúng lô ở kho gửi, phiếu thành nháp sửa được, người duyệt xuất lại; mỗi lần xuất lại là một đợt có mã chuyển động riêng. CSDL chặn đưa về nháp khi còn lần nhận hoặc không tăng đợt | `apps/api/src/chuyen-kho/lam-lai.ts` · `packages/retail-kernel/src/chuyen-kho.ts#roundKey` · `db/migrations/0290_kiot_chuyen_kho_lam_lai.sql` |
| R21 | Phiếu bị từ chối khôi phục được bởi bên nhận có quyền huỷ phiếu: kho gửi trừ lại đúng lô đã gửi, bên nhận có đủ hàng. Kho gửi thiếu tồn, hoặc phiếu trả mà hàng đó đã trả bằng phiếu khác hay phiếu gốc đã huỷ, thì không ghi gì. Phiếu đã huỷ không mở lại | `apps/api/src/chuyen-kho/lam-lai.ts` · `db/migrations/0290_kiot_chuyen_kho_lam_lai.sql` |
| R22 | Sang Kế toán theo đợt: đợt đầu bị rút thì chứng từ báo huỷ, đợt sau mang mã riêng và số mới, lần nhận chờ đúng đợt của nó; đối soát ngày không tính đợt đã rút là lệch | `apps/api/src/ke-toan/chuyen-kho.ts` · `apps/api/src/ke-toan/doi-soat.ts` |
| R23 | Huỷ hết đề nghị đang chờ của chi nhánh mình lập, kể cả ngày trước: phải có quyền duyệt đề nghị và lý do; phiếu còn nguyên cùng người huỷ; đề nghị đã duyệt hoặc đã thành phiếu thì giữ | `apps/api/src/de-nghi-chuyen/actions.ts` |
| R24 | Chi tiết phiếu cho biết chứng từ sinh ra phiếu (đề nghị điều chuyển, phiếu gốc của phiếu trả, hoặc lập trực tiếp) và giá trị theo giá bán đang dùng ở kho gửi, cùng cách tính với báo cáo; còn dòng chưa có giá thì để trống, không báo tổng thiếu | `apps/api/src/chuyen-kho/gia-tri.ts#giaTri` · `apps/api/src/chuyen-kho/gia-tri.ts#chungTuGoc` · `apps/web/src/view/stock/TicketPart.tsx#TicketPart` |

## Ghi công

- gh:Thuy2k, gh:H-Joyy — làm ra luật trong hoanganh8389/open-pos@104b3075, hoanganh8389/open-ketoan@e387cf7f4

## Lịch sử

- 2026-12-28: 0.11.0, thêm R24 (chứng từ và giá trị ở chi tiết phiếu) từ hoanganh8389/open-pos@104b3075. Open POS lưu tổng tiền trên phiếu; Kiot tính lúc đọc nên giá đổi thì số đổi theo.
- 2026-12-28: 0.10.0, thêm R20 tới R23 (quay lại chờ duyệt, khôi phục phiếu bị từ chối, Kế toán theo đợt, huỷ hết đề nghị chờ) từ hoanganh8389/open-pos@104b3075.
- 2026-12-27: 0.7.1, R14 thêm lô người lập đã chọn (P4-3XK), từ hoanganh8389/open-ketoan@11cc2b1e0.
- 2026-12-27: 0.6.0, thêm R14 (gửi từng đầu sang Kế toán) — hồi cứu từ hoanganh8389/open-ketoan@e387cf7f4; không tính là bằng chứng native (UIU-05b).
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075, hoanganh8389/open-ketoan@e387cf7f4; không tính là bằng chứng native (UIU-05b).
- 2026-12-27: 0.2.0, thêm R08 (phiếu lập từ đề nghị điều chuyển) từ hoanganh8389/open-ketoan@e387cf7f4.
- 2026-12-27: 0.3.0, thêm R09 (phiếu trả), R10 (biên bản chênh lệch), R01 tính cả phần mất, từ hoanganh8389/open-ketoan@e387cf7f4.
- 2026-12-27: 0.4.0, thêm R11 (ghi chú sau khi xuất), R12 (nhật ký 10 ngày) từ hoanganh8389/open-pos@104b3075.
- 2026-12-27: 0.5.0, thêm R13 (phiếu mang lô, ADR-0012) từ hoanganh8389/open-ketoan@e387cf7f4.
- 2026-12-27: 0.7.0, thêm R15 (chọn lô trên đề nghị và phiếu) từ hoanganh8389/open-pos@104b3075, hoanganh8389/open-ketoan@e387cf7f4.

- 2026-12-27: 0.8.0, thêm R16 tới R18 cùng form đề nghị trên React, từ hoanganh8389/open-pos@104b3075.

- 2026-12-27: 0.9.0, thêm R19 (báo cáo chuyển kho nội bộ); nhật ký R12 có tên người làm, lý do và dòng hàng, từ hoanganh8389/open-pos@104b3075.

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/chuyen-kho-bao-toan.test.ts` | mọi dãy bước hợp lệ dài đến 4 trên một phiếu, tại mỗi nút thử cả bước sai: tổng tồn + đang đi luôn là 1000 |
| R01 | negative | `apps/api/test/chuyen-kho-bao-toan.test.ts` | ba phiếu xen kẽ hai chiều, tồn sát nút: 120 bước ngẫu nhiên có hạt giống khớp mô hình, không kho nào âm |
| R02 | positive | `apps/api/test/chuyen-kho.test.ts` | nhận thiếu ⇒ phiếu còn "đang nhận", phần thiếu vẫn trên đường; nhận thừa ⇒ OVER_RECEIPT, tồn không đổi; nhận nốt ⇒ đủ |
| R02 | negative | `packages/retail-kernel/test/chuyen-kho.test.ts` | nhận vượt số còn chờ, dòng lạ, dòng trùng, không có số nào ⇒ chặn |
| R03 | positive | `apps/api/test/chuyen-kho.test.ts` | nhận hai lần không cộng hai: gửi lại cùng khoá trả kết quả cũ; khoá mới ⇒ 409; năm lệnh cùng lúc ⇒ đúng một lệnh được |
| R03 | negative | `apps/api/test/chuyen-kho-bao-toan.test.ts` | nhận và huỷ (hoặc bỏ nhận và huỷ) cùng một phiếu cùng lúc: thứ tự nào cũng bảo toàn, phiếu đã huỷ không còn lần nhận hiệu lực |
| R04 | positive | `apps/api/test/chuyen-kho.test.ts` | kho tổng (không quầy nào): người giới hạn chi nhánh không lập từ đó, chi nhánh nhận vẫn nhận được |
| R04 | negative | `apps/api/test/chuyen-kho.test.ts` | sai chi nhánh: bên gửi không nhận thay, bên nhận không huỷ, lập từ kho chi nhánh khác ⇒ 403; cửa hàng khác không thấy phiếu |
| R05 | positive | `apps/api/test/chuyen-kho.test.ts` | thu ngân xuất thẳng sang chi nhánh khác ⇒ 403; cùng chi nhánh (kho bán sang kho quà) ⇒ xuất và nhận luôn |
| R05 | negative | `apps/api/test/chuyen-kho.test.ts` | nháp chưa đụng tồn, bên nhận chưa thấy và chưa nhận được; người lập hoặc sửa cuối không tự duyệt; thu ngân không duyệt được |
| R06 | positive | `apps/api/test/chuyen-kho.test.ts` | từ chối ⇒ hàng về lại kho gửi; huỷ phiếu đã nhận ⇒ đảo cả hai đầu; phiếu đã đóng không làm gì được nữa |
| R06 | negative | `apps/api/test/chuyen-kho-bao-toan.test.ts` | kho gửi thiếu tồn ⇒ chặn cả phiếu; đã bán hàng vừa nhận thì không bỏ nhận, không huỷ được; cửa hàng cho tồn âm ⇒ xuất được |
| R07 | positive | `apps/api/test/chuyen-kho.test.ts` | lập ⇒ kho gửi giảm ngay, kho nhận chưa tăng; nhận đủ mới tăng; mỗi bước một sự kiện có ledger, không số tiền |
| R07 | negative | `apps/api/test/chuyen-kho-bao-toan.test.ts` | Open POS đang ghi (ADR-0010) ⇒ lập, nhận, huỷ đều 409, tồn không đổi; nháp vẫn lưu được |
| R08 | positive | `apps/api/test/de-nghi-chuyen.test.ts` | bên nhận duyệt ⇒ phiếu chuyển kho nháp đứng tên người đề nghị, tồn chưa đổi; bên gửi duyệt xuất rồi bên nhận nhận mới đổi tồn |
| R08 | negative | `apps/api/test/de-nghi-chuyen.test.ts` | ai duyệt được: thu ngân, bên gửi, chi nhánh thứ ba đều 403; không có quyền lập phiếu chuyển kho thì không lập; năm người duyệt cùng lúc ra đúng một phiếu |
| R01 | positive | `apps/api/test/chuyen-kho-tra-thieu.test.ts` | mọi dãy nhận, biên bản, bỏ lần cuối, huỷ dài đến 4: hai kho + đang đi + đã mất luôn là 1000, sổ kho khớp số dư |
| R09 | positive | `apps/api/test/chuyen-kho-tra-thieu.test.ts` | phiếu trả: nháp chuyển ngược nối phiếu gốc, tồn chưa đổi; người khác duyệt xuất, kho gửi nhận mới đổi; gửi lại cùng khoá không ra phiếu hai |
| R09 | negative | `apps/api/test/chuyen-kho-tra-thieu.test.ts` | không trả quá số đã nhận trừ các phiếu trả còn hiệu lực, cả khi năm người cùng lập; phiếu trả huỷ thì trả lại chỗ; phần chưa nhận không trả bằng phiếu |
| R09 | negative | `apps/api/test/chuyen-kho-tra-thieu.test.ts` | bỏ nhận hay huỷ phiếu gốc: phiếu trả nháp huỷ theo, phiếu trả đã xuất thì chặn; bỏ biên bản không đụng phiếu trả |
| R10 | positive | `apps/api/test/chuyen-kho-tra-thieu.test.ts` | biên bản: giao thiếu và quay về cộng lại kho gửi; mất trên đường, quy trách nhiệm, hao hụt không vào tồn kho nào; hết chờ thì phiếu xong |
| R10 | negative | `apps/api/test/chuyen-kho-tra-thieu.test.ts` | biên bản sai: vượt số còn chờ, thiếu nội dung, nguyên nhân lạ, phiếu đã nhận đủ, cả phiếu quay về (phải từ chối), bên gửi hay thu ngân lập ⇒ chặn, tồn không đổi |
| R11 | positive | `apps/api/test/chuyen-kho-nhat-ky.test.ts` | ghi chú phiếu và từng dòng: sửa được cả khi đã xuất, đã nhận, ở cả hai phía; không đổi tồn, số lượng, không phát sự kiện; người duyệt ghi chú xong vẫn duyệt được |
| R11 | negative | `apps/api/test/chuyen-kho-nhat-ky.test.ts` | ghi chú: chi nhánh khác 403, bên nhận chưa thấy phiếu nháp, dòng lạ 400, phiếu đã đóng 409; CSDL vẫn không cho đổi số lượng sau khi xuất |
| R12 | positive | `apps/api/test/chuyen-kho-nhat-ky.test.ts` | nhật ký: mới nhất trước, đủ mọi việc kèm người làm, trước → sau, lý do; bên nhận không thấy việc trên phiếu nháp |
| R12 | negative | `apps/api/test/chuyen-kho-nhat-ky.test.ts` | nhật ký chỉ giữ 10 ngày và theo số dòng xin |
| R02 | positive | `apps/web/e2e/chuyen-kho.e2e.ts` | đề nghị đi hết đường: duyệt, duyệt xuất, nhận thiếu có cảnh báo, nhận nốt; tồn hai kho đúng từng bước |
| R08 | positive | `apps/web/e2e/chuyen-kho.e2e.ts` | đề nghị đi hết đường: duyệt, duyệt xuất, nhận thiếu có cảnh báo, nhận nốt; tồn hai kho đúng từng bước |
| R06 | positive | `apps/web/e2e/chuyen-kho.e2e.ts` | từ chối: đề nghị phải ghi lý do đủ 5 ký tự; phiếu về từ chối nhận thì hàng quay lại kho gửi; huỷ phiếu phải có lý do |
| R11 | positive | `apps/web/e2e/chuyen-kho.e2e.ts` | thu ngân: ghi chú phiếu và từng dòng, bộ lọc nhanh, tìm, khoảng ngày sai thì báo, Excel đúng các dòng đang lọc; không có nút duyệt xuất hay huỷ |
| R02 | negative | `apps/web/test/stock-move.test.ts` | trống, vượt số chờ, hoặc mọi dòng bằng 0 thì chưa nhận được |
| R13 | positive | `apps/api/test/lo-chuyen-kho.test.ts` | xuất lấy hạn gần trước, kể cả lô quá hạn; nhận từng phần theo thứ tự lô đã xuất; bỏ nhận trả đúng lô của lần đó; huỷ thì kho gửi như cũ |
| R13 | positive | `apps/api/test/lo-chuyen-kho.test.ts` | từ chối: về đủ lô. Biên bản: giao thiếu về đúng lô ở kho gửi, mất thì lô rời cả hai kho; bỏ biên bản rồi nhận thì lô vẫn đủ |
| R13 | positive | `apps/api/test/lo-chuyen-kho.test.ts` | phiếu trả hàng đã nhận lấy đúng lô của phiếu gốc, không lấy lô hạn gần hơn có sẵn ở kho; hai phiếu trả nối tiếp nhau |
| R13 | positive | `apps/api/test/lo-chuyen-kho.test.ts` | kho có thêm lô khác giữa chừng: bỏ biên bản lấy lại đúng lô đã quay về; phiếu trả sau trừ phần lô phiếu trả trước đã lấy |
| R13 | negative | `apps/api/test/lo-chuyen-kho.test.ts` | lô đã nhận bị bán mất rồi mới bỏ nhận: lấy lô khác đang có, không lô nào âm |
| R13 | positive | `apps/api/test/lo-chuyen-kho.test.ts` | 100 bước ngẫu nhiên có hạt giống trên ba phiếu: hàng nào cũng có lô ở kho và trên đường; huỷ hết thì kho gửi đúng từng lô như đầu |
| R14 | positive | `apps/api/test/ke-toan-chuyen-kho.test.ts` | xuất một chứng từ, mỗi lần nhận một chứng từ theo số thực nhận; đúng khuôn từng đầu của KHO01, giá trị 0 |
| R14 | positive | `apps/api/test/ke-toan-chuyen-kho.test.ts` | bỏ nhận rồi nhận lại: huỷ đúng lần nhận đó, lần sau mã mới, đầu xuất không đụng |
| R14 | negative | `apps/api/test/ke-toan-chuyen-kho.test.ts` | biên bản mất hàng: không tự đặt mục đích xuất, chặn và nói rõ việc phải làm; bỏ biên bản thì rút |
| R14 | negative | `apps/api/test/ke-toan-chuyen-kho.test.ts` | một kho chưa được Kiot ghi sổ thì cả phiếu giữ lại, kể cả phiếu xếp lúc còn được ghi |
| R15 | positive | `apps/api/test/lo-chon.test.ts` | đề nghị chọn lô hạn xa: hạn lấy theo lô, hai bên đều thấy số lô và hạn, bên nhận không thấy tồn; duyệt, xuất, nhận đều đúng lô đó; dòng để tự động thì không có trường lô và lấy hạn gần trước |
| R15 | negative | `apps/api/test/lo-chon.test.ts` | sửa đề nghị: đổi lô, bỏ chọn về tự động; sửa phiếu nháp: đổi lô có trong nhật ký; đã xuất thì CSDL không cho đổi lô |
| R14 | positive | `apps/api/test/ke-toan-chuyen-kho.test.ts` | dòng đã chọn lô: cả hai đầu mang số lô và hạn; dòng để tự động thì không nói lô |
| R15 | positive | `apps/web/e2e/de-nghi-chuyen.e2e.ts` | lập đề nghị: gõ tìm chi nhánh, khách, hàng; số lượng không quá tồn, đổi ĐVT, chọn lô; chặn lưu đúng câu; xem lại có số lô và hạn dùng |
| R15 | positive | `apps/web/e2e/de-nghi-chuyen.e2e.ts` | sửa đề nghị: nút chỉ có khi còn sửa được; đổi nơi nhận, số lượng, lô; chưa lưu mà đóng thì hỏi; người khác sửa trước thì không ghi đè |
| R16 | positive | `apps/web/e2e/de-nghi-chuyen.e2e.ts` | lập đề nghị: gõ tìm chi nhánh, khách, hàng; số lượng không quá tồn, đổi ĐVT, chọn lô; chặn lưu đúng câu; xem lại có số lô và hạn dùng |
| R16 | positive | `apps/web/test/request.test.ts` | tối đa của một dòng = tồn trừ các dòng khác cùng mã, theo ĐVT đang chọn; ĐVT lớn bỏ phần lẻ, ĐVT nhỏ nhất giữ |
| R16 | negative | `apps/web/test/request.test.ts` | chặn lưu theo thứ tự: số sai, vượt tồn, chi nhánh không khớp, chưa chọn chi nhánh, không có dòng |
| R17 | positive | `apps/web/e2e/de-nghi-nhap.e2e.ts` | nhập Excel: tệp mẫu; xem trước, chặn dòng lỗi; mã lạ và vượt tồn thì không thêm gì; gộp dòng trùng hoặc giữ riêng |
| R17 | positive | `apps/api/test/de-nghi-chuyen.test.ts` | tìm hàng theo danh sách mã: khớp đúng mã hoặc mã vạch, không phân biệt hoa thường, kèm giá từng ĐVT; mã gần giống không trả; thiếu cả chữ lẫn mã ⇒ 400 |
| R17 | negative | `apps/web/test/request.test.ts` | mỗi mã đúng một mặt hàng (mã hoặc mã vạch, không phân biệt hoa thường); tổng cả lưới không quá tồn; tối đa 5 lỗi |
| R18 | positive | `apps/web/e2e/de-nghi-nhap.e2e.ts` | máy chủ đã ghi mà mất trả lời: khoá sửa, đóng hộp, tải lại trang rồi mở lại vẫn đúng đề nghị đó; gửi lại chỉ có một đề nghị |
| R12 | positive | `apps/web/e2e/chuyen-kho-nhat-ky.e2e.ts` | nhật ký: mới nhất trước, lọc theo chiều và cần chú ý; mở bản ghi thấy lý do, trước → sau, dòng hàng, bản ghi gốc sao chép được |
| R12 | positive | `apps/web/test/transfer-log.test.ts` | trước → sau: dòng thêm chưa có số trước, dòng bỏ về 0, chữ trống hiện là trống, số theo kiểu Việt |
| R19 | positive | `apps/api/test/chuyen-kho-bao-cao.test.ts` | mỗi dòng hàng một dòng: nơi đối ứng theo phía đang xem, giá bán × số lượng, ghi chú phiếu và dòng, tổng của trang; phiếu nháp bên nhận chưa thấy |
| R19 | positive | `apps/api/test/chuyen-kho-bao-cao.test.ts` | lọc chiều và nhóm trạng thái: chờ = nháp, đang chuyển, đang nhận; duyệt = đã nhận đủ; huỷ = huỷ hoặc từ chối |
| R19 | negative | `apps/api/test/chuyen-kho-bao-cao.test.ts` | khoảng ngày tính cả hai đầu; mỗi trang 50 phiếu, trang vượt quá thì về trang đầu; chi nhánh khác bị chặn |
| R19 | positive | `apps/web/e2e/chuyen-kho-nhat-ky.e2e.ts` | báo cáo: từng dòng hàng có giá, tổng, lọc chiều và trạng thái, khoảng ngày sai thì chặn, Excel đúng dòng đang xem, bấm dòng mở phiếu |
| R20 | positive | `apps/api/test/chuyen-kho-lam-lai.test.ts` | quay lại chờ duyệt: hàng về đủ lô ở kho gửi, phiếu thành nháp sửa được; người khác duyệt xuất lại, nhận đủ; mỗi đợt một mã chuyển động |
| R20 | invariant | `apps/api/test/chuyen-kho-lam-lai.test.ts` | 60 bước ngẫu nhiên có hạt giống trên ba phiếu, gồm cả làm lại: tổng tồn và hàng đang đi không đổi, không lô nào âm; huỷ hết thì đúng như đầu |
| R20 | negative | `apps/api/test/chuyen-kho-lam-lai.test.ts` | CSDL: không ai đưa phiếu về nháp mà bỏ qua đợt mới, khi còn lần nhận, hay mở lại phiếu đã huỷ |
| R21 | positive | `apps/api/test/chuyen-kho-lam-lai.test.ts` | khôi phục phiếu bị từ chối: kho gửi trừ lại đúng lô, bên nhận có đủ hàng; chỉ bên nhận có quyền huỷ phiếu làm được; kho gửi thiếu tồn thì không ghi gì |
| R21 | negative | `apps/api/test/chuyen-kho-lam-lai.test.ts` | phiếu trả bị từ chối: hàng đó đã trả bằng phiếu khác, hoặc phiếu gốc đã huỷ thì không khôi phục được |
| R21 | positive | `apps/web/e2e/chuyen-kho-lam-lai.e2e.ts` | phiếu đã xuất quay lại chờ duyệt, hàng về kho gửi; phiếu bị từ chối khôi phục thì bên nhận có đủ hàng; mỗi việc hỏi lại trước |
| R22 | positive | `apps/api/test/ke-toan-chuyen-kho-lam-lai.test.ts` | quay lại chờ duyệt rồi xuất lại: chứng từ đợt đầu báo huỷ, đợt sau mã riêng với số mới, lần nhận chờ đúng đợt đó; đối soát ngày không lệch |
| R22 | positive | `apps/api/test/ke-toan-chuyen-kho-lam-lai.test.ts` | khôi phục phiếu bị từ chối: chứng từ cũ đã huỷ, đầu xuất và lần nhận mới; huỷ phiếu thì huỷ hết |
| R23 | positive | `apps/api/test/chuyen-kho-lam-lai.test.ts` | huỷ hết đề nghị chờ: chỉ của chi nhánh mình lập, chỉ đề nghị đang chờ, kể cả ngày trước; còn nguyên phiếu, lý do, người huỷ; phải có quyền duyệt |
| R23 | negative | `apps/web/e2e/chuyen-kho-lam-lai.e2e.ts` | huỷ hết đề nghị chờ của chi nhánh: phải ghi lý do, báo số đã huỷ; thu ngân không có nút |
| R24 | positive | `apps/api/test/chuyen-kho-bao-cao.test.ts` | chi tiết phiếu: giá trị theo giá bán ở kho gửi, khớp báo cáo; chứng từ là đề nghị, phiếu gốc hoặc lập trực tiếp; có dòng chưa có giá thì không báo tổng |
| R24 | negative | `apps/api/test/chuyen-kho-bao-cao.test.ts` | chi tiết phiếu: giá trị theo giá bán ở kho gửi, khớp báo cáo; chứng từ là đề nghị, phiếu gốc hoặc lập trực tiếp; có dòng chưa có giá thì không báo tổng |
| R24 | positive | `apps/web/e2e/chuyen-kho.e2e.ts` | đề nghị đi hết đường: duyệt, duyệt xuất, nhận thiếu có cảnh báo, nhận nốt; tồn hai kho đúng từng bước |

## Nguồn

- `apps/api/src/chuyen-kho/bao-cao.ts`
- `apps/web/src/model/stock/transfer-log.ts`
- `apps/web/src/view/stock/TransferLogTab.tsx`
- `apps/web/src/view/stock/TransferReportTab.tsx`
- Nguồn hai màn: `hoanganh8389/open-pos@104b3075:react/src/features/khoChuyen/TransferLogPage.tsx`, `hoanganh8389/open-pos@104b3075:react/src/features/khoChuyen/InternalTransferReportPage.tsx`
- `apps/web/src/model/stock/request.ts`
- `apps/web/src/model/stock/request-import.ts`
- `apps/web/src/controller/stock/useRequestForm.ts`
- `apps/web/src/view/stock/RequestForm.tsx`
- `apps/api/src/de-nghi-chuyen/doc.ts`
- Nguồn màn đề nghị: `hoanganh8389/open-pos@104b3075:react/src/features/khoChuyen/requestForm.ts`, `hoanganh8389/open-pos@104b3075:react/src/features/khoChuyen/TransferRequestFormPage.tsx`
- `apps/api/src/chuyen-kho/ghi.ts`
- `db/migrations/0252_kiot_chuyen_kho.sql`
- `packages/retail-kernel/src/chuyen-kho.ts`
- `apps/api/src/chuyen-kho/nap.ts`
- `apps/api/src/chuyen-kho/actions.ts`
- `apps/api/src/de-nghi-chuyen/actions.ts`
- `apps/api/src/chuyen-kho/tra-thieu.ts`
- `db/migrations/0256_kiot_chuyen_kho_tra_thieu.sql`
- `apps/api/src/chuyen-kho/ghi-chu.ts`
- `apps/api/src/ke-toan/chuyen-kho.ts`
- `packages/retail-kernel/src/nhat-ky-chuyen.ts`
- `apps/api/src/ton-kho/lo.ts`
- `apps/api/src/ton-kho/lo-chon.ts`
- `db/migrations/0257_kiot_chuyen_kho_ghi_chu.sql`
- Nguồn luật ghi chú và nhật ký: `hoanganh8389/open-pos@104b3075:functions/ajax/class-tgs-pos-ajax-internal-transfer.php`
- Nguồn luật: `hoanganh8389/open-ketoan@e387cf7f4:apps/api/src/phan-he/kho/phieu-chuyen-kho.ts` (nhận, bỏ nhận, từ chối, huỷ, chặn tự duyệt, phiếu trả, biên bản chênh lệch), `hoanganh8389/open-pos@104b3075:react/src/api/khoChuyenKetoan.ts`, `hoanganh8389/open-pos@104b3075:react/src/api/khoTransfer.ts`, `hoanganh8389/open-ketoan@e387cf7f4:modules/de-nghi-dieu-chuyen/api/service.ts` (duyệt, từ chối), `hoanganh8389/open-pos@104b3075:functions/ajax/class-tgs-pos-ajax-po-request.php`

## Dùng lại

Hai luật lấy nguyên từ sợi nguồn `hoanganh8389/open-ketoan:inventory.stock-transfer@0.2.0`, không chép vào đây: R02 (kho đi khác kho đến) và R03 (âm kho theo chính sách của đơn vị). Phần trên là phần riêng của Kiot.

Hai luật đó cũng giữ nguyên cho phiếu trả: phiếu trả là phiếu chuyển kho chiều ngược, xuất kho nào thì theo chính sách tồn âm của kho đó. Không lấy `hoanganh8389/open-ketoan:inventory.short-receipt-return@0.1.0` trong thư viện đã ký, vì bản đó tự lập phiếu trả khi nhận thiếu; nguồn đã bỏ luật này ở 0.2.0 (D048-8).

Đề nghị điều chuyển lấy nguyên sáu luật của `hoanganh8389/open-ketoan:inventory.transfer-request@0.1.1`: R02 (lọc và chặn dòng), R03 (sửa, huỷ khi chờ duyệt và trong ngày), R04 (duyệt tách khỏi xuất kho), R05 (bên nhận duyệt), R06 (từ chối phải có lý do), R07 (tồn bên gửi chỉ bên gửi thấy). Không dùng R01 vì Kiot chưa có cây tổ chức: nơi nhận là mọi chi nhánh khác và kho tổng.

## Khác hệ cũ

- Phiếu đọc và ghi trên tồn của Kiot (`kiot_stock_move`, `kiot_stock_balance`). Chứng từ sang Kế toán (R14) mới kiểm với đầu Kế toán giả lập. Mã kho ở Kiot phải trùng mã kho ở Kế toán; chưa có bước tự đối chiếu danh mục kho. Lô và hạn dùng chưa gửi.
- Màn OpenPOS không có chữ cho phiếu nhận một phần và hiện "Đã huỷ"; Kiot hiện "Đang nhận".
- OpenPOS bản PHP cũ đòi mật khẩu khi huỷ và cho khôi phục phiếu đã huỷ. Kiot dùng quyền; phiếu bị từ chối khôi phục được (R21), phiếu đã huỷ thì không.
- Kế toán bắt chọn Mục đích xuất cho phần mất vì cần tài khoản đối ứng; Kiot chỉ ghi nguyên nhân, nên biên bản mất hàng dừng ở hàng đợi với mã `MAP_LOSS_PURPOSE`. OpenPOS không có màn cho phiếu trả và biên bản.
- Form đề nghị: gõ quá tồn thì Kiot kéo số về và nói rõ, OpenPOS kéo về không báo. Nhập Excel: OpenPOS gộp dòng trùng mã dù khác lô và bỏ qua hạn dùng không đọc được; Kiot giữ riêng theo lô và báo dòng lỗi.
- Báo cáo: phiếu chuyển của Kiot không mang giá nên cột giá là giá bán hiện tại, không phải giá lúc chuyển. Nhật ký không có mục dấu vết HTsoft vì Kiot không ghi sang HTsoft.
- Chưa có: tách Z / hoá đơn.
- Làm lại phiếu và huỷ hết đề nghị: OpenPOS hỏi một mật khẩu dùng chung và xoá hẳn đề nghị; Kiot dùng quyền của tài khoản và huỷ có vết. Người lập hoặc sửa phiếu vẫn không tự duyệt được khi xuất lại.
