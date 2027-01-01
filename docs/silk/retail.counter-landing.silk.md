---
silk: bizcity_silk_thread@1
id: retail.counter-landing
title: Đăng nhập vào thẳng máy bán
intent: Người đứng quầy mở máy là bán được ngay: đăng nhập xong ở máy bán, không lạc vào khung quản trị, không bị đẩy ra giữa ca.
keywords: [dang-nhap, dang-xuat, phien, khung-quan-tri, thu-ngan, may-ban]
version: 0.3.0
language: vi
repo: hoanganh8389/open-kiot
commit: 6e034478ff2d1c1d7b3348bbae95d57621d5eb2d
updated: 2027-01-01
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
| R05 | Màn mới có thêm đeo chấm "mới" ở mục của nó trên menu, nhóm chứa nó cũng đeo; máy này mở màn đó một lần thì chấm tắt; người không thấy mục đó thì không thấy chấm | `apps/web/src/model/page-news.ts#hasNews` · `apps/web/src/controller/shell/usePageNews.ts#usePageNews` · `apps/web/src/view/shell/GroupMenu.tsx#GroupMenu` |
| R06 | Mỗi màn có một chỗ trên menu hoặc trên dải tab ghim; bấm là mở thành tab bên cạnh màn bán: giỏ hàng còn nguyên, bấm lại không mở trùng | `apps/web/src/model/menu.ts#GROUPS` · `apps/web/src/view/sale/CounterFrame.tsx#CounterFrame` |
| R07 | Nhóm có nhiều phần thì mở ra chia cột cạnh nhau: Báo cáo theo Bán hàng, Khách hàng, Thuế; Quỹ - Ngân hàng theo Quỹ tiền mặt, Ngân hàng; mỗi lúc chỉ một nhóm mở | `apps/web/src/model/menu.ts#GROUPS` · `apps/web/src/view/shell/GroupMenu.tsx#GroupMenu` |
| R08 | Cửa hàng tắt mục tiền thì menu quầy mất cả nhóm Quỹ - Ngân hàng; chi nhánh đang tắt sổ quỹ thì chỉ mất mục Quản lý quỹ. Chỉ ẩn lối vào: quyền và số liệu không đổi, Thiết lập vẫn có đường tới màn quỹ để bật lại. Chưa đọc được cài đặt thì hiện đủ | `apps/web/src/model/print/shop.ts#fundShown` · `apps/web/src/model/menu.ts#menuFor` · `apps/api/src/ban-hang/cai-dat.ts#MONEY_SECTION_KEY` |
| R09 | Đầu trang hiện logo và tên của chi nhánh có quầy đang đứng; chưa khai logo hay ảnh hỏng thì là chữ cái đầu của tên | `apps/web/src/view/shell/ShopLogo.tsx#ShopLogo` · `apps/web/src/model/print/shop.ts#shopAt` |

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
| R07 | positive | `apps/web/e2e/menu-quy.e2e.ts` | Báo cáo và Quỹ - Ngân hàng mở ra chia cột cạnh nhau đúng mục; mở nhóm này thì nhóm kia đóng |
| R07 | positive | `apps/web/test/menu-nhom.test.ts` | Báo cáo chia ba cột Bán hàng, Khách hàng, Thuế; Quỹ - Ngân hàng chia hai cột |
| R08 | positive | `apps/web/e2e/menu-quy.e2e.ts` | sổ quỹ của chi nhánh tắt thì mất mục Quản lý quỹ; tắt mục tiền ở Thiết lập thì mất cả nhóm; bật lại thì có đủ |
| R09 | positive | `apps/web/e2e/menu-quy.e2e.ts` | đầu trang có logo và tên cửa hàng của chi nhánh; chưa khai logo hoặc ảnh hỏng thì là chữ cái đầu; quầy chi nhánh khác không đổi |
| R08 | negative | `apps/web/test/menu-nhom.test.ts` | sổ quỹ của chi nhánh đang tắt thì mất mục Quản lý quỹ và cột của nó; chi nhánh khác vẫn đủ; bật tắt xong đổi ngay |
| R08 | negative | `apps/web/test/menu-nhom.test.ts` | tắt mục tiền thì mất cả nhóm, các nhóm khác còn nguyên; chưa đọc được cài đặt hay chưa chọn quầy thì hiện đủ |
| R09 | negative | `apps/web/e2e/menu-quy.e2e.ts` | đầu trang có logo và tên cửa hàng của chi nhánh; chưa khai logo hoặc ảnh hỏng thì là chữ cái đầu; quầy chi nhánh khác không đổi |
| R07 | negative | `apps/web/e2e/menu-quy.e2e.ts` | Báo cáo và Quỹ - Ngân hàng mở ra chia cột cạnh nhau đúng mục; mở nhóm này thì nhóm kia đóng |
| R08 | positive | `apps/api/test/thong-tin-in.test.ts` | sổ quỹ của chi nhánh tắt thì báo fund = false để menu ẩn mục; cửa hàng khác không đổi; bật lại thì báo lại true |

## Nguồn

- `apps/web/src/model/admin-access.ts`
- `apps/web/src/view/AdminGate.tsx`
- `apps/web/src/controller/shell/admin-access.ts`
- `apps/web/src/view/shell/GroupMenu.tsx`
- `apps/web/src/view/shell/ShopLogo.tsx`
- `apps/web/src/model/menu.ts`
- `apps/web/src/model/print/shop.ts`
- `apps/api/src/ban-hang/cai-dat.ts`
- `apps/web/src/view/AuthGate.tsx`
- `apps/web/src/controller/useSession.ts`
- `apps/api/src/authz.ts`
- `apps/web/src/model/page-news.ts`
- `apps/web/src/controller/shell/usePageNews.ts`
- `apps/web/src/view/sale/CounterFrame.tsx`
- Nguồn luật: `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-login.php`, `hoanganh8389/open-pos@104b3075:include/class-tmdpos-init.php`, `hoanganh8389/open-pos@104b3075:includes/class-tgs-pos-header-menu.php:144`, `hoanganh8389/open-pos@104b3075:react/src/features/sale/header/PosHeader.tsx:169`, `hoanganh8389/open-pos@104b3075:templates/front/partials/pos-sidebar.php:67`, `hoanganh8389/open-pos@104b3075:templates/front/partials/pos-sidebar.php:146`, `hoanganh8389/open-pos@104b3075:include/class-tmdpos-init.php:199`

## Khác hệ cũ

- Open POS chuyển hướng từ wp-admin và wp-login; Kiot có một cửa đăng nhập và một khung quản trị riêng, luật áp vào khung đó.
- Open POS giữ phiên 60 ngày; Kiot theo lõi: tối đa 30 ngày, bỏ máy 14 ngày thì đăng nhập lại.
- Địa chỉ đang mở ở màn khác của máy bán (đơn hàng, ca) được giữ sau khi đăng nhập lại, không ép về màn bán.
- Open POS để chấm "mới" tới khi người viết mã gỡ cờ; Kiot tắt chấm khi máy đó đã mở màn, nên máy khác vẫn thấy.
- Open POS có chỗ khai mục đẩy ra thanh nhưng chưa có mục nào; Kiot để sẵn vài màn ở dải tab ghim.
- Open POS đặt cờ mục tiền trong mã và bật, tắt sổ quỹ cho từng website; Kiot có công tắc mục tiền ở Thiết lập cho cả cửa hàng, sổ quỹ theo chi nhánh.
