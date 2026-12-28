---
- 2026-12-28: 0.3.0, thêm R07 tới R09 (nhóm chia cột, ẩn theo công tắc, logo) từ hoanganh8389/open-pos@104b3075; R06 còn đúng cho các mục đứng riêng.
silk: bizcity_silk_thread@1
id: retail.counter-landing
title: Đăng nhập vào thẳng máy bán
intent: Người đứng quầy mở máy là bán được ngay: đăng nhập xong ở máy bán, không lạc vào khung quản trị, không bị đẩy ra giữa ca.
keywords: [dang-nhap, dang-xuat, phien, khung-quan-tri, thu-ngan, may-ban]
version: 0.3.0
language: vi
repo: hoanganh8389/open-kiot
commit: 400d8c95670b2cfef26e65076c7febdbd9e2d793
updated: 2026-12-28
origin: native
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [retail.counter-scope]
contributors: [gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new (việc L4-VAO-MAY-BAN); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Đăng nhập vào thẳng máy bán

## Ý định

Người đứng quầy mở máy là bán được ngay: đăng nhập xong ở máy bán, không lạc vào khung quản trị, không bị đẩy ra giữa ca.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Đăng nhập ở địa chỉ trống là vào máy bán; người không có quyền quản trị nào mở khung quản trị thì cũng về máy bán, người quản lý và người xem kế toán mở được; người không vào được thì không thấy menu Quản trị ở đầu trang; máy chủ vẫn chặn từng việc theo quyền | `apps/web/src/model/admin-access.ts#canUseAdmin` · `apps/web/src/controller/shell/admin-access.ts#useAdminAllowed` · `apps/web/src/view/AdminGate.tsx#AdminGate` |
| R02 | Đăng xuất ở máy bán thì về màn đăng nhập; tải lại hay bấm lùi vẫn ở đó | `apps/web/src/view/AuthGate.tsx#AuthGate` |
| R03 | Máy dùng mỗi ngày giữ phiên tới 30 ngày; bỏ máy quá 14 ngày thì phải đăng nhập lại | `apps/web/src/controller/useSession.ts` |
| R04 | Cửa hàng nào cũng có sẵn vai Thu ngân với đủ quyền bán, không có quyền cấu hình | `apps/api/src/authz.ts` |
| R05 | Màn mới có thêm đeo chấm "mới" ở mục của nó trên menu, nhóm chứa nó cũng đeo; máy này mở màn đó một lần thì chấm tắt; người không thấy mục đó thì không thấy chấm | `apps/web/src/model/page-news.ts#hasNews` · `apps/web/src/controller/shell/usePageNews.ts#usePageNews` · `apps/web/src/view/shell/AdminMenu.tsx#AdminMenu` |
| R06 | Mục hay dùng nằm thẳng trên thanh đầu trang, bấm là mở thành tab bên cạnh màn bán: giỏ hàng còn nguyên, bấm lại không mở trùng | `apps/web/src/view/sale/CounterFrame.tsx#CounterFrame` |
| R07 | Báo cáo và Quỹ - Ngân hàng là hai nhóm chia cột ở đầu trang; bấm một mục thì mở màn đó và đóng nhóm; màn đang mở nằm trong nhóm nào thì nút nhóm đó sáng | `apps/web/src/model/header-menu.ts#headerGroups` · `apps/web/src/view/shell/HeaderGroups.tsx#HeaderGroups` |
| R08 | Sổ quỹ của chi nhánh đang tắt thì không có mục Quản lý quỹ; tắt mục tiền của cửa hàng thì mất cả nhóm Quỹ - Ngân hàng. Chỉ là ẩn menu: quyền và công tắc ở máy chủ không đổi. Chưa đọc được cài đặt thì hiện đủ | `apps/web/src/model/header-menu.ts#headerGroups` · `apps/api/src/ban-hang/cai-dat.ts#MONEY_SECTION_KEY` |
| R09 | Đầu trang có logo và tên cửa hàng của chi nhánh quầy; chưa khai logo hoặc ảnh hỏng thì chỉ còn tên | `apps/web/src/view/shell/ShopLogo.tsx#ShopLogo` |

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-pos@104b3075

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/web/e2e/vao-may-ban.e2e.ts` | thu ngân đăng nhập ở địa chỉ trống hay địa chỉ quản trị đều về máy bán; đang bán mà gõ địa chỉ quản trị cũng về |
| R01 | negative | `apps/web/test/admin-access.test.ts` | người chỉ có quyền bán thì không ở khung quản trị, kể cả khi xem được giá và mặt hàng; quản lý, người xem kế toán thì được |
| R01 | positive | `apps/web/e2e/vao-may-ban.e2e.ts` | quản lý đăng nhập cũng vào máy bán, và vẫn mở được khung quản trị |
| R01 | positive | `apps/web/e2e/khung.e2e.ts` | đầu trang: tên cửa hàng, thẻ nhân viên; menu mở / đóng, bấm ngoài, Esc trả con trỏ, không tràn mép |
| R02 | positive | `apps/web/e2e/vao-may-ban.e2e.ts` | đăng xuất ở máy bán thì về màn đăng nhập; tải lại hay bấm lùi vẫn ở đó, đăng nhập lại thì vào máy bán |
| R03 | positive | `apps/api/test/phien-ca-ban.test.ts` | mở máy mỗi ngày trong 29 ngày thì không phải đăng nhập lại; bỏ máy quá 14 ngày thì phải |
| R03 | negative | `apps/api/test/phien-ca-ban.test.ts` | mở máy mỗi ngày trong 29 ngày thì không phải đăng nhập lại; bỏ máy quá 14 ngày thì phải |
| R04 | positive | `apps/api/test/dang-nhap.test.ts` | đúng mật khẩu ⇒ vé; me trả đúng vai; quyền Kiot theo vai |
| R05 | positive | `apps/web/e2e/menu-moi.e2e.ts` | mục mới đeo chấm, nhóm có mục mới bên trong cũng đeo; mở màn đó rồi thì hết, tải lại vẫn hết |
| R05 | positive | `apps/web/test/page-news.test.ts` | mục có cờ mới đeo chấm tới khi đã mở; mục khác không; mở phần con hay có bộ lọc vẫn là màn đó |
| R05 | negative | `apps/web/test/page-news.test.ts` | nhóm đeo chấm khi có mục mới bên trong chưa mở; mục mới nằm ngoài nhóm thì không kéo theo nhóm |
| R06 | positive | `apps/web/e2e/menu-moi.e2e.ts` | bấm mục trên thanh menu thì mở thành tab trên màn bán, giỏ hàng còn nguyên; bấm lại không mở trùng |
| R07 | positive | `apps/web/e2e/menu-quy.e2e.ts` | nhóm Báo cáo và Quỹ - Ngân hàng mở ra chia cột đúng mục, bấm mục thì mở màn và đóng nhóm; Esc trả con trỏ về nút |
| R07 | positive | `apps/web/test/header-menu.test.ts` | nhóm Báo cáo chia cột Kho, Bán hàng, Khách hàng, Thuế; Kế toán phát hành hoá đơn thì không có cột Thuế |
| R08 | positive | `apps/web/e2e/menu-quy.e2e.ts` | sổ quỹ của chi nhánh tắt thì mục Quản lý quỹ biến mất; tắt mục tiền ở Thiết lập thì mất cả nhóm; bật lại thì có đủ |
| R08 | negative | `apps/web/test/header-menu.test.ts` | sổ quỹ của chi nhánh đang tắt thì ẩn Quản lý quỹ và cột của nó; chi nhánh khác vẫn đủ |
| R08 | negative | `apps/web/test/header-menu.test.ts` | tắt mục tiền thì ẩn cả nhóm Quỹ, báo cáo vẫn còn; chưa đọc được cài đặt hay chưa chọn quầy thì hiện đủ |
| R09 | positive | `apps/web/e2e/menu-quy.e2e.ts` | đầu trang có logo và tên cửa hàng; chưa khai hoặc ảnh hỏng thì chỉ có tên |

## Nguồn

- `apps/web/src/model/admin-access.ts`
- `apps/web/src/view/AdminGate.tsx`
- `apps/web/src/controller/shell/admin-access.ts`
- `apps/web/src/view/shell/AdminMenu.tsx`
- `apps/web/src/view/AuthGate.tsx`
- `apps/web/src/controller/useSession.ts`
- `apps/api/src/authz.ts`
- `apps/web/src/model/page-news.ts`
- `apps/web/src/controller/shell/usePageNews.ts`
- `apps/web/src/view/sale/CounterFrame.tsx`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-login.php`, `hoanganh8389/open-pos@104b3075:include/class-tmdpos-init.php`, `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-header-menu.php:144`, `hoanganh8389/open-pos@104b3075:react/src/features/sale/header/PosHeader.tsx:169`

## Khác hệ cũ

- Open POS chuyển hướng từ wp-admin và wp-login; Kiot có một cửa đăng nhập và một khung quản trị riêng, luật áp vào khung đó.
- Open POS giữ phiên 60 ngày; Kiot theo lõi: tối đa 30 ngày, bỏ máy 14 ngày thì đăng nhập lại.
- Địa chỉ đang mở ở màn khác của máy bán (đơn hàng, ca) được giữ sau khi đăng nhập lại, không ép về màn bán.
- Open POS để chấm "mới" tới khi người viết mã gỡ cờ; Kiot tắt chấm khi máy đó đã mở màn, nên máy khác vẫn thấy.
- Open POS có chỗ khai mục đẩy ra thanh nhưng chưa có mục nào; Kiot để sẵn các mục của máy bán trên thanh.
- Open POS xếp mọi nhóm menu vào khung có cột; Kiot chỉ hai nhóm Báo cáo và Quỹ - Ngân hàng chia cột. Tra cứu và Gửi thuế đứng riêng trên thanh.
