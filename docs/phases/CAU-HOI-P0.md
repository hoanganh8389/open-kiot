# Câu hỏi chốt P0 — phương án cụ thể

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0-R1 — danh sách câu hỏi cần chủ dự án chốt trước P1; mỗi câu có phương án và đề xuất. -->

Trả lời bằng cách ghi chữ cái vào cột **Chốt** (hoặc ghi phương án khác). Câu đã chốt sẽ chuyển ADR liên quan sang "Chấp nhận". Câu 1–4 **chặn P1**; câu còn lại chặn phase ghi ở cột cuối.

| # | Câu hỏi | Phương án | Đề xuất | Chốt | Chặn |
|---|---|---|---|---|---|
| 1 | **Module `pos` trong open-ketoan** (React đang ghi đơn vào đây) là gì với Open-Kiot? (C-01) | **A.** Đường chuyển tiếp: shop nào sang Kiot thì module `pos` dừng cho shop đó; dần bỏ.<br>**B.** Giữ song song lâu dài: shop cũ dùng module `pos`, shop mới dùng Kiot.<br>**C.** Kiot không có DB riêng, gọi module `pos` làm backend (trái "Kế toán tắt quầy vẫn bán"). | **A** | | P1 |
| 2 | **Tiền thu tại quầy gửi Kế toán thế nào?** (C-03) | **A.** `payments[]` nằm trong chứng từ `sale` (như `ban-hang.json`); thu nợ về sau mới dùng `customer_payment`.<br>**B.** Như bridge cũ: `sale.payments = []`, mỗi phiếu thu là một `customer_payment` riêng.<br>**C.** Cờ theo shop, chọn A hoặc B. | **A** | | P4 |
| 3 | **Dạng docKey** gửi Kế toán (C-04, Q-01) | **A.** `docKey = doc_ref` = `kiot.sale:<ULID>`, dùng khoá tenant `kt_` (đúng SPINE; khoá app chờ Ketoan nới regex).<br>**B.** `kiot:<chi nhánh>:sale:<số phiếu>` (dạng Ketoan gợi ý, dùng được khoá app ngay; lệch SPINE).<br>**C.** Giữ dạng cũ `btsoft:{blog}:sale:{id}` để liên tục với sổ. | **A** | | P1 (lược đồ) |
| 4 | **Cách bóc VAT / làm tròn** (C-06, ADR-0011) — cần Kế toán trưởng | **A.** Như module `pos` của Ketoan: mỗi dòng `gross = round(giá × SL − CK)`, `trước thuế = round(gross / (1 + t))`, `thuế = gross − trước thuế`; làm tròn từng dòng rồi cộng. Đã khớp mọi mẫu cũ + `ban-hang.json`.<br>**B.** Như JS POS cũ: tròn đơn giá trước thuế về đồng, thuế gánh phần dư.<br>**C.** Như mapper React: đơn giá trước thuế 4 số lẻ. | **A** | | P2 |
| 5 | **Huỷ đơn đã xác nhận** (Q-02; nguồn cũ không có) | **A.** Chỉ huỷ trong ca, **trước khi** gửi Kế toán, quyền quản lý cửa hàng; đã gửi thì phải làm trả hàng.<br>**B.** Huỷ lúc nào cũng được; Kiot gửi `documents/cancel` (Ketoan chỉ đặt "Chờ huỷ", kế toán duyệt).<br>**C.** Không có huỷ, mọi sửa bằng trả hàng. | **A** | | P3 |
| 6 | **Thanh toán QR** (Q-03; PHP và React làm khác nhau) | **A.** Như React: tạo đơn "chờ trả", xác nhận khi cổng báo đã nhận tiền.<br>**B.** Như PHP: chưa ghi đơn cho tới khi trả xong; QR hết hạn 300 giây.<br>**C.** MVP: QR là phương thức thường, thu ngân nhập mã giao dịch và xác nhận tay; tích hợp cổng QR tự động sau MVP. | **C** | | P3 |
| 7 | **Bill Z** (hàng không gửi thuế, quà sữa < 24 tháng) (Q-04) | **A.** Một đơn bán ở Kiot; dòng Z được đánh dấu; khi gửi Kế toán tách thành chứng từ chính + chứng từ `internalOnly`.<br>**B.** Hai đơn như cũ (mã `<mã>Z`, phiếu con).<br>**C.** Bỏ bill Z. | **A** | | P3 |
| 8 | **Khuyến mại** (Q-05; luật ở plugin ngoài repo) | **A.** MVP chỉ giảm giá tay + quà tặng; khuyến mại tự động là phase sau.<br>**B.** Gọi `POST /policies/evaluate` của Ketoan như React.<br>**C.** Đưa engine `pos-core/promo` lên máy chủ Kiot. | **A** | | P3 |
| 9 | **Hoá đơn điện tử (Viettel)** (Q-06) | **A.** Kế toán phát hành từ chứng từ `sale`.<br>**B.** Kiot tích hợp Viettel trực tiếp.<br>**C.** Ngoài MVP; MVP chỉ ghi thông tin người mua trên đơn, hướng dài hạn là A. | **C** | | P5 |
| 10 | **Mô hình tenant** (ADR-0004) | **A.** Một shop = một tenant (theo SPINE / P-0); chuỗi = nhiều tenant trong một instance.<br>**B.** Một tenant nhiều shop, shop là chi nhánh trong cây `branches` (lệch chuẩn hiện hành, phải sửa chuẩn trước). | **A** | | P1 |
| 11 | **Chép mã React POS** (repo open-pos không khai giấy phép) (L-1) | **A.** Cho phép chép sang open-kiot theo GPL-2.0-or-later.<br>**B.** Chỉ dùng làm đặc tả, viết lại. | **A** | | P3 |
| 12 | **Giấy phép open-kiot** | **A.** GPL-2.0-or-later (như open-cake, open-ketoan).<br>**B.** MIT (như các kit OpenSilk). | **A** | | công khai repo |
| 13 | **Ngoại tuyến trong MVP** (ADR-0007) | **A.** Chỉ chịu được Kế toán tắt; trình duyệt mất kết nối máy chủ thì báo rõ, giữ giỏ, gửi lại cùng khoá.<br>**B.** MVP có luôn bán ngoại tuyến trên máy (hàng đợi IndexedDB, số phiếu tạm). | **A** | | P3 |
| 14 | **Tồn âm** (ADR-0009) | **A.** Mặc định chặn khi thiếu tồn, cấu hình theo shop cho phép âm.<br>**B.** Mặc định cho phép âm, chỉ cảnh báo. | **A** | | P3 |
| 15 | **Pin lõi** (ADR-0003) | **A.** open-silk v0.7.7 bây giờ; lên 0.8 (zod 4) bằng PR riêng khi phát hành.<br>**B.** Chờ 0.8 rồi mới bắt đầu P1. | **A** | | P1 |
