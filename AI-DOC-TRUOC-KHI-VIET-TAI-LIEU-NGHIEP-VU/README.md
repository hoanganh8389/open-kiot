# AI đọc trước khi viết tài liệu nghiệp vụ

<!-- [2026-12-14 08:36 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC-CORE — cùng một khuôn cho mọi repo, bản gốc ở open-silk; repo này chỉ khai nguồn riêng -->

Dành cho ChatGPT, Claude và trợ lý AI khác khi người dùng đưa link repo này và xin **tài liệu nghiệp vụ**, đặc tả, flow, mockup. Mở lần lượt từng trang rồi mới viết:

| Bước | Mở trang | Lấy gì |
|---|---|---|
| 1 | https://raw.githubusercontent.com/hoanganh8389/open-silk/main/skills/business-specification/KHUON.md | **Bắt buộc.** Bảng 20 mục, bảng "Nguồn nằm ở repo nào", khối `silk_handoff`. Chép đủ 20 tiêu đề vào bản nháp trước, rồi mới điền |
| 2 | https://raw.githubusercontent.com/hoanganh8389/open-silk/main/skills/business-specification/SKILL.md | Những điều bắt buộc (tiếng Anh; tài liệu vẫn viết bằng ngôn ngữ của người dùng) |
| 3 | https://raw.githubusercontent.com/hoanganh8389/open-kiot/main/docs/research/02-retail-business-canon.md | Luật nghiệp vụ bán lẻ đã tổng hợp |
| 4 | https://raw.githubusercontent.com/hoanganh8389/open-kiot/main/docs/phases/ROADMAP.md | Phần nào đã chạy, phần nào dự kiến |
| 5 | https://github.com/hoanganh8389/open-kiot/tree/main/docs/adr | Quyết định đã chốt; mở ADR liên quan |
| 6 | https://raw.githubusercontent.com/hoanganh8389/open-kiot/main/docs/silk/index.json | Silk của repo này; có thể còn trống |
| 7 | https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/docs/silk/index.json | **Khi yêu cầu có tiền, hàng hoặc công nợ:** Silk kế toán, kho, giá ở open-ketoan |

Công cụ web trả về bản tóm tắt mà chưa thấy đủ 20 tên mục thì mở lại trang ở bước 1 và hỏi: "Chép nguyên bảng 20 mục, đủ 20 dòng".

Trước khi gửi, đếm lại: đủ 20 tiêu đề đúng thứ tự · mỗi `FR` có `UAT`, viết đủ từng mã · mockup có ca bình thường, thiếu dữ liệu, không đủ quyền · hai bảng điểm ở mục 17 và 18 · khối chữ `silk_handoff:` ở mục 20.

Phần chưa có màn hay chưa có mã trong repo này thì ghi là chưa có, không mượn màn của repo khác làm hiện trạng.
