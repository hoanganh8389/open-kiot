# 70 · Câu hỏi cần chủ dự án quyết
<!-- [2027-01-01 11:20 AM Johnny Chu - Chu Hoàng Anh] P9-0 — gom câu hỏi của các lane, tách câu chặn và câu theo đề xuất -->

Các lane nêu 56 câu, nhiều câu trùng nhau. Dưới đây tách thành ba nhóm. Đồng ý hết một nhóm thì chỉ cần trả lời "nhóm C theo đề xuất".

## A. Cần trả lời ngay, không chờ P9

| Mã | Câu hỏi | Vì sao gấp | Đề xuất |
|---|---|---|---|
| A1 | Hàng đang khai thuế 8% chuyển sang mức nào từ 01/01/2027? | Hệ cũ ghi mức 8% chỉ dùng tới 31/12/2026. Kiot chưa có hạn cho mức thuế nên vẫn bán 8% và không nhắc | Nhờ kế toán xác nhận văn bản hiện hành. Phần mềm nhắc và có nút đổi hàng loạt, không tự đổi |

Nguồn: Q-L2A-3.

<!-- [2027-01-01 01:04 PM Johnny Chu - Chu Hoàng Anh] P9-THUE — chủ dự án trả lời A1: 10% từ 01/01/2027 -->
**Chủ dự án trả lời ngày 01/01/2027: từ 01/01/2027 là 10%.** Hiểu là hàng đang khai 8% (`R08`) chuyển sang 10% (`R10`). Hàng 0%, 5% và không chịu thuế giữ nguyên.

| Việc | Kiot hôm nay |
|---|---|
| Đổi mức thuế | Sửa từng mặt hàng ở màn Thuế suất mặt hàng. Chưa có nút đổi hàng loạt; nhập tệp chỉ thêm mới (LOI-9) |
| Giá khách trả | Giá đã gồm thuế nên **không tự tăng**. Lon 430.000 đồng: thuế từ 31.852 lên 39.091, phần trước thuế từ 398.148 xuống 390.909 |
| Trả hàng của đơn cũ | Tính theo mức ghi trên đơn cũ, không bị đổi theo |
| Kế toán | Vẫn nhận chứng từ 8% sau ngày này, chỉ cảnh báo |

Kiot chưa có ai dùng (chủ dự án, 01/01/2027), nên ba câu dưới đã đóng:

| Mã | Câu hỏi | Kết quả | Nếu chọn khác |
|---|---|---|---|
| A2 | Giá bán giữ nguyên hay tăng theo thuế? | Giá gốc là giá trước thuế ([ADR-0013](../../adr/ADR-0013-gia-goc-truoc-thue.md)); lập bảng giá mới để cửa hàng duyệt | Giữ giá khách trả: phần cửa hàng nhận giảm khoảng 1,8% |
| A3 | Làm công cụ đổi hàng loạt ngay, tách khỏi P9? | **Không làm.** Chưa có dữ liệu thật; đổi thuế theo ngày nằm trong GIA-1 | — |
| A4 | Đơn đã bán 8% trong ngày 01/01/2027 xử thế nào? | Không có đơn thật nào | — |

<!-- [2027-01-01 01:26 PM Johnny Chu - Chu Hoàng Anh] P9-GIA -->
**Chủ dự án yêu cầu ngày 01/01/2027:** khai giá từ trước thuế theo mặt hàng chuẩn, rồi mới tới thuế, khuyến mại, voucher, quà và ghi sổ; không lấy giá cuối đã gồm thuế làm đơn giá gốc. Đã duyệt cùng ngày. Cũng đã chốt: voucher cửa hàng là giảm giá, voucher đổi điểm là hình thức thanh toán. Làm tròn 500 đồng (GIA-Q3) và điểm chỉ dùng trong cùng sổ (GIA-Q5) cũng đã duyệt. Còn GIA-Q4 chờ kế toán trưởng ký: [ADR-0013](../../adr/ADR-0013-gia-goc-truoc-thue.md). Lưu ý: bảng giá của Kế toán hôm nay cũng lưu giá đã gồm thuế nên phải sửa cả hai repo.

## B. Chặn việc bắt đầu: đã quyết
<!-- [2027-01-01 11:33 AM Johnny Chu - Chu Hoàng Anh] P9-B — chủ dự án duyệt cả nhóm B theo đề xuất -->

**Chủ dự án duyệt B1–B8 theo cột Đề xuất, ngày 01/01/2027.** Hai điểm còn mở:

- B8: thứ tự ưu tiên đã duyệt, nhưng chưa nhận được mã nguồn nào. 20 năng lực vẫn là `SOURCE_BLOCKED`.
- Quyết định này không mở lệnh tạm dừng 28/12 (C7) và chưa trả lời nhóm A, C, D.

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

Danh sách 39 mục đã duyệt bỏ: lọc `PROPOSE_NOT_APPLICABLE` trong [kiem-ke/](kiem-ke/); mỗi dòng có lý do. Ba mục đáng chú ý: bỏ nối WooCommerce (QTCH-L1-044), không có công tắc hạn dùng (QTCH-L2A-009), không lập đơn mua ở cửa hàng (QTCH-L2B-002).

## C. Cần trước khi qua từng cổng

| Mã | Câu hỏi | Đề xuất | Cần trước |
|---|---|---|---|
| C1 | Cửa hàng trong chuỗi được đặt giá riêng không? | Mặc định không; trụ sở bật cho từng nơi | L2A-20 |
| C2 | Quản vùng vào cửa hàng được sửa hay chỉ xem? | **Đã duyệt 01/01/2027.** Chỉ xem; muốn sửa thì giao thêm vai | P9-L1-14 |
| C3 | Đình chỉ rồi còn nhận khách trả hàng không? | Không. Ca đang mở vẫn đóng được, chứng từ vẫn gửi hết | P9-L1-16 |
| C4 | Khuôn mã cửa hàng? | Chữ thường, số, gạch ngang, 3–30 ký tự; mã cũ giữ ở cột riêng | P9-L1-12 |
| C5 | Đơn bán trước ngày nối có gửi sang Kế toán không? | Mặc định không; người có quyền chọn ngày lùi | L3-K02 |
| C6 | Ai cấp bản Kế toán thử có hai đơn vị? | Dựng riêng, dữ liệu giả | L3-K03, cổng S2 |
| C7 | Lệnh tạm dừng 28/12 có mở cho P9 không? | **Đã mở cho đợt nền 01/01/2027** (BC-1, BC-2, KT-0.4, lượt test trọn bộ, GIA-1, GIA-2) <!-- [2027-01-01 04:56 PM Johnny Chu - Chu Hoàng Anh] P9-C7 -->. Phần sau: mở từ S1, sau khi trọn bộ test xanh trên lõi 0.9.18 | Cổng S1 |
| C8 | Đã thay bằng V2-A-1 ở nhóm E | — | — |
| C9 | Số đơn mỗi ngày thật, máy đo, mức trễ chấp nhận được? | Lấy số 30 ngày của hệ cũ; máy đo riêng; 95% dưới 5 phút | Nấc 1.000 |
| C10 | Đơn vị chưa có giá: tự tính hay không bán? | Giữ cách tự tính, hiện rõ "giá tính ra", cho phép tắt | L2A-08, 18 |
| C11 | Hai cửa hàng khác pháp nhân có chuyển hàng cho nhau không? | Đợt đầu chỉ cùng pháp nhân | CH-1 |
| C12 | Ai duyệt nối Kế toán thay cho nhiều cửa hàng? | Hai người: người lập và người duyệt | L3-K13 |
| C13 | Khách trả hàng mua ở hệ cũ sau khi chuyển? | Kiot nhận, trỏ về chứng từ cũ | L3-K17 |

Nguồn: C1 = Q-L2A-2 · C2 = Q-L1-4 · C3 = Q-L1-3 · C4 = Q-L1-6 · C5 = Q-L3-3 · C6 = Q-L3-9, Q-KT-12 · C7 = Q-KT-11 · C8 = Q-KT-1 · C9 = Q-KT-8, 9, 10, Q-L3-8 · C10 = Q-L2A-12 · C11 = Q-L2B-4 · C12 = Q-L3-2 · C13 = Q-L3-5.

## E. Câu mới sau khi nâng tài liệu theo V2
<!-- [2027-01-01 12:38 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — 18 câu từ bốn lane, xếp theo việc bị chặn -->

Lý do và hệ quả đầy đủ: [61, mục 10](61-BANG-CHUNG-VA-BO-KIEM.md#10-câu-hỏi-cho-chủ-dự-án) · [51, mục 9](51-CHIA-MODULE-THEO-NGHIEP-VU.md#9-câu-hỏi-cho-chủ-dự-án) · [21, mục 11](21-DINH-DANH-VA-THAM-QUYEN.md#11-câu-hỏi-cho-chủ-dự-án) · [41, mục 10](41-CHUNG-TU-VA-NGAY-CUA-HANG.md#10-câu-hỏi-cho-chủ-dự-án).

### E1. Cần trước khi chấm điểm hoặc làm module mới

| Mã | Câu hỏi | Đề xuất | Nếu chọn khác |
|---|---|---|---|
| V2-A-1 | Trọng số 12 cổng lấy từ tệp chủ dự án giao? open-backend chưa có trọng số | Có, làm điểm quản trị của Kiot, không gọi là điểm APR100 | Chờ bản gốc: chưa chấm được |
| V2-A-2 | CI chưa chạy thì lượt chạy lại trên máy thứ hai có tính điểm? | Có, nếu người chạy không viết ca đó; đồng thời mở khoá thanh toán GitHub | Chỉ nhận CI: điểm đứng ở 0 |
| V2-A-3 | Chủ dự án xác nhận quyết định bằng cách nào? | Tự gộp PR của ADR | Người làm gộp hộ: dấu vết yếu |
| V2-A-6 | Dùng một bộ cổng S0–S5? | Có | Cùng tên cổng mà hai nghĩa |
| V2-B-1 | Giữ năm module, mười phần của `kiot` chỉ là khoang? | Có | Mười module ngay: chuyển 102 bảng đang có dữ liệu, sửa đường thanh toán |
| V2-B-3, V2-A-4 | Lấy `chuoi` (mẫu cửa hàng) làm module thử đầu, cũng là module chứng minh cài được ở nơi khác? | Có | Đòi mọi module: cổng PM-10 bị chặn lâu |

### E2. Cần trước khi nối hai ứng dụng

| Mã | Câu hỏi | Đề xuất | Nếu chọn khác |
|---|---|---|---|
| V2-C-1 | Từ lúc nào Kế toán giữ danh sách cửa hàng của chuỗi? | Kiot giữ tới khi Kế toán mở được cửa hàng thật, rồi chuyển một lần | Giao ngay: chuỗi chưa mở được cửa hàng mới |
| V2-C-2 | Đã nối, không có Open Cake: ai giữ hồ sơ khách? | Kiot | Kế toán giữ: mất mạng thì quầy không thêm được khách |
| V2-C-3 | Cửa hàng không dùng WordPress thì ai cấp danh tính? | Kế toán | Bắt buộc WordPress: phải cài thêm một hệ |
| V2-C-4 | Quầy mất mạng bán tiếp bao lâu sau lần kiểm quyền cuối? | **Đã duyệt 01/01/2027.** 12 giờ, chỉ bán và thu tiền | Dài hơn thì rủi ro hơn; ngắn hơn thì quầy phải đóng |
| V2-C-5 | Gỡ nối hẳn thì Kiot được tự quản lại? | Có, hai bên cùng duyệt | Gỡ nối xong không sửa được hàng |

### E3. Cần kế toán cùng xem, trước khi bật chốt ngày

| Mã | Câu hỏi | Đề xuất | Nếu chọn khác |
|---|---|---|---|
| V2-D-1 | Đơn chờ tiền QR có chờ chốt ngày mới vào sổ? | Chủ dự án đồng ý hướng 01/01/2027, **chờ kế toán trưởng ký**: có. Sửa dòng 11 của chính sách 24/12 | Sổ hiện khách nợ trong lúc chờ |
| V2-D-2 | Nguồn đã khai có chốt ngày mà thiếu cấu hình thì giữ hay cho qua? | **Đã duyệt 01/01/2027.** Giữ chờ và báo; quầy vẫn bán | Sổ nhận sớm mà không ai biết |
| V2-D-3 | Giờ cắt ngày đặt ở đâu? | **Đã duyệt 01/01/2027.** Ở Kiot, gửi kèm bảng kê | Quầy phải chờ Kế toán |
| V2-D-4 | Thiếu đơn so với bảng kê thì ai được chốt vượt? | **Đã duyệt 01/01/2027.** Không ai; đơn mất mạng đã khai lý do tính là "muộn" | Ngày đã chốt không còn nghĩa là đủ |

### E5. Chốt thêm về quyền, ngày 01/01/2027
<!-- [2027-01-01 05:41 PM Johnny Chu - Chu Hoàng Anh] P9-CHOT-14 — ba câu về quyền -->

| Câu hỏi | Quyết định | Cần trước |
|---|---|---|
| Kế toán quản vai thì vai riêng ở Kiot còn cho thêm quyền không? | Không. Quyền Kế toán cấp là mức trần | Giao trục vai của cửa hàng thật |
| Đổi nơi quản quyền cần gì? | Xác nhận lại mật khẩu và bên kia đồng ý | Giao trục vai của cửa hàng thật |
| Mã người khi nối nhiều nơi cấp danh tính? | Luôn kèm nơi cấp | Nối WordPress thứ hai |

### E4. Không chặn việc nào

| Mã | Câu hỏi | Đề xuất |
|---|---|---|
| V2-A-5 | Chấm hành trình theo X01–X10 hay UC-01…UC-10 của ADR-0009? | Kiot dùng X, ghi kèm mã UC; Open BA giữ điểm chính thức |
| V2-B-2 | Sau P9 tách phần nối Kế toán rồi hoá đơn thành module? | Có, quyết khi hết chỗ đọc chéo |

## D. Các câu còn lại

Không chặn việc bắt đầu. Đề xuất và hệ quả nằm ở cuối từng trang lane: [20, mục 11](20-LANE1-CUA-HANG-VA-CHUOI.md), [30, mục 14](30-LANE2A-DANH-MUC-GIA-DOI-TAC.md), [31, mục 13](31-LANE2B-CHUNG-TU-KHO-TIEN.md), [40, mục 14](40-LANE3-KE-TOAN-VA-CHUYEN-DOI.md), [50, mục 7](50-KIEN-TRUC-MODULE.md), [60, mục 7](60-NGHIEM-THU-VA-TAI.md).
