---
silk: bizcity_silk_thread@1
id: retail.loyalty-points
title: Điểm thành viên: tích, hạng, hết hạn, hoàn khi trả hàng
intent: Khách có mã mua hàng thì được tích điểm theo chương trình và hạng; điểm có hạn dùng theo từng lần tích, trả hàng thì hoàn lại đúng phần, mỗi đơn không tích hai lần.
keywords: [điểm thành viên, tích điểm, hạng khách, loyalty, points, tier, hết hạn điểm, hoàn điểm]
version: 0.1.0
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
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L2-DIEM); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Điểm thành viên: tích, hạng, hết hạn, hoàn khi trả hàng

## Ý định

Khách có mã mua hàng thì được tích điểm theo chương trình và hạng; điểm có hạn dùng theo từng lần tích, trả hàng thì hoàn lại đúng phần, mỗi đơn không tích hai lần.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Hạng tính theo tổng điểm đã tích (đã trừ phần hoàn khi trả hàng), không theo số dư; tính trước đơn đang bán | `packages/retail-kernel/src/points.ts#tierOf` |
| R02 | Điểm của mỗi chương trình: nhân hệ số hạng, làm tròn xuống số nguyên, kẹp mức tối đa, rồi mới cộng; tính trên tổng đơn sau giảm giá, dòng quà không tính | `packages/retail-kernel/src/points.ts#earnPoints` · `apps/api/src/diem/so-diem.ts#earnForSale` |
| R03 | Mỗi đơn hoàn tất tích đúng một lần; đơn chờ tiền chuyển khoản chỉ tích khi tiền về, đơn huỷ không tích, khách lẻ không tích | `apps/api/src/diem/so-diem.ts#earnForSale` · `apps/api/src/actions/cho-tien.ts` |
| R04 | Sổ điểm chỉ thêm, số dư là tổng các dòng; mỗi lần tích là một lô có hạn, lô quá hạn không dùng được nữa và sinh một dòng hết hạn đúng phần còn lại | `packages/retail-kernel/src/point-ledger.ts#expiredPointLots` · `db/migrations/0223_kiot_diem.sql` |
| R05 | Trả hàng hoàn điểm theo tiền trả cộng dồn, trả hết thì hoàn đủ; khách đã tiêu bớt thì trừ hết phần còn, số dư không âm và ghi rõ phần thiếu | `packages/retail-kernel/src/point-ledger.ts#reversePoints` · `apps/api/src/diem/so-diem.ts#reverseForReturn` |

## Khác biệt đã biết

<!-- [2026-12-27 05:12 PM Johnny Chu - Chu Hoàng Anh] L2-DIEM -->
- POS tính bằng số thực rồi thêm bù sai số; Kiot tính bằng số nguyên nên không cần bù.
- Kế toán ghi điểm khi nhận sự kiện đơn; Kiot ghi trong chính giao dịch của đơn, nên đơn lỗi thì không có điểm và ngược lại.
- Chưa có: đổi điểm lấy quà hoặc voucher, chỉnh điểm tay, nạp điểm đầu kỳ, màn khai chương trình.

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586

## Lịch sử

- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `packages/retail-kernel/test/points.test.ts` | hạng xếp theo điểm tối thiểu, tính theo tổng đã tích; chưa khai hạng thì "Thành viên" |
| R02 | positive | `packages/retail-kernel/test/points.test.ts` | mỗi chương trình làm tròn xuống rồi mới cộng, kẹp mức tối đa từng chương trình |
| R02 | negative | `apps/api/test/diem.test.ts` | điểm theo mã hàng không tính dòng quà; tổng tính điểm là tổng sau giảm giá |
| R03 | positive | `apps/api/test/diem.test.ts` | bán cho khách có mã: tích đúng số đã báo trước; hạng tính theo tổng đã tích trước đơn; khách lẻ chỉ báo trước |
| R03 | negative | `apps/api/test/diem.test.ts` | đơn chờ tiền QR chưa tích; tiền về mới tích một lần; đơn huỷ không tích |
| R04 | positive | `apps/api/test/diem.test.ts` | điểm quá hạn không dùng được ngay; lần ghi sau thêm dòng hết hạn đúng phần còn lại; báo điểm sắp hết hạn |
| R05 | positive | `apps/api/test/diem.test.ts` | trả hàng hoàn điểm theo tiền trả, trả hết thì hoàn đủ; đổi hàng hoàn điểm đơn cũ rồi tích đơn mới |
| R05 | negative | `packages/retail-kernel/test/points.test.ts` | trả hàng: hoàn điểm theo tiền trả cộng dồn, trả hết thì hoàn đủ; trừ lô của đơn trước, không để âm |

## Nguồn

- `packages/retail-kernel/src/points.ts`
- `apps/api/src/diem/so-diem.ts`
- `apps/api/src/actions/cho-tien.ts`
- `packages/retail-kernel/src/point-ledger.ts`
- `db/migrations/0223_kiot_diem.sql`
