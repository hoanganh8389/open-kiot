---
silk: bizcity_silk_thread@1
id: retail.line-money
title: Tiền dòng bán lẻ và hoàn tiền luỹ kế
intent: Giá niêm yết gồm VAT tách thành chưa thuế / thuế theo đồng cho từng dòng, tổng đơn cộng các dòng, hoàn tiền làm tròn luỹ kế để tổng hoàn bằng tiền dòng.
keywords: [bán lẻ, POS, VAT, giá gồm thuế, làm tròn, hoàn tiền luỹ kế, retail money, cumulative refund]
version: 0.1.0
language: vi
repo: hoanganh8389/open-kiot
commit: 790f56ed911a886d798e26d745c17d96dbb396a8
updated: 2026-12-16
origin: retrospective
spec: decided
implementation: implemented
verification: none
acceptance: not-recorded
sharing: library
consent_ref: [docs/silk/CONSENT.md]
extends: [hoanganh8389/open-ketoan:sales.pos-line-money]
contributors: [gh:hoanganh8389]
---

<!-- [2026-12-16 09:28 AM Johnny Chu - Chu Hoàng Anh] MAT-16e — sợi đầu tiên dẫn sang repo khác (Cross-repo Composition); trích từ retail-kernel và ADR-0011, chưa được người nghiệp vụ duyệt. -->
<!-- [2026-12-16 09:38 AM Johnny Chu - Chu Hoàng Anh] MAT-16e — chia sẻ vào Open Library theo docs/silk/CONSENT.md -->

# Silk — Tiền dòng bán lẻ và hoàn tiền luỹ kế

> Bản nháp trích từ mã tại commit ghim; đợt trích này không chạy lại test.

## Ý định

Động cơ tiền bán lẻ chạy độc lập (không cần sổ kế toán) nhưng phải ra cùng số với module pos của open-ketoan khi nối sổ. Sợi này mở rộng `hoanganh8389/open-ketoan:sales.pos-line-money`.

## Quy tắc hiện hành

| ID | Loại | Quy tắc | Nguồn |
|---|---|---|---|
| R01 | invariant | Một dòng: gồm thuế = làm tròn (giá gồm thuế × SL − chiết khấu); chưa thuế = làm tròn (gồm thuế đã làm tròn ÷ (1 + thuế suất)); thuế = gồm thuế − chưa thuế. KCT và 0% có thuế 0 nhưng mã khác nhau (KCT, R00) | `packages/retail-kernel/src/money.ts#priceLine` |
| R02 | invariant | Tổng đơn = cộng các dòng đã làm tròn; không làm tròn lại tổng | `packages/retail-kernel/src/money.ts#sumLines` |
| R03 | invariant | Hoàn tiền một dòng nhiều lần: lần k hoàn làm tròn (tiền dòng × đã trả đến lần k ÷ đã bán) − làm tròn (tiền dòng × đã trả đến lần k−1 ÷ đã bán); trả hết thì tổng hoàn bằng tiền dòng; trả vượt số đã bán ⇒ lỗi | `packages/retail-kernel/src/money.ts#cumulativeRefunds` |
| R04 | invariant | Số ở biên là chuỗi thập phân, bên trong là bigint; làm tròn nửa xa số 0; không nhận số mũ, hex, quá số lẻ | `packages/retail-kernel/src/decimal.ts#divRound` |
| R05 | policy | Thuế suất chỉ là số nguyên % hoặc KCT; thuế suất lẻ (3,5%) không có mã kế toán ⇒ lỗi | `packages/retail-kernel/src/money.ts#taxCodeOf` |

## Test

`packages/retail-kernel/test/golden.test.ts`

## Nghiệm thu

Không thấy phiếu. ADR-0011 ghi "đề xuất".

## Việc mở

ADR-0011 mục 5: tiền thuế khi hoàn = thuế đã lưu × tỉ lệ; `retail-kernel` chưa có hàm tách thuế của tiền hoàn.

## Mâu thuẫn chưa giải

- Hoàn từng phần khác open-ketoan: open-ketoan làm tròn riêng từng lần, lần trả nốt nhận phần còn lại; open-kiot làm tròn luỹ kế. Tổng bằng nhau khi trả hết, từng lần có thể lệch 1 đồng (dòng 100đ bán 3, trả từng cái: open-ketoan 33 · 33 · 34, open-kiot 33 · 34 · 33). Chú thích đầu `money.ts` ghi "cùng thuật toán module pos của open-ketoan", phần hoàn tiền thì không đúng.
- Chưa thuế khác open-ketoan khi gồm thuế có phần lẻ dưới đồng: open-ketoan chia số chưa làm tròn, open-kiot chia số đã làm tròn (1.104,6đ thuế 10%: open-ketoan 1.004, open-kiot 1.005). Với giá và số lượng nguyên thì hai bên bằng nhau.

## Dùng lại

Cần chọn một cách làm tròn tiền hoàn cho cả hai repo trước khi máy bán open-kiot ghi sổ open-ketoan.

## Lịch sử

- 16/12/2026: 0.1.0, trích từ mã tại `790f56e`.
- 16/12/2026: chủ dự án đồng ý công bố cả nội dung (tệp CONSENT.md cạnh sợi); quy tắc không đổi.

## Ghi công

Theo lịch sử Git: Johnny Chu viết `retail-kernel` (P2-1, 01/12/2026).

## Nguồn

`docs/adr/ADR-0011-dong-co-tien.md` · `packages/retail-kernel/src/money.ts`
