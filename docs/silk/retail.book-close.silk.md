---
silk: bizcity_silk_thread@1
id: retail.book-close
title: Mốc khoá sổ của chi nhánh
intent: Số liệu đã chốt thì không đổi nữa: phiếu lập trước mốc không thu thêm, không sửa hình thức thanh toán và không gửi thuế.
keywords: [khoá sổ, chốt sổ, mốc khoá, phiếu đóng băng, book-close]
version: 0.2.0
language: vi
repo: hoanganh8389/open-kiot
commit: cc9c2bae69a387a4e3b2a6ddf6489fa6ab27df10
updated: 2026-12-27
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.e-invoice, retail.sell-on-credit, retail.sale-window]
contributors: [gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new (việc P5-KSO); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Mốc khoá sổ của chi nhánh

## Ý định

Số liệu đã chốt thì không đổi nữa: phiếu lập trước mốc không thu thêm, không sửa hình thức thanh toán và không gửi thuế.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Phiếu lập trước hoặc đúng giây của mốc thì khoá, lập sau thì mở; chưa đặt mốc thì không khoá gì | `apps/api/src/khoa-so/chan.ts#bookClosed` |
| R02 | Mỗi chi nhánh một mốc, tính theo giờ Việt Nam; đặt và bỏ cần quyền sửa cấu hình và lý do; không nhận mốc tương lai hay ngày không có thật | `apps/api/src/khoa-so/actions.ts#bookCloseSetAction` |
| R03 | Đơn đã khoá không thu nợ thêm, kể cả khi thu không chỉ đơn mà tiền rơi vào đơn đó; dừng cả phiếu, không ghi phần nào | `apps/api/src/khoa-so/chan.ts#assertBookOpen` · `apps/api/src/actions/thu-no.ts` |
| R04 | Đơn đã khoá không sửa hình thức thanh toán, kể cả khoản thu nợ của đơn đó thu sau mốc | `apps/api/src/khoa-so/chan.ts#assertBookOpen` · `apps/api/src/actions/sua-hinh-thuc.ts` |
| R05 | Đơn đã khoá không gửi, gửi lại, tra, gắn hay sửa số hoá đơn; phiếu trả xét theo giờ của chính phiếu trả | `apps/api/src/hoa-don/actions.ts` · `apps/api/src/hoa-don/sua-so.ts` · `apps/api/src/hoa-don/dieu-chinh.ts` |
| R06 | Hoá đơn đã vào hàng chờ trước khi khoá thì không gửi nữa; lần gửi chưa rõ kết quả vẫn được tra để giữ số đã phát hành, nhưng không gửi cơ quan thuế | `apps/api/src/hoa-don/gui.ts` |
| R07 | Gửi lại cùng khoá chống trùng sau khi khoá sổ thì trả kết quả cũ; đặt mốc phải chờ việc đang ghi xong nên không việc nào lọt qua mốc | `apps/api/src/khoa-so/chan.ts#assertBookOpen` · `apps/api/src/khoa-so/chan.ts#lockForSetting` |
| R08 | Đơn đã khoá không sửa ghi chú | `apps/api/src/actions/nguon-ban.ts#saleNoteSetAction` · `apps/api/src/khoa-so/chan.ts#assertBookOpen` |

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-pos-backend@b607b66a39c00f82426a50d6bd43586863ef7694

## Lịch sử

- 2026-12-27: 0.2.0, thêm R08. Ghim lại `30b76dadd`.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos-backend@b607b66a39c00f82426a50d6bd43586863ef7694; không tính là bằng chứng native (UIU-05b).

## Nguồn

- `apps/api/src/khoa-so/chan.ts`
- `apps/api/src/khoa-so/actions.ts`
- `apps/api/src/actions/thu-no.ts`
- `apps/api/src/actions/sua-hinh-thuc.ts`
- `apps/api/src/hoa-don/actions.ts`
- `apps/api/src/hoa-don/sua-so.ts`
- `apps/api/src/hoa-don/dieu-chinh.ts`
- `apps/api/src/hoa-don/gui.ts`
- `db/migrations/0245_kiot_khoa_so.sql`
- Nguồn luật: `hoanganh8389/open-pos-backend@b607b66a:functions/class-tgs-book-close.php:129-162` (trước hoặc bằng mốc thì khoá), `hoanganh8389/open-pos@104b3075:functions/ajax/class-tgs-pos-ajax-order.php:63` và `functions/ajax/class-tgs-pos-ajax-receipt-method.php:63` (chỗ chặn)

## Khác hệ cũ

- OpenPOS hỏi một mật khẩu chung khi đặt mốc. Kiot dùng quyền sửa cấu hình, bắt ghi lý do và lưu người đặt.
- OpenPOS nhận mốc ở tương lai. Kiot không nhận, vì đơn chưa bán cũng sẽ bị khoá.
- Tiền chuyển khoản về cho đơn đã khoá vẫn được ghi nhận.
- Kỳ kế toán bên Kế toán là khoá riêng; mốc này không báo sang và không đọc từ đó.

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/khoa-so.test.ts` | đơn lập ngay trước và đúng giây của mốc thì khoá, ngay sau mốc thì mở; chưa đặt hoặc đã bỏ mốc thì như cũ |
| R02 | negative | `apps/api/test/khoa-so.test.ts` | mốc theo giờ Việt Nam, riêng từng chi nhánh, ghi ai đặt và vì sao; không nhận mốc tương lai, ngày không có thật, thiếu lý do hay người không có quyền |
| R03 | negative | `apps/api/test/khoa-so.test.ts` | thu nợ không chỉ đơn mà tiền rơi vào đơn đã khoá thì dừng, không ghi phiếu nào |
| R04 | negative | `apps/api/test/khoa-so.test.ts` | không sửa được hình thức của đơn đã khoá, kể cả khoản thu nợ của đơn đó thu sau này; đơn sau mốc vẫn sửa được |
| R05 | negative | `apps/api/test/khoa-so.test.ts` | đơn đã khoá: không gửi, không gửi lại, không tra, gắn hay sửa số; hộp báo lý do và ẩn việc ghi; danh sách kèm mốc |
| R05 | positive | `apps/api/test/khoa-so.test.ts` | phiếu trả xét theo giờ của chính phiếu trả, không theo đơn gốc |
| R05 | negative | `apps/web/e2e/khoa-so.e2e.ts` | đặt mốc kèm lý do: màn Gửi thuế báo mốc, đơn lập trước mốc báo lý do và không có nút gửi; bỏ khoá thì gửi được |
| R06 | negative | `apps/api/test/khoa-so.test.ts` | đã vào hàng chờ rồi mới khoá sổ: không gọi nhà cung cấp, dừng ở lỗi; bỏ mốc rồi gửi lại thì ra hoá đơn |
| R06 | negative | `apps/api/test/khoa-so.test.ts` | lần trước chưa rõ kết quả rồi mới khoá sổ: vẫn tra ra số đã phát hành để giữ, nhưng không gửi cơ quan thuế |
| R07 | positive | `apps/api/test/khoa-so.test.ts` | gửi lại cùng khoá chống trùng sau khi khoá sổ: trả đúng kết quả cũ, không báo lỗi và không ghi thêm |
| R07 | negative | `apps/api/test/khoa-so.test.ts` | đang thu dở mà có người đặt mốc: lệnh đặt mốc chờ việc thu xong, đặt xong thì không còn việc nào lọt |
| R08 | negative | `apps/api/test/khoa-so.test.ts` | không sửa được ghi chú của đơn đã khoá, ghi chú cũ giữ nguyên; đơn sau mốc và lúc bỏ mốc thì sửa được |
