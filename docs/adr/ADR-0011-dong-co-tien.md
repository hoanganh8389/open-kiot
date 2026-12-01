# ADR-0011 — Động cơ tiền bán lẻ: một hàm, số nguyên, làm tròn từng dòng

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 — ADR nghiệp vụ về làm tròn (brief §9 yêu cầu), đề xuất. -->

| | |
|---|---|
| Trạng thái | **Đề xuất** — 2026-12-01, **cần Kế toán trưởng duyệt** (đổi cách làm tròn so với hệ cũ) |
| Brief | ràng buộc 8, R04, I-5 |
| Liên quan | CONFLICTS C-06; [02 §2](../research/02-retail-business-canon.md) |

## Bối cảnh

Hệ cũ có ba cách bóc VAT (KB-TIEN-04) và tiền là float. Ketoan không tính lại thuế, chỉ kiểm tổng chính xác tới xu (E §1.5).

## Quyết định

1. Một hàm duy nhất `priceLine()` trong `packages/retail-kernel`, tiền là **bigint đơn vị nhỏ nhất** (đồng), số lượng là thập phân 4 số lẻ (bigint × 10⁴). Không dùng JS `number` cho tiền.
2. Mỗi dòng, giá niêm yết gồm VAT:
   - `gross = roundHalfAwayFromZero(unitPriceGross × unitQty − discountGross)`
   - `net = roundHalfAwayFromZero(gross / (1 + rate))`, KCT / 0% thì `net = gross`
   - `tax = gross − net`
   - Đây đúng là thuật toán của module `pos` ở Ketoan (`modules/pos/api/domain/order.ts:43-51`), ra 430.000 → 398.148 + 31.852 của `ban-hang.json`.
3. **Làm tròn từng dòng rồi mới cộng** (KB-TIEN-03). Tổng đơn = Σ `gross`; trước thuế = Σ `net`; thuế = Σ `tax`.
4. Chiết khấu trên dòng nhập **gồm thuế** (thu ngân thấy giá gồm thuế), quy về trước thuế bằng chính phép trên.
5. Hoàn tiền: làm tròn **luỹ kế** (KB-TRA-02), thuế trả = thuế đã lưu × tỉ lệ.
6. Ca lệch với hệ cũ (JS cũ tròn đơn giá; mapper 4 số lẻ; bridge `line_money`) ghi trong golden với nhãn `legacy_differs: true` và giải thích. Không sửa số mẫu để test qua.

## Kiểm

- G01–G03, G-L01, G-L02, G-L03, `ban-hang.json` / `tra-hang-ban.json` là vector của `priceLine()`.
