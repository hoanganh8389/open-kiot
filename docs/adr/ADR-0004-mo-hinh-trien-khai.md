# ADR-0004 — Mô hình triển khai: instance, tenant, shop, sổ

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 A04 — đề xuất. -->

| | |
|---|---|
| Trạng thái | **Đề xuất** — 2026-12-01 |
| Brief | A04, §1.1, §6.3–6.4, ràng buộc 7 |
| Liên quan | [CONFLICTS C-02, C-12](../research/CONFLICTS.md) |

## Bối cảnh

- Chuẩn (SPINE §2, canon NC-004, open-silk AGENTS:18): `tenant ↔ blog_id` một-một; chuỗi cửa hàng = nhiều tenant; chi nhánh / kho là cây `branches` trong tenant.
- P-0: pháp nhân thuộc **sổ (book)** của Kế toán, không suy từ `tenant_id`; mô hình triển khai phải **khai báo**, không đoán (bizcity / chain / single).
- Lõi: một DB cho mỗi app mỗi instance; nhiều site theo Host.

## Quyết định

1. **Instance** = một PostgreSQL + một vai DB `kiot_app` (không superuser, RLS có hiệu lực).
2. **Một shop bán = một tenant** trong instance Kiot. Chuỗi = nhiều tenant trong cùng instance khi cùng chủ vận hành.
3. Mỗi tenant Kiot ghép với **đúng một** tenant Ketoan qua cấu hình kết nối (khoá `kt_` lưu bằng `secrets` của lõi). Selfcheck kiểm `GET /api/v1/tenant` khớp mã đã xác nhận; trùng / sai thì **dừng gửi** shop đó, vẫn bán.
4. Bảng ánh xạ tường minh `kiot_external_ref(source_system, source_instance, entity_type, external_id) → id nội bộ`, UNIQUE. Ghi `legacy_installation_id`, `blog_id`, id phiếu cũ, `tgs_site_code`. **Không bao giờ** lấy tenant hay pháp nhân từ `blog_id`.
5. `deployment_profile` (`bizcity | chain | single`) là cấu hình bắt buộc của instance.
6. `tenant_id`, `shop_id` không bao giờ nhận từ trình duyệt; lấy từ phiên đăng nhập.

## Hệ quả

- Khớp với SPINE và P-0, nên CONFLICTS C-02 không cần đổi chuẩn.
- Open-Setup chưa có API cấp phát cho app TS: trước P7, instance dựng bằng docker compose + migration; P7 mở việc ở open-setup.

## Phải xác minh

- Khi một shop WP cũ chuyển sang Kiot: tenant Ketoan giữ nguyên (sổ không đổi), chỉ đổi người gửi.
