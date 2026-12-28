---
silk: bizcity_silk_thread@1
id: retail.staff-training
title: Bài đào tạo nhân viên tại quầy
intent: Nhân viên mở ngay trên máy bán bài học cửa hàng giao, xem video, câu hỏi thường gặp và tài liệu, không cần quyền quản trị.
keywords: [dao-tao, video, faq, tai-lieu, staff-training]
version: 0.2.0
language: vi
repo: hoanganh8389/open-kiot
commit: c0ee75ba91167aec21cb69df4c7270ded4a7cdf1
updated: 2026-12-28
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.counter-scope]
contributors: [gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new (việc L4-DAO-TAO); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Bài đào tạo nhân viên tại quầy

## Ý định

Nhân viên mở ngay trên máy bán bài học cửa hàng giao, xem video, câu hỏi thường gặp và tài liệu, không cần quyền quản trị.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Máy bán chỉ thấy bài đang bật của cửa hàng mình, xếp theo số thứ tự rồi mã; chưa có bài thì nhắc liên hệ quản lý | `apps/api/src/dao-tao/actions.ts#daoTaoListAction` · `db/migrations/0263_kiot_dao_tao.sql` |
| R02 | Video nhận từ liên kết YouTube dạng ?v= hoặc youtu.be, chỉ trả mã video hợp lệ; bài học không có video vẫn hiện mô tả, câu hỏi và tài liệu | `apps/api/src/dao-tao/actions.ts#youtubeId` |
| R03 | Tài liệu chỉ nhận liên kết http hoặc https; ghi bài cần quyền sửa cấu hình, bài sai khuôn bị từ chối trọn và bài cũ giữ nguyên | `apps/api/src/dao-tao/actions.ts#daoTaoSaveAction` |
| R04 | Người sửa được cấu hình soạn bài ngay trên màn Đào tạo, thấy cả bài đang ẩn; thiếu gì thì màn chỉ đúng chủ đề và bài học đó trước khi gửi; mã bài không đổi được sau khi lưu, muốn bỏ bài thì ẩn | `apps/api/src/dao-tao/actions.ts#daoTaoSoanAction` · `apps/web/src/model/training-edit.ts#draftIssue` · `apps/web/src/view/training/TrainingEditor.tsx#TrainingEditor` |
| R05 | Lưu kèm phiên bản đang sửa: người khác vừa sửa thì báo và cho tải lại, bài mới trùng mã thì báo; không bên nào ghi đè im lặng | `apps/api/src/dao-tao/actions.ts#daoTaoSaveAction` |

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-pos@104b3075

## Lịch sử

- 2026-12-28: 0.2.0, thêm R04, R05 (màn soạn bài). Luật mới của Kiot, Open POS không có màn soạn.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/dao-tao.test.ts` | chưa có bài thì danh sách rỗng; bài đang bật xếp theo thứ tự rồi mã, bài tắt không hiện; ghi lại cùng mã là sửa |
| R01 | negative | `apps/api/test/dao-tao.test.ts` | thu ngân đọc được nhưng không ghi được; thiếu quyền xem thì 403; cửa hàng khác không thấy |
| R02 | positive | `apps/api/test/dao-tao.test.ts` | mã video lấy được từ cả hai dạng liên kết YouTube; bài học trả đủ mô tả, câu hỏi, tài liệu |
| R03 | negative | `apps/api/test/dao-tao.test.ts` | liên kết không phải http(s), video không nhận ra, bài không có chủ đề đều bị từ chối và bài cũ giữ nguyên |
| R01 | positive | `apps/web/e2e/dao-tao.e2e.ts` | chưa có bài thì nhắc liên hệ quản lý; có bài thì chọn bên trái, xem bên phải: video nhúng, mô tả, câu hỏi bấm mới mở, tài liệu mở tab mới |
| R04 | positive | `apps/web/e2e/soan-dao-tao.e2e.ts` | chủ soạn bài mới: thiếu thì chỉ đúng chỗ; lưu xong thu ngân xem được, ẩn thì thôi; người khác vừa sửa thì không ghi đè; mất trả lời bấm gửi lại vẫn một bài |
| R04 | negative | `apps/web/test/training-edit.test.ts` | chỉ đúng chỗ thiếu đầu tiên; đủ thì gửi được, video và tài liệu không bắt buộc |
| R05 | negative | `apps/api/test/dao-tao.test.ts` | soạn bài: thấy cả bài đang ẩn với liên kết gốc; hai người cùng sửa thì người lưu sau bị báo, bài mới trùng mã cũng báo, không ghi đè; chỉ người sửa được cấu hình |

## Nguồn

- `apps/api/src/dao-tao/actions.ts`
- `db/migrations/0263_kiot_dao_tao.sql`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-backoffice-rest.php`, `hoanganh8389/open-pos@104b3075:react/src/features/backoffice/TrainingPage.tsx`

## Khác hệ cũ

- OpenPOS đọc một bảng đào tạo chung cho cả mạng website; Kiot mỗi cửa hàng một bộ bài.
- OpenPOS lưu liên kết sai rồi bỏ lúc hiện; Kiot từ chối ngay lúc ghi.
- Open POS không có màn soạn bài trong mã: bài được ghi thẳng vào bảng chung. Kiot có màn soạn (R04).
