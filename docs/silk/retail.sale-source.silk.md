---
silk: bizcity_silk_thread@1
id: retail.sale-source
title: Nguồn bán và ghi chú của đơn
intent: Biết đơn đến từ đâu (gần shop, Zalo, sàn…) để lọc và báo cáo theo nguồn, và sửa được ghi chú của đơn đã bán mà không đụng tiền.
keywords: [nguồn bán, kênh bán hàng, ghi chú hoá đơn, bán online, sàn TMĐT]
version: 0.1.0
language: vi
repo: hoanganh8389/open-kiot
commit: c0ee75ba91167aec21cb69df4c7270ded4a7cdf1
updated: 2026-12-27
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L2-NB); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 04:42 PM Johnny Chu - Chu Hoàng Anh] L1-BAN2 — đọc lại và ghim 2cc4e5616: nối R01, R02 với ca màn bán -->

<!-- [2026-12-27 09:35 PM Johnny Chu - Chu Hoàng Anh] L1-KM-KHACH — đọc lại và ghim 87594a8ab: ghi.ts chỉ thêm phần lô hàng, chỗ ghi nguồn bán không đổi; thêm ca màn bán -->

# Silk — Nguồn bán và ghi chú của đơn

## Ý định

Biết đơn đến từ đâu (gần shop, Zalo, sàn…) để lọc và báo cáo theo nguồn, và sửa được ghi chú của đơn đã bán mà không đụng tiền.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Đơn không chọn nguồn là Gần shop, kể cả khi nguồn này đã ngừng dùng; chọn thì khớp mã trước rồi tên, không kể hoa thường | `packages/retail-kernel/src/sale-source.ts#matchSaleSource` |
| R02 | Nguồn lạ hoặc đã ngừng dùng thì không lập đơn; thu ngân chọn lại | `apps/api/src/ban-hang/nguon-ban.ts#sourceOfSale` |
| R03 | Đơn chụp mã và tên nguồn lúc bán; đổi tên hay ngừng nguồn không đổi đơn cũ | `apps/api/src/ban-hang/nguon-ban.ts#sourceOfSale` · `apps/api/src/ban-hang/ghi.ts#insertSale` |
| R04 | Nguồn không xoá, chỉ ngừng dùng; mã không đổi và không trùng, tên không trùng kể cả khác hoa thường | `apps/api/src/ban-hang/nguon-ban.ts#saveSource` |
| R05 | Sửa ghi chú sau khi bán không đổi tiền, không gửi lại Kế toán, và để lại vết ai sửa từ gì sang gì; chữ không đổi thì không ghi | `apps/api/src/ban-hang/nguon-ban.ts#setSaleNote` |

## Khác biệt đã biết

<!-- [2026-12-27 01:48 PM Johnny Chu - Chu Hoàng Anh] L2-NB -->
- Module `pos` ghi 14 nguồn xuống bảng ở lần đọc đầu; Kiot trả danh sách sẵn có và chỉ ghi khi có người sửa, vì đọc không được ghi.
- Module `pos` tách bốn quyền thêm / sửa / ngừng / dùng lại; Kiot gộp vào `kiot:cau-hinh-sua`.
- POS chặn sửa ghi chú khi sổ ngày đã chốt. Kiot chưa có chốt sổ ngày nên chưa chặn.
- Chưa có: báo cáo bán theo nguồn; điều kiện nguồn bán của chương trình khuyến mại.

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705

## Lịch sử

- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `packages/retail-kernel/test/nguon-ban.test.ts` | trống hoặc tai_quay ra Gần shop kể cả khi đã ngừng; mã không kể hoa thường; mã không trùng thì theo tên |
| R02 | negative | `apps/api/test/nguon-ban.test.ts` | nguồn lạ thì từ chối, không ghi đơn; ngừng dùng thì đơn mới không chọn được nhưng đơn cũ giữ tên lúc bán |
| R02 | negative | `packages/retail-kernel/test/nguon-ban.test.ts` | nguồn lạ hoặc đã ngừng thì không nhận |
| R03 | positive | `apps/api/test/nguon-ban.test.ts` | đơn không chọn nguồn là Gần shop; chọn theo mã hoặc tên thì đơn chụp mã và tên; danh sách lọc theo nguồn |
| R03 | detects | `apps/api/test/nguon-ban.test.ts` | nguồn lạ thì từ chối, không ghi đơn; ngừng dùng thì đơn mới không chọn được nhưng đơn cũ giữ tên lúc bán |
| R04 | positive | `apps/api/test/nguon-ban.test.ts` | cửa hàng chưa khai: xem không ghi gì; hai người cùng sửa lần đầu vẫn đủ 14 nguồn |
| R04 | negative | `apps/api/test/nguon-ban.test.ts` | thêm nguồn: xếp cuối; trùng mã, trùng tên không kể hoa thường, mã sai khuôn, sửa mã chưa có thì từ chối; thu ngân không sửa được |
| R05 | positive | `apps/api/test/nguon-ban.test.ts` | sửa sau khi bán: đơn ra ghi chú mới, có vết ai sửa từ gì sang gì; gửi lại y như cũ thì không ghi; tiền và bản chứng từ không đổi |
| R05 | negative | `apps/api/test/nguon-ban.test.ts` | không sửa được đơn của chi nhánh khác, cửa hàng khác |
| R01 | positive | `apps/web/e2e/ghi-chu.e2e.ts` | ghi chú tổng và nguồn bán đi vào đơn, ghi chú in trên bill; ô ghi chú mở rộng; đơn kế tiếp trở về mặc định |
| R02 | negative | `apps/web/e2e/ghi-chu.e2e.ts` | nguồn bán ngừng dùng giữa chừng: máy chủ từ chối, danh sách tải lại, bán lại với nguồn đang dùng |
| R02 | detects | `apps/web/e2e/km-khach.e2e.ts` | chương trình cho kênh online: đổi nguồn bán thì báo giá lại, đơn chốt đúng giá của nguồn đang chọn |

## Nguồn

- `packages/retail-kernel/src/sale-source.ts`
- `apps/api/src/ban-hang/nguon-ban.ts`
- `apps/api/src/ban-hang/ghi.ts`
