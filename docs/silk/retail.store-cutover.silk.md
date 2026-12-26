---
silk: bizcity_silk_thread@1
id: retail.store-cutover
title: Một người ghi theo cửa hàng khi chuyển từ Open POS
intent: Khi Open Kiot thay Open POS, mỗi cửa hàng ở đúng một trạng thái chuyển đổi; trạng thái quyết định Kiot được bán thật và được gửi sổ Kế toán hay không, để hai app không bao giờ cùng ghi doanh thu, tồn, công nợ của một cửa hàng.
keywords: [cutover, pos, open-pos, single-writer, chuyen-doi]
version: 0.2.0
language: vi
repo: hoanganh8389/open-kiot
commit: e94acf4203756e2550c4c8098da6c2160e198aba
updated: 2026-12-26
origin: native
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
---

<!-- sinh bằng silk.mjs new (việc SR-K4); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Một người ghi theo cửa hàng khi chuyển từ Open POS

## Ý định

Khi Open Kiot thay Open POS, mỗi cửa hàng ở đúng một trạng thái chuyển đổi; trạng thái quyết định Kiot được bán thật và được gửi sổ Kế toán hay không, để hai app không bao giờ cùng ghi doanh thu, tồn, công nợ của một cửa hàng.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Sáu trạng thái native, legacy, shadow, frozen, kiot, rollback; chỉ chuyển theo bảng native→legacy, legacy→shadow, shadow→legacy hoặc frozen, frozen→legacy hoặc kiot, kiot→rollback, rollback→frozen | `packages/retail-kernel/src/cutover.ts#checkTransition` |
| R02 | Được bán ở native, shadow, kiot; được gửi sổ ở native, kiot; shadow bán nhưng giữ sổ | `packages/retail-kernel/src/cutover.ts#capabilitiesOf` |
| R03 | Vào kiot phải khai ca Open POS đã đóng, số đơn chờ ghi sổ bằng 0 và mã lượt đối soát | `packages/retail-kernel/src/cutover.ts#checkTransition` |
| R04 | Xác nhận đơn khi cửa hàng không được bán bị từ chối CUTOVER_NO_SELL; sự kiện bán mang ledger post hoặc hold theo trạng thái lúc xác nhận | `apps/api/src/actions/ban-hang.ts#saleConfirmAction` |
| R05 | Đổi trạng thái cần quyền kiot:cau-hinh-sua, ghi phiên bản cài đặt kèm lý do và điều kiện đã khai; trạng thái cũ hoặc đổi cùng lúc bị từ chối | `apps/api/src/actions/cat-chuyen.ts#cutoverSetAction` |
| R06 | Trạng thái đặt được riêng cho một quầy; quầy không đặt theo cửa hàng, cửa hàng không đặt thì native; đơn bán đọc trạng thái ở quầy của đơn | `apps/api/src/ban-hang/cai-dat.ts#cutoverAt` · `apps/api/src/actions/cat-chuyen.ts#cutoverSetAction` |

## Lịch sử

- 2026-12-26: 0.2.0, thêm R06. Ghim lại `e94acf420`.

## Nguồn

- `packages/retail-kernel/src/cutover.ts`
- `apps/api/src/actions/ban-hang.ts`
- `apps/api/src/actions/cat-chuyen.ts`
- `apps/api/src/ban-hang/cai-dat.ts`
