---
silk: bizcity_silk_thread@1
id: retail.counter-scope
title: Quầy bán theo chi nhánh và người đứng quầy
intent: Thu ngân chỉ bán ở quầy thuộc chi nhánh mình được làm việc và ở quầy mình được gán; phạm vi lấy từ lớp phân quyền ở máy chủ, không tin chi nhánh hay quầy do máy khách tự khai.
keywords: [quay, counter, branch, chi-nhanh, scope]
version: 0.2.0
language: vi
repo: hoanganh8389/open-kiot
commit: add2725964998732a4268b4a8d15d586e19bf73c
updated: 2026-12-27
origin: native
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
---

<!-- sinh bằng silk.mjs new (việc SR-K3); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Quầy bán theo chi nhánh và người đứng quầy

## Ý định

Thu ngân chỉ bán ở quầy thuộc chi nhánh mình được làm việc và ở quầy mình được gán; phạm vi lấy từ lớp phân quyền ở máy chủ, không tin chi nhánh hay quầy do máy khách tự khai.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Đơn bán khai chi nhánh của quầy cho lõi so với phạm vi chi nhánh của người gọi; ngoài phạm vi bị từ chối BRANCH_OUT_OF_SCOPE; phạm vi rỗng nghĩa là mọi chi nhánh | `apps/api/src/ban-hang/nap.ts#quayBranch` · `apps/api/src/actions/ban-hang.ts#saleConfirmAction` |
| R02 | Quầy đã gán người thì chỉ người trong danh sách được bán, người khác bị từ chối QUAY_NOT_ASSIGNED; quầy chưa gán ai thì mọi người có quyền bán | `apps/api/src/ban-hang/nap.ts#assertCounterStaff` |
| R03 | Gán người đứng quầy cần quyền kiot:cau-hinh-sua; thu ngân không tự gán | `modules/quay/module.ts#QuayNguoi` |
| R04 | Đọc cũng qua cùng cửa với bán: tìm hàng, danh sách đơn, xem đơn theo chi nhánh của quầy và người đứng quầy; đơn của quầy đã lưu trữ vẫn so theo chi nhánh quầy đó; quầy của tôi chỉ gồm quầy đang bán mà người gọi đứng được | `apps/api/src/ban-hang/doc.ts#counterForRead` · `apps/api/src/ban-hang/doc.ts#saleBranch` · `apps/api/src/ban-hang/doc.ts#countersOf` |

## Nguồn

- `apps/api/src/ban-hang/nap.ts`
- `apps/api/src/actions/ban-hang.ts`
- `apps/api/src/ban-hang/doc.ts`
- `modules/quay/module.ts`
