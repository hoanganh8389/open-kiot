---
silk: bizcity_silk_thread@1
id: retail.tax-rate-by-date
title: Mức thuế của mặt hàng theo ngày bán
intent: Mặt hàng giữ loại thuế, mức thuế tra theo ngày bán của cửa hàng; đổi mức theo quy định không phải sửa từng mặt hàng và không đổi đơn đã bán.
keywords: [mức thuế, thuế suất, ngày hiệu lực, giảm thuế 8%, thuế 10%, loại thuế, ngày bán, tax rate, VAT, effective date]
version: 0.1.0
language: vi
repo: hoanganh8389/open-kiot
commit: 4691deeb2ce51b89754c9ac7c9d09c7f6d7c9266
updated: 2027-01-01
origin: native
spec: decided
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.line-money]
contributors: [gh:hoanganh8389]
---

<!-- sinh bằng silk.mjs new (việc P9-GIA-1B); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2027-01-01 05:33 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — spec decided vì ADR-0013 đã được chủ dự án duyệt 01/01/2027; không khẳng định cách tính đúng luật thuế, chỉ ghi chính sách của dự án -->

# Silk — Mức thuế của mặt hàng theo ngày bán

## Ý định

Mặt hàng giữ loại thuế, mức thuế tra theo ngày bán của cửa hàng; đổi mức theo quy định không phải sửa từng mặt hàng và không đổi đơn đã bán.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Loại thuế của mặt hàng tách khỏi mức thuế: mặt hàng lưu loại, bảng mức đi kèm phần mềm ghi mức theo khoảng ngày; các khoảng của một loại nối liền, không hở, không chồng | `packages/retail-kernel/src/tax-rate.ts#TAX_SCHEDULE` · `docs/adr/ADR-0013-gia-goc-truoc-thue.md` |
| R02 | Chính sách của dự án, cùng khoảng hiệu lực với Kế toán: loại R08 là 8% tới hết 31/12/2026, 10% từ 01/01/2027; 0%, 5%, 10% và không chịu thuế giữ nguyên | `packages/retail-kernel/src/tax-rate.ts#TAX_SCHEDULE` |
| R03 | Ngày tính theo giờ cửa hàng (UTC+7), không theo giờ máy chủ: 23:59:59 ngày 31/12/2026 còn 8%, 00:00 ngày 01/01/2027 là 10% dù giờ UTC còn ngày 31/12 | `packages/retail-kernel/src/tax-rate.ts#taxRateOn` · `packages/retail-kernel/src/activity.ts#vnDate` |
| R04 | Loại lạ hoặc ngày sai dạng thì báo lỗi, không lấy mức mặc định | `packages/retail-kernel/src/tax-rate.ts#taxRateOn` |
| R05 | Đã duyệt 01/01/2027, CHƯA CHẠY (chờ GIA-3): đơn bán dùng mức của ngày bán và dòng đơn lưu mã thuế đã đổi (R08 bán ngày 01/01/2027 lưu R10). Hôm nay đơn bán suy mức thẳng từ mã, nên R08 vẫn tách 8% cả sau 31/12/2026 | `docs/adr/ADR-0013-gia-goc-truoc-thue.md` · `packages/retail-kernel/src/quote.ts#rateOfTaxCode` |
| R06 | Đơn đã bán giữ mức lúc bán: trả hàng tách thuế theo mã thuế lưu ở dòng đơn gốc, không tra lại bảng mức | `apps/api/src/ban-hang/tra-hang-nap.ts` |
| R07 | Đã duyệt, CHƯA CÓ MÃ: cửa hàng đã nối Kế toán thì mức thuế do Kế toán giữ; cửa hàng chạy một mình dùng bảng đi kèm phần mềm | `docs/adr/ADR-0013-gia-goc-truoc-thue.md` |

## Mâu thuẫn chưa giải

- R05: ADR-0013 đòi đơn bán dùng mức của ngày bán, mã hôm nay vẫn tách 8% cho mọi mặt hàng khai R08, kể cả từ 01/01/2027. Tới GIA-3 cửa hàng phải đổi mặt hàng sang R10 bằng tay.

## Chưa quyết

- Q1: đơn lập trước nửa đêm nhưng tiền chuyển khoản về sau nửa đêm thì lấy mức của ngày lập hay ngày nhận tiền. Cần chốt trước GIA-3.

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | invariant | `packages/retail-kernel/test/gia-truoc-thue.test.ts` | mỗi loại: các khoảng nối liền, không hở, không chồng |
| R02 | positive | `packages/retail-kernel/test/gia-truoc-thue.test.ts` | 0%, 5%, 10%, không chịu thuế không đổi qua mốc |
| R03 | limit | `packages/retail-kernel/test/gia-truoc-thue.test.ts` | 31/12/2026 23:59:59 giờ cửa hàng còn 8%; 01/01/2027 00:00 là 10% |
| R03 | negative | `packages/retail-kernel/test/gia-truoc-thue.test.ts` | tính theo ngày của cửa hàng, không theo ngày UTC của máy chủ |
| R04 | negative | `packages/retail-kernel/test/gia-truoc-thue.test.ts` | loại lạ hoặc ngày sai dạng ⇒ lỗi, không lấy mức mặc định |

R05 và R07 chưa có mã nên chưa có ca.

## Lịch sử

- 2027-01-01: 0.1.0, tạo cùng mã GIA-1 (biên nhận `docs/silk/intake/P9-GIA-1B.json`).

## Ghi công

- gh:hoanganh8389

## Nguồn

- `packages/retail-kernel/src/tax-rate.ts`
- `docs/adr/ADR-0013-gia-goc-truoc-thue.md`
- `packages/retail-kernel/src/activity.ts`
- `packages/retail-kernel/src/quote.ts`
- `apps/api/src/ban-hang/tra-hang-nap.ts`
- Khoảng hiệu lực ở Kế toán: `hoanganh8389/open-ketoan@b5884113:packages/kernel/src/modules/tax-codes/loai-thue-co-dinh.ts:27`
