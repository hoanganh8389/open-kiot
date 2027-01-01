---
silk: bizcity_silk_thread@1
id: identity.erp-authority-axis
title: Kiot cài một mình hoặc nối Open Kế toán theo trục quản trị
intent: Cài một mình thì app tự quản người dùng và vai; khi một trục giao cho Open Kế toán thì quyền chỉ đến qua lệnh cấp quyền có phiên bản, ghi tay ở app bị chặn, khi không chắc thì không cấp quyền.
keywords: [lien-thong, erp, authority, sso, grant, configure-once]
version: 0.2.1
language: vi
repo: hoanganh8389/open-kiot
commit: fbbe5497b091c3c13aaeee7822a58df56c66ed4f
updated: 2027-01-01
origin: native
spec: mixed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
---

<!-- sinh bằng silk.mjs new (việc SR-K2A); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->
<!-- [2026-12-27 01:33 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — ghim lại 9b4192aec: tệp nguồn đổi nhưng không chạm quy tắc nào (silk reconcile) -->

# Silk — Kiot cài một mình hoặc nối Open Kế toán theo trục quản trị

## Ý định

Cài một mình thì app tự quản người dùng và vai; khi một trục giao cho Open Kế toán thì quyền chỉ đến qua lệnh cấp quyền có phiên bản, ghi tay ở app bị chặn, khi không chắc thì không cấp quyền.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Mỗi trục quản trị (users, roles) có chủ quản riêng app hoặc erp; mặc định app nên app cài một mình chạy đủ | `apps/api/src/lien-thong/quyen.ts#asAuthority` · `apps/api/src/actions/lien-thong.ts#authorities` |
| R02 | Trục đã giao cho erp thì action ghi người dùng và gán vai của lõi ở app trả 409 AXIS_MANAGED_BY_ERP | `apps/api/src/server.ts#guardAxis` · `apps/api/src/lien-thong/quyen.ts#AXIS_WRITE_ACTIONS` |
| R03 | Lệnh cấp quyền áp theo phiên bản của từng sub: mới hơn thì áp, cũ hơn bỏ, trùng nội dung là duplicate, cùng phiên bản khác nội dung là VERSION_CONFLICT | `apps/api/src/lien-thong/quyen.ts#decideGrant` · `apps/api/src/actions/lien-thong.ts#lienThongCapQuyenAction` |
| R04 | Quyền suy từ vai do app định nghĩa; vai lạ bị từ chối; khoá thì không quyền nào, tắt tài khoản và thu hồi phiên ngay | `apps/api/src/lien-thong/quyen.ts#permsOfGrant` · `apps/api/src/actions/lien-thong.ts#lienThongCapQuyenAction` |
| R05 | Người chưa từng được cấp hoặc bị khoá thì trần quyền phiên là rỗng (đóng khi không chắc) | `apps/api/src/actions/lien-thong.ts#erpSessionPerms` |
| R06 | **Đã duyệt 01/01/2027, chưa có mã.** Trục vai đã giao cho Kế toán thì quyền Kế toán cấp là mức trần: vai riêng ở Kiot không cho thêm quyền vượt mức đó | `docs/phases/P9-QUAN-TRI-CUA-HANG/70-CAU-HOI-CHU-DU-AN.md` (E5) |
| R07 | **Đã duyệt 01/01/2027, chưa có mã.** Đổi nơi quản một trục cần người làm xác nhận lại mật khẩu và bên kia đồng ý | `docs/phases/P9-QUAN-TRI-CUA-HANG/70-CAU-HOI-CHU-DU-AN.md` (E5) |
| R08 | **Đã duyệt 01/01/2027, chưa có mã.** Mã người từ bên ngoài luôn kèm nơi cấp; hai nơi cấp cùng một số vẫn là hai người | `docs/phases/P9-QUAN-TRI-CUA-HANG/70-CAU-HOI-CHU-DU-AN.md` (E5) |

## Việc mở

- Chưa đạt R06 thì chưa giao trục vai của cửa hàng thật cho Kế toán (điều kiện ở trang 00 của P9). R08 phải xong trước khi nối WordPress thứ hai.

## Lịch sử

- 2027-01-01: 0.2.1: R06 và R07 dẫn sai chỗ (TC-15 là ca thu hồi khi phiên đang mở); dẫn lại trang 70 mục E5. Nội dung luật không đổi. <!-- [2027-01-01 07:19 PM Johnny Chu - Chu Hoàng Anh] P9-CHOT-14 — sửa theo lượt soát độc lập -->
- 2027-01-01: 0.2.0 (EVOLVE, biên nhận `P9-CHOT-14`): thêm R06, R07, R08 theo quyết định của chủ dự án. Chưa đổi mã. <!-- [2027-01-01 05:41 PM Johnny Chu - Chu Hoàng Anh] P9-CHOT-14 — ba luật mới -->

## Nguồn

- `apps/api/src/lien-thong/quyen.ts`
- `apps/api/src/actions/lien-thong.ts`
- `apps/api/src/server.ts`
