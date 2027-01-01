# 70 · Câu hỏi cần chủ dự án quyết
<!-- [2027-01-01 11:20 AM Johnny Chu - Chu Hoàng Anh] P9-0 — gom câu hỏi của các lane, tách câu chặn và câu theo đề xuất -->

Các lane nêu 56 câu, nhiều câu trùng nhau. Dưới đây tách thành ba nhóm. Đồng ý hết một nhóm thì chỉ cần trả lời "nhóm C theo đề xuất".

## A. Cần trả lời ngay, không chờ P9

| Mã | Câu hỏi | Vì sao gấp | Đề xuất |
|---|---|---|---|
| A1 | Hàng đang khai thuế 8% chuyển sang mức nào từ 01/01/2027? | Hệ cũ ghi mức 8% chỉ dùng tới 31/12/2026. Kiot chưa có hạn cho mức thuế nên vẫn bán 8% và không nhắc | Nhờ kế toán xác nhận văn bản hiện hành. Phần mềm nhắc và có nút đổi hàng loạt, không tự đổi |

Nguồn: Q-L2A-3.

## B. Chặn việc bắt đầu

| Mã | Câu hỏi | Đề xuất | Nếu chọn khác | Chặn |
|---|---|---|---|---|
| B1 | Đưa chuỗi, vùng và "một người nhiều cửa hàng" vào lõi open-backend? | Có. Kế toán dùng chung được | Để ở Kiot thì nhanh hơn, nhưng thành hệ tài khoản thứ hai | Mọi màn chuỗi |
| B2 | Mỗi chuỗi có một "văn phòng chuỗi" là đơn vị riêng, không bán hàng? | Có | Phải đổi luật tách dữ liệu của lõi, rủi ro hơn | Chuỗi, giá chung, báo cáo chuỗi |
| B3 | Giá và hàng của chuỗi giữ ở đâu? | Giá chung một chỗ; cửa hàng chỉ nhận mặt hàng mình bán | Chép hết về từng cửa hàng: dễ làm, nhưng đổi một giá phải ghi tới 20.000 dòng | L2A-19, 20 |
| B4 | Đơn mua lập ở đâu? | Ở Kế toán. Cửa hàng nhận, đếm, trả hàng; chạy một mình thì nhận không cần đơn | Lập cả ở Kiot: hai nơi cùng giữ giá mua và công nợ | Mọi PR nhận hàng |
| B5 | Dùng khoá chung theo chuỗi để nối Kế toán? | Có cho chuỗi; cửa hàng lẻ giữ khoá riêng. Phải sửa ADR-0008 | Cấp và xoay 10.000 khoá | Nối hàng loạt |
| B6 | Chia thêm bốn module, tên thao tác và quyền riêng? | Có. `kiot.*` giữ nguyên | Dồn vào `kiot`: không tắt được phần nào theo cửa hàng | Module mới đầu tiên |
| B7 | Duyệt danh sách bỏ 39 mục? | Duyệt. Chủ yếu là phần riêng của WordPress, HTSoft, công cụ dọn dữ liệu cũ | Mục không duyệt chuyển thành việc phải làm | Cổng S0 |
| B8 | 46 màn thuộc plugin khác: có lấy được mã nguồn không? | Ưu tiên nhân viên, cây chi nhánh, phân quyền, mua hàng, báo cáo | Không có mã thì làm mới theo mô tả, và **không** nói là giống bản cũ | Nói "đủ 100%" |

Nguồn: B1 = Q-L1-1, Q-KT-5 · B2 = Q-L1-2, Q-KT-2 · B3 = Q-L2A-1 · B4 = Q-L2B-1 · B5 = Q-L3-1 · B6 = Q-KT-3, Q-KT-4 · B7 = Q-L1-10 và các lane · B8 = Q-L1-11, Q-L2B-8, Q-L3-10.

Danh sách 39 mục: lọc `PROPOSE_NOT_APPLICABLE` trong [kiem-ke/](kiem-ke/); mỗi dòng có lý do. Nên đọc kỹ ba mục: bỏ nối WooCommerce (QTCH-L1-044), không có công tắc hạn dùng (QTCH-L2A-009), không lập đơn mua ở cửa hàng (QTCH-L2B-002).

## C. Cần trước khi qua từng cổng

| Mã | Câu hỏi | Đề xuất | Cần trước |
|---|---|---|---|
| C1 | Cửa hàng trong chuỗi được đặt giá riêng không? | Mặc định không; trụ sở bật cho từng nơi | L2A-20 |
| C2 | Quản vùng vào cửa hàng được sửa hay chỉ xem? | Chỉ xem; muốn sửa thì giao thêm vai | P9-L1-14 |
| C3 | Đình chỉ rồi còn nhận khách trả hàng không? | Không. Ca đang mở vẫn đóng được, chứng từ vẫn gửi hết | P9-L1-16 |
| C4 | Khuôn mã cửa hàng? | Chữ thường, số, gạch ngang, 3–30 ký tự; mã cũ giữ ở cột riêng | P9-L1-12 |
| C5 | Đơn bán trước ngày nối có gửi sang Kế toán không? | Mặc định không; người có quyền chọn ngày lùi | L3-K02 |
| C6 | Ai cấp bản Kế toán thử có hai đơn vị? | Dựng riêng, dữ liệu giả | L3-K03, cổng S2 |
| C7 | Lệnh tạm dừng 28/12 có mở cho P9 không? | Mở từ S1, sau khi trọn bộ test xanh trên lõi 0.9.18 | Cổng S1 |
| C8 | Không tìm thấy "Phase-049". Dùng chuẩn nào? | `BIZCITY-MODULE-v1` và 12 cổng của APR100 | Chấm B17, B18 |
| C9 | Số đơn mỗi ngày thật, máy đo, mức trễ chấp nhận được? | Lấy số 30 ngày của hệ cũ; máy đo riêng; 95% dưới 5 phút | Nấc 1.000 |
| C10 | Đơn vị chưa có giá: tự tính hay không bán? | Giữ cách tự tính, hiện rõ "giá tính ra", cho phép tắt | L2A-08, 18 |
| C11 | Hai cửa hàng khác pháp nhân có chuyển hàng cho nhau không? | Đợt đầu chỉ cùng pháp nhân | CH-1 |
| C12 | Ai duyệt nối Kế toán thay cho nhiều cửa hàng? | Hai người: người lập và người duyệt | L3-K13 |
| C13 | Khách trả hàng mua ở hệ cũ sau khi chuyển? | Kiot nhận, trỏ về chứng từ cũ | L3-K17 |

Nguồn: C1 = Q-L2A-2 · C2 = Q-L1-4 · C3 = Q-L1-3 · C4 = Q-L1-6 · C5 = Q-L3-3 · C6 = Q-L3-9, Q-KT-12 · C7 = Q-KT-11 · C8 = Q-KT-1 · C9 = Q-KT-8, 9, 10, Q-L3-8 · C10 = Q-L2A-12 · C11 = Q-L2B-4 · C12 = Q-L3-2 · C13 = Q-L3-5.

## D. Các câu còn lại

Không chặn việc bắt đầu. Đề xuất và hệ quả nằm ở cuối từng trang lane: [20, mục 11](20-LANE1-CUA-HANG-VA-CHUOI.md), [30, mục 14](30-LANE2A-DANH-MUC-GIA-DOI-TAC.md), [31, mục 13](31-LANE2B-CHUNG-TU-KHO-TIEN.md), [40, mục 14](40-LANE3-KE-TOAN-VA-CHUYEN-DOI.md), [50, mục 7](50-KIEN-TRUC-MODULE.md), [60, mục 7](60-NGHIEM-THU-VA-TAI.md).
