---
silk: bizcity_silk_thread@1
id: retail.store-cutover
title: Một người ghi theo cửa hàng khi chuyển từ Open POS
intent: Khi Open Kiot thay Open POS, mỗi cửa hàng ở đúng một trạng thái chuyển đổi; trạng thái quyết định Kiot được bán thật và được gửi sổ Kế toán hay không, để hai app không bao giờ cùng ghi doanh thu, tồn, công nợ của một cửa hàng.
keywords: [cutover, pos, open-pos, single-writer, chuyen-doi]
version: 0.3.0
language: vi
repo: hoanganh8389/open-kiot
commit: c0ee75ba91167aec21cb69df4c7270ded4a7cdf1
updated: 2026-12-27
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
| R04 | Xác nhận đơn khi cửa hàng không được bán bị từ chối CUTOVER_NO_SELL; sự kiện bán mang ledger post hoặc hold theo trạng thái lúc xác nhận | `apps/api/src/ban-hang/lap-don.ts#confirmSale` |
| R05 | Đổi trạng thái cần quyền kiot:cau-hinh-sua, ghi phiên bản cài đặt kèm lý do và điều kiện đã khai; trạng thái cũ hoặc đổi cùng lúc bị từ chối | `apps/api/src/actions/cat-chuyen.ts#cutoverSetAction` |
| R06 | Trạng thái đặt được riêng cho một quầy; quầy không đặt theo cửa hàng, cửa hàng không đặt thì native; đơn bán đọc trạng thái ở quầy của đơn | `apps/api/src/ban-hang/cai-dat.ts#cutoverAt` · `apps/api/src/actions/cat-chuyen.ts#cutoverSetAction` |
| R07 | Chứng từ chỉ gửi sổ khi cờ ledger là post và trạng thái của quầy lúc gửi còn cho gửi sổ; không cho thì chuyển hold, không gửi bù khi đổi trạng thái lại; bản đã từng gửi chỉ còn được tra; phiếu trả theo ledger của đơn gốc | `apps/api/src/ke-toan/gui.ts#deliverShop` · `apps/api/src/ke-toan/hang-doi.ts#holdBack` · `apps/api/src/ke-toan/su-kien.ts#registerAccountingEvents` |

## Lịch sử

<!-- [2026-12-27 11:52 AM Johnny Chu - Chu Hoàng Anh] P4-2 -->
- 2026-12-27: 0.3.0, thêm R07 (xét lúc gửi). Đọc lại R04 (mã đã dời sang `lap-don.ts`) và R06: không đổi nghĩa. Ghim lại `25043c3b5` sau khi thêm việc báo huỷ đơn chờ tiền: R04, R07 đọc lại, không đổi nghĩa (báo huỷ chỉ rút chứng từ của chính Kiot nên không xét quyền gửi sổ).
- 2026-12-26: 0.2.0, thêm R06. Ghim lại `e94acf420`.

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R07 | positive | `apps/api/test/ke-toan-giao-cua-hang.test.ts` | cắt chuyển xét LÚC GỬI: đơn bán khi native, gửi khi rollback ⇒ giữ lại, không gửi bù khi quay lại |

## Nguồn

- `packages/retail-kernel/src/cutover.ts`
- `apps/api/src/ban-hang/lap-don.ts`
- `apps/api/src/actions/cat-chuyen.ts`
- `apps/api/src/ban-hang/cai-dat.ts`
- `apps/api/src/ke-toan/gui.ts`
- `apps/api/src/ke-toan/hang-doi.ts`
- `apps/api/src/ke-toan/su-kien.ts`
