---
silk: bizcity_silk_thread@1
id: retail.ship-collect
title: Tiền ship thu hộ khách trả cùng đơn
intent: Khách trả tiền ship cùng lúc với tiền hàng; quầy giữ hộ bên giao mà không làm sai doanh thu, thuế và hoá đơn.
keywords: [tiền ship thu hộ, khách trả phí giao hàng, ship trả cùng đơn, giữ hộ tiền giao hàng]
version: 0.2.0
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
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L2-SHIP); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-28 05:31 PM Johnny Chu - Chu Hoàng Anh] L1-TIEN-SHIP — đọc lại và ghim 3bfcddfde: màn bán có ô nhập tiền ship, luật giữ nguyên -->

# Silk — Tiền ship thu hộ khách trả cùng đơn

## Ý định

Khách trả tiền ship cùng lúc với tiền hàng; quầy giữ hộ bên giao mà không làm sai doanh thu, thuế và hoá đơn.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Tiền ship là tiền giữ hộ bên giao: không vào tổng đơn, thuế, hoá đơn, phần đã thu của đơn hay doanh thu ca | `apps/api/src/ban-hang/tien-ship.ts#takeShip` · `packages/retail-kernel/src/ship.ts#splitShip` |
| R02 | Tiền ship phải thu ngay cùng đơn, cắt từ khoản tiền mặt trước rồi theo thứ tự khoản thu; không ghi nợ, không chờ QR, không dùng voucher | `packages/retail-kernel/src/ship.ts#splitShip` |
| R03 | Chỉ nhận khi cửa hàng bật; mặc định tắt, đổi phải ghi lý do; đổi hàng không thu tiền ship | `apps/api/src/ban-hang/tien-ship.ts#takeShip` |
| R04 | Ca bán tính tiền ship vào két và vào tiền theo hình thức, đồng thời ghi riêng một dòng; đơn chờ bị huỷ thì trả khách cả tiền ship | `packages/retail-kernel/src/shift.ts#shiftNumbers` · `apps/api/src/ban-hang/tien-ship.ts#shipOf` |
| R05 | Bill in tiền ship và số khách trả gồm ship thành dòng riêng; mỗi hình thức gồm cả phần ship; tiền thối bằng khách đưa trừ phải trả trừ ship; ghi nợ thì không in tiền thối | `apps/web/src/model/print/bill.ts#buildBill` |
| R06 | Gửi Kế toán: mỗi hình thức một phiếu thu tiền khách không gắn hoá đơn, rồi một phiếu kế toán lý do POS-SHIP-THU-HO chuyển cả khoản sang tiền giữ hộ; phiếu thu đi sau đơn, phiếu kế toán đi sau mọi phiếu thu | `apps/api/src/ke-toan/tien-ship.ts#enqueueShip` · `apps/api/src/ke-toan/tien-ship.ts#loadShip` |
| R07 | Chứng từ tiền ship theo số phận của đơn: đơn giữ lại thì giữ, đơn huỷ thì rút hoặc báo Kế toán huỷ đủ | `apps/api/src/ke-toan/su-kien.ts#onDocument` · `apps/api/src/ke-toan/huy.ts#withdrawIfVoided` |
| R08 | Kế toán thiếu lý do hoặc khoá thiếu quyền thì chỉ phiếu kế toán dừng ở hàng đợi kèm lỗi, đơn và phiếu thu vẫn đi, sửa xong gửi lại được | `apps/api/src/ke-toan/http.ts#KetoanApiAdapter` · `apps/api/src/ke-toan/gui-lai.ts#resend` |

## Khác biệt đã biết

<!-- [2026-12-28 02:09 AM Johnny Chu - Chu Hoàng Anh] L2-SHIP -->
- Theo luật NT-BH-111 của Kế toán; OpenPOS chỉ in dòng ship trên bill.
- Máy bán chưa có ô nhập tiền ship, mới có đường máy chủ.
- Kế toán nộp hai chứng từ ngay lúc bán; Kiot xếp hàng nên quầy không chờ. Phiếu thu lỗi thì phiếu kế toán chưa đi, còn Kế toán vẫn nộp phiếu kế toán.
- Mới thử với Kế toán giả lập. Kế toán phải khai lý do POS-SHIP-THU-HO và cấp quyền lập phiếu kế toán cho khoá API.
- Báo cáo thu tiền và số quỹ hằng ngày chưa có tiền ship; ca bán và tổng quan đã có.
- Hình thức của khoản tiền ship không sửa được sau khi chốt đơn.

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan@e387cf7f4

## Lịch sử

- 2026-12-28: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan@e387cf7f4; không tính là bằng chứng native (UIU-05b).
- 2026-12-28: 0.2.0, thêm R06–R08 gửi sang Kế toán (L3-SHIP-KE-TOAN).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/tien-ship.test.ts` | tiền ship không vào tổng đơn, thuế và phần thu của đơn; tiền thối tính trên cả lần thu; xem lại vẫn đúng |
| R01 | negative | `packages/retail-kernel/test/shift.test.ts` | vào két và hình thức thu, không vào doanh thu; đơn huỷ, đơn chờ không tính |
| R02 | positive | `packages/retail-kernel/test/ship.test.ts` | tiền mặt trước dù đứng sau, rồi theo thứ tự; tổng hai phần luôn bằng khách trả |
| R02 | negative | `apps/api/test/tien-ship.test.ts` | không ghi nợ tiền ship, không để chờ QR, không dùng voucher; trả thiếu, số lẻ đồng, hình thức lặp hay lạ: từ chối và không ghi đơn |
| R03 | positive | `apps/api/test/tien-ship.test.ts` | mặc định tắt: gửi tiền ship thì từ chối, không ghi đơn; quản lý bật thì nhận |
| R03 | negative | `apps/api/test/tien-ship.test.ts` | đổi hàng thì không thu tiền ship, phiếu trả cũng không ghi |
| R04 | positive | `apps/api/test/tien-ship.test.ts` | ca bán: tiền ship vào két và hình thức thu, đứng dòng riêng, không vào doanh thu; đơn chờ bị huỷ thì trả khách cả tiền ship và ca không tính |
| R04 | negative | `apps/web/test/shift.test.ts` | có tiền ship thì ghi riêng một dòng; không có, hoặc phiếu chốt cũ, thì không có dòng |
| R05 | positive | `apps/web/test/bill.test.ts` | tiền ship thu hộ: hai dòng riêng, mỗi hình thức gồm cả phần ship, tổng đơn giữ nguyên |
| R05 | negative | `apps/web/test/bill.test.ts` | ghi nợ: in phần đã trả và còn nợ, không in tiền trả lại; nợ cả đơn in chưa thanh toán |
| R06 | positive | `apps/api/test/ke-toan-ship.test.ts` | khách lẻ trả tiền mặt: phiếu bán không có tiền ship; một phiếu thu rồi một phiếu kế toán sang tiền giữ hộ, đi sau phiếu thu |
| R06 | positive | `apps/api/test/ke-toan-ship.test.ts` | khách có tên, ship cắt từ hai hình thức: hai phiếu thu đúng số và hình thức, một phiếu kế toán tổng; sự kiện tới lặp không thêm chứng từ |
| R06 | negative | `apps/api/test/ke-toan-ship.test.ts` | đơn không có tiền ship, và cửa hàng không nối Kế toán: không có chứng từ tiền ship |
| R06 | detects | `apps/api/test/ke-toan-ship.test.ts` | đối soát ngày: phiếu thu và phiếu kế toán của tiền ship đều khớp, chưa gửi thì nêu ra; tổng phiếu thu gồm ship một lần |
| R07 | positive | `apps/api/test/ke-toan-ship.test.ts` | huỷ đơn chờ tiền: tiền ship chưa gửi thì rút, đã gửi thì báo Kế toán huỷ đủ các chứng từ |
| R07 | negative | `apps/api/test/ke-toan-ship.test.ts` | cửa hàng đang để hệ khác ghi sổ: tiền ship giữ lại cùng đơn, không gửi |
| R08 | positive | `apps/api/test/ke-toan-ship.test.ts` | Kế toán thiếu lý do POS-SHIP-THU-HO: phiếu kế toán nằm ở hàng đợi kèm câu lỗi, đơn và phiếu thu không hỏng; khai xong gửi lại thì ghi sổ một lần |
| R08 | negative | `apps/api/test/ke-toan-ship.test.ts` | khoá API thiếu quyền lập phiếu kế toán: chỉ phiếu đó dừng kèm mã lỗi, cửa hàng không bị tạm dừng, đơn sau vẫn gửi; cấp quyền rồi gửi lại được |
| R08 | detects | `apps/api/test/ke-toan-ship.test.ts` | tự kiểm: bật thu hộ tiền ship thì kiểm lý do ở Kế toán; thiếu, ngừng dùng hay chưa đủ hai tài khoản đều báo hỏng |
| R01 | positive | `apps/web/test/ship.test.ts` | gửi kèm đơn: khách trả gồm ship, tổng đơn không gồm ship, kể cả khi voucher hãng trả một phần |
| R02 | negative | `apps/web/test/ship.test.ts` | ship phải thu ngay: tiền mặt, chuyển khoản, thẻ tính được; voucher và QR chờ thì không |
| R03 | positive | `apps/web/test/ship.test.ts` | chỉ thu khi cửa hàng bật và không phải đổi hàng; xoá ô thì không thu; bán xong hoá đơn mới trống |

## Nguồn

- `apps/api/src/ban-hang/tien-ship.ts`
- `apps/api/src/ke-toan/tien-ship.ts`
- `packages/retail-kernel/src/ship.ts`
- `packages/retail-kernel/src/shift.ts`
- `apps/web/src/model/print/bill.ts`
