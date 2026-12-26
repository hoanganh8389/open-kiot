# Hợp đồng của Open-Kiot

<!-- [2026-12-26 09:37 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — mở thư mục hợp đồng; mọi tệp ở đây là PROPOSED cho tới khi có ADR Chấp nhận và test -->

Thư mục giữ hợp đồng dữ liệu Kiot trao với hệ khác (BACKLOG "Tài liệu thiết kế còn nợ", `docs/phases/BACKLOG.md:97`). Tệp nháp không phải quyết định: luật đã chốt vẫn nằm ở `docs/adr/`.

| Tệp | Nội dung | Trạng thái |
|---|---|---|
| [ACCOUNTING-PORT-v0-DRAFT.md](ACCOUNTING-PORT-v0-DRAFT.md) | Ranh giới sở hữu, ánh xạ `kiot.sale` / `kiot.sale_return` → chứng từ intake Open-Kế toán, bảng trạng thái giao, thử lại, một người ghi, Store Day | PROPOSED |
| [ACCOUNTING-PORT-v0-SEQUENCE.md](ACCOUNTING-PORT-v0-SEQUENCE.md) | Sơ đồ tuần tự quote → confirm → worker → Kế toán → trạng thái về Kiot | PROPOSED |

Quy ước:

- Mỗi khẳng định có `repo@sha7:file:line`; chưa thấy nguồn ghi `UNKNOWN` hoặc `TBD—SOURCE` (`AGENTS.md:21`).
- Mốc nguồn đọc ngày 26/12/2026: open-kiot `49cdb73`, open-ketoan `f17bb61`, open-silk `1fd75d9` (release v0.9.15), open-ketoan-bridge `6138e4b`, open-pos `4fe8adb`.
- Không có test nào được chạy khi viết các tệp này (không có `node_modules`): mọi test nhắc tới là TEST-EXISTS.
- Hợp đồng chỉ thành "Chấp nhận" khi: ADR liên quan sửa xong, câu Q-R0-x chặn đã có trả lời, mapper P4-1 có vector test chạy được.
