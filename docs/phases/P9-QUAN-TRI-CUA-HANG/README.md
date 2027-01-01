# P9 · Quản trị cửa hàng và chuỗi
<!-- [2027-01-01 11:20 AM Johnny Chu - Chu Hoàng Anh] P9-0 — mục lục phase, thứ tự đọc, trạng thái; chờ duyệt, chưa viết mã -->

Đưa phần quản trị của `open-pos-backend` (plugin `tgs_shop_management`) vào Open-Kiot, chạy được từ một cửa hàng tới chuỗi 10.000 cửa hàng, trong **một repo, một bản cài**.

**Trạng thái: tài liệu chờ chủ dự án duyệt.** Chưa có mã sản phẩm nào của P9. Chưa bài nghiệm thu nào đạt. Gộp tài liệu này vào `main` không phải là duyệt làm.

## Đọc theo thứ tự

| # | Trang | Trả lời câu gì | Ai nên đọc |
|---|---|---|---|
| 1 | [70 · Câu hỏi cần quyết](70-CAU-HOI-CHU-DU-AN.md) | Cần chốt gì để bắt đầu | Chủ dự án, đọc trước |
| 2 | [00 · Kế hoạch](00-KE-HOACH.md) | Làm gì, theo thứ tự nào, khi nào được đi tiếp | Mọi người |
| 3 | [10 · Hiện trạng và kiểm kê](10-HIEN-TRANG-VA-KIEM-KE.md) | Nguồn có gì, thiếu gì, đếm thế nào | Mọi người |
| 4 | [Đặc tả quản trị cửa hàng](../../dac-ta-nghiep-vu/QUAN-TRI-CUA-HANG.md) | Màn hình và luật nghiệp vụ, có hình minh hoạ | Chủ dự án, người làm L1 |
| 5 | [20 · Lane 1](20-LANE1-CUA-HANG-VA-CHUOI.md) | Cửa hàng, chuỗi, người dùng, quyền | Người làm L1, nhóm lõi |
| 6 | [30 · Lane 2A](30-LANE2A-DANH-MUC-GIA-DOI-TAC.md) | Hàng, giá, thuế, khách, nhà cung cấp | Người làm L2A |
| 7 | [31 · Lane 2B](31-LANE2B-CHUNG-TU-KHO-TIEN.md) | Nhận hàng, kho, thu chi, báo cáo | Người làm L2B |
| 8 | [40 · Lane 3](40-LANE3-KE-TOAN-VA-CHUYEN-DOI.md) | Nối Kế toán, chuyển từ hệ cũ | Người làm L3, nhóm Kế toán |
| 9 | [50 · Kiến trúc module](50-KIEN-TRUC-MODULE.md) | Chia module, lõi có gì, ai sửa tệp nào | Mọi người viết mã |
| 10 | [60 · Nghiệm thu và tải](60-NGHIEM-THU-VA-TAI.md) | Đạt là thế nào, đo tải ra sao | Mọi người viết mã |

Danh sách máy đọc được: [kiem-ke/](kiem-ke/). Bảng điểm: [BACKEND-PARITY](../../nghiem-thu/BACKEND-PARITY.md).

## Khi hai trang nói khác nhau

Theo [00 · Kế hoạch, mục 3](00-KE-HOACH.md#3-các-điểm-đã-thống-nhất-giữa-các-lane). ADR đã duyệt đứng trên mọi trang ở đây.
