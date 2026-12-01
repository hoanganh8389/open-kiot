# ADR-0007 — Phạm vi ngoại tuyến

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 A07 — đề xuất. -->

| | |
|---|---|
| Trạng thái | **Chấp nhận** — 2026-12-01 (chủ dự án chốt theo [CAU-HOI-P0](../phases/CAU-HOI-P0.md)) |
| Brief | A07, §7 "Điều cần phân biệt", G26 |

## Bối cảnh

- Dự phòng của React POS chỉ chạy trong tab đã mở. Không có service worker phục vụ vỏ React, nên không khởi động được khi mất mạng. Dự phòng ghi sổ từ tiền tính ở máy khách (B §5, S1, S9).

## Quyết định

1. **MVP bắt buộc:** Kế toán tắt / chậm / lỗi thì máy chủ Open-Kiot vẫn bán (ADR-0001).
2. **MVP không hỗ trợ:** trình duyệt mất kết nối hoàn toàn tới máy chủ Open-Kiot. Màn bán báo rõ "mất kết nối máy chủ — chưa bán được", giữ giỏ trong IndexedDB. Khi có lại kết nối, bấm trả lại **cùng khoá**.
3. Ngoại tuyến cho máy bán (hàng đợi bền IndexedDB, phát lại có thứ tự, số phiếu tạm, chống trùng bằng khoá ý định) là phase riêng **P-OFF**, mở khi có số đo nhu cầu thật và test riêng. Không bao giờ ghi sổ từ tiền tính ở máy khách.

## Kiểm

- G26: test xác nhận màn bán báo đúng và không mất giỏ; gửi lại cùng khoá ra một đơn.
