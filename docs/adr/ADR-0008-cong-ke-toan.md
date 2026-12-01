# ADR-0008 — Cổng kế toán: `AccountingPort` + `KetoanApiAdapter`

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 A08 — đề xuất. -->

| | |
|---|---|
| Trạng thái | **Chấp nhận** — 2026-12-01 (chủ dự án chốt theo [CAU-HOI-P0](../phases/CAU-HOI-P0.md)) |
| Brief | A08, §6.1 |
| Bằng chứng | [sources/E §1](../research/sources/E-ketoan-platform-okt-cake.md), [sources/C §5](../research/sources/C-open-pos-backend-bridge.md) |
| Liên quan | CONFLICTS C-03, C-04, C-05 |

## Quyết định

1. **Port** `AccountingPort` (thuần, trong `packages/retail-kernel`): `preflight(doc)`, `submit(docs[])`, `status(docKeys[])`, `tenantInfo()`. Domain bán không biết HTTP.
2. **Adapter MVP** `KetoanApiAdapter` gọi API thật đang chạy:
   - `POST /api/v1/documents/batch` (≤ 200; lấy 100 như bridge), `POST /api/v1/intake/preflight {save:false}`, `GET /api/v1/documents?search=`, `GET /api/v1/tenant`.
   - Header `X-Api-Key: kt_…` (khoá tenant thường, lưu bằng `secrets`). **Không** dùng `okti_` + `X-OKT-Blog` (gắn blog WP). **Không** dùng khoá app cho tới khi C-04 được chốt.
3. **Khoá chứng từ:** `docKey = doc_ref` = `kiot.sale:<ULID>` / `kiot.sale_return:<ULID>` (< 160 ký tự). `version` tăng khi nội dung đổi **trước** khi ghi sổ; sau khi ghi sổ chỉ sửa bằng trả hàng / đảo. Băm nội dung trên JSON chuẩn tắc, sắp khoá.
4. **Tiền trên dây:** `payments[]` trong `sale` cho phần thu tại quầy (khớp `ban-hang.json`). Thu nợ sau đó dùng `customer_payment`. Một khoản tiền không bao giờ đi hai đường. Đổi hàng dùng `offsets[{docKey, amount}]` trên `sale` mới. `sale_return.payments` là tiền trả thật.
5. **Kiểm trước khi gửi** (vì Kế toán không kiểm hết): Σ dòng = tổng; trước thuế + thuế = tổng; Σ payments + Σ offsets = tổng cần thu (theo chính sách bán nợ); `qty` đổi sang number đúng vòng tròn.
6. **Máy trạng thái giao** (thuần, có vector test):
   `queued → sending → {pending | posted | unchanged→(giữ trạng thái đã biết) | accepted_error | rejected_retryable | rejected_blocked | unknown_timeout}`;
   `pending → posted | accepted_error | cancelled` (kéo trạng thái định kỳ);
   `unknown_timeout → sending` (gửi lại **cùng** docKey + version);
   cờ `paused` theo shop không đổi trạng thái chứng từ.
   Phân loại: HTTP 400 → `rejected_blocked` (cần sửa ánh xạ); 401 / 403 → tạm dừng shop + cảnh báo; 409 phiên bản thấp → `rejected_blocked` + điều tra; 5xx / mạng → `rejected_retryable` với lùi luỹ thừa có jitter + ngắt mạch theo shop (mẫu 2/4/8/15 phút của bridge).
7. **Selfcheck kết nối** theo tinh thần SC-0…12: cấu hình, `GET /tenant` khớp, quyền khoá, ánh xạ phương thức / thuế / chi nhánh / kho / lý do, preflight 5 đơn thật, tuổi hàng đợi, lệch giờ. Chạy theo cặp tenant, không theo blog.
8. Khi shared delivery của lõi (S002-4 / S002-7b) có test thật và hợp đồng Chấp nhận, thay transport **không đổi domain**.

## Hệ quả

- Chế độ ghi sổ mặc định của Ketoan là `approve`, nên UI Kiot coi `pending` là bình thường, chỉ cảnh báo khi > 24 giờ.
- G06, G12–G16 là test bắt buộc của P4.
