---
silk: bizcity_silk_thread@1
id: retail.counter-access
title: Cấp và thu hồi quyền dùng máy bán ở quầy
intent: Chủ cửa hàng chọn được ai dùng máy bán ở quầy nào, đổi là có hiệu lực ngay, và không bao giờ lỡ tay khoá hết mọi người.
keywords: [người dùng quầy, phân quyền quầy, giới hạn quầy, counter-access]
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

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586

## Lịch sử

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
