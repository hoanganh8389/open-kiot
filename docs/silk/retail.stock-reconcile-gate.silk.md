---
silk: bizcity_silk_thread@1
id: retail.stock-reconcile-gate
title: Chặn bán khi lệch tồn chưa giải trình
intent: Kho lệch với bản đối chiếu thì cửa hàng phải nhìn nhận và giải trình rồi mới bán tiếp, để số lệch không bị trôi đi.
keywords: [lech-ton, doi-chieu-ton, giai-trinh, can-hang, chan-ban, stock-reconcile]
version: 0.1.0
language: vi
repo: hoanganh8389/open-kiot
commit: c0ee75ba91167aec21cb69df4c7270ded4a7cdf1
updated: 2026-12-28
origin: native
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.stock-issue, retail.stock-report]
contributors: [gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new (việc L4-LECH-TON); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Chặn bán khi lệch tồn chưa giải trình

## Ý định

Kho lệch với bản đối chiếu thì cửa hàng phải nhìn nhận và giải trình rồi mới bán tiếp, để số lệch không bị trôi đi.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Công tắc mặc định tắt. Bật rồi thì áp cho mọi chi nhánh trừ các chi nhánh nêu tên, hoặc chỉ các chi nhánh nêu tên; chỉ người có quyền sửa cấu hình và không bị giới hạn chi nhánh đổi được | `apps/api/src/doi-chieu-ton/luat.ts#apDung` · `apps/api/src/doi-chieu-ton/actions.ts#stockDiffRuleSetAction` · `db/migrations/0269_kiot_doi_chieu_ton.sql` |
| R02 | Kho của quầy còn mặt hàng lệch từ 0,01 trở lên với bản đối chiếu mới nhất mà chưa giải trình thì không ra đơn, trong khung 06:30 đến trước 20:00 giờ Việt Nam hoặc cả ngày nếu chọn | `apps/api/src/doi-chieu-ton/luat.ts#chanLechTon` · `apps/api/src/ban-hang/lap-don.ts` |
| R03 | Tắt công tắc, chưa có bản đối chiếu, kho không có trong bản, ngoài khung giờ thì vẫn bán: chặn nhầm hại hơn bỏ sót | `apps/api/src/doi-chieu-ton/luat.ts#danhGia` |
| R04 | Chênh lệch tính lại theo tồn hiện tại mỗi lần hỏi, không chốt theo lúc nạp | `apps/api/src/doi-chieu-ton/luat.ts#danhGia` |
| R05 | Lời giải trình từng mặt hàng và giải trình chung lưu theo bản đối chiếu và kho, được để trống; bản đối chiếu đã cũ thì không ghi | `apps/api/src/doi-chieu-ton/actions.ts#stockDiffNoteAction` |
| R06 | Cân hàng đưa tồn mọi dòng lệch về số đối chiếu bằng một phiếu kiểm kê, giữ lại bảng lệch và lời giải trình rồi mở bán; mỗi kho một lần cho mỗi bản đối chiếu, tồn còn do Open POS ghi thì không cân được | `apps/api/src/doi-chieu-ton/actions.ts#stockDiffSettleAction` |
| R07 | Kho vốn đã khớp thì đơn đầu tiên ghi dấu và bán luôn; đã giải trình rồi thì bán làm tồn đổi cũng không hỏi lại cho tới bản đối chiếu sau | `apps/api/src/doi-chieu-ton/luat.ts#ghiXong` |
| R08 | Nạp bản đối chiếu: kho, mã hàng, số lượng theo đơn vị nhỏ nhất; mã trùng trong một kho thì từ chối, mã không có ở Kiot thì bỏ qua và báo lại | `apps/api/src/doi-chieu-ton/actions.ts#stockDiffUploadAction` · `apps/web/src/model/settings/stock-diff.ts#readRef` |

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-pos@104b3075

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/lech-ton.test.ts` | khung giờ 06:30 đến trước 20:00; phạm vi mọi chi nhánh trừ nơi nêu tên, hoặc chỉ nơi nêu tên |
| R01 | negative | `apps/api/test/lech-ton.test.ts` | mặc định tắt: có bản đối chiếu lệch vẫn bán; chỉ người có quyền cấu hình, không bị giới hạn chi nhánh, được bật và nạp bản đối chiếu |
| R02 | positive | `apps/api/test/lech-ton.test.ts` | bật lên: kho lệch thì không ra đơn và không ghi gì; xem lại là tính lại theo tồn hiện tại; kho không có trong bản đối chiếu vẫn bán |
| R02 | positive | `apps/web/e2e/lech-ton.e2e.ts` | chủ bật chặn bán và nạp bản đối chiếu; thu ngân bị chặn, giải trình, cân hàng rồi bán tiếp với đúng giỏ cũ |
| R03 | negative | `apps/api/test/lech-ton.test.ts` | bật lên: kho lệch thì không ra đơn và không ghi gì; xem lại là tính lại theo tồn hiện tại; kho không có trong bản đối chiếu vẫn bán |
| R04 | positive | `apps/api/test/lech-ton.test.ts` | bật lên: kho lệch thì không ra đơn và không ghi gì; xem lại là tính lại theo tồn hiện tại; kho không có trong bản đối chiếu vẫn bán |
| R05 | positive | `apps/api/test/lech-ton.test.ts` | giải trình lưu dở theo từng mặt hàng và ghi chú chung, để trống là xoá; quầy chi nhánh khác không ghi được |
| R06 | positive | `apps/api/test/lech-ton.test.ts` | cân hàng: tồn về đúng bản đối chiếu bằng một phiếu kiểm kê, giữ lời giải trình, mở bán; hai người bấm cùng lúc chỉ cân một lần |
| R06 | negative | `apps/api/test/lech-ton.test.ts` | tồn kho còn do Open POS ghi thì không cân được: không có phiếu kiểm kê, kho vẫn chờ giải trình |
| R07 | positive | `apps/api/test/lech-ton.test.ts` | bản đối chiếu mới hỏi lại; vốn đã khớp thì ghi dấu ở đơn đầu và bán luôn; tắt công tắc hoặc miễn chi nhánh thì bán được |
| R08 | positive | `apps/api/test/lech-ton.test.ts` | nạp bản đối chiếu: mã không có ở Kiot thì bỏ qua và báo lại; khai trùng hoặc không mã nào khớp thì từ chối |
| R08 | negative | `apps/web/test/stock-diff.test.ts` | dòng tiêu đề, dòng trống bỏ qua; thiếu cột, sai số, khai trùng thì báo đúng số dòng |

## Nguồn

- `apps/api/src/doi-chieu-ton/luat.ts`
- `apps/api/src/doi-chieu-ton/actions.ts`
- `db/migrations/0269_kiot_doi_chieu_ton.sql`
- `apps/api/src/ban-hang/lap-don.ts`
- `apps/web/src/model/settings/stock-diff.ts`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-recon-gate.php`, `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-recon-adjustment.php`

## Khác hệ cũ

- Open POS mặc định bật; Kiot mặc định tắt, chủ tự bật.
- Open POS đọc bản chụp tồn HTsoft từ tệp Excel do máy khác đẩy lên; Kiot nhận bản đối chiếu dán từ bảng tính, bất kể nguồn nào.
- Open POS khoá cả màn bán; Kiot chỉ chặn ra đơn, vẫn xem hàng, kiểm kho, nhận hàng, trả hàng được.
- Open POS nuốt lỗi truy vấn rồi cho bán; Kiot để lỗi hiện ra, chỉ cho bán ở các trường hợp nêu trong R03.
- Open POS cân bằng phiếu điều chỉnh; Kiot dùng phiếu kiểm kê có sẵn.
