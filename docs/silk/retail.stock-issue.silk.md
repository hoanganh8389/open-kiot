---
silk: bizcity_silk_thread@1
id: retail.stock-issue
title: Phiếu xuất điều chỉnh của cửa hàng
intent: Hàng rời kho mà không phải bán (dùng nội bộ, tặng, hỏng, mất) luôn có phiếu, có lý do và trừ tồn ngay một lần; lập nhầm thì huỷ để cộng lại, không ai sửa hay xoá được phiếu đã trừ tồn.
keywords: [xuat-dieu-chinh, xuat-su-dung, huy-hang-hong, xuat-tang, ly-do-xuat, stock-issue]
version: 0.4.0
language: vi
repo: hoanganh8389/open-kiot
commit: c0ee75ba91167aec21cb69df4c7270ded4a7cdf1
updated: 2026-12-27
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.stock-report, retail.counter-scope, retail.store-cutover]
contributors: [gh:Thuy2k, gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L4-XUAT-DC); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Phiếu xuất điều chỉnh của cửa hàng

## Ý định

Hàng rời kho mà không phải bán (dùng nội bộ, tặng, hỏng, mất) luôn có phiếu, có lý do và trừ tồn ngay một lần; lập nhầm thì huỷ để cộng lại, không ai sửa hay xoá được phiếu đã trừ tồn.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Lập phiếu là trừ tồn ngay theo ĐVT nhỏ nhất, tỉ lệ ĐVT đọc từ danh mục chứ không từ người gọi; dòng số lượng 0 bỏ qua, phiếu không còn dòng nào thì không lập; gửi lại cùng khoá không trừ hai lần | `apps/api/src/xuat-dieu-chinh/actions.ts#xuatDcLapAction` · `packages/retail-kernel/src/xuat-dieu-chinh.ts#toBaseQty` |
| R02 | Không xuất quá tồn: cộng mọi dòng cùng mã rồi mới so với tồn kho xuất, một mã thiếu thì chặn cả phiếu; chặn cả khi cửa hàng cho bán âm | `apps/api/src/xuat-dieu-chinh/actions.ts#xuatDcLapAction` · `packages/retail-kernel/src/de-nghi-chuyen.ts#overStock` |
| R03 | Lý do thuộc danh sách cố định của OpenPOS, mã giữ nguyên, mặc định XSD1; tên lý do lưu theo phiếu lúc lập | `packages/retail-kernel/src/xuat-dieu-chinh.ts#EXPORT_REASONS` · `db/migrations/0258_kiot_xuat_dieu_chinh.sql` |
| R04 | Phiếu đã trừ tồn chỉ huỷ được, một lần, phải có lý do; huỷ cộng lại đúng số đã trừ; cơ sở dữ liệu chặn sửa, xoá, mở lại | `apps/api/src/xuat-dieu-chinh/actions.ts#xuatDcHuyAction` · `db/migrations/0258_kiot_xuat_dieu_chinh.sql#kiot_xuat_dc_khoa` |
| R05 | Thu ngân xem và lập cho kho của chi nhánh mình, huỷ là việc của quản lý; kho chi nhánh khác và kho tổng không gắn quầy thì không xuất bằng phiếu này | `apps/api/src/authz.ts#KIOT_PERMISSIONS` · `apps/api/src/xuat-dieu-chinh/actions.ts#xuatDcLapAction` |
| R06 | Sổ kho ghi phiếu vào cột Xuất ĐC, tách khỏi chênh lệch kiểm kê; huỷ trừ lại đúng cột đó; từ thẻ kho mở được phiếu gốc | `packages/retail-kernel/src/bao-cao-ton.ts#ledgerLine` · `apps/api/src/ton-kho/chung-tu.ts#chungTuAction` |
| R07 | Cửa hàng đang để Open POS ghi thì Kiot không lập, không huỷ; mỗi bước một sự kiện mang lý do và ledger post hoặc hold, không mang giá vốn hay bút toán | `apps/api/src/chuyen-kho/nap.ts#khoLedger` · `apps/api/src/xuat-dieu-chinh/actions.ts` |
| R08 | Sang Kế toán mỗi phiếu một chứng từ giảm kho, chỉ có lượng, đúng một lần; lý do xuất quyết mục đích xuất theo bảng của Kế toán, lý do chưa có mục đích thì chặn chờ người, không đoán; huỷ phiếu thì huỷ chứng từ | `apps/api/src/ke-toan/dieu-chinh-kho.ts#toStockIssueDocument` · `apps/api/src/ke-toan/dieu-chinh-kho.ts#onStockIssue` |
| R09 | Kiểm kê sang Kế toán chỉ gửi phần chênh có dấu, đếm theo lô thì mỗi lô một dòng; tồn đầu kỳ không gửi; kho không gắn đúng một chi nhánh thì chặn chờ người | `apps/api/src/ke-toan/dieu-chinh-kho.ts#toStockCountDocument` |
| R10 | Danh sách lọc từng cột ở máy chủ theo đúng chữ hiện trên màn, ngày giờ theo giờ Việt Nam; đổi bộ lọc về trang 1; tệp Excel gồm mọi trang của bộ lọc | `apps/api/src/xuat-dieu-chinh/doc.ts#xuatDcListAction` · `apps/web/src/model/stock/issue-api.ts` |
| R11 | Màn lập phiếu: thêm lại cùng mã thì cộng 1; tồn hiện theo ĐVT đang chọn, bỏ phần lẻ; số lượng gõ không đọc được thì báo mã, không lặng lẽ bỏ dòng; vượt tồn thì nói mã nào, còn bao nhiêu, xin bao nhiêu | `apps/web/src/model/stock/lines.ts` · `apps/web/src/model/stock/issue.ts` |
| R12 | Chưa nhận được trả lời khi lập hoặc huỷ thì chỉ gửi lại đúng nội dung và đúng khoá đã gửi, kể cả sau khi đóng hộp hay tải lại trang; quá 6 ngày thì báo xem danh sách trước khi lập tiếp | `apps/web/src/view/stock/IssueSheets.tsx` · `apps/web/src/controller/useSend.ts#useSend` |
| R13 | Mặt hàng tắt ô Cho xuất điều chỉnh thì không ra ở ô tìm của phiếu xuất, gửi thẳng cũng bị chặn cả phiếu; mặc định là cho; màn bán không bị ảnh hưởng | `apps/api/src/xuat-dieu-chinh/actions.ts#xuatDcLapAction` · `apps/api/src/ban-hang/doc.ts#findItems` · `db/migrations/0264_kiot_hang_xuat_dc.sql` |

## Ghi công

- gh:Thuy2k, gh:H-Joyy — làm ra luật trong hoanganh8389/open-pos@104b3075, hoanganh8389/open-ketoan@e387cf7f4

## Lịch sử

- 2026-12-27: 0.4.0, thêm R13 (L4-KHO-R), từ hoanganh8389/open-pos@104b3075:functions/class-tgs-pos-material-policy.php.
- 2026-12-27: 0.2.1, ghi quyết định nhập tay 8 lý do xuất, thêm ca kiểm cho R08 (P4-3XKT).
- 2026-12-27: 0.2.0, thêm R08, R09 (P4-3XK) — hồi cứu từ hoanganh8389/open-ketoan@11cc2b1e0; không tính là bằng chứng native (UIU-05b).
- 2026-12-27: L4-MAN-XDC thêm R10 tới R12 (R08, R09 thuộc #151) cùng màn React; R01, R02, R04, R05 có thêm bài kiểm trên màn.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075, hoanganh8389/open-ketoan@e387cf7f4; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/xuat-dieu-chinh.test.ts` | lập: trừ tồn ngay theo ĐVT nhỏ nhất, lý do mặc định XSD1, dòng số 0 bỏ qua; gửi lại cùng khoá không trừ hai lần; một sự kiện mang lý do, không số tiền |
| R01 | positive | `packages/retail-kernel/test/xuat-dieu-chinh.test.ts` | quy về ĐVT nhỏ nhất: tỉ lệ từ danh mục; ĐVT lạ, số 0, lẻ quá 4 số ⇒ báo chứ không làm tròn |
| R01 | negative | `apps/api/test/xuat-dieu-chinh.test.ts` | phiếu sai: không dòng hợp lệ, trùng khoá dòng, ĐVT lạ, lẻ quá 4 số khi quy đổi, lý do lạ, kho chi nhánh khác, kho tổng ⇒ 400, không ghi gì |
| R02 | negative | `apps/api/test/xuat-dieu-chinh.test.ts` | vượt tồn chặn cả phiếu: cộng mọi dòng cùng mã, quy từ ĐVT lớn; chặn cả khi cửa hàng cho bán âm; sáu người cùng xuất không âm |
| R03 | positive | `packages/retail-kernel/test/xuat-dieu-chinh.test.ts` | đủ 19 lý do của OpenPOS, đúng thứ tự, mã giữ nguyên hoa thường và dấu chấm |
| R03 | positive | `apps/api/test/xuat-dieu-chinh.test.ts` | bối cảnh: mã xem trước, tên cửa hàng, kho bán của chi nhánh, đủ lý do bắt đầu từ XSD1 |
| R04 | positive | `apps/api/test/xuat-dieu-chinh.test.ts` | huỷ: cộng lại đúng số đã trừ, một lần; phải có lý do; CSDL không cho sửa, xoá, mở lại phiếu |
| R05 | negative | `apps/api/test/xuat-dieu-chinh.test.ts` | quyền và phạm vi: không quyền 403; chi nhánh khác không lập, không xem, không huỷ; thu ngân không huỷ; cửa hàng khác không thấy |
| R06 | positive | `apps/api/test/xuat-dieu-chinh.test.ts` | sổ kho, thẻ kho: phiếu ở cột Xuất ĐC, có số phiếu, mở được phiếu gốc; huỷ thì cột về 0 |
| R06 | positive | `packages/retail-kernel/test/xuat-dieu-chinh.test.ts` | sổ kho: phiếu vào cột Xuất ĐC, huỷ phiếu trừ lại đúng cột đó, không lẫn với kiểm kê |
| R07 | negative | `apps/api/test/xuat-dieu-chinh.test.ts` | Open POS đang ghi (ADR-0010) ⇒ không lập, không huỷ được, tồn không đổi |
| R07 | positive | `apps/api/test/xuat-dieu-chinh.test.ts` | lập: trừ tồn ngay theo ĐVT nhỏ nhất, lý do mặc định XSD1, dòng số 0 bỏ qua; gửi lại cùng khoá không trừ hai lần; một sự kiện mang lý do, không số tiền |
| R08 | positive | `apps/api/test/ke-toan-dieu-chinh-kho.test.ts` | đúng khuôn BH06: giảm kho, giá trị 0, lý do kèm mục đích xuất, đúng một lần; huỷ phiếu thì huỷ chứng từ |
| R08 | positive | `apps/api/test/ke-toan-dieu-chinh-kho.test.ts` | huỷ trước khi gửi: không gửi gì sang |
| R08 | negative | `apps/api/test/ke-toan-dieu-chinh-kho.test.ts` | lý do Kế toán chưa có mục đích xuất: chặn chờ người, không đoán; xuất kiểm kê thì gửi không kèm mục đích |
| R08 | negative | `apps/api/test/ke-toan-dieu-chinh-kho.test.ts` | 8 lý do nhập tay: không phiếu nào sang Kế toán, màn hàng đợi nói rõ phải nhập tay; gửi lại vẫn chặn |
| R09 | positive | `apps/api/test/ke-toan-dieu-chinh-kho.test.ts` | chỉ gửi phần chênh có dấu; tồn đầu kỳ và mặt hàng không lệch thì không; đối soát ngày khớp |
| R09 | positive | `apps/api/test/ke-toan-dieu-chinh-kho.test.ts` | đếm theo lô: mỗi lô một dòng, phần không lô một dòng, tổng đúng bằng phần chênh |
| R09 | negative | `apps/api/test/ke-toan-dieu-chinh-kho.test.ts` | kho không rõ thuộc chi nhánh nào thì chặn chờ người; Open POS đang ghi thì giữ lại |
| R10 | positive | `apps/api/test/xuat-dieu-chinh.test.ts` | danh sách: mới nhất trước; lọc theo mã, lý do không dấu, trạng thái, ngày; tổng dòng, tổng số lượng; chia trang |
| R10 | positive | `apps/web/e2e/kho-dieu-chinh.e2e.ts` | danh sách: đủ cột, lọc từng cột ở máy chủ, chia trang 50, Excel lấy mọi trang đang lọc |
| R10 | negative | `apps/web/test/stock-issue.test.ts` | Excel lấy mọi trang của bộ lọc; phiếu lọt sang trang sau giữa chừng không bị lặp |
| R11 | positive | `apps/web/e2e/kho-dieu-chinh.e2e.ts` | lập phiếu: chưa có phiếu thì nói rõ; lý do mặc định, thêm lại cùng mã cộng 1, đổi ĐVT thì tồn đổi theo, xoá dòng; chặn khi không có số lượng; vượt tồn báo đúng mã rồi sửa lập được |
| R11 | negative | `apps/web/test/stock-issue.test.ts` | dòng gửi đi: 0 và trống bỏ qua, số lẻ giữ nguyên, gõ không ra số thì báo mã |
| R01 | detects | `apps/web/e2e/kho-dieu-chinh.e2e.ts` | mất trả lời lúc lưu rồi bấm lại vẫn một phiếu, trừ tồn một lần |
| R12 | detects | `apps/web/e2e/kho-dieu-chinh.e2e.ts` | máy chủ đã lưu nhưng mất trả lời, đóng hộp, tải lại trang, mở lại rồi gửi: vẫn một phiếu, trừ tồn một lần |
| R12 | positive | `apps/web/e2e/kho-dieu-chinh.e2e.ts` | chi tiết: đủ dòng, tổng, Excel; thu ngân không có nút huỷ; quản lý huỷ phải có lý do, tồn cộng lại |
| R02 | negative | `apps/web/e2e/kho-dieu-chinh.e2e.ts` | lập phiếu: chưa có phiếu thì nói rõ; lý do mặc định, thêm lại cùng mã cộng 1, đổi ĐVT thì tồn đổi theo, xoá dòng; chặn khi không có số lượng; vượt tồn báo đúng mã rồi sửa lập được |
| R04 | positive | `apps/web/e2e/kho-dieu-chinh.e2e.ts` | chi tiết: đủ dòng, tổng, Excel; thu ngân không có nút huỷ; quản lý huỷ phải có lý do, tồn cộng lại |
| R05 | negative | `apps/web/e2e/kho-dieu-chinh.e2e.ts` | chi tiết: đủ dòng, tổng, Excel; thu ngân không có nút huỷ; quản lý huỷ phải có lý do, tồn cộng lại |
| R13 | negative | `apps/api/test/xuat-dieu-chinh.test.ts` | mặt hàng tắt Cho xuất điều chỉnh: không ra ở ô tìm, gửi thẳng vẫn bị chặn cả phiếu, tồn không đổi; màn bán vẫn tìm thấy; bật lại thì xuất được |

## Nguồn

- `apps/api/src/xuat-dieu-chinh/actions.ts`
- `packages/retail-kernel/src/xuat-dieu-chinh.ts`
- `packages/retail-kernel/src/de-nghi-chuyen.ts`
- `db/migrations/0258_kiot_xuat_dieu_chinh.sql`
- `apps/api/src/authz.ts`
- `packages/retail-kernel/src/bao-cao-ton.ts`
- `apps/api/src/ton-kho/chung-tu.ts`
- `apps/api/src/chuyen-kho/nap.ts`
- `apps/api/src/ke-toan/dieu-chinh-kho.ts`
- Nguồn luật gửi Kế toán: `hoanganh8389/open-ketoan@11cc2b1e0:modules/xuat-dieu-chinh/api/domain/phieu.ts` (mục đích xuất), `hoanganh8389/open-ketoan@11cc2b1e0:apps/api/src/phan-he/kho/kiem-ke.ts` (phần chênh)
- `apps/api/src/xuat-dieu-chinh/doc.ts`
- `apps/web/src/model/stock/lines.ts`
- `apps/web/src/model/stock/issue-api.ts`
- `apps/web/src/view/stock/IssueSheets.tsx`
- `apps/web/src/controller/useSend.ts`
- Màn: `hoanganh8389/open-pos@104b3075:react/src/features/khoTonXuat/AdjustmentExportPage.tsx`, `hoanganh8389/open-pos@104b3075:react/src/shared/ui/lineUnits.ts`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:functions/ajax/class-tgs-pos-ajax-adjustment-export.php` (lý do, quy ĐVT, chặn vượt tồn, danh sách), `hoanganh8389/open-ketoan@e387cf7f4:modules/xuat-dieu-chinh/api/domain/phieu.ts` (cộng theo mã), `hoanganh8389/open-ketoan@e387cf7f4:modules/xuat-dieu-chinh/api/service.ts` (huỷ có lý do)

## Khác hệ cũ

- OpenPOS so tồn từng dòng nên hai dòng cùng mã có thể xuất quá tồn; Kiot cộng theo mã như Kế toán.
- OpenPOS bản PHP chỉ cho xuất mã loại vật tư theo cột của HTsoft. Đường React nối Kế toán không còn chốt này. Kiot không có loại hàng của HTsoft: mỗi mặt hàng một ô Cho xuất điều chỉnh, mặc định cho.
- Ô lọc số của OpenPOS bỏ mọi ký tự không phải số (gõ 1,5 thành 15); Kiot giữ dấu thập phân.
- OpenPOS không có nút huỷ; Kế toán có. Kiot có huỷ, dành cho quản lý.
- Lý do lạ: OpenPOS lặng lẽ đổi về lý do đầu danh sách; Kiot báo lỗi.
- Màn BH06 của Kế toán không cho chọn XKK và các lý do chưa có mục đích xuất (vd XDC, CPMAR). Kiot vẫn lập được đủ danh sách của OpenPOS; khi gửi thì XKK đi không kèm mục đích như phiếu kiểm kê. Mới thử với Kế toán giả lập.
- Quyết định của chủ dự án, 2026-12-27: 8 lý do chưa có mục đích xuất bên Kế toán (CPMAR, XTA, XTA1.2, XTA_64113, XTA_642, XDT_642, XHH03, XDC) thì chặn và nhập tay bên Kế toán, không đoán ánh xạ. Phiếu Kiot vẫn trừ tồn; màn Gửi Kế toán báo rõ phải nhập tay, bấm Gửi lại vẫn chặn. Đối soát ngày vẫn tính phiếu đó là chưa gửi, vì Kiot không biết phiếu nhập tay.
- Chưa có: lưu nháp, phiếu có giá, lô và hạn dùng.
