# Bảng điểm quản trị cửa hàng (nguồn open-pos-backend)

<!-- Sinh bằng: node tools/kiem-nang-luc-quan-tri.mjs --write. Không sửa tay. -->

Nguồn `hoanganh8389/open-pos-backend@1a5050ff`. Bảng này **không** cộng vào [bảng điểm máy bán](POS-PARITY.md): hai nguồn khác nhau.

| Chỉ số | Kết quả |
|---|---|
| Bề mặt nguồn đã gán năng lực | 748 / 748 (100.0%) |
| Hàm nguồn đã gán, tính theo tệp | 2205 / 2205 (100.0%) |
| Năng lực tính vào mẫu số | 233 |
| Trong đó đã xếp việc phải làm | 174 |
| Năng lực đã chạy có bằng chứng | **0 / 233 (0.0%)** |
| Thiếu mã nguồn để đối chiếu (vẫn tính vào mẫu số) | 20 |
| Đề xuất bỏ, chờ chủ dự án duyệt (vẫn tính vào mẫu số) | 39 |

"Đã gán" nghĩa là đã có dòng năng lực và cách xử lý, chưa phải đã chuyển. `REUSE_EXISTING` cũng chỉ được tính điểm khi có lượt chạy đối chiếu với nguồn này.

| Lane | Nhóm | Năng lực | `REUSE_EXISTING` | `PORT` | `ADAPT_CORE` | `UPSTREAM_FIX` | `PROPOSE_NOT_APPLICABLE` | `SOURCE_BLOCKED` | Đã chạy |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| L1 | API và WooCommerce | 4 |  |  | 2 |  | 2 |  | 0 |
| L1 | Chuỗi và cửa hàng | 10 |  | 2 | 8 |  |  |  | 0 |
| L1 | Cài đặt | 7 | 2 | 3 |  |  | 2 |  | 0 |
| L1 | Khung màn và bảng điều khiển | 10 | 2 | 3 | 3 |  | 2 |  | 0 |
| L1 | Màn của plugin vệ tinh | 9 |  |  |  |  |  | 9 | 0 |
| L1 | Người dùng và quyền | 6 | 2 | 1 | 2 |  | 1 |  | 0 |
| L1 | Nhật ký | 4 | 2 | 1 |  | 1 |  |  | 0 |
| L1 | Thông báo, đào tạo, tệp mẫu | 4 | 1 | 1 |  |  | 1 | 1 | 0 |
| L1 | Thương hiệu và in tem | 4 | 1 | 3 |  |  |  |  | 0 |
| L2A | Dọn nền | 2 |  |  |  |  | 2 |  | 0 |
| L2A | Giá | 6 | 1 | 3 |  |  | 2 |  | 0 |
| L2A | Khuyến mại | 5 | 3 |  |  |  |  | 2 | 0 |
| L2A | Khách hàng | 6 | 2 | 2 |  |  | 2 |  | 0 |
| L2A | Mặt hàng | 14 | 2 | 7 | 1 |  | 4 |  | 0 |
| L2A | Nhà cung cấp | 5 |  | 3 |  |  | 1 | 1 | 0 |
| L2A | Nhóm hàng | 4 | 2 | 1 |  |  | 1 |  | 0 |
| L2A | Nhập xuất Excel | 8 |  | 6 | 1 |  | 1 |  | 0 |
| L2A | Thuế | 3 | 2 | 1 |  |  |  |  | 0 |
| L2A | Thẩm quyền | 3 |  | 1 | 2 |  |  |  | 0 |
| L2A | Đơn vị tính | 1 | 1 |  |  |  |  |  | 0 |
| L2B | Bán và khách trả | 6 | 4 | 1 |  |  | 1 |  | 0 |
| L2B | Báo cáo | 8 | 4 | 1 | 2 |  |  | 1 | 0 |
| L2B | Chuyển kho | 5 | 2 | 2 | 1 |  |  |  | 0 |
| L2B | Kho và kế hoạch hàng | 8 | 4 | 3 |  |  |  | 1 | 0 |
| L2B | Lô và mã định danh | 11 | 2 | 3 | 4 |  | 1 | 1 | 0 |
| L2B | Nhận hàng và mua hàng | 12 |  | 6 | 2 |  | 4 |  | 0 |
| L2B | Nhập từ Excel | 6 |  | 3 | 2 |  | 1 |  | 0 |
| L2B | Sổ chứng từ chung | 10 | 1 | 2 | 5 |  | 2 |  | 0 |
| L2B | Thu chi | 5 | 2 | 3 |  |  |  |  | 0 |
| L2B | Xuất, huỷ, điều chỉnh | 7 | 4 | 3 |  |  |  |  | 0 |
| L3 | Chuyển đổi | 6 |  | 4 |  |  | 2 |  | 0 |
| L3 | Chuẩn hàng hoá trước khi đẩy | 2 |  | 2 |  |  |  |  | 0 |
| L3 | Chép danh mục về cửa hàng | 3 |  | 3 |  |  |  |  | 0 |
| L3 | Di sản HTSoft | 6 |  |  |  |  | 2 | 4 | 0 |
| L3 | Hạ tầng WordPress | 3 |  |  |  |  | 3 |  | 0 |
| L3 | Khoá sổ | 3 | 1 | 2 |  |  |  |  | 0 |
| L3 | Kết nối Kế toán | 2 | 2 |  |  |  |  |  | 0 |
| L3 | Mã phiếu kế thừa | 4 | 3 | 1 |  |  |  |  | 0 |
| L3 | Nguồn danh mục | 9 |  | 2 | 5 |  | 2 |  | 0 |
| L3 | Ánh xạ mã sang Kế toán | 2 |  | 1 | 1 |  |  |  | 0 |
