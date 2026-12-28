---
silk: bizcity_silk_thread@1
id: retail.sell-on-credit
title: Thu tiền và bán ghi nợ tại quầy
intent: Mỗi đơn ghi rõ đã thu bao nhiêu và khách còn nợ bao nhiêu; chỉ ghi nợ khi cửa hàng cho phép và biết ai nợ; mỗi khoản thu có một mã cố định để Kế toán không ghi tiền hai lần. Quầy thu nợ theo từng đơn; số dư công nợ thuộc Kế toán.
keywords: [ghi nợ, bán nợ, công nợ, đã thu, còn nợ, mã khoản thu, collectionId, sell on credit, POS]
version: 0.7.0
language: vi
repo: hoanganh8389/open-kiot
commit: b5c9115ba06ce23da974c5aceb5d854dd515b61d
updated: 2026-12-27
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.shift-cash, retail.line-money, retail.awaiting-transfer]
contributors: [gh:H-Joyy, gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new (việc L2-NO); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->
<!-- [2026-12-27 12:26 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — ghim lại e3ecaae18: tệp nguồn đổi nhưng không chạm quy tắc nào (silk reconcile) -->
<!-- [2026-12-27 12:38 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — ghim lại 0500c9a41: tệp nguồn đổi nhưng không chạm quy tắc nào (silk reconcile) -->

<!-- [2026-12-28 07:57 PM Johnny Chu - Chu Hoàng Anh] L1-SOAT-CHEO-3 — đọc lại và ghim b5c9115ba: R01 thêm phần thu lớn hơn 0 và tròn đồng khi đơn tròn đồng -->

# Silk — Thu tiền và bán ghi nợ tại quầy

## Ý định

Mỗi đơn ghi rõ đã thu bao nhiêu và khách còn nợ bao nhiêu; chỉ ghi nợ khi cửa hàng cho phép và biết ai nợ; mỗi khoản thu có một mã cố định để Kế toán không ghi tiền hai lần. Quầy thu nợ theo từng đơn; số dư công nợ thuộc Kế toán.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Đã thu + đối trừ hàng trả (chỉ khi đổi hàng) + còn nợ = tổng đơn; nợ không vượt tổng; có nợ thì không có tiền thối; ghi nợ không phải một hình thức thu; mỗi hình thức một dòng, mỗi phần thu lớn hơn 0, và đơn tròn đồng thì từng phần thu cũng tròn đồng | `packages/retail-kernel/src/quote.ts#settlePayments` · `db/migrations/0210_kiot_ban_no.sql` |
| R02 | Cửa hàng bật mới bán ghi nợ được, mặc định tắt (DEBT_OFF); đã bật thì người có quyền bán là đủ, không cần quyền riêng | `apps/api/src/ban-hang/khach-va-quyen.ts#buyerOf` · `apps/api/src/actions/cai-dat-ban.ts#saleRuleSetAction` |
| R03 | Đơn có nợ phải biết ai nợ: đủ tên và SĐT, khách lẻ nhập tên + SĐT thì mã khách là SĐT, mã khách phải có trong danh mục khách | `packages/retail-kernel/src/quote.ts#resolveBuyer` |
| R04 | Mỗi khoản thu của đơn có mã do Kiot cấp, duy nhất theo doanh nghiệp, không đổi qua các version chứng từ; dòng thu chỉ thêm, không sửa | `apps/api/src/ban-hang/ghi.ts#collectionIds` · `db/migrations/0209_kiot_ma_khoan_thu.sql` |
| R05 | Thu nợ tại quầy trừ vào đơn cũ trước, hoặc chỉ một đơn khi thu ngân chọn; tổng thu không vượt phần còn nợ; chỉ tiền mặt, chuyển khoản, thẻ, mỗi hình thức một phiếu thu | `packages/retail-kernel/src/collect-debt.ts#collectDebt` · `apps/api/src/actions/thu-no.ts#debtCollectAction` |
| R06 | Còn nợ của đơn bằng nợ lúc bán trừ các phiếu thu đã chia vào đơn; số lúc bán không đổi; đơn chờ tiền và đơn huỷ không thu nợ được; hai lần thu cùng lúc phải lần lượt | `apps/api/src/ban-hang/cong-no.ts#debtOrders` |
| R07 | Khoản đã thu (tiền của đơn, phiếu thu nợ) đổi hoặc chia hình thức được, tổng đúng bằng số đã thu; dòng gốc và phần chia về đơn không đổi, mỗi lần sửa một nhật ký, bộ mới nhất có hiệu lực; khoản ngân hàng báo có và đơn huỷ không sửa được | `packages/retail-kernel/src/payment-fix.ts#checkPaymentFix` · `apps/api/src/actions/sua-hinh-thuc.ts#paymentFixAction` · `db/migrations/0222_kiot_sua_hinh_thuc.sql` |
| R08 | Mỗi phiếu thu nợ sang Kế toán là một chứng từ thu, đúng một lần, tới sau mọi đơn nó trừ. Khoản nợ không nằm ở sổ thì phiếu không gửi: không đơn nào ở sổ thì giữ, có đơn ở đơn không thì chặn chờ người, không gửi thiếu | `apps/api/src/ke-toan/su-kien.ts#onDebtCollected` · `apps/api/src/ke-toan/nap-chung-tu.ts#debtReceipt` |
| R09 | Khoản đã thu đổi hoặc chia hình thức thì Kế toán theo: đơn là phiên bản kế tiếp của cùng phiếu; phiếu thu thì phần đầu là phiên bản kế tiếp giữ mã gốc, mỗi phần sau là phiếu riêng mã `:s<n>` gửi sau phần đầu, phần không còn thì báo huỷ. Tổng tiền ở sổ luôn bằng số đã thu | `apps/api/src/ke-toan/doi-hinh-thuc.ts#receiptChanged` · `apps/api/src/ke-toan/ban-ke-tiep.ts#contentChanged` |

## Đối chiếu với sợi của open-ketoan (declared: chưa có trong thư viện ở bản này, đọc thẳng nguồn)

<!-- [2026-12-27 11:31 AM Johnny Chu - Chu Hoàng Anh] L2-NO — theo yêu cầu kế thừa có kiểm chứng: trỏ sang luật gốc, không chép -->

Mã khoản thu (R04) đối chiếu với `cash.one-collection-one-entry` 0.1.0, `hoanganh8389/open-ketoan@e387cf7f4:docs/silk/cash.one-collection-one-entry.silk.md`:

| Luật nguồn | Kiot |
|---|---|
| R01 mã do bên nhận tiền cấp, duy nhất theo (đơn vị, mã, chiều) | Khớp cả hai chiều: Kiot là bên nhận tiền, mã `kiot:<ULID đơn>:<n>`; chiều hoàn `kiot:<ULID phiếu trả>:1` (`retail.sale-return` R08) |
| R02 phiếu thu đến sau chứng từ đã ghi tiền thì giữ chờ | Việc của bên ghi sổ; Kiot gửi khoản thu lúc bán trong phiếu bán, khoản thu nợ là phiếu riêng có mã riêng (R08) |
| R03 cùng mã khác số tiền thì giữ chờ | Không xảy ra từ phía Kiot: dòng thu chỉ thêm; đổi hình thức thì gửi phiên bản kế tiếp của chính chứng từ đang giữ mã (R09) |
| R04 thiếu mã thì chỉ nhắc nghi trùng | Không cần: đơn Kiot luôn có mã |

Số dư và đối trừ công nợ của khách: `accounting.debt-reconciliation` của open-ketoan. Kiot không giữ sổ công nợ thứ hai: chỉ ghi phiếu thu tại quầy và phần chia về đơn. Module `pos` chặn thu theo số dư 131; Kiot chạy một mình không có số đó nên chặn theo tổng còn nợ của các đơn, và chưa biết lần kế toán tự thu.
`sales.manual-sale-doc` R02 (lý do giảm tay chỉ là ghi chú) là phiếu nhập tay BH10; máy bán bắt buộc lý do, xem `retail.counter-scope` R05.

## Khác biệt đã biết

<!-- [2026-12-27 12:10 PM Johnny Chu - Chu Hoàng Anh] L2-HUY — chủ dự án chốt 27/12: theo POS -->
- Trả hàng của đơn còn nợ: tiền hoàn không bị chặn theo số khách đã trả, đúng như module `pos` (`open-ketoan@e387cf7f4:modules/pos/api/return-service.ts`). Phần nợ còn lại do Kế toán đối trừ.
- Phần QR chưa về không phải ghi nợ, cũng chưa phải đã thu: xem `retail.awaiting-transfer` R01.

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan@c9513eb9dae48f766b0a032d4a9c14f342322d81
- gh:H-Joyy — làm ra R05–R06 trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705
- gh:Thuy2k — làm ra R07 trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586

## Lịch sử

- 2026-12-27: 0.6.0, thêm R09 (P4-3HT), đọc theo `hoanganh8389/open-ketoan@11cc2b1e0:packages/kernel/src/modules/intake/collection.ts:57-98`.
- 2026-12-28: 0.7.0, R01 thêm phần thu tròn đồng (L1-SOAT-CHEO-3), đọc theo `open-pos@104b3075:react/packages/pos-core/src/split.ts:104-118`.
- 2026-12-27: 0.5.0, thêm R08 (P4-3TN; R07 và 0.4.0 là của L2-HTT), đối chứng `hoanganh8389/open-ketoan@e387cf7f4:modules/pos/api/debt.ts:114-156`.
- 2026-12-27: 0.4.0, thêm R07 — hồi cứu (retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586; không tính là bằng chứng native (UIU-05b). Ghim lại `908e5a365`.
- 2026-12-27: 0.3.0, thêm R05–R06 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b). Ghim lại `57569f14b`.
- 2026-12-27: đọc lại ở 0.2.1 sau khi nguồn đổi (`ghi.ts` thêm tên người lập); luật không đổi. Ghim lại `3eaf2afb7`.
- 2026-12-27: 0.2.1, ghi hai khác biệt đã biết (L2-HUY); luật R01–R04 không đổi. Ghim lại `9483c1c8a`.
- 2026-12-27: 0.2.0, R01 thêm phần đối trừ của đổi hàng (L2-DH, `retail.sale-return` R07); mã khoản tiền có cả chiều hoàn.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan@c9513eb9dae48f766b0a032d4a9c14f342322d81; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `packages/retail-kernel/test/debt.test.ts` | trả một phần: 200.000 tiền mặt + nợ 460.000 = 660.000 |
| R01 | negative | `packages/retail-kernel/test/debt.test.ts` | sai thì từ chối: nợ quá tổng, thu + nợ lệch tổng, nợ mà có tiền thối, CONGNO làm hình thức thu, lặp hình thức, quá số lẻ |
| R02 | positive | `apps/api/test/ban-no.test.ts` | bật rồi: thu ngân bán nợ được cho khách nhập tên + SĐT; đơn ghi đã thu 200.000, còn nợ 460.000 |
| R02 | negative | `apps/api/test/ban-no.test.ts` | mặc định tắt: trả thiếu ⇒ 400 DEBT_OFF dù có khách đủ thông tin, không ghi đơn |
| R03 | positive | `packages/retail-kernel/test/debt.test.ts` | khách lẻ nhập tên + SĐT ⇒ khách mã = SĐT; không nhập ⇒ vẫn là khách lẻ |
| R03 | negative | `apps/api/test/ban-no.test.ts` | không biết ai nợ ⇒ từ chối: khách lẻ, thiếu tên, mã lạ, mã nhà cung cấp |
| R04 | positive | `apps/api/test/ma-khoan-thu.test.ts` | 0209 trên dữ liệu cũ: điền cùng công thức, không đổi cột khác, trigger chỉ thêm còn hiệu lực |
| R04 | negative | `apps/api/test/luoc-do-ban.test.ts` | mã khoản thu: thiếu ⇒ từ chối; trùng trong cùng cửa hàng ⇒ từ chối |
| R01 | positive | `apps/web/e2e/khach-no.e2e.ts` | ghi nợ: khách lẻ phải nhập đủ tên và SĐT, thu + nợ = tổng; tắt công tắc thì không có nút ghi nợ |
| R02 | limit | `apps/web/e2e/khach-no.e2e.ts` | ghi nợ: khách lẻ phải nhập đủ tên và SĐT, thu + nợ = tổng; tắt công tắc thì không có nút ghi nợ |
| R03 | positive | `apps/web/e2e/khach-no.e2e.ts` | khách mới: gõ SĐT chưa có, tạo ngay tại quầy, đơn lưu SĐT làm mã |
| R05 | positive | `packages/retail-kernel/test/collect-debt.test.ts` | đơn cũ trước; hình thức sau nối tiếp chỗ hình thức trước dừng; tổng chia bằng đúng tiền thu |
| R05 | negative | `apps/api/test/thu-no.test.ts` | thu đúng một đơn dù khách còn đơn cũ hơn; quá phần còn nợ của đơn hay của khách thì từ chối, không ghi gì |
| R06 | positive | `apps/api/test/thu-no.test.ts` | khách trả hai hình thức: trừ đơn cũ trước, mỗi hình thức một phiếu; đơn ghi đã thu, còn nợ và lịch sử thu |
| R06 | detects | `apps/api/test/thu-no.test.ts` | đơn đang bị lần thu khác giữ thì chờ, thấy phần vừa thu rồi mới tính |
| R06 | negative | `apps/api/test/thu-no.test.ts` | đơn nợ kèm QR chưa về thì chưa thu nợ được; huỷ đơn thì hết nợ; phiếu thu đã ghi không sửa xoá được |
| R07 | positive | `apps/api/test/sua-hinh-thuc.test.ts` | chia thành nhiều hình thức, chia lại lần nữa; mỗi phần một mã khoản thu; gửi bộ y như cũ thì không ghi thêm |
| R07 | positive | `apps/api/test/sua-hinh-thuc.test.ts` | phiếu thu nợ: đổi và chia được, phần trừ vào từng đơn giữ nguyên số; ca và đơn theo hình thức mới |
| R07 | negative | `apps/api/test/sua-hinh-thuc.test.ts` | QR thu ngân tự xác nhận thì sửa được; ngân hàng báo có hoặc đơn đã huỷ thì không |
| R07 | negative | `packages/retail-kernel/test/payment-fix.test.ts` | lệch tổng, trùng, số 0, hình thức lạ, thu nợ bằng QR ⇒ từ chối |
| R08 | positive | `apps/api/test/ke-toan-thu-no.test.ts` | mỗi hình thức một phiếu, đúng khuôn module pos, chia về từng đơn, tới sau mọi đơn liên quan, đúng một lần |
| R08 | negative | `apps/api/test/ke-toan-thu-no.test.ts` | một lần thu trừ vào đơn có ở Kế toán và đơn không có: chặn chờ người, không gửi thiếu; gửi lại cũng không lọt |
| R08 | negative | `apps/api/test/ke-toan-thu-no.test.ts` | bán nợ trước khi nối Kế toán: thu nợ sau đó giữ lại, vì khoản nợ không nằm ở sổ đó |
| R08 | negative | `apps/api/test/ke-toan-thu-no.test.ts` | đơn đang bị giữ: quầy được ghi sổ trở lại rồi mới thu nợ thì phiếu thu vẫn giữ theo đơn |
| R09 | positive | `apps/api/test/ke-toan-doi-hinh-thuc.test.ts` | đơn đã ghi sổ: chia rồi đổi lại ⇒ mỗi lần một phiên bản kế tiếp của cùng phiếu, phần đầu giữ mã gốc; sự kiện lặp không thêm bản |
| R09 | positive | `apps/api/test/ke-toan-doi-hinh-thuc.test.ts` | phiếu thu nợ đã ghi sổ: phần đầu là bản kế tiếp của phiếu gốc, phần sau là phiếu riêng gửi sau; chia về đơn nối tiếp; đối soát khớp |
| R09 | positive | `apps/api/test/ke-toan-doi-hinh-thuc.test.ts` | tiền QR thu ngân tự xác nhận: đổi thành tiền mặt và chuyển khoản, phiếu bán không đổi |
| R09 | negative | `apps/api/test/ke-toan-doi-hinh-thuc.test.ts` | lời báo huỷ phần sau chưa có trả lời mà lại chia lần nữa: chờ người, không gửi đè; huỷ xong gửi lại thì đủ tiền |
| R09 | negative | `apps/api/test/ke-toan-doi-hinh-thuc.test.ts` | phiếu gốc đang bị giữ thì phần sau cũng giữ; quầy đã trả quyền ghi sổ thì bản ở Kế toán giữ nguyên |
| R01 | negative | `packages/retail-kernel/test/quote.test.ts` | phần thu 0, âm, lẻ đồng hoặc hai phần QR: từ chối; tổng đơn tự lẻ thì phần lẻ đó vẫn thu được |
| R01 | negative | `apps/api/test/chot-don-kiem.test.ts` | phần thu 0, âm, lẻ đồng, hai phần QR, hình thức lạ, thiếu hoặc thừa tiền: từ chối, không ghi đơn, không trừ tồn |

## Nguồn

- `packages/retail-kernel/src/quote.ts`
- `db/migrations/0210_kiot_ban_no.sql`
- `apps/api/src/ban-hang/khach-va-quyen.ts`
- `apps/api/src/actions/cai-dat-ban.ts`
- `apps/api/src/ban-hang/ghi.ts`
- `db/migrations/0209_kiot_ma_khoan_thu.sql`
- `packages/retail-kernel/src/collect-debt.ts`
- `apps/api/src/actions/thu-no.ts`
- `apps/api/src/ban-hang/cong-no.ts`
- `packages/retail-kernel/src/payment-fix.ts`
- `apps/api/src/actions/sua-hinh-thuc.ts`
- `db/migrations/0222_kiot_sua_hinh_thuc.sql`
