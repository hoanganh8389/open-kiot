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

## Bổ sung 26/12/2026 — bốn chế độ và luật cắt chuyển (SR-Q3, Q5, Q6, Q9)

<!-- [2026-12-26 11:28 PM Johnny Chu - Chu Hoàng Anh] SR-0 — chủ dự án chốt SR-Q1…Q9 ngày 26/12 -->

Theo brief "Seamless POS Replacement" và [11-seamless-replacement](../research/11-seamless-replacement.md) §2; chủ dự án đồng ý đề xuất:

1. **Bốn chế độ** gắn vào trạng thái: Shadow = `shadow`; Parallel = nhiều cửa hàng ở trạng thái khác nhau cùng lúc, mỗi cửa hàng một người ghi; Replacement = `frozen → kiot`; Rollback = `rollback`. Một cửa hàng không bao giờ có hai app cùng bán thật.
2. **Công tắc một người ghi đặt ở cả hai phía Kế toán (SR-Q3):** module `pos` từ chối ghi cho cửa hàng đã chuyển (K1) **và** cửa nạp chỉ nhận nguồn được gán cho chi nhánh, có ngày hiệu lực (K2), để chứng từ gửi muộn sau rollback bị giữ chờ, không ghi. Hai việc này ở open-ketoan; Kiot không sửa.
3. **Điều kiện bật Kiot (SR-Q5):** ca Open POS đóng và hàng chờ `cho_ghi_so` của cửa hàng = 0 (đã chốt ngày) — bắt buộc.
4. **Trả / đổi hàng chéo app (SR-Q6):** chỉ app đang ghi được trả / đổi; đơn của app kia chỉ đọc.
5. **Khung một người ghi ở Kiot trước (SR-Q9):** bảng `kiot_cutover` của Kiot; đưa lên lõi khi có app thứ hai cần (C-SR-7).
