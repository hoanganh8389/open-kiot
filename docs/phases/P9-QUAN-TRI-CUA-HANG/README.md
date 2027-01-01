# P9 · Quản trị cửa hàng và chuỗi
<!-- [2027-01-01 11:20 AM Johnny Chu - Chu Hoàng Anh] P9-0 — mục lục phase, thứ tự đọc, trạng thái; chờ duyệt, chưa viết mã -->

Đưa phần quản trị của `open-pos-backend` (plugin `tgs_shop_management`) vào Open-Kiot, chạy được từ một cửa hàng tới chuỗi 10.000 cửa hàng, trong **một repo, một bản cài**.

<!-- [2027-01-01 11:33 AM Johnny Chu - Chu Hoàng Anh] P9-B — trạng thái sau khi duyệt nhóm B -->
**Trạng thái: chủ dự án đã duyệt tám quyết định nền (nhóm B) ngày 01/01/2027.** Chưa có mã sản phẩm nào của P9. Chưa bài nghiệm thu nào đạt. Câu C7 đã mở cho đợt nền (01/01/2027) <!-- [2027-01-01 04:56 PM Johnny Chu - Chu Hoàng Anh] P9-C7 -->; các đợt sau vẫn chờ. Cùng ngày, tài liệu được nâng theo bản V2 của chủ dự án; 18 câu hỏi mới ở trang 70, nhóm E.

## Đọc theo thứ tự

| # | Trang | Trả lời câu gì | Ai nên đọc |
|---|---|---|---|
| 1 | [70 · Câu hỏi cần quyết](70-CAU-HOI-CHU-DU-AN.md) | Cần chốt gì để bắt đầu | Chủ dự án, đọc trước |
| 2 | [00 · Kế hoạch](00-KE-HOACH.md) | Làm gì, theo thứ tự nào, khi nào được đi tiếp | Mọi người |
| 3 | [10 · Hiện trạng và kiểm kê](10-HIEN-TRANG-VA-KIEM-KE.md) | Nguồn có gì, thiếu gì, đếm thế nào | Mọi người |
| 4 | [Đặc tả quản trị cửa hàng](../../dac-ta-nghiep-vu/QUAN-TRI-CUA-HANG.md) | Màn hình và luật nghiệp vụ, có hình minh hoạ | Chủ dự án, người làm L1 |
| 5 | [20 · Lane 1](20-LANE1-CUA-HANG-VA-CHUOI.md) | Cửa hàng, chuỗi, người dùng, quyền | Người làm L1, nhóm lõi |
| 5a | [21 · Danh tính và ai được sửa](21-DINH-DANH-VA-THAM-QUYEN.md) | Mỗi loại dữ liệu có mã gì, nơi nào được sửa, khi nào chuyển chủ | Người làm L1, L3, nhóm lõi, nhóm Kế toán |
| 5b | [22 · Thao tác hai chiều](22-THAO-TAC-HAI-CHIEU.md) | Mở cửa hàng, cấp quyền từ Kiot hoặc Kế toán đi từng bước ra sao | Chủ dự án, người làm màn |
| 6 | [30 · Lane 2A](30-LANE2A-DANH-MUC-GIA-DOI-TAC.md) | Hàng, giá, thuế, khách, nhà cung cấp | Người làm L2A |
| 7 | [31 · Lane 2B](31-LANE2B-CHUNG-TU-KHO-TIEN.md) | Nhận hàng, kho, thu chi, báo cáo | Người làm L2B |
| 8 | [40 · Lane 3](40-LANE3-KE-TOAN-VA-CHUYEN-DOI.md) | Nối Kế toán, chuyển từ hệ cũ | Người làm L3, nhóm Kế toán |
| 8a | [41 · Chứng từ và ngày cửa hàng](41-CHUNG-TU-VA-NGAY-CUA-HANG.md) | Đơn bán đi tới sổ thế nào, cổng chốt ngày còn thiếu gì | Chủ dự án, kế toán, người làm L3 |
| 9 | [50 · Kiến trúc module](50-KIEN-TRUC-MODULE.md) | Chia module, lõi có gì, ai sửa tệp nào | Mọi người viết mã |
| 9a | [51 · Chia module theo nghiệp vụ](51-CHIA-MODULE-THEO-NGHIEP-VU.md) | Mỗi bảng, mỗi thao tác thuộc phần nào; cắt theo thứ tự nào | Mọi người viết mã |
| 9b | [52 · Kế thừa lõi](52-KE-THUA-LOI.md) | Lõi có gì, Kiot đang tự làm trùng gì | Mọi người viết mã |
| 10 | [60 · Nghiệm thu và tải](60-NGHIEM-THU-VA-TAI.md) | Đạt là thế nào, đo tải ra sao | Mọi người viết mã |
| 11 | [61 · Bằng chứng và bộ kiểm](61-BANG-CHUNG-VA-BO-KIEM.md) | Lượt chạy nào được tính điểm, cách chặn bằng chứng giả | Mọi người viết mã |

Danh sách máy đọc được: [kiem-ke/](kiem-ke/). Bảng điểm: [BACKEND-PARITY](../../nghiem-thu/BACKEND-PARITY.md), [điểm module và hành trình](../../nghiem-thu/PORTABLE-MODULE-SCOREBOARD.md).

## Khi hai trang nói khác nhau

Theo [00 · Kế hoạch, mục 3](00-KE-HOACH.md#3-các-điểm-đã-thống-nhất-giữa-các-lane). ADR đã duyệt đứng trên mọi trang ở đây.
