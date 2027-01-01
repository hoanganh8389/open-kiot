# P9 · Lane L2A · Danh mục hàng, giá, thuế, khuyến mại, khách hàng, nhà cung cấp

<!-- [2027-01-01 11:14 AM Johnny Chu - Chu Hoàng Anh] P9-0 — tài liệu lane L2A: luật nguồn, bản đồ nguồn → đích, phương án phát danh mục cho nhiều cửa hàng, thứ tự PR -->

Trạng thái: **mới là kế hoạch**. Chưa có dòng mã nào của P9 được viết hay chạy. Kiểm kê chi tiết: [kiem-ke/nang-luc-L2A.jsonl](kiem-ke/nang-luc-L2A.jsonl) (57 năng lực).

## 1. Tóm tắt cho chủ dự án

- Kiot đã bán được hàng với nhiều đơn vị tính, giá công ty và giá theo kho, thuế, khuyến mại, điểm. Phần thiếu là **chỗ quản lý**: muốn khai một mặt hàng bán được phải qua khoảng 5 màn, màn giá tìm bằng mã kỹ thuật mà người dùng không biết.
- Việc quan trọng nhất: một màn **Hàng hoá** thấy đủ mã, tên, nhóm, đơn vị, giá, thuế, mã vạch; một form lưu một lần; một màn **Bảng giá**; một màn **Nhập từ Excel** thay cho khoảng 15 màn nhập của phần mềm cũ.
- Khi cửa hàng nối Kế toán và Kế toán giữ danh mục, hôm nay Kiot **chưa khoá** giá và thuế, cũng **chưa kéo** hàng và giá về. Phải khoá trước, rồi mới làm các màn sửa.
- Với chuỗi nhiều cửa hàng, chép toàn bộ hàng và giá về từng cửa hàng là quá nhiều dữ liệu. Đề xuất: mỗi cửa hàng chỉ giữ mặt hàng mình bán, còn giá chung nằm một chỗ ở cấp chuỗi. Việc này cần một quyết định kiến trúc mới (mục 6).
- Mức thuế 8 % trong phần mềm cũ được ghi là dùng tới 31/12/2026. Ngày viết tài liệu là 01/01/2027. Chủ dự án chốt ngày 01/01/2027: hàng 8 % chuyển sang 10 % từ ngày này ([70, A1](70-CAU-HOI-CHU-DU-AN.md)).

| Cách xử lý | Số năng lực |
|---|---:|
| Viết mới theo luật nguồn (PORT) | 24 |
| Kiot đã có, nêu phần còn thiếu (REUSE_EXISTING) | 13 |
| Cần lõi mở thêm (ADAPT_CORE) | 4 |
| Đề nghị không mang sang (PROPOSE_NOT_APPLICABLE) | 13 |
| Thiếu mã nguồn để so (SOURCE_BLOCKED) | 3 |

## 2. Nguồn đã đọc và cách ghi

Để bảng ngắn, dùng ký hiệu sau. Mọi số sau dấu `:` là số dòng.

| Ký hiệu | Nghĩa đầy đủ |
|---|---|
| `T:` | `open-pos-backend@1a5050ff:functions/class-tgs-` |
| `TA:` | `open-pos-backend@1a5050ff:functions/ajax/class-tgs-ajax-` |
| `TT:` | `open-pos-backend@1a5050ff:tests/test-` |
| `TD:` | `open-pos-backend@1a5050ff:docs/` |
| `TM:` | `open-pos-backend@1a5050ff:database/migrations/` |
| `K:` | `open-kiot@ee2f480e:` |
| `C:` | `open-backend@61c9c79c:packages/` (lõi v0.9.18, bản Kiot đang khoá) |
| `KT:` | `open-ketoan@ba72e998:` |
| `BR:` | `open-ketoan-bridge@0e2badb0:includes/` |

## 3. Hiện trạng

### 3.1 Kiot và lõi đã có gì

| Việc | Có chưa | Ở đâu | Còn thiếu |
|---|---|---|---|
| Mặt hàng, ngừng bán | Có | `K:apps/api/src/catalog.ts:10`, `C:catalog/migrations/item/0911_cc_item.sql:8` | Màn của lõi chỉ tìm theo tên; không thấy giá, thuế, mã vạch |
| Nhóm nhiều cấp | Có, tới 32 cấp, chặn vòng | `C:catalog/src/category.ts:26`, `:73` | Đoạn mã SKU của nhóm; khoá chuyển nhóm khi đã có hàng |
| Đơn vị quy đổi | Có, mỗi lần đổi tỷ lệ là một phiên bản | `C:catalog/src/uom.ts:42` | Nhập ngay trên form hàng; tên đơn vị có khoảng trắng |
| Mã vạch | Có, nhiều mã một hàng | `C:catalog/migrations/item/0911_cc_item.sql:36`, `K:apps/api/src/ban-hang/doc.ts:36` | Nút thêm / thôi dùng trên màn; sinh mã nội bộ |
| Biến thể | Một cấp (mã gốc → mã con) | `C:catalog/migrations/item/0911_cc_item.sql:8` | Loại mã của phần mềm cũ (quà, cận hạn, nội bộ…) |
| Giá theo đơn vị tính | Có | `K:modules/ban-hang/module.ts:96` | Màn theo tên hàng; lưới nhập nhiều ô |
| Giá theo cửa hàng | Một phần: giá công ty và giá theo kho | `K:packages/retail-kernel/src/price-list.ts:51` | Bảng giá có tên, gán cho cửa hàng, đổi cả bảng một lần |
| Giá theo kênh | Không. Chỉ khuyến mại có điều kiện kênh | `K:apps/api/src/khuyen-mai/luat.ts` | Nguồn cũng không có (Q-L2A-5) |
| Lịch sử giá, thuế | Có dữ liệu, không có màn | `K:db/migrations/0286_kiot_lich_su_gia.sql` | Màn xem; tên người đổi |
| Thuế KCT, 0, 5, 8, 10 | Có | `K:modules/ban-hang/module.ts:71` | Thời hạn của mức thuế |
| Dưới 24 tháng | Có | `K:apps/api/src/hoa-don/duoi-24.ts:62` | Khai từ form hàng, từ tệp, từ cấp chuỗi |
| Khách hàng, điểm | Có | `K:apps/api/src/actions/khach-sua.ts`, `K:apps/api/src/diem/actions.ts` | Trang quản lý có phân trang; ngừng khách nhập sai |
| Nhà cung cấp | Chỉ có mã, tên, mã số thuế, điện thoại, địa chỉ | `C:catalog/migrations/partner/0951_cc_partners.sql:7` | Loại, người liên hệ, ngân hàng, tệp, danh sách hàng |
| Khuyến mại | Có 10 loại | `K:apps/api/src/khuyen-mai/luat.ts`, `K:apps/api/src/actions/khuyen-mai.ts` | Phát từ chuỗi xuống cửa hàng |
| Nhập từ tệp | Lõi có khung nhập, **chỉ thêm mới** | `open-backend@61c9c79c:docs/ui/NHAP-TU-TEP.md:20`, `:45` | Cập nhật theo mã; nhập danh mục |
| Khoá khi Kế toán giữ | Hàng, nhóm, đối tác: có. Giá, thuế: chưa | `C:platform/src/core/master-data.ts:195`, `K:apps/api/src/ban-hang/kiem-gia.ts:21` | Cổng cho trục `price`, `tax` |
| Kéo từ Kế toán | Mới có chi nhánh, ngân hàng, lý do | `K:apps/api/src/ke-toan/keo-ve.ts:31` | Hàng, đơn vị, giá, thuế |

### 3.2 Chỗ tài liệu cũ và mã khác nhau

| Chỗ | Tài liệu nói | Mã làm | Cách hiểu trong lane này |
|---|---|---|---|
| Thuế để trống | Trống là 0 % ở mọi nơi (`TD:quan-ly-thue-suat.md:43`) | Form tạo hàng lấy thuế mặc định của cửa hàng (`TT:catalog-rules-wp.php:54`) | Hai luật thật sự khác nhau; Kiot coi trống là chưa khai (Q-L2A-4) |
| Trục danh mục do Kế toán giữ | ADR-0005 §3 đã quyết nạp bằng `syncReceiver` | Kiot chưa có mã nào gọi | Là việc phải làm, không phải đã có |
| Sửa giá nhanh ở danh sách hàng | Tên nút cho thấy là sửa giá bán | Chỉ sửa cột ở bảng sản phẩm; quầy đọc bảng giá (`TA:product.php:2464`, `T:price-list.php:299`) | Không mang sang |
| Ví khách | API tên "lịch sử ví" | Khi chưa có dữ liệu thì trả số liệu mẫu (`open-pos-backend@1a5050ff:functions/api/class-tgs-api-customer-insights.php:185`) | Không dùng làm số dư khi chuyển dữ liệu |

## 4. Bảng luật nghiệp vụ

Cột "Kiot": **Có** · **Một phần** · **Chưa**.

### 4.1 Mặt hàng và nhóm

| # | Luật | Nguồn | Kiot | Cách xử lý |
|---|---|---|---|---|
| L01 | Tên, mã hàng, đơn vị tính bắt buộc. Thiếu đơn vị thì từ chối, không tự điền | `TA:product.php:519`, `TT:catalog-rules-wp.php:58` | Có | Giữ |
| L02 | Mã đã dùng, kể cả đã xoá, không cấp lại | `TA:product.php:535`, `T:catalog-rules.php:91` | Có | Dùng luật lõi |
| L03 | Tên đơn vị viết đúng theo danh sách 40 đơn vị ("hộp" → "Hộp") | `TT:catalog-rules-wp.php:55`, `T:catalog-rules.php:38` | Chưa | Gợi ý và sửa hoa thường khi nhập |
| L04 | Mã 9 ký tự = cấp 1 (2) + cấp 2 (3) + cấp 3 (1) + số thứ tự (3). Nhóm quà: Q + 3 + 1 + 4 số | `T:catalog-sku.php:225`, `TT:catalog-sku-wp.php:68`, `:108` | Chưa | Hàm thuần; bắt buộc hay không: Q-L2A-6 |
| L05 | Mã đã xoá vẫn giữ số thứ tự | `TT:catalog-sku-wp.php:82` | Chưa | Giữ |
| L06 | Chưa chọn nhóm cấp 3 thì báo lỗi, không sinh mã ngẫu nhiên | `TT:catalog-sku-wp.php:131`, `:133` | Chưa | Giữ |
| L07 | Mã mới sai tiền tố nhóm: chặn. Mã cũ sai: chỉ cảnh báo. Mã con, mã không đủ 9 số, nhóm chưa khai đủ: bỏ qua | `T:catalog-standard.php:517`, `TT:catalog-sku-prefix-wp.php:110`, `:120`, `:145` | Chưa | Giữ |
| L08 | Nhóm gốc chung là cấp 0; cấp 4 trở xuống không có mã | `TT:catalog-group-code-wp.php:79`, `:113` | Chưa | Giữ |
| L09 | Mã cấp 1 là hai chữ số không bắt đầu bằng 0; cấp 2 ba ký tự; cấp 3 một ký tự; tự viết hoa | `TT:catalog-group-code-wp.php:84`, `:101`, `:104` | Chưa | Giữ |
| L10 | Trùng mã với nhóm cùng cha: chặn. Khác cha: được | `T:catalog-group-code.php:166`, `TT:catalog-group-code-wp.php:99`, `:111` | Chưa | Giữ |
| L11 | Nhóm hoặc nhóm con đã có hàng: không đổi mã, không đổi cha; vẫn đổi được tên | `T:catalog-group-code.php:117`, `:139`, `TT:catalog-group-code-wp.php:126`, `:128` | Chưa | Giữ |
| L12 | Không chuyển nhóm vào nhánh con của nó | `TA:global-category.php:401` | Có | Lõi |
| L13 | Xoá nhóm không kiểm hàng và nhóm con | `TA:global-category.php:560` | Chặt hơn | Giữ luật lõi: còn hàng thì không lưu trữ |
| L14 | Trùng mã vạch chỉ cảnh báo | `T:catalog-standard.php:266` | Chặt hơn | Giữ luật lõi: chặn và chỉ ra hàng đang giữ mã |
| L15 | Mã vạch nội bộ 13 số có số kiểm tra EAN-13 | `open-pos-backend@1a5050ff:functions/tgs-barcode-helpers.php:27` | Chưa | Giữ cách tính; đổi sang đầu số nội bộ 2 |
| L16 | Mã đã có chứng từ thì khoá loại mã, cờ gửi thuế | `T:item-variant.php:74` | Chưa | Giữ; hướng dẫn tạo mã mới |
| L17 | Loại mã khai riêng, không suy từ đuôi mã hay tên. Mã nội bộ không gửi thuế | `T:item-variant.php:44`, `:138` | Một phần | Thêm ô loại mã |
| L18 | Tên dài tối đa 50 ký tự; tên trùng thì báo | `TT:catalog-standard-wp.php:50`, `:111` | Chưa | Vào màn kiểm chuẩn, không chặn lưu |
| L19 | Tồn không sửa ở danh mục | `TA:product.php:2592` | Có | Giữ |

### 4.2 Giá

| # | Luật | Nguồn | Kiot | Cách xử lý |
|---|---|---|---|---|
| L20 | Giá gồm VAT, cho trọn một đơn vị tính | `T:catalog-price.php:95`, `K:modules/ban-hang/module.ts:96` | Có | **Đổi:** giá gốc là giá trước thuế, giá gồm thuế là số tính ra ([ADR-0013](../../adr/ADR-0013-gia-goc-truoc-thue.md)) |
| L21 | Một cửa hàng áp đúng một bảng giá; một bảng dùng được cho nhiều cửa hàng | `TM:2026_08_13_000200_create_htsoft_price_list_tables.php:11`, `T:price-list.php:102` | Chưa | Bảng giá + dòng gán |
| L22 | Bảng đầu tiên tự thành bảng đang áp; bảng sau thì không | `TT:shop-price-lists-wp.php:96`, `:110` | Chưa | Giữ |
| L23 | Tên bảng bắt buộc, bỏ khoảng trắng thừa, không trùng (không phân biệt hoa thường) | `T:shop-price-lists.php:354`, `TT:shop-price-lists-wp.php:105` | Chưa | Giữ |
| L24 | Không có thao tác xoá bảng giá | `TT:shop-price-lists-wp.php:201` | Chưa | Giữ; thêm "ngừng dùng" khi không còn nơi nào áp |
| L25 | Đổi bảng đang áp thì quầy đổi giá ngay | `T:shop-price-lists.php:158`, `TT:shop-price-lists-wp.php:191` | Chưa | Giữ; thêm mốc giờ cho đơn mất mạng |
| L26 | Nhận "27.000" và "27.000,5"; từ chối chữ, số âm, quá trần; từ chối thì không ghi gì | `TA:blog-price.php:169`, `TT:shop-price-lists-wp.php:163`, `:165` | Một phần | Dùng một hàm đọc số cho màn và tệp |
| L27 | Đơn vị phải thuộc mặt hàng | `T:catalog-price.php:95` | Có | `K:apps/api/src/ban-hang/kiem-gia.ts:21` |
| L28 | Không nhập giá: vẫn tạo hàng, không ghi dòng giá, báo "chưa nhập giá bán" | `TT:catalog-price-wp.php:58` | Một phần | Giữ |
| L29 | Đơn vị chưa có giá thì không bán đơn vị đó | `T:price-list.php:272` | **Khác** | Kiot tự tính từ đơn vị khác (`K:packages/retail-kernel/src/price-list.ts:51`): Q-L2A-12 |
| L30 | Hàng chính chỉ lấy giá công ty | `TM:2026_09_15_000100_add_is_main_to_global_product_name.php`, `K:packages/retail-kernel/src/price-list.ts:51` | Có | Giữ với cả giá chuỗi |
| L31 | Kế toán gửi giá 0 hoặc giá nhảy bất thường: giữ giá cũ, chờ người duyệt | `BR:class-tgs-acc-catalog-sync.php:1005` | Chưa | Giữ |

### 4.3 Thuế và dưới 24 tháng

| # | Luật | Nguồn | Kiot | Cách xử lý |
|---|---|---|---|---|
| L32 | Chỉ nhận KCT, 0, 5, 8, 10. Chữ lạ bị bộ đọc đổi thành 0 % | `T:tax-code.php:76` | Chặt hơn | Kiot báo lỗi, không tự đổi |
| L33 | Không chịu thuế thì phần trăm là 0 nhưng mã vẫn là KCT, khác 0 % | `TT:catalog-rules-wp.php:60` | Có | Giữ |
| L34 | Khai rõ 0 % thì giữ 0 %, không bị thay bằng mặc định | `TT:catalog-rules-wp.php:62` | Có | Giữ |
| L35 | Thuế mặc định theo cửa hàng; giá trị lạ thì về 8 % | `T:catalog-rules.php:24`, `TT:catalog-rules-wp.php:48` | Chưa | Cấu hình mức mặc định; chỉ điền sẵn vào ô, người dùng thấy |
| L36 | Mức 8 % dùng tới 31/12/2026, nhắc từ 01/12/2026, không chặn sau ngày đó | `T:catalog-standard.php:36`, `:214` | Chưa | Ngày hết hạn là dữ liệu, không ghi cứng trong mã |
| L37 | Giá trước thuế làm tròn đồng | `T:catalog-rules.php:161`, `TT:blog-price-wp.php:64` | Có | Máy tính tiền của Kiot giữ thẩm quyền |
| L38 | Danh sách dưới 24 tháng: mã đã có thì bỏ qua, đã xoá thì khôi phục | `TA:global-milk-under24m.php:350` | Một phần | Kiot từ chối cả lô khi có mã lạ (`K:apps/api/src/hoa-don/duoi-24.ts:62`): giữ |

### 4.4 Khách hàng, nhà cung cấp

<!-- [2027-01-01 12:31 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — số điện thoại là ô tìm, không phải định danh; không tự gộp khách -->

Định danh của khách theo [21, mục 9](21-DINH-DANH-VA-THAM-QUYEN.md#9-khách-hàng-và-đối-tác): `id` cố định, số điện thoại đổi được.

| # | Luật | Nguồn | Kiot | Cách xử lý |
|---|---|---|---|---|
| L39 | Khách: tên và số điện thoại bắt buộc, số không trùng | `TA:contact.php:204`, `TA:customer.php:26` | Có | Giữ làm mặc định: trùng số thì mở khách cũ. Thêm lối "là người khác" khi người dùng xác nhận; không chặn cứng ở CSDL |
| L40 | Số nhận 0 hoặc +84 rồi 9 đến 10 số | `TA:customer.php:26` | Chặt hơn | Kiot nhận đúng 10 số (`K:apps/api/src/actions/khach.ts`); khi nhập tệp đổi +84 thành 0, số còn lại sai thì vào danh sách cần sửa |
| L41 | Nhập Excel: số đã có thì chỉ ghi đè ô có dữ liệu | `TA:excel-import.php:1657` | Chưa | Giữ; là luật chung cho mọi tệp. Một số ứng với hai khách thì dòng đó chờ người chọn |
| L42 | Khôi phục khách không kiểm lại số trùng | `TA:contact.php:481` | Chưa | Sửa: phải kiểm và hỏi; không tự gộp |
| L43 | Mã nhà cung cấp không trùng, không phân biệt hoa thường, tính cả mã đã xoá | `TA:global-supplier.php:211` | Một phần | Lõi phân biệt hoa thường: viết hoa mã trước khi ghi |
| L44 | Trùng số điện thoại nhà cung cấp: nguồn cấp mạng cảnh báo, nguồn cấp cửa hàng chặn | `TA:global-supplier.php:166`, `TA:supplier.php:71` | Chưa | Một danh sách, chỉ cảnh báo |
| L45 | Tệp đính kèm tối đa 10 MB | `TA:global-supplier.php:503` | Chưa | Dùng kho tệp của lõi |
| L46 | Nhập nhà cung cấp: ô trống xoá giá trị cũ | `TA:global-supplier.php:2311` | Chưa | **Không giữ**: ô trống để nguyên |
| L47 | Cặp nhà cung cấp và mã hàng: trùng trong tệp thì từ chối; đã có thì cập nhật | `TA:global-supplier.php:1998` | Chưa | Giữ; mã lạ thì từ chối |
| L48 | Lịch sử khách toàn mạng chỉ để tra cứu, không tính doanh thu; lỗi ghi không làm hỏng đơn | `T:global-customer-history.php:30` | Chưa | Q-L2A-8 |

### 4.5 Thẩm quyền

| # | Luật | Nguồn | Kiot | Cách xử lý |
|---|---|---|---|---|
| L49 | Chưa đặt thì cửa hàng tự quản | `TT:catalog-source-gate-wp.php:50` | Có | Giữ |
| L50 | Kế toán giữ thì chặn hàng, giá, thuế ở máy chủ, kể cả lúc mất nối | `T:catalog-source.php:198`, `TT:catalog-source-gate-wp.php:69` | Một phần | Mục 7 |
| L51 | Trường chỉ cửa hàng có thì vẫn sửa được | `TT:catalog-source-gate-wp.php:62` | Có | ADR-0005 §4 |
| L52 | Quầy không đọc trạng thái nguồn để bán | `TT:catalog-source-gate-wp.php:84` | Có | Giữ |

## 5. Bản đồ nguồn → đích

Mã năng lực ghi gọn: 001 = `QTCH-L2A-001`.

| Nhóm | Nguồn | Đích ở Kiot | Năng lực |
|---|---|---|---|
| Mặt hàng | Màn sản phẩm, thêm, sửa; AJAX `tgs_shop_product_*` | Màn **Hàng hoá** (danh sách, form một lần lưu, kiểm chuẩn, xuất) | 001–014 |
| Nhóm hàng | Màn danh mục; AJAX `tgs_global_category_*` | Màn **Nhóm hàng** dạng cây | 015–018 |
| Đơn vị tính | Màn đơn vị và giá theo đơn vị (plugin ngoài repo) | Phần "Đơn vị tính" trên form hàng hoá | 019 |
| Giá | Màn bảng giá; AJAX `tgs_blog_price_*` | Màn **Bảng giá** và tab lịch sử | 020–025 |
| Thuế | Màn thuế suất, sữa dưới 24 tháng | Cột và form hàng hoá; **Mức thuế** trong cài đặt | 026–028 |
| Nhập xuất | Khoảng 15 màn nhập, sửa hàng loạt | Màn **Nhập danh mục từ tệp** | 029–036 |
| Thẩm quyền, chuỗi | Cổng nguồn danh mục, bảng hàng chung mạng | Cổng ghi; kéo từ Kế toán; bản gốc cấp chuỗi | 037–039 |
| Khách hàng | Màn liên hệ; AJAX `tgs_shop_contact_*`; REST khách | Màn **Khách hàng** | 040–045 |
| Nhà cung cấp | Hai danh sách nhà cung cấp; AJAX `tgs_global_supplier_*`, `tgs_supplier_product_*` | Một màn **Nhà cung cấp** | 046–050 |
| Khuyến mại | Mục menu trỏ plugin ngoài repo | Màn khuyến mại, hàng chiến lược đang có | 051–055 |
| Dọn nền | Bảng đồng bộ phần mềm cũ, vá chỉ mục | Không mang sang | 056–057 |

### Đề nghị không mang sang

| Thứ | Lý do |
|---|---|
| Mã con theo ngày hết hạn | Kiot dùng lô (ADR-0012). Chuyển dữ liệu: mã con thành lô của mã cha |
| Công tắc theo dõi hạn từng mặt hàng | ADR-0012 §5 đã quyết không có công tắc (xem Q-L2A-9) |
| Sửa tồn ở danh sách, đồng bộ tồn | Nguồn cũng đã khoá; tồn chỉ đổi qua chứng từ |
| Xoá sạch danh mục, xoá mã định danh, dựng lại bảng | Công cụ dọn dữ liệu thử |
| Sửa đường dẫn nhóm, nhóm "không xác định" | Chỉ cần vì nguồn lưu nhóm bằng chữ |
| Sửa nhanh giá ở danh sách sản phẩm | Không tới quầy bán; gây hai nguồn giá |
| Gộp tệp giá, tách giá theo tên đơn vị | Sửa tệp của phần mềm cũ, dùng một lần |
| Cập nhật ảnh hàng loạt | Kiot chưa dùng ảnh hàng (Q-L2A-10) |
| Tài khoản đăng nhập của khách | Khách không đăng nhập Kiot |
| Gộp "Khách lẻ" trùng | Kiot dùng một mã khách lẻ cố định |
| Bảng hợp đồng nhà cung cấp cũ | Nguồn đã xoá |
| Bảng nhật ký, liên kết của lần đồng bộ cũ | Không có người dùng cuối |
| Vá chỉ mục, kiểu chữ của cơ sở dữ liệu cũ | Riêng của nền cũ |

Thiếu mã để so: giá mua theo chính sách nhà cung cấp, KPI hàng chiến lược, Zalo OA. Cần mã plugin hoặc mô tả cách dùng.

## 6. Phát danh mục và giá cho nhiều cửa hàng

### 6.1 Giả định để tính

Đây là **số giả định tròn để so phương án**, không phải số đo. 10.000 cửa hàng; chuỗi có 20.000 mặt hàng; một cửa hàng bán 3.000 mặt hàng. Mỗi mặt hàng trung bình: 1 dòng hàng, 2 mã, 0,5 đơn vị quy đổi, 1 dòng thuế, 1,5 dòng giá, 2,5 dòng lịch sử = **8,5 dòng**.

### 6.2 So sánh

| | A. Chép hết về từng cửa hàng | A'. Chỉ chép hàng cửa hàng bán | C. Mỗi cửa hàng tự kéo từ Kế toán | **D. Hàng theo cửa hàng, giá ở cấp chuỗi** |
|---|---|---|---|---|
| Dòng mỗi cửa hàng | 170.000 | 25.500 | Như A hoặc A' | 19.500 + khoảng 180 dòng giá riêng |
| Tổng 10.000 cửa hàng | 1,7 tỷ | 255 triệu | Như A hoặc A', thêm một bản ở Kế toán | Khoảng 198 triệu (gồm 1,5 triệu dòng giá chuỗi) |
| Đổi **một** giá chung | 20.000 dòng ghi | 20.000 nếu cửa hàng nào cũng bán | Kế toán đổi ở từng tenant rồi từng cửa hàng kéo | **2 dòng ghi** |
| Đổi 5.000 ô giá | 100 triệu dòng ghi | Khoảng 15 triệu | Như A hoặc A' | 10.000 dòng ghi |
| Thêm một mặt hàng cho 3.000 cửa hàng | 85.000 (chép cho mọi cửa hàng) | 25.500 | 25.500 | Khoảng 19.500 |
| Lúc không có gì đổi | Không | Không | 3 nguồn mỗi 10 phút: 50 lượt gọi mỗi giây | Không |
| Cửa hàng khác bảng giá | Chép theo bảng | Chép theo bảng | Theo Kế toán | Chỉ đổi dòng gán |
| Hợp ADR hiện có | Có | Có | Có | **Cần ADR mới** |

Cách ra số: A = 20.000 × 8,5 × 10.000. A' = 3.000 × 8,5 × 10.000. D = 3.000 × 6,5 × 10.000, trong đó 6,5 là 1 hàng, 2 mã, 0,5 đơn vị, 1 thuế, 1 lịch sử thuế, 1 liên kết về bản gốc. Giá chuỗi: 50 bảng × 20.000 × 1,5 = 1,5 triệu. Giá riêng: 3.000 × 1,5 × 2 % = 90 dòng, thêm 90 dòng lịch sử.

Nếu cửa hàng nào cũng bán đủ 20.000 mặt hàng thì D cũng lên khoảng 1,3 tỷ dòng. D thắng nhờ hai việc: chỉ phát hàng đang bán, và không ghi lại giá ở từng cửa hàng.

### 6.3 Đề xuất: phương án D

1. **Bản gốc ở cấp chuỗi**: mặt hàng, đơn vị, mã vạch, thuế, các bảng giá, danh sách dưới 24 tháng, chương trình khuyến mại.
2. **Cửa hàng nhận bản sao chỉ đọc** của các mặt hàng mình bán. Đơn, tồn, chứng từ của cửa hàng tiếp tục trỏ vào mặt hàng trong tenant của mình. Lý do chép: bảng hàng được dùng ở 28 tệp mã của Kiot; đổi cách đọc ở cả 28 chỗ rủi ro hơn.
3. **Giá đọc hai lớp**: giá riêng của cửa hàng (nếu được phép), rồi bảng giá chuỗi đã gán, rồi giá công ty. Lý do không chép: giá chỉ được đọc ở 3 tệp (`K:apps/api/src/ban-hang/nap.ts:45`, `K:apps/api/src/ban-mat-mang/goi.ts:29`, `K:apps/api/src/ban-mat-mang/lich-su.ts:12`).
4. **Máy quầy vẫn giữ gói giá trên máy** như hôm nay, mất mạng vẫn bán.
5. Cửa hàng lẻ không thuộc chuỗi thì không đổi gì.

### 6.4 Vì sao cần ADR mới

| Chỗ vướng | Hiện nay | ADR mới phải chốt |
|---|---|---|
| Chủ danh mục | ADR-0005 §1 chỉ có `local` hoặc `ketoan` | Thêm chủ thứ ba là bản gốc của chuỗi |
| Đọc chéo tenant | ADR-0004: một cửa hàng một tenant; RLS chặn đọc chéo | Lối đọc chỉ xem, chỉ trong cùng chuỗi, do lane cửa hàng và lõi cung cấp |
| Khoá mặt hàng (theo [21, mục 8](21-DINH-DANH-VA-THAM-QUYEN.md#8-mặt-hàng)) | `id` là khoá chính toàn cục (`C:catalog/migrations/item/0911_cc_item.sql:8`): một mã kỹ thuật chỉ nằm ở một tenant | Tenant dùng mã kỹ thuật mới kèm một dòng `entity_links` tới mã của chủ, hoặc lõi đổi khoá thành (tenant, id) (LOI-9). Cả hai cách: đã nối rồi thì nhập lại không sinh mã mới |
| Chuỗi có nối Kế toán | Một tenant Kiot nối đúng một tenant Kế toán | Kế toán của trụ sở cấp cho bản gốc; cửa hàng không kéo giá riêng (Q-L2A-2) |

Trước khi có ADR mới: các PR 01–17 vẫn làm được và không phải sửa lại, vì đều nằm trong một tenant.

## 7. Thẩm quyền theo trục

<!-- [2027-01-01 12:31 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — mặt hàng và khách khớp trang 21 -->

Luật chung và cách chuyển chủ nằm ở [21, mục 4 và 5](21-DINH-DANH-VA-THAM-QUYEN.md#4-ai-được-sửa). Bảng dưới chỉ nói danh mục.

| Trục | Chạy một mình | Nối Kế toán, chưa chuyển chủ | Kế toán giữ | Thuộc chuỗi (sau ADR mới) |
|---|---|---|---|---|
| Mặt hàng, nhóm, đơn vị, mã vạch | Kiot | Kiot | Kế toán; Kiot chỉ xem, cần thêm thì gửi yêu cầu. `item_id` cũ của Kiot giữ nguyên, nối bằng `entity_links` | Bản gốc chuỗi |
| Giá, bảng giá | Kiot | Kiot | Kế toán; Kiot chỉ xem | Chuỗi; cửa hàng có giá riêng nếu được phép |
| Thuế | Kiot | Kiot | Kế toán | Chuỗi |
| Nhà cung cấp | Kiot | Kiot | Kế toán; Kiot chỉ xem | Theo lane cửa hàng |
| Khách hàng | Kiot | Kiot | Đề xuất: Kiot giữ hồ sơ, Kế toán giữ đối tác của sổ và không ghi ngược. Có Open Cake thì Cake giữ. Chờ câu V2-C-2 | Theo lane cửa hàng |
| Dưới 24 tháng | Kiot | Kiot | Kế toán (feed có cờ này: `BR:class-tgs-acc-catalog-sync.php:956`) | Chuỗi |
| Không bán, nhóm hiện ở quầy, mã vạch theo lô | Kiot | Kiot | **Kiot** | Cửa hàng |
| Khuyến mại, điểm | Kiot | Kiot | Kiot | Chuỗi phát xuống, máy tính ở cửa hàng |

**Cổng chặn ghi (R-A05 của nguồn) dựng lại như sau:**

1. Một hàm duy nhất hỏi `data_authority` của lõi cho trục `price` và `tax`. Lõi đã có hàm gác (`C:platform/src/core/master-data.ts:195`).
2. Gọi ở validator của `kiot.gia`, `kiot.hang-ban` và ở mọi action ghi giá, thuế, nhập tệp. Không chỉ ẩn nút.
3. Báo lỗi rõ: ai giữ, sửa ở đâu, quầy vẫn bán.
4. Mất nối không mở khoá. Đổi chủ là thao tác có duyệt của lane kế toán.
5. Luồng đồng bộ ghi bằng lối riêng của lõi, không đi qua màn.

## 8. Mô hình dữ liệu cần thêm

Mọi bảng có `tenant_id`, bật RLS, migration chỉ thêm. Số migration lấy lúc làm (hiện cao nhất 0312).

| Bảng / cột | Để làm gì | Khoá và ràng buộc |
|---|---|---|
| `kiot_bang_gia` (mới) | Bảng giá: mã, tên, ngừng | Duy nhất (tenant, mã); tên không trùng theo chữ thường |
| `kiot_gia.bang_gia` (cột mới, mặc định rỗng) | Dòng giá thuộc bảng nào; rỗng là giá công ty như hôm nay | Duy nhất (tenant, mặt hàng, đơn vị, kho, bảng giá); `kho` và `bang_gia` không cùng có giá trị |
| `kiot_gia_luu.bang_gia`, `nguoi` (cột mới) | Lịch sử đủ để tính lại đơn mất mạng và biết ai đổi | Chỉ thêm |
| `kiot_bang_gia_ap` (mới, chỉ thêm) | Kho nào áp bảng giá nào từ giờ nào | (tenant, kho, từ giờ) |
| `kiot_nhom_ma` (mới) | Nhóm → đoạn mã SKU | Một nhóm một dòng; cùng cha không trùng |
| `kiot_hang_ban.loai_ma` (cột mới) | Loại mã: thường, khuyến mại, cận hạn, nội bộ… | Khoá sửa khi có chứng từ |
| `kiot_ma_thue` (mới) | Mã thuế, phần trăm, từ ngày, đến ngày | Khoảng ngày của một mã không chồng nhau |
| `kiot_ncc` (mới) | Phần thêm của nhà cung cấp: loại, người liên hệ, website, ngân hàng | Khoá theo mã đối tác của lõi |
| `kiot_ncc_hang` (mới) | Nhà cung cấp nào bán mặt hàng nào | Duy nhất (tenant, đối tác, mặt hàng) |
| `kiot_khach.id` (cột mới) | Định danh cố định của khách; `code` cũ giữ nguyên | ULID, duy nhất trong tenant, không đổi |
| `kiot_khach.ngung` (cột mới) | Ngừng khách nhập sai | Không xoá dòng |

Giữ `kiot_gia` là **nơi duy nhất** chứa giá. Thứ tự tìm giá: giá theo kho → bảng giá đang áp của kho → giá công ty. Hàng chính bỏ qua hai bước đầu.

Ngoài Kiot, cần lõi:

| Cần | Vì sao |
|---|---|
| Hàm ghi danh mục gọi được trong cùng giao dịch | Form một lần lưu. Ghi chú trong mã Kiot: action của app không tự phát được sự kiện `catalog.*` (`K:apps/api/src/actions/khach.ts:4`) |
| Nhập có cập nhật theo mã, khai được trường nào được ghi đè | Khung nhập hiện chỉ thêm mới |
| Áp dòng đồng bộ vào bảng danh mục | Kéo hàng từ Kế toán |
| Khoá mặt hàng theo tenant, hoặc hướng dẫn liên kết | Phát từ chuỗi |

## 9. Màn và action đề xuất

Màn khai bằng `defineEntity` / `defineScreen`. Chỗ nào khung lõi không vẽ được (lưới, cây, form gộp) thì viết view riêng, nhưng vẫn gọi action đã đăng ký.

| Màn | Thực thể / action | Quyền |
|---|---|---|
| Hàng hoá: danh sách | `kiot.goods.list` (đọc, ghép giá, thuế, mã vạch) | `catalog:read` |
| Hàng hoá: form | `kiot.goods.save`, `kiot.goods.suggest-code`, `kiot.goods.barcode-new` | `kiot:danh-muc-sua` |
| Hàng hoá: kiểm chuẩn | `kiot.goods.check` | `catalog:read` |
| Nhóm hàng (cây) | `catalog.category.*` của lõi, `kiot.group-code.set` | `kiot:danh-muc-sua` |
| Bảng giá | thực thể `kiot.bang-gia`; `kiot.price-list.apply`, `kiot.price.save-cells`, `kiot.price.history` | xem `kiot:ban-hang-xem`, ghi `kiot:danh-muc-sua` |
| Mức thuế | thực thể `kiot.ma-thue`; `kiot.tax.switch` (chạy thử trước) | `kiot:danh-muc-sua` |
| Nhập danh mục từ tệp | `kiot.goods.import` (chạy thử trước) | `kiot:danh-muc-sua` |
| Khách hàng | `kiot.customer.*` đang có; thêm `kiot.customer.archive` | `kiot:danh-muc-sua` |
| Nhà cung cấp | `catalog.partner.*` của lõi; thực thể `kiot.ncc`, `kiot.ncc-hang` | `kiot:danh-muc-sua` |

Ví dụ khai báo (phác thảo, chưa chạy):

```ts
export const BangGia = defineEntity({
  key: 'kiot.bang-gia', label: 'Bảng giá', class: 'record',
  storage: { table: 'kiot_bang_gia' }, permissions: PERM, path: '/api/v1/kiot/bang-gia',
  fields: {
    ma: field.code('Mã bảng giá', { upper: true, unique: true }),
    ten: field.text('Tên bảng giá', { max: 255, search: true }),
    ngung: field.bool('Ngừng dùng', { default: false }),
  },
});
export const ManBangGia = defineScreen({
  entity: 'kiot.bang-gia', views: ['list', 'form', 'detail'], searchable: ['ma', 'ten'],
  filters: ['ngung'], actions: ['create', 'update'], export: true, activities: true,
});
```

Mọi action ghi: kiểm quyền ở máy chủ, có khoá chống lặp, kiểm phiên bản bản ghi, ghi nhật ký, phát sự kiện để máy quầy tải lại giá. Quyền mới (nếu lane cửa hàng tách quyền cấp chuỗi) do lane đó đặt tên.

## 10. Nhập và xuất Excel

### 10.1 Các loại nhập của nguồn

| Màn nguồn | Cột | Kiểm tra | Luật ghi | Gộp về |
|---|---|---|---|---|
| Nhập sản phẩm (`TA:excel-import.php:1165`) | Mã hàng*, Tên hàng*; thêm nhóm, đơn vị, giá, thuế, mã vạch | Có cột đơn vị thì dòng nào cũng phải có; sai tiền tố thì lỗi; 200 dòng mỗi lượt | Mã đã có: bỏ qua | Mặt hàng, chỉ thêm |
| Đối chiếu, cập nhật (`TA:excel-import.php:2786`) | Như trên | Xem trước từng ô khác | Chỉ ghi ô có dữ liệu, theo trường đã chọn | Mặt hàng, cả hai |
| Sửa giá (`TA:excel-import.php:1828`) | Mã, Tên, Giá | Mã phải có | Ô trống thành 0; không tới bảng giá | Mặt hàng, chỉ sửa; **bỏ hai lỗi này** |
| Sửa đơn vị (`TA:excel-import.php:2129`) | Mã, Tên, Đơn vị | Mã phải có | Ghi đè | Mặt hàng, chỉ sửa |
| Sửa mã vạch (`TA:excel-import.php:2264`) | Mã, Tên, Mã vạch | Mã phải có | Ghi đè cả ô | Mặt hàng, chỉ sửa; tách theo "/" |
| Gán nhóm (`TA:excel-import.php:2498`) | Mã, Tên, Nhóm | Nhóm phải có | Ghi đè | Mặt hàng, chỉ sửa |
| Thuế suất (`TA:tax.php:280`) | Mã, Mã thuế; tới 500 dòng | Mã phải có | Trống hoặc lạ thành 0 % | Mặt hàng, chỉ sửa; **lạ là lỗi** |
| Bật, tắt theo dõi hạn (`TA:excel-import.php:1569`) | Mã | Đã đúng trạng thái thì bỏ qua | Đổi cờ | Không mang |
| Ảnh (`TA:excel-import.php:1981`) | Mã, Đường dẫn ảnh | Mã phải có | Ghi đè | Không mang |
| Nhóm hàng (`TA:excel-import.php:1291`) | Mã, Tên, đường dẫn cha | Tự tạo cha thiếu | Đã có: bỏ qua | Nhóm hàng |
| Khách hàng (`TA:excel-import.php:1657`) | Họ tên, Số điện thoại*, Địa chỉ | Dạng số điện thoại | Đã có: ghi ô có dữ liệu | Đối tác |
| Nhà cung cấp (`TA:global-supplier.php:2311`) | Mã*, Tên* và hồ sơ; tới 200 dòng | Mã trong thùng rác là lỗi | Ghi đè cả ô trống | Đối tác; **ô trống để nguyên** |
| Hàng của nhà cung cấp (`TA:global-supplier.php:1998`) | Mã nhà cung cấp, Mã hàng | Trùng trong tệp là lỗi | Đã có: cập nhật | Hàng của nhà cung cấp |
| Dưới 24 tháng (`TA:global-milk-under24m.php:350`) | Mã, Tên, Nhóm sữa | Trống mã thì bỏ | Đã có: bỏ qua | Một cột của tệp Mặt hàng |
| Gộp tệp, tách giá | Tệp của phần mềm cũ | | Chạy trong trình duyệt | Không mang |

### 10.2 Màn đích: một màn, bốn loại tệp

| Loại tệp | Cột | Khoá |
|---|---|---|
| Mặt hàng | Mã hàng*, Tên, Mã nhóm, Đơn vị, Tỷ lệ, Đơn vị bán chính, Giá, Bảng giá, Mã thuế, Mã vạch, Loại mã, Dưới 24 tháng | Mã hàng; mặt hàng nhiều đơn vị thì mỗi đơn vị một dòng |
| Nhóm hàng | Mã nhóm*, Tên*, Mã nhóm cha, Đoạn mã SKU | Mã nhóm |
| Đối tác | Loại*, Mã, Tên*, Điện thoại, Địa chỉ, Mã số thuế… | Khách: mã nếu có, không thì điện thoại (ra đúng một khách). Nhà cung cấp: mã |
| Hàng của nhà cung cấp | Mã nhà cung cấp*, Mã hàng* | Cả hai |

Luật chung:

1. Ba chế độ: chỉ thêm, chỉ sửa, cả hai.
2. Không có cột thì không đụng. Ô trống để nguyên. Muốn xoá giá trị thì sửa trên màn.
3. Luôn chạy thử trước: thấy số dòng thêm, số ô đổi, danh sách lỗi có số dòng.
4. Còn dòng lỗi thì không ghi dòng nào, đúng luật khung nhập của lõi (Q-L2A-7).
5. Trục do Kế toán giữ thì cột đó bị từ chối ngay ở bước ghép cột.
6. Tệp xuất ra nhập lại được, không đổi gì thì báo 0 thay đổi.

## 11. Ca golden đề xuất

Số liệu lấy từ test và tài liệu nghiệm thu của nguồn, **đã tính lại**. Dòng ghi "đề xuất" là luật mới của Kiot, không có test nguồn. Chưa ca nào được chạy ở Kiot.

| Ca | Đầu vào | Kết quả phải ra | Nguồn |
|---|---|---|---|
| G-01 | Tạo hàng, đơn vị "hộp" | Lưu "Hộp" | `TT:catalog-rules-wp.php:55` |
| G-02 | Đơn vị toàn khoảng trắng | Từ chối, không tạo | `TT:catalog-rules-wp.php:58` |
| G-03 | Cửa hàng đặt thuế mặc định 10, tạo hàng | Ô thuế điền sẵn 10 % | `TT:catalog-rules-wp.php:54` |
| G-04 | Khai rõ thuế 0 % | Giữ 0 % | `TT:catalog-rules-wp.php:62` |
| G-05 | KCT kèm số 10 | Mã KCT, phần trăm 0 | `TT:catalog-rules-wp.php:60` |
| G-06 | Tạo lại mã đã ngừng | Từ chối | `T:catalog-rules.php:91` |
| G-07 | Giá 22.000, đơn vị Hộp | Quầy bán 22.000 / Hộp | `TT:catalog-price-wp.php:49`, `:55` |
| G-08 | Không nhập giá | Có hàng, không dòng giá, báo chưa có giá | `TT:catalog-price-wp.php:58` |
| G-09 | Nhóm 97 · 123 · 4, đã có 971234001 | Gợi ý 971234002 | `TT:catalog-sku-wp.php:78` |
| G-10 | Như trên, 971234002 đã ngừng | Gợi ý 971234003 | `TT:catalog-sku-wp.php:82` |
| G-11 | Nhóm quà Q · 987 · 6 | Q9876 + 4 số | `TT:catalog-sku-wp.php:108` |
| G-12 | Chọn nhóm cấp 2 rồi bấm sinh mã | Lỗi "chọn tới cấp 3", không trả mã | `TT:catalog-sku-wp.php:133` |
| G-13 | Tiền tố nhóm 971234, gõ 981234010 | Chặn: "mã phải bắt đầu bằng 971234" | `TT:catalog-sku-prefix-wp.php:145` |
| G-14 | Cùng nhóm, gõ 971234010 | Lưu được | `TT:catalog-sku-prefix-wp.php:148` |
| G-15 | Ô mã vạch "A1/B2", B2 thuộc hàng khác | Từ chối, nêu hàng đang giữ B2 (nguồn chỉ cảnh báo) | `TT:catalog-standard-wp.php:114`; đề xuất |
| G-16 | Mã vạch trùng mã dán theo lô | Từ chối | đề xuất, chiều ngược của `K:apps/api/src/ban-hang/kiem-gia.ts:21` |
| G-17 | 12 số 200000000001 | Số kiểm tra 5 → 2000000000015 | `open-pos-backend@1a5050ff:functions/tgs-barcode-helpers.php:27` |
| G-18 | Mã nhóm cấp 1: "05", "1A", "123" | Cả ba bị chặn | `TT:catalog-group-code-wp.php:84`, `:86`, `:88` |
| G-19 | Cấp 2: "X1"; rồi "ab1" | Chặn; rồi lưu "AB1" | `TT:catalog-group-code-wp.php:101`, `:104` |
| G-20 | Trùng mã cùng cha; trùng mã khác cha | Chặn; lưu được | `TT:catalog-group-code-wp.php:99`, `:111` |
| G-21 | Đổi mã nhóm đã có hàng; đổi tên nhóm đó | Chặn, nêu mã hàng; đổi tên được | `TT:catalog-group-code-wp.php:124`, `:128` |
| G-22 | Chuyển cha khi nhóm con đã có hàng | Chặn | `TT:catalog-group-code-wp.php:135` |
| G-23 | Hai đơn vị tỷ lệ 1; tỷ lệ 0; hai đơn vị bán chính | Cả ba bị từ chối | `TT:catalog-standard-wp.php:54`, `:55`, `:59` |
| G-24 | Tạo "  Giá lẻ  " khi chưa có bảng nào | Tên "Giá lẻ", thành bảng đang áp | `TT:shop-price-lists-wp.php:96` |
| G-25 | Giá lẻ: Hộp 27.000; Thùng (24 Hộp) 600.000 | Lưu đúng hai giá; sửa Hộp thành 28.000 không thêm dòng | `TT:shop-price-lists-wp.php:143`, `:152` |
| G-26 | Tạo "Giá sỉ": Hộp 25.000; Thùng 570.000,5 | Không tự thành bảng đang áp; quầy vẫn 28.000 và 600.000 | `TT:shop-price-lists-wp.php:110`, `:180` |
| G-27 | Áp "Giá sỉ" | Quầy: Hộp 25.000, Thùng 570.000,5 | `TT:shop-price-lists-wp.php:191` |
| G-28 | Tên bảng trống; tên trùng khác hoa thường | Từ chối | `TT:shop-price-lists-wp.php:105`, `:107` |
| G-29 | Giá "abc"; giá −1; giá 10.000.000.000.000 | Từ chối, không dòng nào đổi | `TT:shop-price-lists-wp.php:163`, `:165` |
| G-30 | Giá cho đơn vị không thuộc hàng | Từ chối | `TT:catalog-standard-wp.php:68` |
| G-31 | Hàng đủ nhóm cấp 3, đơn vị, giá > 0, thuế | Không có vi phạm | `TT:catalog-standard-wp.php:110` |
| G-32 | Tên 50 ký tự có dấu; tên 51 ký tự | Đạt; lỗi | `TT:catalog-standard-wp.php:50`, `:51` |
| G-33 | Hàng chưa có giá ở bảng đang áp | Cảnh báo chưa có giá | `TT:catalog-standard-wp.php:113` |
| G-34 | 27.000 gồm VAT 10 % | Trước thuế 24.545, thuế 2.455 | `TT:blog-price-wp.php:64`; 27.000 / 1,1 = 24.545,45 |
| G-35 | 16.200 gồm VAT 8 % | Trước thuế 15.000, thuế 1.200 | Tính theo `T:catalog-rules.php:161` |
| G-36 | 21.000 gồm VAT 5 %; 15.000 KCT | 20.000 và 1.000; 15.000 và 0 | Tính theo `T:catalog-rules.php:161` |
| G-37 | Hàng chưa khai thuế đưa vào đơn | Kiot không cho bán, nêu tên hàng | `K:apps/api/test/gia-thue.test.ts` |
| G-38 | Mức 8 %, ngày 05/12/2026; ngày 23/11/2026 | Nhắc sắp hết hạn; không nhắc | `TT:catalog-standard-wp.php:64`, `:65` |
| G-39 | Mức 8 % đặt hết hạn 31/12/2026, ngày 01/01/2027 | Báo mức đã hết hạn, chỉ sang đổi hàng loạt 8 % → 10 %. Không chặn bán | đề xuất |
| G-40 | Thêm mã đã có trong danh sách dưới 24 tháng | Không thêm dòng, báo đã có | `TA:global-milk-under24m.php:350` |
| G-41 | Lô dưới 24 tháng có một mã lạ | Từ chối cả lô, nêu mã lạ | `K:apps/api/src/hoa-don/duoi-24.ts:62` |
| G-42 | Tệp: đơn vị "hộp", giá "27.000" | Hộp, 27.000 | `TT:excel-unit-price-wp.php:52` |
| G-43 | Có cột đơn vị, một dòng trống | Lỗi của dòng đó | `TT:excel-unit-price-wp.php:58` |
| G-44 | Giá "abc"; giá là số Excel 13200 | Lỗi; 13.200 | `TT:excel-unit-price-wp.php:61`, `:62` |
| G-45 | Chỉ sửa, ô giá trống | Giá cũ giữ nguyên (nguồn ghi 0) | đề xuất; khác `TA:excel-import.php:1828` |
| G-46 | Chỉ sửa, mã thuế "7" | Lỗi của dòng (nguồn đổi thành 0 %) | đề xuất; khác `T:tax-code.php:76` |
| G-47 | Nhóm con đứng trước nhóm cha trong tệp | Tạo đủ cả hai, đúng cha con | `TA:excel-import.php:1291` |
| G-48 | Khách đã có, tệp chỉ có tên mới, trống địa chỉ | Đổi tên, giữ địa chỉ | `TA:excel-import.php:1657` |
| G-49 | Số bắt đầu +84 kèm 9 số; số có 8 chữ số | Đổi về đầu 0 rồi nhận; lỗi | `TA:excel-import.php:1657`; đổi đầu số là đề xuất |
| G-50 | Nhà cung cấp đã có, ô email trống | Giữ email cũ (nguồn xoá) | đề xuất; khác `TA:global-supplier.php:2311` |
| G-51 | Chưa đặt nguồn, sửa giá | Được | `TT:catalog-source-gate-wp.php:51` |
| G-52 | Kế toán giữ, sửa giá, thuế, nhập tệp | Từ chối ở máy chủ, không ghi | `TT:catalog-source-gate-wp.php:60`, `:78` |
| G-53 | Kế toán giữ, mất nối, sửa giá; bán hàng | Sửa bị từ chối; bán được | `TT:catalog-source-gate-wp.php:69`, `:70` |
| G-54 | Kế toán giữ, đổi cờ "không bán" | Được | `TT:catalog-source-gate-wp.php:62` |
| G-55 | Giá chuỗi 28.000; cửa hàng B có giá riêng 27.500 | A bán 28.000, B bán 27.500 | đề xuất |
| G-56 | Như trên, hàng chính | Cả hai bán 28.000 | `K:packages/retail-kernel/src/price-list.ts:51`; đề xuất |
| G-57 | Đổi một giá chuỗi, 1.000 cửa hàng | 2 dòng ghi; cửa hàng khác chuỗi không đọc được | đề xuất |
| G-58 | Tạo khách trùng số | Mở khách cũ, không tạo thêm; chọn "là người khác" thì tạo hồ sơ riêng, công nợ tách | `TA:contact.php:204`, `K:apps/api/src/actions/khach.ts` |
| G-59 | Ngừng khách, tạo khách khác cùng số, khôi phục khách cũ | Báo trùng, đòi xác nhận là hai người; không tự gộp | đề xuất; nguồn không kiểm (`TA:contact.php:481`) |
| G-60 | Mã nhà cung cấp "ncc01" khi đã có "NCC01" | Từ chối | `TA:global-supplier.php:211` |
| G-61 | Trùng số điện thoại nhà cung cấp | Cảnh báo, vẫn lưu | `TA:global-supplier.php:166` |
| G-62 | Tệp có hai dòng cùng nhà cung cấp và mã hàng | Dòng sau là lỗi | `TA:global-supplier.php:1998` |
| G-63 | Mã hàng không có trong danh mục | Lỗi (nguồn chỉ cảnh báo) | đề xuất |
| G-64 | Chỉ khai Thùng (24) 600.000, hỏi giá Lốc (4) | Kiot hôm nay: 100.000. Nguồn: không bán Lốc | `K:packages/retail-kernel/src/price-list.ts:51`, `T:price-list.php:272`; chờ Q-L2A-12 |

## 12. Danh sách PR theo thứ tự phụ thuộc

PR nào cũng phải: có test của Kiot, chạy thử trên cửa hàng thử, ghi kết quả vào nhật ký P9. "Xong" nghĩa là ca kiểm đã chạy, không phải đã có mã.

| PR | Việc | Phụ thuộc | Xong khi | Ca kiểm | Năng lực |
|---|---|---|---|---|---|
| L2A-01 | Khoá giá, thuế theo thẩm quyền | Không | Mọi lối ghi giá, thuế đều hỏi trục | G-51…G-54 | 037 |
| L2A-02 | Đề nghị lõi: ghi danh mục trong giao dịch; nhập có cập nhật; khoá theo tenant | Không | Lõi phát hành bản mới, Kiot nâng bản khoá | Test của lõi | 002, 029, 039 |
| L2A-03 | Danh sách hàng hoá | Không | Tìm mã, tên, mã vạch; có giá, thuế; xuất | Tìm và lọc theo nhóm cha | 001, 011, 014 |
| L2A-04 | Form hàng hoá một lần lưu | 01, 02 | Một form ra hàng bán được; lỗi không để lại nửa vời | G-01…G-08, G-23 | 002, 003, 019 |
| L2A-05 | Nhiều mã vạch, sinh EAN-13 | 04 | Quét mã nào cũng ra hàng | G-15…G-17 | 005, 006 |
| L2A-06 | Cây nhóm, đoạn mã SKU, khoá đổi | 03 | Cây hiện số hàng; khoá đúng | G-18…G-22 | 015, 016, 017 |
| L2A-07 | Sinh mã, kiểm tiền tố | 04, 06 | Cùng kết quả với Kế toán | G-09…G-14 | 004 |
| L2A-08 | Bảng giá, áp cho cửa hàng | 01 | Đổi bảng đổi giá quầy; đơn mất mạng tính đúng giờ | G-24…G-28 | 020 |
| L2A-09 | Lưới giá, lịch sử giá | 03, 08 | Sửa nhiều ô; xem ai đổi | G-25, G-29, G-30 | 021, 023 |
| L2A-10 | Mức thuế có thời hạn | 01, Q-L2A-3 | Nhắc hết hạn; đổi hàng loạt có chạy thử | G-34…G-39 | 026, 027 |
| L2A-11 | Màn nhập, loại Mặt hàng | 02, 04, 08 | Thêm và sửa; xuất rồi nhập lại 0 thay đổi | G-42…G-46, G-41 | 029, 030, 031, 035 |
| L2A-12 | Hồ sơ nhà cung cấp, tệp | Không | Khai đủ hồ sơ, tải tệp | G-60, G-61 | 046, 047 |
| L2A-13 | Loại mã, khoá sửa; kiểm chuẩn hàng hoá | 04, 07 | Màn kiểm liệt kê đúng | G-31…G-33 | 007, 010, 053 |
| L2A-14 | Trang khách hàng, ngừng, khôi phục; `id` cố định (P9-C-02) | Không | Phân trang, xuất, ngừng; đổi số điện thoại không đổi mã | G-58, G-59, KH-01…KH-03 | 040, 041 |
| L2A-15 | Nhập Nhóm hàng, Đối tác | 06, 11, 12 | Bốn loại tệp cùng một luật | G-47…G-50 | 032, 033, 034 |
| L2A-16 | Hàng của nhà cung cấp | 11, 12 | Đơn mua lọc được hàng | G-62, G-63 | 048 |
| L2A-17 | Dưới 24 tháng trên form hàng | 04 | Khai ở form, hoá đơn nhận đúng | G-40, G-41 | 028 |
| L2A-18 | Kéo hàng, giá, thuế từ Kế toán | 01, 02, 08, lane kế toán | Kéo lại không đổi; giá lạ bị giữ chờ duyệt | Kéo hai lần; giá 0; mất nối | 038 |
| L2A-19 | ADR mới: bản gốc cấp chuỗi | Q-L2A-1, Q-L2A-2, lane cửa hàng | Chủ dự án duyệt ADR | Không có mã | 039 |
| L2A-20 | Giá cấp chuỗi, phát hàng theo cửa hàng | 08, 18, 19 | Đổi một giá ghi 2 dòng; đo 1.000 tenant giả | G-55…G-57 | 039, 028, 051 |
| L2A-21 | Lịch sử khách toàn chuỗi | 19, Q-L2A-8 | Bật mới thấy; khác chuỗi không thấy | Hai tenant cùng và khác chuỗi | 044 |

Làm song song được: 01, 03, 12, 14. Năng lực 024, 045, 052 đã có, chỉ cần chạy lại ca kiểm.

## 13. Rủi ro

| Rủi ro | Hậu quả | Cách giảm |
|---|---|---|
| Làm màn sửa giá trước cổng thẩm quyền | Kiot và Kế toán lệch giá | PR 01 đi đầu |
| Đổi cách tìm giá làm lệch đơn mất mạng | Đơn bị từ chối khi gửi lên | Dòng gán bảng giá chỉ thêm, có giờ hiệu lực; chạy lại golden giá đang có |
| Lõi chậm mở cập nhật theo mã | Màn nhập chờ | Kiot dùng bộ đọc tệp của lõi và action riêng; không viết bộ đọc thứ hai |
| Mã vạch cũ dài, có ký tự lõi không nhận (lõi: 64 ký tự, chữ, số và `_ . / -`) | Không quét được sau khi chuyển | Chạy thử báo danh sách mã hỏng trước ngày chuyển |
| Tên đơn vị dài hơn 20 ký tự hoặc có khoảng trắng | Không nhập được | Bảng đổi tên đơn vị, chủ cửa hàng duyệt |
| Mã chỉ khác nhau chữ hoa, chữ thường | Nguồn coi là một, Kiot coi là hai | Viết hoa khi nhập, báo trùng |
| Ước lượng mục 6 sai vì tỷ lệ hàng đang bán khác giả định | Chọn sai phương án | Đếm số thật ở PR 19 trước khi duyệt ADR |
| Chuyển mã con theo hạn sang lô | Lệch tồn theo hạn | Làm cùng lane kho; so tổng tồn trước, sau |
| Plugin khuyến mại ngoài repo có luật chưa biết | Tính khác máy cũ | Giữ trạng thái chưa so được; cần dữ liệu đơn mẫu |

## 14. Câu hỏi chủ dự án

| Mã | Câu hỏi | Đề xuất | Hệ quả | Chặn |
|---|---|---|---|---|
| Q-L2A-1 | Chuỗi nhiều cửa hàng giữ hàng và giá ở đâu? | Phương án D: bản gốc cấp chuỗi, cửa hàng chỉ nhận hàng mình bán, giá đọc chung | Cần ADR mới và lõi mở thêm. Nếu chọn chép hết: làm sớm hơn nhưng mỗi lần đổi giá ghi rất nhiều | PR 19, 20 |
| Q-L2A-2 | Cửa hàng trong chuỗi có được đặt giá riêng không? Khi chuỗi nối Kế toán, ai giữ giá? | Mặc định không; trụ sở bật cho từng cửa hàng. Kế toán của trụ sở giữ giá nếu đã chuyển chủ | Một nguồn giá cho mỗi cửa hàng | PR 20 |
| Q-L2A-3 (**đã trả lời 01/01/2027: sang 10 %**) | Mức 8 % còn dùng sau 31/12/2026 không? Hàng đang khai 8 % chuyển sang mức nào, từ ngày nào? | Nhờ kế toán xác nhận văn bản hiện hành. Phần mềm chỉ nhắc và có nút đổi hàng loạt, không tự đổi | Sai mức là sai hoá đơn. Nếu bật chặn bán thì quầy có thể dừng bán các mã đó | PR 10; **nên trả lời ngay** |
| Q-L2A-4 | Hàng để trống thuế thì xử lý sao? | Giữ cách của Kiot: coi là chưa khai, không cho bán; form điền sẵn mức mặc định | Khi chuyển dữ liệu phải khai hết hàng trống thuế | PR 04, 11 |
| Q-L2A-5 | Có cần giá theo kênh bán, giá hẹn ngày? | Chưa làm. Kênh dùng khuyến mại; đổi giá theo ngày dùng đổi bảng giá | Nếu cần thì thêm một chiều cho bảng giá trước PR 08 | PR 08 |
| Q-L2A-6 | Mã hàng 9 ký tự theo nhóm có bắt buộc cho mọi cửa hàng dùng Kiot? | Tuỳ chọn, mặc định tắt; chuỗi đang dùng thì bật | Cửa hàng khác đặt mã tự do | PR 07 |
| Q-L2A-7 | Tệp có dòng lỗi: bỏ dòng lỗi và ghi phần đúng, hay không ghi gì? | Không ghi gì, như khung nhập của lõi | Người dùng phải sửa hết lỗi; đổi lại không có dữ liệu dở dang | PR 11 |
| Q-L2A-8 | Cửa hàng trong chuỗi có được xem khách và lịch sử mua của nhau? | Có, chỉ khi trụ sở bật; chỉ xem; không lộ giá trị đơn cho nhân viên bán hàng | Là dữ liệu cá nhân, cần thông báo với khách | PR 21 |
| Q-L2A-9 | Có mặt hàng nào bắt buộc nhập hạn dùng khi nhận hàng? | Giữ ADR-0012: không có công tắc | Nếu có thì mở lại ADR-0012 §5 ở lane kho | Lane kho |
| Q-L2A-10 | Quầy có cần ảnh hàng? | Chưa | Nếu cần: việc riêng, dùng kho tệp của lõi | Không chặn |
| Q-L2A-11 | Danh sách dưới 24 tháng do chuỗi hay từng cửa hàng khai? | Chuỗi khai, cửa hàng chỉ xem; cửa hàng lẻ tự khai | Các cửa hàng xuất hoá đơn giống nhau | PR 20 |
| Q-L2A-12 | Đơn vị chưa có giá: tự tính từ đơn vị khác hay không bán? | Giữ cách tự tính hôm nay, nhưng hiện rõ "giá tính ra" ở lưới giá; cho phép tắt | Nguồn và Kế toán không tự tính, nên có thể lệch với Kế toán | PR 08, 18 |
| Q-L2A-13 | Ngân hàng và tệp hợp đồng của nhà cung cấp giữ ở Kiot hay Kế toán? | Khi chạy một mình: Kiot. Khi nối: Kế toán giữ thông tin thanh toán, Kiot chỉ xem | Tránh hai nơi khai số tài khoản khác nhau | PR 12 |

## 15. Phụ thuộc vào lane khác

| Cần từ | Nội dung |
|---|---|
| Lane cửa hàng (L1) | Định nghĩa chuỗi, trụ sở; quyền cấp chuỗi; lối đọc chéo tenant trong một chuỗi; danh sách nhân viên |
| Lane chứng từ, kho (L2B) | Đơn mua dùng hàng của nhà cung cấp; sửa hạn lô; chuyển mã con sang lô |
| Lane kế toán (L3) | Đổi chủ danh mục; màn đồng bộ, đối soát; duyệt giá bất thường |
| Lane kiến trúc (KT) | Tên module đích (tài liệu này tạm gọi `danh-muc`), ranh giới với `modules/ban-hang` |

## 16. Phần chưa biết

- Màn và luật của chính sách mua, chính sách bán, KPI hàng chiến lược, Zalo OA, màn quy đổi đơn vị: mã ở plugin ngoài repo, `TBD—SOURCE`.
- Số mặt hàng thật mỗi cửa hàng đang bán, tỷ lệ có giá riêng: `UNKNOWN`, phải đếm trước khi duyệt ADR mới.
- Khung thời gian của từng PR: chưa ước lượng.
