# 00-CANON — luật của open-kiot

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] INIT — luật R-KIOT-*; nguồn gốc ở docs/research và ADR. -->

Luật repo không được nới canon chung và chuẩn bizcity-platform. Mọi luật có nguồn ở ADR hoặc research.

| Mã | Luật | Nguồn |
|---|---|---|
| R-KIOT-1 | Bán là một transaction PostgreSQL: đơn + dòng + thanh toán + chuyển động kho + phiên bản chứng từ + outbox. Không HTTP sang app khác bên trong | ADR-0001 |
| R-KIOT-2 | `sale_status` và `accounting_status` là hai trục; `pending` ≠ `posted` | ADR-0001, ADR-0008 |
| R-KIOT-3 | Sổ vận hành chỉ thêm, một hàm nhập; sửa bằng chứng từ đảo / trả | ADR-0002 |
| R-KIOT-4 | Tiền: bigint / chuỗi thập phân, `numeric(18,2)`; SL `numeric(18,4)` theo ĐVT nhỏ nhất; một hàm `priceLine` | ADR-0011 |
| R-KIOT-5 | Một shop = một tenant; pháp nhân thuộc sổ Kế toán; `blog_id` chỉ là tham chiếu ngoài | ADR-0004 |
| R-KIOT-6 | Danh mục mỗi trục một chủ (`local` / `ketoan`); mất kết nối không tự đổi chủ; dòng bán chụp lại giá / thuế / ĐVT | ADR-0005 |
| R-KIOT-7 | Màn bán giữ một khoá chống trùng cho một ý định trả tiền, gửi lại đúng khoá | ADR-0006 |
| R-KIOT-8 | Không ghi sổ từ tiền do máy khách tính; máy chủ luôn tính lại | KB-SALE-02; 03 S1 |
| R-KIOT-9 | Một người ghi chứng từ kế toán cho mỗi shop tại mỗi thời điểm | ADR-0010 |
| R-KIOT-10 | Không tự tạo `item_id` / `contact_id`; mã lạ thì từ chối, không đoán | KB-DM-03, KB-DM-04 |

## Sửa X ⇒ sửa Y

| Sửa | Phải cập nhật |
|---|---|
| Công thức tiền | ADR-0011, `tests/golden/*`, selfcheck |
| Hợp đồng gửi Kế toán | ADR-0008, `docs/contracts/`, fixture `ketoan/` liên quan |
| Bảng / migration | ERD (`docs/architecture/30-*` khi có), selfcheck RLS |
| Quyền mới | `bizcity.authz.json` cùng PR |
