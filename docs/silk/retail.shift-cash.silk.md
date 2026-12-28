---
silk: bizcity_silk_thread@1
id: retail.shift-cash
title: Ca bán theo quầy và đếm két
intent: Mỗi quầy một ca mở; chốt ca đếm két theo mệnh giá, tiền phải có tính từ đơn trong ca, chênh lệch ghi vào biên bản; cửa hàng có thể bắt buộc mở ca trước khi bán.
keywords: [ca-ban, shift, dem-ket, cash-count, pos]
version: 0.6.0
language: vi
repo: hoanganh8389/open-kiot
commit: cc9c2bae69a387a4e3b2a6ddf6489fa6ab27df10
updated: 2026-12-28
origin: native
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc POS-CA); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 01:08 PM Johnny Chu - Chu Hoàng Anh] L1-CA — đọc lại và ghim f5ecd0495: R05 confirmSale chỉ thêm tên người lập đơn, chặn SHIFT_REQUIRED không đổi; R01–R07 giữ nguyên, thêm ca kiểm ở màn -->

<!-- [2026-12-27 01:36 PM Johnny Chu - Chu Hoàng Anh] L1-CA — đọc lại và ghim 10d5b1774: luật và mã máy chủ không đổi từ lần ghim ở main; thêm ca kiểm ở màn cho R01, R02, R03, R05, R06, R07 -->

<!-- [2026-12-28 10:37 AM Johnny Chu - Chu Hoàng Anh] L1-DOI-CHIEU-2 — đọc lại và ghim 6c362898b: luật máy chủ không đổi; màn bán chặn thanh toán ngay khi chưa mở ca hoặc chưa biết ca, ca E2E của R05 đổi tên -->

<!-- [2026-12-28 11:04 AM Johnny Chu - Chu Hoàng Anh] L1-DOI-CHIEU-2 — đọc lại và ghim 75f4eaf4f: gộp main sau #271 (tiền ship vào két đứng dòng riêng), luật không đổi -->

# Silk — Ca bán theo quầy và đếm két

## Ý định

Mỗi quầy một ca mở; chốt ca đếm két theo mệnh giá, tiền phải có tính từ đơn trong ca, chênh lệch ghi vào biên bản; cửa hàng có thể bắt buộc mở ca trước khi bán.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Két phải có bằng tiền đầu ca cộng tiền mặt bán đã trừ thối trừ tiền mặt chi hoàn; đơn huỷ không tính; QR không vào két | `packages/retail-kernel/src/shift.ts#shiftNumbers` · `apps/api/src/actions/ca.ts#caCurrentAction` |
| R02 | Đếm theo mệnh giá 500k đến 1k cộng tiền lẻ khác phải bằng tiền đếm được, lệch thì 400 CASH_COUNT_MISMATCH và không ghi | `packages/retail-kernel/src/shift.ts#cashCountTotal` · `apps/api/src/actions/ca.ts#caCloseAction` |
| R03 | Chênh lệch bằng đếm được trừ phải có, âm là thiếu; biên bản lưu trong ca, gửi lại cùng khoá nhận đúng biên bản, ca đã chốt thì 409 SHIFT_CLOSED | `packages/retail-kernel/src/shift.ts#cashDifference` · `apps/api/src/actions/ca.ts#caCloseAction` |
| R04 | Một quầy chỉ một ca mở, chặn bằng chỉ mục duy nhất ở CSDL; mở lần hai thì 409 SHIFT_ALREADY_OPEN | `db/migrations/0207_kiot_ca_ban.sql#kiot_ca_mot_ca_mo` · `apps/api/src/actions/ca.ts#caOpenAction` |
| R05 | Cửa hàng bật bắt buộc mở ca thì quầy chưa mở ca không bán được (409 SHIFT_REQUIRED); mặc định tắt là ca theo ngày | `apps/api/src/actions/ca.ts#requireShift` · `apps/api/src/ban-hang/lap-don.ts#confirmSale` |
| R06 | Phần khách nợ của đơn trong ca không vào két và không vào hình thức thu nào; ca hiện riêng tổng ghi nợ và số đơn ghi nợ | `packages/retail-kernel/src/shift.ts#shiftNumbers` · `apps/api/src/actions/ca.ts#caCurrentAction` |
| R07 | Đơn chờ tiền QR không vào số liệu ca, kể cả phần đã thu; còn đơn chờ thì chốt ca bị chặn (409 SHIFT_BLOCKED), chốt bất chấp phải ghi lý do và biên bản ghi rõ; đơn đổi trạng thái sau khi chốt không sửa biên bản | `packages/retail-kernel/src/shift.ts#shiftNumbers` · `apps/api/src/actions/ca.ts#caCloseAction` |
| R08 | Tiền mặt thu nợ cũ trong ca cộng vào két phải có nhưng không phải doanh thu; ca hiện riêng thu nợ theo hình thức | `packages/retail-kernel/src/shift.ts#shiftNumbers` · `apps/api/src/actions/ca.ts#caCurrentAction` |
| R09 | Cửa hàng nối Kế toán: chốt ca lệch két thì xếp một phiếu kế toán số dương, thiếu lý do POS-THIEU-KET, thừa lý do POS-THUA-KET, đối tượng CN của chi nhánh; đếm khớp thì không có phiếu; chốt ca không chờ và không hỏng vì phiếu này | `apps/api/src/ke-toan/lech-ket.ts#loadShiftCash` · `apps/api/src/ke-toan/su-kien.ts#onDocument` |
| R10 | Biên bản chốt ca còn sót phiếu chuyển tiền mặt (ca chốt trước khi phiếu ghi quầy, hoặc phiếu đổi sang tiền mặt sau khi chốt) thì phiếu lệch két bị chặn, không gửi: gửi là trừ tiền mặt hai lần. Không sót thì gửi bình thường | `apps/api/src/ke-toan/lech-ket.ts#loadShiftCash` · `apps/api/src/quy/ket-quay.ts#missedTransfers` |
| R11 | Tắt công tắc hoặc hệ khác đang ghi sổ thì phiếu giữ lại kèm lý do, đối soát ngày vẫn thấy | `apps/api/src/ke-toan/lech-ket.ts#onShiftClosed` · `apps/api/src/ke-toan/doi-soat.ts#kiotDay` |
| R12 | Tiền mặt mang ra khỏi két bằng phiếu chuyển tiền lập trong ca trừ vào két phải có; lập trước khi mở ca, rút từ ngân hàng, tiền chi nhánh khác chuyển tới thì không tính; sửa phiếu khi ca còn mở thì két theo bản mới | `packages/retail-kernel/src/shift.ts#shiftNumbers` · `apps/api/src/quy/ket-quay.ts#shiftTransfers` |
| R13 | Phiếu chuyển tiền ghi quầy và ca lúc lập, một phiếu chỉ trừ ở một két; chi nhánh nhiều quầy đang mở ca mà không nêu quầy thì 400 TILL_REQUIRED, không đoán | `apps/api/src/quy/ket-quay.ts#tillOf` · `apps/api/src/quy/chuyen-tien.ts#chuyenTienLapAction` |
| R14 | Biên bản ca đã chốt không đổi khi phiếu chuyển tiền bị sửa sau đó, và ca mở sau không trừ lại phiếu đó | `apps/api/src/quy/ket-quay.ts#tillOf` · `apps/api/src/actions/ca.ts#caCloseAction` |

## Lịch sử

- 2026-12-28: 0.6.0, sửa R10, thêm R12–R14 (NT-BH-123) — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b). Khác bản gốc: Kế toán một chi nhánh một két, Kiot một quầy một két.
- 2026-12-28: 0.5.0, thêm R09–R11 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b).
- 2026-12-27: 0.4.0, thêm R08 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b). Ghim lại `57569f14b`.
- 2026-12-27: đọc lại ở 0.3.0 sau khi nguồn đổi (`lap-don.ts` thêm tên người lập); luật không đổi. Ghim lại `3eaf2afb7`.
- 2026-12-27: 0.3.0, thêm R07 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b). Ghim lại `9483c1c8a`; đã đọc lại R01–R06, R05 trỏ sang `lap-don.ts` nơi mã đang nằm.
- 2026-12-27: 0.2.0, thêm R06 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@c9513eb9dae48f766b0a032d4a9c14f342322d81; không tính là bằng chứng native (UIU-05b). Ghim lại `449e96c31`.

## Ghi công

- gh:H-Joyy — làm ra R06 trong hoanganh8389/open-ketoan@c9513eb9dae48f766b0a032d4a9c14f342322d81
- gh:H-Joyy — làm ra R07 trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705
- gh:H-Joyy — làm ra R08 trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R06 | positive | `apps/api/test/ban-no.test.ts` | ca: phần nợ không vào két phải có, hiện riêng số tiền và số đơn ghi nợ |
| R07 | positive | `packages/retail-kernel/test/awaiting.test.ts` | số liệu ca: đơn chờ không vào doanh thu, két, ghi nợ; là việc dở của ca |
| R07 | negative | `apps/api/test/cho-tien.test.ts` | chốt ca khi còn đơn chờ: bị chặn; chốt bất chấp phải ghi lý do; huỷ đơn sau khi ca đã chốt không sửa biên bản |
| R01 | positive | `apps/web/e2e/ca.e2e.ts` | ca trọn vòng: mở ca từ ô Chưa mở ca, xem số liệu, đếm két thiếu / thừa / khớp, chốt một lần, in phiếu, mở ca mới |
| R06 | positive | `apps/web/e2e/ca.e2e.ts` | ca trọn vòng: mở ca từ ô Chưa mở ca, xem số liệu, đếm két thiếu / thừa / khớp, chốt một lần, in phiếu, mở ca mới |
| R02 | negative | `apps/web/e2e/ca.e2e.ts` | máy chủ báo lệch bảng đếm thì ca vẫn mở; mất phản hồi lúc chốt rồi bấm lại vẫn một biên bản |
| R03 | positive | `apps/web/e2e/ca.e2e.ts` | máy chủ báo lệch bảng đếm thì ca vẫn mở; mất phản hồi lúc chốt rồi bấm lại vẫn một biên bản |
| R05 | negative | `apps/web/e2e/ca.e2e.ts` | cửa hàng bắt buộc mở ca: vào màn bán được nhắc một lần, chưa mở thì không thu tiền, giỏ còn nguyên, mở xong bán được; ca bị chốt ở máy khác thì máy chủ từ chối và hộp Mở ca bật lên; đơn chưa rõ kết quả phải có lý do mới chốt |
| R07 | negative | `apps/web/e2e/ca.e2e.ts` | còn việc dở: đơn chờ QR phát sinh lúc đang đếm thì bị chặn, giữ số đã đếm, vẫn chốt phải có lý do; hoá đơn giữ chỉ nhắc |
| R02 | positive | `apps/web/test/shift.test.ts` | mệnh giá 500k đến 1k, cộng tiền lẻ, chỉ giữ dòng có tờ; tổng bằng tổng máy chủ tự tính |
| R08 | positive | `apps/api/test/thu-no.test.ts` | ca: tiền mặt thu nợ cộng vào két phải có, không tính là doanh thu; chuyển khoản hiện riêng |
| R08 | limit | `apps/api/test/thu-no.test.ts` | ca chỉ tính phiếu thu ở quầy đó, từ lúc mở ca; quầy đã gán người thì người khác không thu được |
| R09 | positive | `apps/api/test/ke-toan-lech-ket.test.ts` | thiếu két: một phiếu kế toán lý do POS-THIEU-KET, số dương, đối tượng nội bộ của chi nhánh, số phiếu theo quầy; sự kiện tới lặp không thêm phiếu |
| R09 | negative | `apps/api/test/ke-toan-lech-ket.test.ts` | thừa két: lý do POS-THUA-KET; đếm khớp thì không có phiếu |
| R09 | limit | `apps/api/test/ke-toan-lech-ket.test.ts` | Kế toán chưa khai lý do, hoặc khoá thiếu quyền: ca vẫn chốt, chỉ phiếu này dừng kèm lỗi; sửa xong gửi lại ghi một lần |
| R10 | negative | `apps/api/test/ke-toan-lech-ket.test.ts` | trong ca có phiếu chuyển tiền mặt: két đã trừ nên lệch thật gửi bình thường; biên bản sót phiếu (phiếu cũ chưa ghi quầy) thì vẫn chặn, gửi lại cũng không |
| R12 | positive | `apps/api/test/ca-chuyen-tien.test.ts` | nộp ngân hàng trước khi mở ca không trừ; nộp trong ca trừ đúng số; rút từ ngân hàng và tiền chi nhánh khác chuyển tới không đụng két |
| R12 | limit | `apps/api/test/ca-chuyen-tien.test.ts` | sửa phiếu khi ca còn mở thì két theo bản mới: đổi số tiền, đổi sang rút ngân hàng thì thôi trừ, đổi lại tiền mặt thì trừ lại |
| R12 | positive | `apps/web/e2e/chuyen-tien.e2e.ts` | nộp ngân hàng trong ca: chọn quầy có két bị rút, két phải có của quầy đó giảm và phiếu chốt ca in dòng Chuyển tiền; quầy kia giữ nguyên |
| R13 | negative | `apps/api/test/ca-chuyen-tien.test.ts` | chi nhánh hai quầy cùng mở ca: không chọn quầy thì 400, chọn rồi chỉ két đó bị trừ; đổi quầy thì trừ chuyển sang két kia, không trừ hai lần |
| R13 | limit | `apps/api/test/ca-chuyen-tien.test.ts` | lập phiếu và chốt ca cùng lúc: phiếu hoặc nằm trong biên bản, hoặc không gắn vào ca đã chốt |
| R14 | negative | `apps/api/test/ca-chuyen-tien.test.ts` | ca đã chốt giữ nguyên số khi phiếu sửa sau đó; ca mở sau không trừ lại phiếu cũ |
| R11 | positive | `apps/api/test/ke-toan-lech-ket.test.ts` | tắt công tắc, hoặc hệ khác đang ghi sổ: phiếu giữ lại kèm lý do; cửa hàng không nối Kế toán thì không xếp gì |
| R11 | detects | `apps/api/test/ke-toan-lech-ket.test.ts` | đối soát ngày: ca lệch chưa gửi thì nêu ra, gửi rồi thì khớp; không cộng vào tổng bán, thu, chuyển tiền |

## Nguồn

- `packages/retail-kernel/src/shift.ts`
- `apps/api/src/actions/ca.ts`
- `db/migrations/0207_kiot_ca_ban.sql`
- `apps/api/src/ban-hang/lap-don.ts`
- `apps/api/src/ke-toan/lech-ket.ts`
- `apps/api/src/ke-toan/su-kien.ts`
- `apps/api/src/ke-toan/doi-soat.ts`
- `apps/api/src/quy/ket-quay.ts`
- `apps/api/src/quy/chuyen-tien.ts`
- `db/migrations/0306_kiot_chuyen_tien_quay.sql`
