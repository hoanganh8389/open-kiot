---
silk: bizcity_silk_thread@1
id: retail.counter-scope
title: Quầy bán theo chi nhánh và người đứng quầy
intent: Thu ngân chỉ bán ở quầy thuộc chi nhánh mình được làm việc và ở quầy mình được gán; phạm vi lấy từ lớp phân quyền ở máy chủ, không tin chi nhánh hay quầy do máy khách tự khai.
keywords: [quay, counter, branch, chi-nhanh, scope]
version: 0.5.0
language: vi
repo: hoanganh8389/open-kiot
commit: cc9c2bae69a387a4e3b2a6ddf6489fa6ab27df10
updated: 2026-12-28
origin: native
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc SR-K3); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->
<!-- [2026-12-27 12:26 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — ghim lại e3ecaae18: tệp nguồn đổi nhưng không chạm quy tắc nào (silk reconcile) -->
<!-- [2026-12-27 12:38 PM Johnny Chu - Chu Hoàng Anh] L1-QR — đọc lại và ghim 0500c9a41: R05 không đổi, lap-don.ts chỉ thêm tên người lập đơn -->
<!-- [2026-12-27 01:33 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — ghim lại 9b4192aec: tệp nguồn đổi nhưng không chạm quy tắc nào (silk reconcile) -->

<!-- [2026-12-27 05:29 PM Johnny Chu - Chu Hoàng Anh] L1-KIEM-GIO — đọc lại và ghim 999767c53: tìm hàng và số mới của giỏ dùng chung một cửa atCounter, R01, R02, R04 giữ nguyên. -->

# Silk — Quầy bán theo chi nhánh và người đứng quầy

## Ý định

Thu ngân chỉ bán ở quầy thuộc chi nhánh mình được làm việc và ở quầy mình được gán; phạm vi lấy từ lớp phân quyền ở máy chủ, không tin chi nhánh hay quầy do máy khách tự khai.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Đơn bán khai chi nhánh của quầy cho lõi so với phạm vi chi nhánh của người gọi; ngoài phạm vi bị từ chối BRANCH_OUT_OF_SCOPE; phạm vi rỗng nghĩa là mọi chi nhánh | `apps/api/src/ban-hang/nap.ts#quayBranch` · `apps/api/src/actions/ban-hang.ts#saleConfirmAction` |
| R02 | Quầy đã gán người thì chỉ người trong danh sách được bán, người khác bị từ chối QUAY_NOT_ASSIGNED; quầy chưa gán ai thì mọi người có quyền bán | `apps/api/src/ban-hang/nap.ts#assertCounterStaff` · `apps/api/src/ban-hang/lap-don.ts#price` |
| R03 | Gán người đứng quầy cần quyền kiot:cau-hinh-sua; thu ngân không tự gán | `modules/quay/module.ts#QuayNguoi` |
| R04 | Đọc cũng qua cùng cửa với bán: tìm hàng, danh sách đơn, xem đơn theo chi nhánh của quầy và người đứng quầy; đơn của quầy đã lưu trữ vẫn so theo chi nhánh quầy đó; quầy của tôi chỉ gồm quầy đang bán mà người gọi đứng được | `apps/api/src/ban-hang/doc.ts#counterForRead` · `apps/api/src/ban-hang/doc.ts#saleBranch` · `apps/api/src/ban-hang/doc.ts#countersOf` |
| R05 | Giảm tay và quà tay: máy chủ kiểm quyền kiot:chiet-khau-sua hoặc công tắc của cửa hàng cho mọi nhân viên (mặc định tắt), hoặc tên người bán có trong danh sách cửa hàng chọn (R07); chốt đơn thì mỗi dòng phải có lý do 1–200 ký tự, lưu ở dòng đơn | `apps/api/src/ban-hang/khach-va-quyen.ts#assertManualRight` · `apps/api/src/ban-hang/khach-va-quyen.ts#assertManualReasons` · `apps/api/src/ban-hang/lap-don.ts#confirmSale` |
| R06 | Người bị giới hạn chi nhánh chỉ đếm được kho của quầy thuộc chi nhánh mình; kho dùng chung thì thuộc một chi nhánh trong đó là được; kho không quầy nào dùng chỉ người toàn cửa hàng đếm | `apps/api/src/ban-hang/kiem-ke.ts#assertCountScope` |
| R07 | Cửa hàng chọn đích danh nhân viên được giảm tay, tặng quà tay; chỉ người có quyền kiot:cau-hinh-sua chọn được, chỉ chọn tài khoản đang hoạt động của cửa hàng; máy chủ đọc lại danh sách ở mỗi lần chốt đơn nên bỏ chọn là chặn ngay | `apps/api/src/cua-hang/nguoi-giam-tay.ts#mayManual` · `apps/api/src/cua-hang/nguoi-giam-tay.ts#manualListed` |

## Lịch sử

- 2026-12-28: 0.5.0, thêm R07 và sửa R05 theo (việc L2-GIAM-TAY). Kế toán lưu cả danh sách một lần từ những người đã dùng máy bán; Kiot chọn từng người trong tài khoản của cửa hàng.
- 2026-12-27: 0.4.0, thêm R06. Ghim lại `50312fe3b`.
- 2026-12-27: đọc lại ở 0.3.1 sau khi nguồn đổi (danh sách đơn thêm cột, `lap-don.ts` thêm tên người lập; cửa quầy và chi nhánh không đổi); luật không đổi. Ghim lại `3eaf2afb7`.
<!-- [2026-12-27 12:10 PM Johnny Chu - Chu Hoàng Anh] L2-HUY -->
- 2026-12-27: 0.3.1, đọc lại R01–R05 sau khi mã bán chuyển sang `lap-don.ts`; luật không đổi, thêm nguồn cho R02 và R05. Ghim lại `9483c1c8a`.
- 2026-12-27: 0.3.0, thêm R05 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@721e9631a5c955a7b2b56de2747e8f1542f068d4; không tính là bằng chứng native (UIU-05b). Ghim lại `449e96c31`.

## Ghi công

- gh:H-Joyy — làm ra R05 trong hoanganh8389/open-ketoan@721e9631a5c955a7b2b56de2747e8f1542f068d4

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R05 | positive | `apps/api/test/ban-no.test.ts` | cửa hàng bật cho mọi nhân viên: thu ngân giảm được, vẫn phải ghi lý do |
| R05 | negative | `apps/api/test/ban-no.test.ts` | giảm tay / quà tay: thu ngân 403; quản lý phải ghi lý do, lý do lưu ở dòng |
| R05 | positive | `apps/web/e2e/khach-no.e2e.ts` | giảm tay: quản lý giảm theo % và theo tiền, bắt buộc lý do, CSDL lưu số giảm và lý do; thu ngân chỉ xem |
| R05 | negative | `apps/web/test/sale-manual.test.ts` | thiếu lý do, quá 200 ký tự, % ngoài khoảng, giảm quá tiền dòng: không đổi giỏ |
| R07 | positive | `apps/api/test/giam-tay.test.ts` | chọn một người: chỉ người đó được, vẫn phải có lý do; bỏ chọn thì đơn kế tiếp bị chặn ngay |
| R07 | negative | `apps/api/test/giam-tay.test.ts` | thu ngân không tự chọn mình; người đã khoá, người cửa hàng khác không chọn được; danh sách tách theo cửa hàng |
| R07 | positive | `apps/web/e2e/giam-tay-nguoi.e2e.ts` | chọn thu ngân ở Thiết lập thì người đó giảm tay được, người khác vẫn không; bỏ chọn giữa chừng thì chốt đơn bị chặn |
| R06 | negative | `apps/api/test/kiem-ke-pham-vi.test.ts` | người chi nhánh A đếm được kho A, không đếm được kho chi nhánh B; số tồn kho B giữ nguyên |
| R06 | limit | `apps/api/test/kiem-ke-pham-vi.test.ts` | kho dùng chung: thuộc một chi nhánh trong đó là đếm được, chi nhánh khác thì không |
| R06 | limit | `apps/api/test/kiem-ke-pham-vi.test.ts` | kho không quầy nào dùng chỉ người toàn cửa hàng đếm được; kho của quầy chưa khai chi nhánh thì ai có quyền cũng đếm được |
| R04 | negative | `apps/api/test/hang-moi.test.ts` | chi nhánh khác, thiếu quyền, cửa hàng khác: không xem được |

## Nguồn

- `apps/api/src/ban-hang/nap.ts`
- `apps/api/src/actions/ban-hang.ts`
- `apps/api/src/ban-hang/doc.ts`
- `modules/quay/module.ts`
- `apps/api/src/ban-hang/khach-va-quyen.ts`
- `apps/api/src/ban-hang/lap-don.ts`
- `apps/api/src/ban-hang/kiem-ke.ts`
- `apps/api/src/cua-hang/nguoi-giam-tay.ts`
