---
silk: bizcity_silk_thread@1
id: retail.line-money
title: Tiền dòng bán lẻ và hoàn tiền từng phần
intent: Giá niêm yết gồm VAT tách thành chưa thuế / thuế theo đồng cho từng dòng, tổng đơn cộng các dòng, hoàn từng phần làm tròn từng lần và lần trả nốt nhận phần còn lại để tổng hoàn bằng tiền dòng — cùng số với module pos của open-ketoan.
keywords: [bán lẻ, POS, VAT, giá gồm thuế, làm tròn, hoàn tiền từng phần, retail money, partial refund, giá trước thuế, giá gốc, giá gồm thuế, quy đổi giá, net price]
version: 0.3.0
language: vi
repo: hoanganh8389/open-kiot
commit: 4691deeb2ce51b89754c9ac7c9d09c7f6d7c9266
updated: 2027-01-01
origin: retrospective
spec: decided
implementation: partial
verification: reported
acceptance: not-recorded
sharing: library
consent_ref: [docs/silk/CONSENT.md]
extends: [hoanganh8389/open-ketoan:sales.pos-line-money]
related: [retail.tax-rate-by-date]
contributors: [gh:hoanganh8389]
---

<!-- [2026-12-16 09:28 AM Johnny Chu - Chu Hoàng Anh] MAT-16e — sợi đầu tiên dẫn sang repo khác (Cross-repo Composition); trích từ retail-kernel và ADR-0011, chưa được người nghiệp vụ duyệt. -->
<!-- [2026-12-16 09:38 AM Johnny Chu - Chu Hoàng Anh] MAT-16e — chia sẻ vào Open Library theo docs/silk/CONSENT.md -->

<!-- [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — EVOLVE 0.2.0 (biên nhận docs/silk/intake/R0-MONEY.json): chủ dự án chọn luật Kế toán, hết hai mâu thuẫn -->

<!-- [2027-01-01 05:33 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — EVOLVE 0.3.0 theo ADR-0013 (biên nhận docs/silk/intake/P9-GIA-1A.json): R06, R07, R11 đã duyệt nhưng chưa chạy; R08–R10 là mã của GIA-1; đơn bán vẫn theo R01 tới GIA-3 -->

# Silk — Tiền dòng bán lẻ và hoàn tiền từng phần

> 0.2.0: test retail-kernel chạy lại tại commit ghim (105/105, gồm G-R01…G-R03). Chưa có phiếu nghiệm thu của người nghiệp vụ.

## Ý định

Động cơ tiền bán lẻ chạy độc lập (không cần sổ kế toán) nhưng phải ra cùng số với module pos của open-ketoan khi nối sổ. Sợi này mở rộng `hoanganh8389/open-ketoan:sales.pos-line-money`.

## Quy tắc hiện hành

| ID | Loại | Quy tắc | Nguồn |
|---|---|---|---|
| R01 | invariant | Một dòng: thành tiền = giá gồm thuế × SL − chiết khấu (giữ số lẻ); gồm thuế = làm tròn (thành tiền); chưa thuế = làm tròn (thành tiền ÷ (1 + thuế suất)); thuế = gồm thuế − chưa thuế. 1.104,6 gồm 10% ⇒ 1.105 = 1.004 + 101. KCT và 0% có thuế 0 nhưng mã khác nhau (KCT, R00) | `packages/retail-kernel/src/money.ts#priceLine` |
| R02 | invariant | Tổng đơn = cộng các dòng đã làm tròn; không làm tròn lại tổng | `packages/retail-kernel/src/money.ts#sumLines` |
| R03 | invariant | Hoàn tiền một dòng nhiều lần: lần trả chưa nốt hoàn làm tròn (tiền dòng × SL trả lần này ÷ đã bán); lần trả nốt (cộng dồn bằng đã bán) nhận phần còn lại, nên tổng hoàn bằng tiền dòng. Dòng 100đ bán 3, trả 1 + 1 + 1 ⇒ 33 · 33 · 34. Trả 0 hoặc vượt số đã bán ⇒ lỗi | `packages/retail-kernel/src/money.ts#partialRefunds` |
| R04 | invariant | Số ở biên là chuỗi thập phân, bên trong là bigint; làm tròn nửa xa số 0; không nhận số mũ, hex, quá số lẻ | `packages/retail-kernel/src/decimal.ts#divRound` |
| R05 | policy | Thuế suất chỉ là số nguyên % hoặc KCT; thuế suất lẻ (3,5%) không có mã kế toán ⇒ lỗi | `packages/retail-kernel/src/money.ts#taxCodeOf` |
| R06 | policy | Đã duyệt 01/01/2027, CHƯA CHẠY (chờ GIA-3): số gốc là giá trước thuế; giá khách trả = giá trước thuế × (1 + mức thuế của ngày bán), rồi làm tròn theo luật của bảng giá. Tới khi xong GIA-3, máy bán vẫn theo R01 | `docs/adr/ADR-0013-gia-goc-truoc-thue.md` |
| R07 | policy | Đã duyệt 01/01/2027, CHƯA CÓ MÃ (chờ GIA-5): giá niêm yết là một bản phát hành lưu kèm giá trước thuế, mức thuế, luật làm tròn; thuế đổi thì lập bản mới cho người có quyền duyệt, không đổi giá trên kệ trong im lặng | `docs/adr/ADR-0013-gia-goc-truoc-thue.md` |
| R08 | policy | Đang chạy ở đường ghi giá mới: phải nói rõ số gõ vào là trước thuế hay đã gồm thuế, thiếu thì từ chối, không có mặc định; lưu cả hai số và mức đã dùng. Màn Giá bán cũ và tệp nhập chưa bắt buộc, gỡ ở GIA-5 | `modules/ban-hang/ghi-gia.ts#priceSetAction` · `docs/adr/ADR-0013-gia-goc-truoc-thue.md` |
| R09 | invariant | Giá trước thuế giữ 6 số lẻ, giá gồm thuế 4 số lẻ: quy từ gồm thuế sang trước thuế rồi về lại ra đúng số ban đầu; CSDL từ chối dòng có hai giá không khớp. Giữ 4 số lẻ thì tiền hàng có thể lệch 1 đồng dù tổng vẫn đúng (500đ gồm 5% × 1.000 ⇒ 476.191 thay vì 476.190) | `packages/retail-kernel/src/money.ts#netPriceOf` · `packages/retail-kernel/src/money.ts#grossPriceOf` · `db/migrations/0321_kiot_gia_truoc_thue.sql` |
| R10 | invariant | Đổi giá gồm thuế qua đường không biết giá trước thuế thì giá trước thuế cũ bị xoá, không tự suy số mới; lịch sử giá giữ cả hai số ở từng lần đổi | `db/migrations/0321_kiot_gia_truoc_thue.sql` |
| R11 | policy | Đã duyệt 01/01/2027 (GIA-Q3), CHƯA CÓ MÃ (chờ GIA-5): giá niêm yết làm tròn 500 đồng, như bảng giá tự động của Kế toán. Không áp vào đơn bán hôm nay | `docs/adr/ADR-0013-gia-goc-truoc-thue.md` |

## Mâu thuẫn chưa giải

- R06 (đã duyệt, số gốc là giá trước thuế) khác R01 (mã đang chạy, tính từ giá gồm thuế). Chủ dự án đã chọn R06 ở ADR-0013; hết mâu thuẫn khi GIA-3 xong ở Kiot và KT-MOI-E-2 xong ở Kế toán.

## Quyết định

- GIA-Q3 (chủ dự án chốt 01/01/2027): giá niêm yết làm tròn 500 đồng, xem R11.
- GIA-Q5 (chủ dự án chốt 01/01/2027): điểm chỉ dùng trong cùng sổ; khác sổ chờ bút toán đối trừ. Chưa nằm trong mã của sợi này.

## Chưa quyết

- GIA-Q4: thuế của từng nguồn quà tặng, và cách ghi sổ hàng không lên hoá đơn. Hàng không lên hoá đơn: chủ dự án đồng ý hướng vẫn tách thuế theo loại hàng, CÒN CHỜ kế toán trưởng ký; chưa chốt, mã không đổi. Chặn GIA-4.

## Test

`packages/retail-kernel/test/gia-truoc-thue.test.ts` — R09: quy đổi đi về, dòng tới 5.000 đơn vị ra cùng tiền hàng, thuế, tổng với R01, phản ví dụ 4 số lẻ. `apps/api/test/gia-truoc-thue.test.ts` — R08, R10: thiếu loại giá bị từ chối, hai cửa hàng không thấy giá của nhau, đường cũ xoá giá trước thuế cũ.


`packages/retail-kernel/test/golden.test.ts` — chạy mọi fixture `tests/golden/legacy`, `tests/golden/rule` (G-R01 / G-R02 hoàn, G-R03 tách thuế) và `tests/golden/ketoan`. Cùng vector chạy lại bằng `node tests/conformance/selfcheck.mjs`.

## Nghiệm thu

Chưa có phiếu. ADR-0011 Chấp nhận 01/12; Bổ sung 26/12 do chủ dự án duyệt (Q-R0-2, Q-R0-3). Kế toán trưởng chưa duyệt (CONFLICTS C-06).

## Khác hệ cũ

Hệ cũ open-pos (làm tròn luỹ kế) khác có chủ đích: golden G-L03 `legacy_differs: true`.

## Dùng lại

Máy bán open-kiot và module pos của open-ketoan nay ra cùng số tiền dòng và tiền hoàn từng phần, nên chứng từ Kiot gửi sổ không phải làm tròn lại.

## Lịch sử

- 2027-01-01: 0.3.0, thêm R06–R11. Ghim lại `37a095850`. Theo ADR-0013 (chủ dự án duyệt 01/01/2027) và mã GIA-1. R01–R05 giữ nguyên câu; `implementation` hạ xuống `partial` vì R06, R07, R11 chưa có mã.
- 16/12/2026: 0.1.0, trích từ mã tại `790f56e`.
- 16/12/2026: chủ dự án đồng ý công bố cả nội dung (tệp CONSENT.md cạnh sợi); quy tắc không đổi.
- 27/12/2026: 0.2.1: bỏ mục "Việc mở" (tách thuế tiền hoàn đã có, theo `hoanganh8389/open-ketoan:sales.pos-line-money` R04, xem `retail.sale-return` R02) và mục "Mâu thuẫn chưa giải" vì không còn mâu thuẫn; câu quy tắc không đổi.
- 26/12/2026: 0.2.0 (EVOLVE, biên nhận `R0-MONEY`): R01 tách thuế từ số chưa làm tròn, R03 luật A; chủ dự án duyệt Q-R0-2, Q-R0-3.

## Ghi công

Theo lịch sử Git: Johnny Chu viết `retail-kernel` (P2-1, 01/12/2026).

- gh:hoanganh8389 — làm ra R06–R11

## Nguồn

`docs/adr/ADR-0013-gia-goc-truoc-thue.md` · `docs/adr/ADR-0011-dong-co-tien.md` (Bổ sung 26/12) · `packages/retail-kernel/src/money.ts` · open-ketoan `modules/pos/api/domain/order.ts:51-58`, `returns.ts:97-100` @ `f17bb61b`
