---
silk: bizcity_silk_thread@1
id: retail.point-redemption
title: Đổi điểm lấy quà hoặc voucher tại quầy
intent: Khách dùng điểm đổi quà hoặc voucher ngay trong đơn; điểm trừ một lần, voucher dùng một lần, và huỷ đơn thì khách không mất gì.
keywords: [đổi điểm, đổi quà, voucher đổi điểm, redeem, reward, loyalty voucher]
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

<!-- sinh bằng silk.mjs new (việc L2-DOI-DIEM); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 06:47 PM Johnny Chu - Chu Hoàng Anh] L1-DIEM — đọc lại và ghim e7c1e81fd: màn bán chọn quà và dùng voucher đổi điểm; luật máy chủ không đổi, gắn thêm ca E2E, bỏ dòng khác biệt đã làm xong -->

# Silk — Đổi điểm lấy quà hoặc voucher tại quầy

## Ý định

Khách dùng điểm đổi quà hoặc voucher ngay trong đơn; điểm trừ một lần, voucher dùng một lần, và huỷ đơn thì khách không mất gì.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Phần thưởng chỉ đổi được khi đủ hạng, trong thời gian, đơn đủ mức tối thiểu và khách đủ điểm; giá điểm theo hạng ghi đè giá gốc | `packages/retail-kernel/src/rewards.ts#quoteRedeem` |
| R02 | Đổi điểm trừ lô hết hạn sớm nhất trước, trong lúc khoá sổ của khách; không đủ điểm thì cả đơn bị từ chối, không trừ một phần | `packages/retail-kernel/src/point-ledger.ts#takePoints` · `apps/api/src/diem/ghi-doi-diem.ts#recordRedeem` |
| R03 | Quà đổi điểm là dòng giá 0 có trừ tồn, không đổi tổng tiền, không trả lại được và không bị đòi trả kèm | `apps/api/src/diem/doi-diem.ts#planRedeem` · `packages/retail-kernel/src/returns.ts#returnableLines` |
| R04 | Voucher đổi điểm trừ sau khuyến mại, chia vào dòng theo tiền dòng, tổng đúng bằng số đã giảm, không quá tiền hàng; phần trăm kẹp mức tối đa | `packages/retail-kernel/src/voucher.ts#voucherOnLines` · `packages/retail-kernel/src/voucher.ts#voucherFace` |
| R05 | Mỗi voucher dùng một lần, đúng khách được phát, còn hạn, đủ đơn tối thiểu; mỗi đơn một voucher đổi điểm | `packages/retail-kernel/src/voucher.ts#voucherBlock` · `apps/api/src/diem/ghi-doi-diem.ts#recordRedeem` |
| R06 | Voucher chỉ phát khi đơn hoàn tất; huỷ đơn chờ tiền thì điểm về với đúng hạn dùng cũ và voucher đã dùng thành còn dùng được | `apps/api/src/diem/ghi-doi-diem.ts#completeSale` · `apps/api/src/diem/ghi-doi-diem.ts#undoRedeem` |

## Khác biệt đã biết

<!-- [2026-12-27 05:27 PM Johnny Chu - Chu Hoàng Anh] L2-DOI-DIEM -->
- Kế toán trừ điểm sau khi đơn đã ghi, thiếu thì trừ phần còn; Kiot trừ trong giao dịch của đơn nên thiếu thì đơn không lập.
- Kế toán phát voucher khi nhận sự kiện đơn, kể cả đơn chờ tiền; Kiot chỉ phát khi đơn hoàn tất.
- Trả hàng không hoàn lại điểm đã đổi và không trả lại voucher đã dùng, như POS.

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705

## Lịch sử

- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `packages/retail-kernel/test/rewards.test.ts` | điểm theo hạng ghi đè điểm gốc; chưa đủ hạng báo riêng; hạng đã bỏ khỏi danh sách thì ai cũng đổi được |
| R01 | negative | `packages/retail-kernel/test/rewards.test.ts` | tắt, hết hạn, chưa tới ngày, đơn chưa đủ, chương trình khác loại, 0 điểm: không đổi được; cửa hàng chưa bật thì không hiện gì |
| R02 | positive | `packages/retail-kernel/test/points.test.ts` | trừ lô hết hạn sớm nhất trước, cùng hạn thì lô cũ trước, lô không hạn sau cùng; không đủ thì không trừ gì |
| R02 | negative | `apps/api/test/doi-diem.test.ts` | hai quầy đổi cùng lúc: điểm chỉ đủ một lần thì một đơn được, đơn kia bị từ chối |
| R03 | positive | `apps/api/test/doi-diem.test.ts` | đổi quà: báo giá thêm dòng quà 0đ, tổng tiền không đổi; chốt đơn trừ điểm và trừ tồn quà; quà không trả lại được |
| R04 | positive | `packages/retail-kernel/test/rewards.test.ts` | chia theo tiền dòng, tổng đúng bằng số đã giảm, đồng lẻ vào dòng nhiều tiền trước; lớn hơn tiền hàng thì chỉ giảm bằng tiền hàng |
| R04 | detects | `packages/retail-kernel/test/rewards.test.ts` | chia ngẫu nhiên: tổng các dòng luôn đúng, không dòng nào giảm quá tiền của nó |
| R05 | negative | `apps/api/test/doi-diem.test.ts` | đổi voucher rồi dùng: giảm chia vào dòng sau giảm tay, kẹp mức tối đa, mỗi mã một lần, đúng chủ, đủ đơn tối thiểu |
| R06 | positive | `apps/api/test/doi-diem.test.ts` | đơn chờ tiền QR: trừ điểm ngay, phát voucher khi tiền về; huỷ thì trả điểm đúng hạn cũ và trả voucher |
| R03 | positive | `apps/web/e2e/doi-diem.e2e.ts` | khách lẻ thấy điểm dự kiến và lời mời; chọn khách thấy hạng, điểm đang có, điểm sắp hết hạn; đổi quà thành dòng 0đ, không đổi tổng, trừ điểm và trừ tồn |
| R02 | negative | `apps/web/e2e/doi-diem.e2e.ts` | đổi voucher rồi dùng ở đơn sau như mã giảm giá: chưa đủ đơn tối thiểu thì báo lý do; quà đã chọn mà khách hết điểm thì không cho thanh toán; đổi khách thì bỏ |
| R04 | positive | `apps/web/e2e/doi-diem.e2e.ts` | đổi voucher rồi dùng ở đơn sau như mã giảm giá: chưa đủ đơn tối thiểu thì báo lý do; quà đã chọn mà khách hết điểm thì không cho thanh toán; đổi khách thì bỏ |

## Nguồn

- `packages/retail-kernel/src/rewards.ts`
- `packages/retail-kernel/src/point-ledger.ts`
- `apps/api/src/diem/ghi-doi-diem.ts`
- `apps/api/src/diem/doi-diem.ts`
- `packages/retail-kernel/src/returns.ts`
- `packages/retail-kernel/src/voucher.ts`
