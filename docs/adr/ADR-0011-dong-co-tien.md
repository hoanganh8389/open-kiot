# ADR-0011 — Động cơ tiền bán lẻ: một hàm, số nguyên, làm tròn từng dòng

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 — ADR nghiệp vụ về làm tròn (brief §9 yêu cầu), đề xuất. -->

| | |
|---|---|
| Trạng thái | **Chấp nhận** — 2026-12-01 (chủ dự án chốt theo [CAU-HOI-P0](../phases/CAU-HOI-P0.md)) |
| Brief | ràng buộc 8, R04, I-5 |
| Liên quan | CONFLICTS C-06; [02 §2](../research/02-retail-business-canon.md) |

<!-- [2027-01-01 01:29 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — mục 2 và 4, tính từ giá trước thuế -->
> **Thay một phần ngày 01/01/2027:** mục 2 và 4, tính từ giá trước thuế, xem [ADR-0013](ADR-0013-gia-goc-truoc-thue.md). Mã hiện tại vẫn theo bản cũ tới khi xong GIA-3.

## Bối cảnh

Hệ cũ có ba cách bóc VAT (KB-TIEN-04) và tiền là float. Ketoan không tính lại thuế, chỉ kiểm tổng chính xác tới xu (E §1.5).

## Quyết định

1. Một hàm duy nhất `priceLine()` trong `packages/retail-kernel`, tiền là **bigint đơn vị nhỏ nhất** (đồng), số lượng là thập phân 4 số lẻ (bigint × 10⁴). Không dùng JS `number` cho tiền.
2. Mỗi dòng, giá niêm yết gồm VAT:
   - `gross = roundHalfAwayFromZero(unitPriceGross × unitQty − discountGross)`
   - `net = roundHalfAwayFromZero(gross / (1 + rate))`, KCT / 0% thì `net = gross`
   - `tax = gross − net`
   - Đây đúng là thuật toán của module `pos` ở Ketoan (`modules/pos/api/domain/order.ts:43-51`), ra 430.000 → 398.148 + 31.852 của `ban-hang.json`. *(Sửa 26/12: dòng đúng là `:51-58`, và `net` tính từ số chưa làm tròn — xem Bổ sung.)*
3. **Làm tròn từng dòng rồi mới cộng** (KB-TIEN-03). Tổng đơn = Σ `gross`; trước thuế = Σ `net`; thuế = Σ `tax`.
4. Chiết khấu trên dòng nhập **gồm thuế** (thu ngân thấy giá gồm thuế), quy về trước thuế bằng chính phép trên.
5. Hoàn tiền: làm tròn **luỹ kế** (KB-TRA-02), thuế trả = thuế đã lưu × tỉ lệ. *(Thay 26/12 bằng luật A — xem Bổ sung.)*
6. Ca lệch với hệ cũ (JS cũ tròn đơn giá; mapper 4 số lẻ; bridge `line_money`) ghi trong golden với nhãn `legacy_differs: true` và giải thích. Không sửa số mẫu để test qua.

## Kiểm

- G01–G03, G-L01, G-L02, G-L03, `ban-hang.json` / `tra-hang-ban.json` là vector của `priceLine()`.

## Bổ sung 26/12/2026 — cùng số với Kế toán (Q-R0-2, Q-R0-3)

<!-- [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — chủ dự án duyệt Q-R0-2 và Q-R0-3 ngày 26/12/2026 -->

Nghiên cứu R0 (PR #52) đọc lại module `pos` của open-ketoan tại `f17bb61b` và thấy Kiot lệch ở hai chỗ. Chủ dự án chọn theo Kế toán:

1. **Tách thuế (sửa mục 2).** `exact = giá gồm thuế × SL − chiết khấu` giữ nguyên số lẻ; `gross = round(exact)`; `net = round(exact / (1 + t))`; `tax = gross − net` (`lineMoney`, `order.ts:51-58`). Trước đây Kiot chia `gross` đã làm tròn. Giá và số lượng nguyên thì hai cách bằng nhau; khác khi thành tiền có phần lẻ dưới đồng: 1.104,6 gồm 10% ⇒ net **1.004**, thuế 101 (cách cũ 1.005 / 100). Vector: [G-R03](../../tests/golden/rule/G-R03-net-tu-gross-chua-tron.json).
2. **Hoàn từng phần — luật A (thay mục 5).** Lần trả chưa nốt hoàn `round(tiền dòng × SL trả lần này ÷ đã bán)`; lần trả nốt (cộng dồn bằng đã bán) nhận phần còn lại (`refundFor`, `returns.ts:97-100`). Dòng 100đ bán 3, trả 1 + 1 + 1 ⇒ **33 · 33 · 34** (luỹ kế cũ: 33 · 34 · 33). Tổng hoàn vẫn bằng tiền dòng. Hàm `partialRefunds` thay `cumulativeRefunds`. Vector: [G-R01](../../tests/golden/rule/G-R01-hoan-tung-phan-100.json), [G-R02](../../tests/golden/rule/G-R02-hoan-le-0-5.json).
3. **Hệ cũ.** [G-L03](../../tests/golden/legacy/G-L03-hoan-luy-ke.json) (open-pos làm tròn luỹ kế 443.333 / 443.334 / 443.333) nay mang `legacy_differs: true` theo mục 6; số hệ cũ giữ ở khoá `legacy`, kỳ vọng mới 443.333 / 443.333 / 443.334.
4. **Chưa làm.** Tách thuế của tiền hoàn (Ketoan `splitRefund`, `returns.ts:103-`) chưa có trong `retail-kernel`; làm cùng `kiot.return.*` (P5).
