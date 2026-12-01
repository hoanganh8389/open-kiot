# 00 — Chỉ mục nguồn (P0)

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 — chỉ mục nguồn của đợt kiểm kê đầu tiên; mọi tài liệu research trỏ về đây. -->

Ngày kiểm: **2026-12-01**. Tất cả repo đọc **chỉ đọc**, không sửa. Repo private được mở bằng `gh` (tài khoản chủ dự án). Repo đang có người làm dở trên máy (nhánh tính năng) được đọc qua ảnh chụp `git archive origin/main`, không checkout lại.

## 1. Repo và commit

| Repo | Commit đã đọc | Ngày commit | Cách đọc | Vai trò với Open-Kiot |
|---|---|---|---|---|
| `hoanganh8389/open-pos` (private) | `38c0e824` (main) | 2026-12-01 14:19 | clone `d:\projects\ref-open-pos` | Nguồn nghiệp vụ POS: PHP (đường cũ) + React POS (đường hiện hành) |
| `hoanganh8389/open-pos-backend` (private, plugin `tgs_shop_management`) | `0db92873` (main) | 2026-12-01 14:23 | clone `d:\projects\ref-open-pos-backend` | Danh mục, giá, ĐVT, sổ `local_ledger*`, cờ `tgs_catalog_source` |
| `hoanganh8389/open-ketoan-bridge` | `928fc58` (main) | 2026-12-01 14:21 | clone `d:\projects\ref-open-ketoan-bridge` | Hợp đồng POS → Kế toán đang chạy (mapper, docKey, hàng đợi, selfcheck) |
| `hoanganh8389/open-silk` (open-core) | `74cc12d` (main) + release **v0.7.7** | 2026-12-01 20:51 | `git archive origin/main` + `gh release list` | Lõi `@bizcity/*` |
| `hoanganh8389/open-ketoan` | `bc8fa950` (main) | 2026-12-01 17:30 | `git archive origin/main` | Chủ sổ kế toán; API nhận `sale` / `sale_return`; module `pos` đang nhận đơn React |
| `hoanganh8389/bizcity-platform` | `9db07f6` (main) | 2026-12-01 14:27 | `git archive origin/main` | Chuẩn cấp hệ `BIZCITY-*`, bộ kiểm |
| `hoanganh8389/bizcity-open-setup` | `f6eb063` (main) | 2026-12-01 14:22 | `git archive origin/main` | Chương trình OKT (ADR-OKT-1, SC-0…12), Site Manager |
| `hoanganh8389/open-cake` | `89cf459` (main) | 2026-12-01 14:23 | thư mục `d:\projects\open-cake` (đang ở main) | Chủ `contact_id`, gửi `order_request` |
| `hoanganh8389/bizcity-open-kiot` (cũ, private) | `db0b7c2` (main) | 2026-11-17 | không dùng làm mã gốc | Đã dừng theo D001-17 (ADR-OKT-1). Không kế thừa mã |
| Brief nhiệm vụ | — | 2026-12-01 | [docs/brief/](../brief/) | Đầu vào của chủ dự án |

## 2. Báo cáo chi tiết (bằng chứng file:line)

Năm báo cáo kiểm kê nằm nguyên văn trong [sources/](sources/). Viết bằng tiếng Anh và giữ nguyên để không lệch trích dẫn. Các tài liệu 01–04 tóm tắt lại bằng tiếng Việt và trỏ về đây.

| Mã | Phạm vi | Tệp |
|---|---|---|
| A | open-pos: PHP checkout, tiền/thuế, trả hàng, ghi sổ, hàng rào ghi (write fence) | [sources/A-open-pos-php.md](sources/A-open-pos-php.md) |
| B | open-pos: React POS, `@tgs/pos-core`, API, chế độ dự phòng, ma trận tái dùng | [sources/B-open-pos-react.md](sources/B-open-pos-react.md) |
| C | open-pos-backend (lược đồ, danh mục, giá) + open-ketoan-bridge (mapper, hàng đợi, SC) | [sources/C-open-pos-backend-bridge.md](sources/C-open-pos-backend-bridge.md) |
| D | open-silk: gói, release, khung app, view framework, document spine, outbox, master data | [sources/D-open-silk.md](sources/D-open-silk.md) |
| E | open-ketoan API, chuẩn bizcity-platform, chương trình OKT, Open-Cake order_request | [sources/E-ketoan-platform-okt-cake.md](sources/E-ketoan-platform-okt-cake.md) |

Quy ước trích dẫn: `A:<file>:<dòng>` nghĩa là file trong repo của báo cáo A, tại commit ở bảng trên.

## 3. Loại bằng chứng

| Nhãn | Nghĩa |
|---|---|
| **CODE+TEST** | Đã đọc mã và có test chạy trong repo nguồn |
| **CODE** | Đã đọc mã, không thấy test |
| **CONTRACT** | Tài liệu hợp đồng / chuẩn ở trạng thái Chấp nhận / Ổn định |
| **DRAFT** | Tài liệu ở trạng thái Nháp / Đề xuất |
| **PROPOSED** | Đề xuất của tài liệu này, chưa ai duyệt |
| **TBD—SOURCE** | Không tìm thấy trong nguồn được cấp; không suy đoán |

## 4. Giới hạn đã biết của đợt kiểm

- Không chạy được test PHP của open-pos / backend / bridge (phần lớn cần LocalWP + DB thật). Mọi số liệu golden lấy từ **mã test và chú thích có số cụ thể**, chưa chạy lại.
- Các plugin ngoài repo nhưng giữ luật lõi **không có trong nguồn**: `tgs_selling_policy` (khuyến mại), `tgs_loyalty_points`, `thanh-toan-chuyen-khoan` (QR), `tgs-viettel-invoice`, `tgs_permission_system`, `tgs-bc-tk` → **TBD—SOURCE**.
- Module `pos` bên trong open-ketoan (nơi React POS đang ghi đơn) mới được đọc phần công thức tiền (`modules/pos/api/domain/order.ts`); kiểm lại giá / khuyến mại phía máy chủ → **TBD—SOURCE**, việc P0-R2 trong [BACKLOG](../phases/BACKLOG.md).
- Lược đồ MySQL thật trên production (cột thừa từ migration bị chú thích bỏ) → **TBD—SOURCE** (C: R-X14).
