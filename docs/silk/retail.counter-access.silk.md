---
silk: bizcity_silk_thread@1
id: retail.counter-access
title: Cấp và thu hồi quyền dùng máy bán ở quầy
intent: Chủ cửa hàng chọn được ai dùng máy bán ở quầy nào, đổi là có hiệu lực ngay, và không bao giờ lỡ tay khoá hết mọi người.
keywords: [người dùng quầy, phân quyền quầy, giới hạn quầy, counter-access]
version: 0.2.1
language: vi
repo: hoanganh8389/open-kiot
commit: fbbe5497b091c3c13aaeee7822a58df56c66ed4f
updated: 2027-01-01
origin: retrospective
spec: mixed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.counter-scope]
contributors: [gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new (việc P5-NQ); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Cấp và thu hồi quyền dùng máy bán ở quầy

## Ý định

Chủ cửa hàng chọn được ai dùng máy bán ở quầy nào, đổi là có hiệu lực ngay, và không bao giờ lỡ tay khoá hết mọi người.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Danh sách và công tắc tách nhau: tắt giới hạn thì ai có quyền bán cũng dùng được quầy, danh sách đã chọn giữ lại để bật sau | `db/migrations/0242_kiot_quay_nguoi_tam_mo.sql` · `apps/api/src/cua-hang/nguoi-quay.ts#counterLimitAction` |
| R02 | Đang giới hạn thì chỉ người có tên dùng được, không ngoại lệ cho chủ cửa hàng; cấp và thu hồi có hiệu lực ở lần gọi kế tiếp | `apps/api/src/cua-hang/nguoi-quay.ts#counterUserSetAction` |
| R03 | Đang giới hạn thì danh sách không bao giờ rỗng: không bật khi chưa chọn ai, không thu hồi người cuối cùng, kể cả khi hai người cùng thao tác | `apps/api/src/cua-hang/nguoi-quay.ts#counterUserSetAction` · `apps/api/src/cua-hang/nguoi-quay.ts#counterLimitAction` |
| R04 | Màn cài đặt không phụ thuộc quầy mình đứng được, để người vừa tự khoá mình vẫn mở lại được | `apps/web/src/view/settings/CounterUsersSection.tsx#CounterUsersSection` · `apps/web/src/view/sale/CounterFrame.tsx#CounterFrame` |
| R05 | **Đã duyệt 01/01/2027, chưa có mã.** Quản lý vùng vào cửa hàng trong vùng chỉ để xem. Muốn sửa hay bán thì phải được giao thêm vai ở cửa hàng đó | `docs/phases/P9-QUAN-TRI-CUA-HANG/20-LANE1-CUA-HANG-VA-CHUOI.md` (P9-L1-14) · `docs/phases/P9-QUAN-TRI-CUA-HANG/70-CAU-HOI-CHU-DU-AN.md` (C2) |

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586

## Lịch sử

- 2027-01-01: 0.2.1: R05 nằm nhầm ở bảng Kiểm chứng nên công cụ không đọc ra, dời về bảng luật; dẫn thêm trang 70 câu C2. Nội dung luật không đổi. <!-- [2027-01-01 07:19 PM Johnny Chu - Chu Hoàng Anh] P9-CHOT-14 — sửa theo lượt soát độc lập -->
- 2027-01-01: 0.2.0 (EVOLVE, biên nhận `P9-CHOT-14`): thêm R05 theo quyết định của chủ dự án. Chưa đổi mã. <!-- [2027-01-01 05:41 PM Johnny Chu - Chu Hoàng Anh] P9-CHOT-14 — quản lý vùng chỉ xem -->
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586; không tính là bằng chứng native (UIU-05b).

## Nguồn

- `db/migrations/0242_kiot_quay_nguoi_tam_mo.sql`
- `apps/api/src/cua-hang/nguoi-quay.ts`
- `apps/web/src/view/settings/CounterUsersSection.tsx`
- `apps/web/src/view/sale/CounterFrame.tsx`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-site-permission.php:35` (kiểm khi mở máy bán), `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-site-permission.php:363` (danh sách người dùng), `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-site-permission.php:424` (cấp, thu hồi), `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-site-permission.php:477` (công tắc)

## Khác hệ cũ

- OpenPOS phân quyền theo từng website và chỉ quản trị cả mạng sửa được. Kiot theo từng quầy, cần quyền sửa cấu hình của cửa hàng.
- OpenPOS bật được khi danh sách trống, lúc đó không ai vào được máy bán. Kiot không cho bật, và không cho thu hồi người cuối cùng.

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/nguoi-quay.test.ts` | tắt rồi bật lại: danh sách giữ nguyên, người đã thu hồi không quay lại |
| R01 | limit | `apps/api/test/nguoi-quay.test.ts` | chưa chọn ai thì không bật được; chọn người lúc đang mở thì chưa khoá ai |
| R02 | negative | `apps/api/test/nguoi-quay.test.ts` | bật: chỉ người có tên dùng được quầy đó, kể cả chủ cửa hàng; quầy khác và cửa hàng khác không đổi |
| R03 | negative | `apps/api/test/nguoi-quay.test.ts` | thu hồi có hiệu lực ngay; không thu hồi được người cuối cùng; hai người thu hồi cùng lúc vẫn còn một |
| R04 | positive | `apps/web/e2e/thiet-lap-nguoi-quay.e2e.ts` | chọn Lan rồi bật giới hạn: Minh và chủ không còn thấy quầy để bán, Lan vẫn bán; tắt thì ai cũng thấy lại |
