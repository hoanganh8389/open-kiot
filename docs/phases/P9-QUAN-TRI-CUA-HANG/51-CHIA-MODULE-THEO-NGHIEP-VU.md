# P9: chia module theo nghiệp vụ và chủ dữ liệu

<!-- [2027-01-01 12:33 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — đo lại đồ thị và chủ bảng, bản đồ module đích, giao dịch thanh toán tại quầy, thứ tự cắt, lối lui -->

**Kết luận: P9 có đúng năm module cài được: `kiot` và bốn module đã duyệt. Bên trong `kiot` chia thành mười khoang, mỗi bảng thuộc một khoang.** Chưa tách các khoang thành module riêng trong P9.

- **Khoang** là một phần nghiệp vụ trong `kiot`, có bảng riêng và luật ai được gọi ai. Nó không cài, tắt hay đóng gói riêng được.
- **Module** là phần cài, tắt, đóng gói, lên phiên bản riêng được.
- Có thể xếp mười khoang thành lớp không vòng bằng cách dời 53 mục mã và đảo một chỗ gọi. Đây là kết quả mô phỏng trên đồ thị, **chưa dời dòng mã nào**.
- Chưa tách thành module được vì các khoang còn đọc thẳng bảng của nhau ở 243 chỗ, và có 19 khoá ngoại nối chéo.
- Thanh toán tại quầy vẫn là **một** giao dịch. Không tách ra, không đổi thành gửi tin.

Nguồn: `K` = `open-kiot@9710d21c`, `B918` = `open-backend@61c9c79c` (v0.9.18), đường dẫn `B918` tính từ `packages/`. Hiện trạng và chuẩn module: [50](50-KIEN-TRUC-MODULE.md). Phần dùng lại của lõi: [52](52-KE-THUA-LOI.md).

## 1. Số đo lại ngày 01/01/2027

| Chỉ số | Trang 50 cũ và tệp V2 | Đo lại | Ghi chú |
|---|---:|---:|---|
| Thao tác khai trong tệp khai báo | 263 | **263** | `K:modules/bizcity.module.json`, bản 0.1.21 |
| Thao tác **đăng ký thật** của `kiot` | không có | **387** | 263 viết tay và **124 do lõi sinh** từ 12 thực thể |
| Thao tác khai mà không đăng ký | không có | **0** | |
| Thư mục trong một cụm phụ thuộc vòng | 21 | **21** | 22 nếu tính `actions` |
| Import giữa các thư mục | 363 | **363** | 606 nếu tính cả tệp gốc và import chỉ lấy kiểu |
| Bảng có nhiều thư mục ghi | 5 | **5** | Hai bảng của lõi không tính ở đây, xem dưới |
| Bảng `kiot_*` | không có | **102** | 67 khoá ngoại nội bộ |

Số của V2 đúng. Chỗ thiếu là **124 thao tác do lõi sinh**: tạo, sửa, lưu trữ, nhập, xuất của quầy, giá, hàng bán… Chúng đổi dữ liệu thật nhưng không có trong tệp khai báo. Luật của lõi 0.9.18 cho phép như vậy (`B918:module-sdk/src/index.ts:215-217`); V2 đòi kiểm kê đủ. Bảng kiểm kê ở đây tính cả 387.

Ngoài `kiot`, ứng dụng còn gắn 68 thao tác danh mục và 38 thao tác danh tính của lõi (`K:apps/api/src/server.ts`), cùng nhóm `core.*` do lõi tự gắn. Nhóm cuối chưa đếm: UNKNOWN.

### 1.1 Mã chạy thật nằm ngoài gói

| Phần | Quy mô | Trong mã băm của module? |
|---|---|---|
| `modules/` (khai thực thể, màn) | 311 dòng `.ts` | Có |
| `apps/api/src` (nghiệp vụ) | 229 tệp, khoảng 16.000 dòng | **Không** |
| `db/migrations` | 93 tệp | **Không** |
| `packages/retail-kernel` (phép tính tiền, tồn) | một gói | **Không** |

Vì vậy mã băm hôm nay của `kiot` không chứng minh được mã nào đang chạy. Cổng PM-04 không thể đạt khi chưa sửa việc này.

### 1.2 Vòng nền, sự kiện, đường vào khác

Đường dẫn tính từ `K:apps/api/src/`.

| Loại | Có gì | Nơi khai | Khoang chủ |
|---|---|---|---|
| Vòng nền (5) | Gửi Kế toán, mỗi 3 giây | `ke-toan/gui.ts:125` | nối Kế toán |
| | Kéo danh mục quỹ và xác nhận tiền, mỗi 60 giây | `ke-toan/keo-ve.ts:100` | nối Kế toán |
| | Kéo đơn bán lập bên Kế toán, mỗi 60 giây | `don-ke-toan/keo.ts:101` | nối Kế toán |
| | Phát hoá đơn, mỗi 3 giây | `hoa-don/gui.ts:123` | hoá đơn |
| | Gửi tin Zalo, mỗi 5 giây | `bao-zalo/gui.ts:79` | hoá đơn và báo tin |
| Nghe sự kiện (2) | Xếp hàng chứng từ gửi Kế toán | `ke-toan/su-kien.ts:116` | nối Kế toán |
| | Báo đơn bị chặn ngoài giờ | `khung-gio/bao-chan.ts:22` | cửa hàng |
| Lịch (1) | Nhắc chứng từ chưa có hoá đơn, mỗi giờ | `hoa-don/nhac.ts:34` | hoá đơn |
| Đường gọi ngoài thao tác (1) | `GET /api/v1/system/core-routes` | `server.ts:69` | lắp ráp |

Phần nghe sự kiện và lịch có ghi tên module, nên lõi tự bỏ qua khi module tắt (`B918:platform/src/core/events.ts:392`). **Vòng nền thì không**: chúng gắn ở `K:apps/api/src/server.ts:66`, ngoài khai báo module, và khai báo module của lõi chưa có chỗ cho vòng nền (`B918:module-sdk/src/index.ts:208`). Khi tách phải đổi sang cơ chế gửi hoặc việc nền của lõi, hoặc chờ LOI-MOI-B-2 ở [52](52-KE-THUA-LOI.md).

### 1.3 Cách đo và điểm mù

Đọc cây cú pháp TypeScript của toàn bộ `apps/api/src` và `modules`, nối từng hàm với hàm nó gọi, gộp câu SQL tới từng thao tác. Danh sách đăng ký lấy bằng cách nạp `modules.ts` thật, không chạm CSDL. Chạy chưa tới một phút. Bộ đo nay ở `tests/conformance/phu-thuoc.mjs` <!-- [2027-01-01 05:38 PM Johnny Chu - Chu Hoàng Anh] P9-DO -->. Số của bộ đo thay số ghi tay ở trang này: đọc thẳng bảng khoang khác là 277 (bản nháp ghi 279), bảng có nhiều thư mục ghi là 6 (bản nháp ghi 5).

| Điểm mù | Ảnh hưởng |
|---|---|
| Gộp mọi nhánh của mã, kể cả nhánh ít khi chạy | Danh sách bảng **rộng hơn** một lần chạy thật |
| Tên bảng ghép lúc chạy: 16 chỗ, đáng kể nhất `actions/sua-hinh-thuc.ts:28,59` | Có thể thiếu bảng đọc hoặc ghi |
| Ghi do sự kiện ở giao dịch khác, ví dụ bán xong mới xếp hàng gửi Kế toán | Không tính cho thao tác bán |
| Trigger trong CSDL | Chỉ ghi tay được ba bảng bản lưu: giá, hàng bán, khuyến mại (`K:db/migrations`, số 0286) |
| Ghi bảng lõi qua hàm của lõi | Chỉ ghi tên hàm, không ghi bảng |

Chưa đối chiếu với lượt chạy thật. Muốn chắc phải ghi lại câu SQL khi chạy bộ kiểm.

Bảng của lõi bị Kiot ghi thẳng: `users` tại `actions/lien-thong.ts:101`. Cách xử ở [52, mục 3](52-KE-THUA-LOI.md#3-phần-kiot-đang-tự-làm-trùng-hoặc-gần-trùng-lõi).

## 2. Bản đồ đích

### 2.1 Năm module

Bảng việc, bảng dữ liệu và phụ thuộc của từng module nằm ở [50, mục 3.1](50-KIEN-TRUC-MODULE.md#31-năm-module-là-đủ). Chiều phụ thuộc:

```
bao-cao-chuoi → chuoi, danh-muc, mua-hang
mua-hang      → kiot (cổng ghi tồn), danh-muc
danh-muc      → kiot (cổng nhận hàng và giá)
chuoi         → kiot (đọc tình trạng cửa hàng); lát đầu chỉ cần lõi
kiot          → chỉ lõi
```

Không có vòng giữa năm module. Đây là thiết kế; bốn module mới chưa có mã.

Đừng đọc quá câu trên: gom mọi thứ vào một module thì "giữa các module" đương nhiên không có vòng. Vì vậy số vòng và số nơi ghi **giữa các khoang** của `kiot` vẫn phải đo và công bố cùng với nó.

### 2.2 Mười khoang trong `kiot`

Lớp trên được gọi lớp dưới. Lớp dưới không gọi lên.

| Lớp | Khoang | Bảng `kiot_…` làm chủ | Số bảng | Thao tác (viết tay + lõi sinh) |
|---:|---|---|---:|---:|
| 1 | `cua-hang` | quay, quay_nguoi, vung_ban, giam_tay_nguoi, thong_tin_in, khung_gio, toi_thieu_chi_nhanh, ma_phieu, khoa_so, dao_tao | 10 | 29 + 35 |
| 2 | `hang-gia` | hang_ban, hang_ban_luu, gia, gia_luu, nhom_chien_luoc, nhom_hien, dvt_so_le, hang_duoi_24 | 8 | 8 + 33 |
| 3 | `ton-kho` | stock_balance, stock_move, lot, lot_move, ma_vach_lo, kho_qua, ke_kiem, chuyen_kho và 2 bảng con, de_nghi_chuyen và 1, dinh_muc và 3, xuat_dc và 1, doi_chieu_ton và 3, chan_ban_lech_ton, ton_hoa_don và 2 | 26 | 69 + 22 |
| 4 | `khach` | khach, point_program, point_account, point_entry, point_take, point_voucher, voucher_campaign, voucher_code, voucher_log, voucher_giay, sale_voucher, khuyen_mai, khuyen_mai_luu | 13 | 18 + 11 |
| 5 | `ca-quy` | ca, quy_so, quy_khoan, quy_chuyen, ke_toan_danh_muc, tai_khoan_thu, qr_config | 7 | 22 + 11 |
| 6 | `don-online` | online_order, online_event, online_message, online_complaint, online_request, online_tu_chia | 6 | 26 + 0 |
| 7 | `ban-hang` | sale, sale_line, sale_payment, sale_khuyen_mai, sale_ghi_chu, sale_chuyen_z, sale_in_bill, sale_ship, sale_tang_thieu, nguon_ban, return, return_line, yeu_cau_tra, yeu_cau_tra_nhat_ky, luat_tra, payment_fix, debt_receipt, debt_allocation, don_mat_mang, dai_so, dai_so_ma | 21 | 48 + 0 |
| 8 | `hoa-don` (gồm Zalo) | einvoice, einvoice_log, einvoice_mail, einvoice_gia_lap, zalo_nhom, zalo_tin | 6 | 17 + 0 |
| 9 | `noi-ke-toan` | accounting_shop, accounting_delivery, ban_ke_toan, ban_ke_toan_moc, erp_grant | 5 | 16 + 12 |
| 10 | `bao-cao` | không có bảng | 0 | 10 + 0 |
| | **Cộng** | | **102** | **263 + 124** |

Dưới cùng còn lớp **nền**: đổi số, ngày giờ, bỏ dấu, đọc cài đặt. Nền không có bảng và không có thao tác.

Từng thao tác một dòng: [`kiem-ke/thao-tac-chu-so-huu.jsonl`](kiem-ke/thao-tac-chu-so-huu.jsonl), 387 dòng. Trường `khoang` là chủ đề xuất, `khoang_cung_ghi` là các khoang khác có bảng bị ghi trong cùng thao tác, `ly_do` chỉ điền khi không hiển nhiên. Mọi dòng có `module` là `kiot`: P9 không chuyển thao tác nào sang module khác.

### 2.3 Chỗ xếp khác với trực giác

| Chỗ | Xếp vào | Vì sao |
|---|---|---|
| Khuyến mại | `khach`, không phải `hang-gia` như V2 gợi ý | Luật khuyến mại đọc hồ sơ khách, hạng, lô còn hạn. Để ở giá thì lớp giá phải gọi ngược lên tồn và khách |
| Khoá sổ theo ngày | `cua-hang` | Tám tệp ở bán hàng và hoá đơn phải hỏi nó trước khi ghi. Để ở nối Kế toán thì quầy phụ thuộc Kế toán |
| Bill Z, hàng dưới 24 tháng | bill ở `ban-hang`, danh sách hàng ở `hang-gia` | Danh sách là thuộc tính của hàng; quầy, hoá đơn cùng đọc |
| Tin Zalo | `hoa-don` | Chạy sau khi bán xong, cùng kiểu gửi ra ngoài và thử lại |
| Tiền QR | tài khoản nhận ở `ca-quy`; chốt đơn chờ QR ở `ban-hang` | Chốt đơn ghi bảng đơn bán và phát điểm |
| Nhật ký hoạt động | `bao-cao` | Chỉ đọc nhật ký của lõi |

Khoang `khoa-so` đang đọc thẳng đơn bán, phiếu trả và hoá đơn để biết ngày của chứng từ. Khi dời xuống lớp 1, nơi gọi phải đưa sẵn chi nhánh và giờ chứng từ.

## 3. Tên của V2 và tên đã duyệt

Chủ dự án đã duyệt giữ tên `kiot.*` và thêm bốn module (B6). Tên của V2 là gợi ý để khảo sát, không thành mã.

| Tên V2 gợi ý | Trong P9 | Sau P9 |
|---|---|---|
| `kiot-sales` | khoang `ban-hang` | Ở lại `kiot` |
| `kiot-inventory` | khoang `ton-kho` | Chỉ tách khi có nơi cần kho mà không bán |
| `kiot-cash-shift` | khoang `ca-quy` | Ở lại `kiot` |
| `kiot-catalog-pricing` | khoang `hang-gia` (bản đang bán) và module **`danh-muc`** (bản gốc của chuỗi) | — |
| `kiot-customer-loyalty` | khoang `khach`, gồm khuyến mại | Xét sau |
| `kiot-chain-admin` | module **`chuoi`**; nhóm, vùng, quyền ở lõi | — |
| `kiot-procurement` | module **`mua-hang`**; đơn mua và công nợ ở Kế toán. Chuyển kho ở `ton-kho` | — |
| `kiot-accounting-connector` | khoang `noi-ke-toan` | **Ứng viên tách thứ nhất** |
| `kiot-reporting` | khoang `bao-cao` và module **`bao-cao-chuoi`** | — |
| Bộ nối tuỳ chọn | khoang `hoa-don` (hoá đơn, Zalo) và `don-online` | `hoa-don` là **ứng viên tách thứ hai** |
| không có tên | khoang `cua-hang`, lớp nền | Ở lại `kiot` |

Chênh với V2, ghi để không hiểu nhầm:

1. V2 đòi mỗi module một gói, một mã băm. Trong P9 chỉ năm module có điều đó. Mười khoang thì không.
2. V2 đòi số vòng về 0. P9 nhận mục tiêu này cho **cả** module và khoang, kiểm bằng máy.
3. V2 nói 263 thao tác không nên nằm chung một module. Đồng ý về hướng. Nhưng tách ngay sẽ cắt ngang giao dịch thanh toán và phải chuyển 102 bảng đang có dữ liệu sang lược đồ khác. Lợi ích chưa đủ để nhận rủi ro đó trong P9.

Hỏi lại chủ dự án ở V2-B-1.

### 3.1 Vì sao không đổi thẳng thành mười module

| Ràng buộc | Nguồn | Hệ quả |
|---|---|---|
| Mã thao tác phải bắt đầu bằng khoá module | `B918:module-sdk/src/discover.ts:183` | Module `kiot-inventory` không được khai `kiot.transfer.*`. Muốn giữ tên cũ phải để vỏ trong `kiot` |
| Quyền phải bắt đầu bằng khoá module | `B918:module-sdk/src/discover.ts:190` | Đổi khoá là đổi quyền đã cấp cho người dùng |
| Bảng của module nằm ở lược đồ riêng, vai CSDL riêng | `B918:platform/src/db/module-db.ts:171` | Dời bảng `kiot_*` là di trú dữ liệu, khoá ngoại và quyền, không phải dời thư mục |
| 19 trong 67 khoá ngoại nối hai khoang khác nhau | đo mục 1 | Phần lớn trỏ về `kiot_sale` và `kiot_quay` |
| 243 chỗ đọc thẳng bảng khoang khác, 33 cặp khoang (không tính báo cáo) | đo mục 1 | Tính cả phần đọc này thì các khoang vẫn thành một cụm vòng |

### 3.2 Mặt tiền `kiot.*` mỏng

Trong P9 không cần mặt tiền: `kiot.*` vẫn do `kiot` làm chủ, module mới dùng tiền tố của nó. Mặt tiền chỉ cần khi sau này tách một khoang ra. Luật khi đó:

- Mã thao tác, quyền, đường gọi, dạng trả về của `kiot.*` giữ nguyên. Người dùng và máy bán không biết có thay đổi.
- Phần thân chỉ làm ba việc: nhận đầu vào, gọi cổng của module chủ, trả kết quả. Không câu SQL, không luật nghiệp vụ, không cấp quyền thêm.
- Lỗi của cổng trả nguyên ra ngoài. Module chủ bị tắt thì báo `MODULE_DISABLED`, không trả kết quả rỗng.
- Ghi ngày bỏ cho từng mặt tiền. Bỏ sau ít nhất một bản phát hành và khi nhật ký cho thấy không còn ai gọi.

## 4. Một bảng, một nơi ghi

Hôm nay có 17 chỗ một khoang ghi bảng của khoang khác, tính theo nơi đặt mã. Dời mã xong còn bốn chỗ phải sửa cách gọi:

| Nơi ghi | Bảng | Cách xử |
|---|---|---|
| `K:apps/api/src/ban-hang/ghi.ts:94` `insertSale` | `kiot_stock_move` | Gọi cổng ghi tồn, truyền cùng giao dịch |
| `K:apps/api/src/ban-hang/lap-phieu-tra.ts:81` `createReturn` | `kiot_stock_move` | như trên |
| `K:apps/api/src/ban-hang/lap-phieu-tra.ts:95` `createReturn` | `kiot_stock_balance` | như trên |
| `K:apps/api/src/ke-toan/hang-doi.ts:39` `mirrorSaleStatus` | `kiot_sale` (cột trạng thái gửi Kế toán) | `ban-hang` cung cấp hàm "ghi trạng thái gửi"; nối Kế toán gọi hàm đó |

Chỗ đảo chiều gọi: `cua-hang/thong-tin-in.ts:37` lấy số đơn online còn lại của `don-online`. Đổi thành `don-online` cung cấp con số khi lắp ráp.

Hai thao tác khai là **đọc** nhưng có ghi: `kiot.quy.so` và `kiot.quy.xuat` tạo dòng mở sổ quỹ lần đầu của mỗi chi nhánh (`quy/nap.ts:52`). Phải sửa khai báo hoặc tách bước mở sổ. Không sửa thì luật "thao tác đọc không đổi dữ liệu" không khoá được bằng máy.

## 5. Thanh toán tại quầy: một giao dịch, không tách

Khách trả tiền xong thì đơn, tồn, tiền, điểm phải cùng có hoặc cùng không. Đường mã hôm nay, tính từ `K:apps/api/src/`:

| Bước | Nơi | Ghi bảng `kiot_…` | Khoang chủ bảng |
|---|---|---|---|
| Nhận lệnh, chặn trả tiền hai lần | `actions/ban-hang.ts:122`, `ban-mat-mang/y-dinh.ts:16` | khoá theo lần trả tiền, không ghi bảng | ban-hang |
| Tính giá, khuyến mại, điểm | `ban-hang/lap-don.ts:79` | — | |
| Giữ đơn online, nếu có | `ban-hang/lap-don.ts:80` | khoá dòng đơn online, chưa sửa | don-online |
| Kiểm giờ bán, mức tối thiểu, ca, trạng thái chuyển đổi | `ban-hang/lap-don.ts:81-97` | — | cua-hang, ca-quy |
| Chặn bán khi lệch tồn (mặc định tắt) | `ban-hang/lap-don.ts:98` | doi_chieu_ton_xong | ton-kho |
| Trừ tồn, có khoá dòng | `ban-hang/lap-don.ts:125` → `ban-hang/ghi.ts:23-35` | stock_balance | ton-kho |
| Lấy số đơn | `ban-hang/lap-don.ts:128` | ma_phieu, hoặc bộ số của lõi | cua-hang |
| Ghi đơn, dòng, thanh toán | `ban-hang/ghi.ts:79,89,100` | sale, sale_line, sale_payment | ban-hang |
| Ghi chuyển động tồn và lô | `ban-hang/ghi.ts:94`, `ton-kho/lo.ts:26` | stock_move, lot_move | ton-kho |
| Đóng đơn online | `ban-hang/ghi-don.ts:43` | online_order, online_event, online_request | don-online |
| Lượt khuyến mại, quà thiếu | `ban-hang/ghi-don.ts:44-45` | sale_khuyen_mai, sale_tang_thieu | ban-hang |
| Đổi điểm, mã giảm giá, phiếu giấy | `ban-hang/ghi-don.ts:46-48` | point_voucher, voucher_code, voucher_log, sale_voucher | khach |
| Tiền giao hàng | `ban-hang/ghi-don.ts:49` | sale_ship | ban-hang |
| Tích điểm | `ban-hang/ghi-don.ts:50` | point_account, point_entry, point_take | khach |
| Chứng từ, phiên bản, sự kiện | `ban-hang/ghi-don.ts:51,63,69` | bảng chứng từ và hàng đợi của lõi | lõi |

Tổng cộng **21 bảng `kiot_*`** của năm khoang, cộng bảng của lõi. Một đơn thường không chạm hết: 21 là số lớn nhất khi gộp mọi nhánh.

**Ngoài** giao dịch này: gửi Kế toán, phát hoá đơn, gửi Zalo. Chúng chạy sau khi sự kiện đã ghi. Nhờ vậy Kế toán tắt thì quầy vẫn bán.

Luật giữ cho mọi PR của P9:

1. Một lần trả tiền là một giao dịch CSDL. Không bước nào trong bảng trên chuyển thành sự kiện.
2. Khoang khác ghi bảng của mình qua hàm nhận đúng giao dịch đang mở. Sau này nếu thành module thì dùng cổng của lõi: cổng nhận cùng giao dịch (`B918:platform/src/core/ports.ts:63`, `core/actions.ts:760`).
3. Giữ thứ tự khoá: lần trả tiền → đơn online → tồn theo thứ tự mã hàng. Đổi thứ tự dễ gây khoá chéo.
4. Không gọi mạng trong giao dịch.
5. Bốn module mới không có mặt trong đường này.

Đổi hàng, trả hàng, huỷ đơn, gửi bù đơn mất mạng theo cùng luật. Chín thao tác ghi bảng của nhiều khoang có `khoang_cung_ghi` khác rỗng trong bảng kiểm kê.

Ca kiểm phải xanh **trước và sau** mỗi PR chạm đường này: hai quầy bán món cuối cùng; bấm trả tiền hai lần; hỏng giữa chừng ở từng bước trên thì không còn dòng nào; đơn mất mạng gửi bù hai lần; trả hàng quá số đã mua; Kế toán tắt.

## 6. Thứ tự cắt

Đây là chi tiết cho các bước KT-0.x ở [50, mục 5](50-KIEN-TRUC-MODULE.md#5-đi-từ-hiện-trạng-tới-đích). Mỗi dòng là một PR. PR dời mã không đổi tên thao tác, quyền, bảng hay kết quả trả về.

| PR | Việc | Xong khi |
|---|---|---|
| CM-1 (KT-0.4) | Đưa phép đo và bảng chủ bảng vào bộ kiểm; khoá ở mức hôm nay | Thêm một chỗ gọi ngược, một nơi ghi chéo hoặc một thao tác không có chủ thì bộ kiểm đỏ |
| CM-2 (KT-0.1) | Dời khai báo `kiot` vào `modules/kiot/` | 387 thao tác và quyền không đổi |
| CM-3 (KT-0.2) | Tách lớp nền: `money`, `qty`, `like`, `bo-dau.ts`, `cai-dat.ts`, ngày giờ | `ban-hang/nap.ts` hết bị 30 thư mục import |
| CM-4 | Dời phần đọc quầy, chi nhánh, khoá sổ về `cua-hang`; đảo chỗ gọi đơn online | `cua-hang` chỉ gọi nền |
| CM-5 (KT-0.3a) | **Một cổng ghi tồn**: `lockStock`, `takeStock`, `putBackSale`, kiểm kê, chuyển kho, trả hàng. Là KHO-2b ở [31](31-LANE2B-CHUNG-TU-KHO-TIEN.md) | Hai bảng tồn chỉ còn một nơi ghi |
| CM-6 (KT-0.3b) | Trạng thái gửi Kế toán ghi qua hàm của `ban-hang` | `kiot_sale` chỉ còn một khoang ghi |
| CM-7 | Dời khách, điểm, khuyến mại về `khach`; hàng, giá, bản lưu giá về `hang-gia` | Hai khoang không gọi lên trên |
| CM-8 | Dời phần QR chốt đơn, lịch sử mua về `ban-hang` | Số chỗ gọi ngược lớp bằng 0 |
| CM-9 | Thay dần đọc thẳng bảng bằng hàm đọc hoặc view của chủ. Mỗi PR một cặp khoang, làm khi có việc chạm tới | Số chỗ đọc chéo chỉ giảm |

CM-1, CM-2 và CM-5 phải xong trước `mua-hang`. CM-7 tới CM-9 không chặn module mới.

Nợ được phép giữ, có mức và hạn:

| Nợ | Mức hôm nay | Đích | Hạn |
|---|---:|---:|---|
| Chỗ gọi ngược lớp | 187 | 0 | Trước cổng S3 |
| Chỗ ghi chéo khoang | 17 | 0 | Hai bảng tồn: trước `mua-hang`. Còn lại: trước cổng S3 |
| Chỗ đọc thẳng bảng khoang khác | 279 (còn 243 sau khi dời mã) | chỉ giảm | Cặp nào về 0 mới được xét tách |
| Thao tác khai đọc mà có ghi | 2 | 0 | CM-4 |
| Mã chạy ngoài mã băm của `kiot` | 229 tệp | 0 | UNKNOWN: phụ thuộc cách biên dịch module, [50, mục 3.6](50-KIEN-TRUC-MODULE.md#36-xung-đột-phải-giải) |

Người chịu trách nhiệm từng dòng: UNKNOWN, ghi vào `CLAIMS.md` khi nhận việc. Còn nợ thì không ghi PM-02 của `kiot` là đạt.

## 7. Module thử đầu tiên

**Chọn `chuoi`, lát "mẫu cửa hàng"**: một bảng mẫu, các thao tác tạo, sửa, xem, lưu trữ.

| Vì sao | |
|---|---|
| Rủi ro thấp | Không chạm quầy, tồn, tiền. Tắt đi không ai mất việc |
| Không phải chờ | Chỉ cần lõi 0.9.18. Không cần nhóm đơn vị, nhiều cửa hàng (LOI-1 tới LOI-5) |
| Thử đủ vòng đời | Có bảng, migration, quyền, màn: đủ cho PM-01 tới PM-06 |
| Có thể đem đi | Lát này không cần `kiot`, nên có cơ hội cài thử ở open-ketoan và ứng dụng mẫu của lõi (PM-10) |

Nó **không** chứng minh phần khó nhất: ghi tồn của `kiot` từ module khác trong cùng giao dịch. Vì vậy lát thử thứ hai là `mua-hang`, phần nhận hàng, sau CM-5. Nếu lát này trượt, dừng việc thêm module có ghi tồn và xem lại thiết kế cổng.

Không chọn `noi-ke-toan` làm thử đầu: nó ở lớp trên nên dễ tách nhất trong mã cũ, nhưng đang giữ hàng đợi chứng từ thật.

## 8. Lối lui

| Loại thay đổi | Lối lui | Giới hạn |
|---|---|---|
| PR dời mã (CM-2 tới CM-8) | Hoàn tác PR, phát hành lại. Không đổi bảng nên dữ liệu không bị ảnh hưởng | Mỗi PR tự đứng được; không gộp dời mã với đổi luật |
| Cổng ghi tồn (CM-5) | như trên | Trước và sau khi phát hành, so tổng chuyển động với số tồn từng kho; lệch thì hoàn tác |
| Module mới ở một cửa hàng | Tắt module ở cửa hàng đó. Dữ liệu giữ nguyên, quầy bán tiếp | Cửa hàng chưa có dòng cấu hình thì module mặc định bật: phải ghi trạng thái tắt trước khi phát hành |
| Nâng phiên bản module | **Lõi không có lệnh hạ phiên bản** (LOI-11). Khôi phục bản sao lưu | Khôi phục làm mất giao dịch sau lúc sao lưu. Vì vậy migration của P9 chỉ thêm, không xoá hay đổi nghĩa cột |

## 9. Câu hỏi cho chủ dự án

| Mã | Câu hỏi | Đề xuất | Hệ quả | Chặn gì |
|---|---|---|---|---|
| V2-B-1 | Giữ năm module trong P9, còn mười phần của `kiot` chỉ là khoang, đúng không? | Đồng ý | `kiot` chưa xin chứng nhận mang đi được. Nếu đòi mười module ngay: phải chuyển 102 bảng đang có dữ liệu, sửa đường thanh toán, và P9 dài thêm; chưa ước lượng | Chốt nhóm module ở bảng điểm |
| V2-B-2 | Sau P9, tách `noi-ke-toan` rồi `hoa-don` thành module riêng? | Đồng ý về thứ tự; quyết khi số đọc chéo của hai khoang về 0 | Cửa hàng không nối Kế toán sẽ không phải cài phần đó. Cần thêm tên module mới, ngoài bốn tên đã duyệt | Không chặn P9 |
| V2-B-3 | Chọn `chuoi` (mẫu cửa hàng) làm module thử đầu tiên và để chứng minh mang đi được? | Đồng ý. Khớp câu V2-A-4 | Phần ghi tồn chéo module chỉ được chứng minh ở lát `mua-hang` sau đó | Lát KT-1 |
