---
silk: bizcity_silk_thread@1
id: retail.counter-scope
title: Quầy bán theo chi nhánh và người đứng quầy
intent: Thu ngân chỉ bán ở quầy thuộc chi nhánh mình được làm việc và ở quầy mình được gán; phạm vi lấy từ lớp phân quyền ở máy chủ, không tin chi nhánh hay quầy do máy khách tự khai.
keywords: [quay, counter, branch, chi-nhanh, scope]
version: 0.1.0
language: vi
repo: hoanganh8389/open-kiot
commit: 35a3cf92ead8bf52c48c4971831f6d0323c5c0ba
updated: 2026-12-26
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

## Nguồn

- `apps/api/src/ban-hang/nap.ts`
- `apps/api/src/actions/ban-hang.ts`
- `modules/quay/module.ts`
