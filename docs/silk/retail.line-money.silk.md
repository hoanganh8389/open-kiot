---
silk: bizcity_silk_thread@1
id: retail.line-money
title: Tiền dòng bán lẻ và hoàn tiền từng phần
intent: Giá niêm yết gồm VAT tách thành chưa thuế / thuế theo đồng cho từng dòng, tổng đơn cộng các dòng, hoàn từng phần làm tròn từng lần và lần trả nốt nhận phần còn lại để tổng hoàn bằng tiền dòng — cùng số với module pos của open-ketoan.
keywords: [bán lẻ, POS, VAT, giá gồm thuế, làm tròn, hoàn tiền từng phần, retail money, partial refund]
version: 0.2.0
language: vi
repo: hoanganh8389/open-kiot
commit: 1807e1d73c5f029bf145563e4efe89649f62580c
updated: 2026-12-26
origin: retrospective
spec: decided
implementation: implemented
verification: reported
acceptance: not-recorded
sharing: library
consent_ref: [docs/silk/CONSENT.md]
extends: [hoanganh8389/open-ketoan:sales.pos-line-money]
contributors: [gh:hoanganh8389]
---

<!-- [2026-12-16 09:28 AM Johnny Chu - Chu Hoàng Anh] MAT-16e — sợi đầu tiên dẫn sang repo khác (Cross-repo Composition); trích từ retail-kernel và ADR-0011, chưa được người nghiệp vụ duyệt. -->
<!-- [2026-12-16 09:38 AM Johnny Chu - Chu Hoàng Anh] MAT-16e — chia sẻ vào Open Library theo docs/silk/CONSENT.md -->

<!-- [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — EVOLVE 0.2.0 (biên nhận docs/silk/intake/R0-MONEY.json): chủ dự án chọn luật Kế toán, hết hai mâu thuẫn -->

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

## Test

`packages/retail-kernel/test/golden.test.ts` — chạy mọi fixture `tests/golden/legacy`, `tests/golden/rule` (G-R01 / G-R02 hoàn, G-R03 tách thuế) và `tests/golden/ketoan`. Cùng vector chạy lại bằng `node tests/conformance/selfcheck.mjs`.

## Nghiệm thu

Chưa có phiếu. ADR-0011 Chấp nhận 01/12; Bổ sung 26/12 do chủ dự án duyệt (Q-R0-2, Q-R0-3). Kế toán trưởng chưa duyệt (CONFLICTS C-06).

## Việc mở

ADR-0011 mục 5: tiền thuế khi hoàn = thuế đã lưu × tỉ lệ; `retail-kernel` chưa có hàm tách thuế của tiền hoàn.

## Mâu thuẫn chưa giải

Không còn. Hai chỗ lệch với open-ketoan (hoàn từng phần 33 · 34 · 33, chưa thuế 1.005) đã sửa ở 0.2.0. Hệ cũ open-pos (làm tròn luỹ kế) khác có chủ đích: golden G-L03 `legacy_differs: true`.

## Dùng lại

Máy bán open-kiot và module pos của open-ketoan nay ra cùng số tiền dòng và tiền hoàn từng phần, nên chứng từ Kiot gửi sổ không phải làm tròn lại.

## Lịch sử

- 16/12/2026: 0.1.0, trích từ mã tại `790f56e`.
- 16/12/2026: chủ dự án đồng ý công bố cả nội dung (tệp CONSENT.md cạnh sợi); quy tắc không đổi.
- 26/12/2026: 0.2.0 (EVOLVE, biên nhận `R0-MONEY`): R01 tách thuế từ số chưa làm tròn, R03 luật A; chủ dự án duyệt Q-R0-2, Q-R0-3.

## Ghi công

Theo lịch sử Git: Johnny Chu viết `retail-kernel` (P2-1, 01/12/2026).

## Nguồn

`docs/adr/ADR-0011-dong-co-tien.md` (Bổ sung 26/12) · `packages/retail-kernel/src/money.ts` · open-ketoan `modules/pos/api/domain/order.ts:51-58`, `returns.ts:97-100` @ `f17bb61b`
