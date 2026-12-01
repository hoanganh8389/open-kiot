# ADR-0010 — Chuyển đổi từ hệ cũ: bóng, đối soát, một người ghi cho mỗi shop

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 A10 — đề xuất. -->

| | |
|---|---|
| Trạng thái | **Chấp nhận** — 2026-12-01 (chủ dự án chốt theo [CAU-HOI-P0](../phases/CAU-HOI-P0.md)) |
| Brief | A10, §10 |

## Bối cảnh

Hiện có **hai người ghi tiềm năng** vào sổ Kế toán cho một shop: (a) module `pos` của Ketoan (React), (b) bridge (sổ WP, mặc định tắt theo blog). Open-Kiot sẽ là người ghi thứ ba. Không có khoá nguồn chung giữa ba bên, nên chạy song song sẽ ghi đôi doanh thu.

## Quyết định

1. **Một người ghi cho mỗi shop tại mỗi thời điểm.** Bảng `kiot_cutover(shop, state, writer, since)`: `legacy → shadow → frozen → kiot` (và `rollback`).
2. **Shadow:** Kiot chạy trên dữ liệu staging, so tổng bán / thuế / thanh toán / trả / tồn với hệ cũ hằng ngày. **Cấm** gửi chứng từ thật vào cùng tenant Kế toán.
3. **Cutover theo shop:** khoá ghi quầy cũ trong khoảng ngắn → xác nhận hàng đợi cũ = 0 và module `pos` hết đơn chờ → tắt đường React / module `pos` / bridge **cho shop đó** → bật gửi của Kiot.
4. **Không gian khoá riêng:** Kiot dùng `kiot.*`; khoá cũ (`btsoft:…`, id của module `pos`) không bao giờ được gửi lại. Lịch sử cũ chỉ nhập vào Kiot dạng **chỉ đọc**, có `kiot_external_ref`, không phát chứng từ.
5. **Rollback:** quay về quầy cũ với danh sách đơn đã phát sinh ở Kiot; đơn Kiot đã gửi vẫn do Kiot giữ, không gửi lại từ hệ cũ.

## Phải xác minh

- Cách tắt module `pos` của Ketoan theo từng tenant (cờ / quyền); chưa thấy trong nguồn → **TBD—SOURCE**, việc ở open-ketoan.
