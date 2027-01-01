# ROADMAP — Open-Kiot 2.0

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 — lộ trình P0–P8 sau kiểm kê nguồn; trạng thái theo bằng chứng, không theo phần trăm cảm tính. -->

Nguyên tắc: mỗi phase chia thành PR nhỏ, mỗi PR có lệnh test và bằng chứng. "Xong" = tệp và test có trong repo + lệnh chạy lại được + PostgreSQL thật + kiểm chuẩn + người dùng thao tác thử + exit code. Chi tiết PR: [BACKLOG](BACKLOG.md).

## Trạng thái hiện tại (2027-01-01)

<!-- [2027-01-01 11:21 AM Johnny Chu - Chu Hoàng Anh] P9-0 -->

<!-- [2026-12-29 01:12 AM Johnny Chu - Chu Hoàng Anh] TICH-HOP-12 -->

| Phase | Tên | Trạng thái | Bằng chứng |
|---|---|---|---|
| **P0** | Kiểm kê nguồn & chốt canon | **Xong** — chủ dự án chốt 2026-12-01 | `docs/research/*`, 11 ADR Chấp nhận, `tests/golden/*`, selfcheck PASS |
| **P1** | Khởi tạo trên OpenSilk | **Đã có**; lõi nay là 0.9.18 (#317), lượt ở cột bên chạy trên lõi 0.9.17 | lượt `20261228T173624496Z-5a3847f94b38f63d` |
| P2 | Danh mục & mô hình bán lẻ | **Đã có** danh mục, giá, thuế, định mức | [bảng điểm](../nghiem-thu/POS-PARITY.md) |
| P3 | Checkout một cửa hàng | **Đã có** bán, thu tiền, in bill, khuyến mại, voucher, điểm; tám PR bán khi mất mạng (#305–#312) đã gộp, công tắc mặc định tắt | [bảng điểm](../nghiem-thu/POS-PARITY.md) |
| P4 | Cổng kế toán | **Đã có mã.** Bộ thử thường dùng Kế toán giả lập; có bộ 10 ca với Kế toán thật cho một cửa hàng, mới chạy tay ở máy phát triển | [bảng điểm](../nghiem-thu/POS-PARITY.md) |
| P5 | Trả hàng & ca / két | **Đã có** ca, két, trả, đổi, sổ quỹ, chuyển kho | [bảng điểm](../nghiem-thu/POS-PARITY.md) |
| P6 | Đơn từ Open-Cake | Chưa (chặn: ORDER-FLOW còn nháp, nơi nhận là đường WP) | — |
| P7 | Cấp phát / nhiều shop / vận hành | Chưa (chặn: Open-Setup chưa có API cho app TS) | — |
| P8 | Chuyển đổi / bóng / thí điểm | Chưa | — |
| **P9** | [Quản trị cửa hàng và chuỗi](P9-QUAN-TRI-CUA-HANG/README.md) (nguồn open-pos-backend) | **Đã duyệt nhóm B, mở C7 cho đợt nền 01/01/2027** <!-- [2027-01-01 04:56 PM Johnny Chu - Chu Hoàng Anh] P9-C7 -->; đang làm đợt nền. Gồm phần nhiều cửa hàng của P7 và chuyển đổi của P8 | [bảng điểm](../nghiem-thu/BACKEND-PARITY.md): 0 năng lực đã chạy |

## Định hướng đã chốt (2026-12-01)

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0-R1 — chủ dự án chốt 15 câu theo đề xuất; ưu tiên standalone, sẵn sàng đồng bộ open-ketoan theo chuẩn open-silk. -->

**Standalone trước:** một shop cài Open-Kiot là bán được ngay, không cần Open-Ketoan. Danh mục `local` (`@bizcity/catalog`), tiền / thuế / ca / trả hàng đầy đủ trên DB của Kiot.

**Sẵn sàng đồng bộ từ ngày đầu** (theo chuẩn open-silk, không phải làm lại khi nối Kế toán):

| # | Bất biến | Chuẩn / cơ chế lõi |
|---|---|---|
| S-1 | Mỗi mặt hàng có `item_id` ULID cục bộ; khi nối Kế toán thì **ràng buộc muộn** với `item_id` của Ketoan qua `entity_links`; dòng chưa ràng buộc không được gửi sổ | SPINE R-SPINE-9, `entity_links` |
| S-2 | Chủ dữ liệu ghi trong `data_authority` (trục `item`, `uom`, `price`, `tax`, `partner`) = `local`; chuyển sang `ketoan` là đổi chủ có nhật ký, không viết lại bảng | ADR-0005, `data_authority` |
| S-3 | Mã dùng đúng khuôn của chủ sổ ngay từ đầu: thuế `KCT/R00/R05/R08/R10`, phương thức `TM/CK/QR/POS/VOUCHER/CONGNO/DOI_TRU`, `branch_code` `^[A-Z0-9_.-]{1,20}$`, khách vãng lai `KHACH-LE` | MASTER-DATA, SPINE §2 |
| S-4 | Mọi đơn bán / trả là chứng từ `kiot.sale:<ULID>` có `version` + `content_hash` và có sự kiện outbox **ngay cả khi chưa cấu hình Kế toán** (`accounting_status = not_configured`); bật kết nối là gửi bù được | ADR-0001, `documentSpine`, `emitEvent` |
| S-5 | Tiền / SL theo khuôn hợp đồng Ketoan (`amountBeforeTax`, `taxAmount`, `qty` theo ĐVT nhỏ nhất); mapper `sale` có test đối chiếu `ban-hang.json` từ P2 | ADR-0008, ADR-0011 |
| S-6 | Không bảng nào tự chế cho thứ lõi đã có (catalog, outbox, chứng từ, quyền, cài đặt, bí mật) | ADR-0003 |

Thứ tự vì thế: P2 làm danh mục `local` trước, bản sao `ketoan` (P2-4) đứng sau lát dọc standalone; P4 bật gửi.

## Phụ thuộc

```text
P0 ─► P1 ─► P2 ─┬─► P3 ─┐
                │       ├─► LÁT DỌC (P3a + P4a) ─► P4 ─► P5 ─► P8
                └───────┘                          │
                                                   ├─► P6 (cần ORDER-FLOW Chấp nhận + nơi nhận trung lập)
                                                   └─► P7 (cần API cấp phát ở open-setup)
```

## Lát dọc chiến lược (brief §8.1) — cổng trước mọi mở rộng

**Một shop, một mặt hàng có VAT, một lần thanh toán, một chứng từ kế toán, một biên nhận, một trace.** Gồm P2-1 (động cơ tiền) + P2-2 (danh mục local tối thiểu) + P3-1…P3-3 + P4-1…P4-3. Đạt khi:

1. Bán từ màn React trên DB POS thật; xác nhận trả về `sale_id` ngay cả khi Ketoan đã tắt.
2. Bật Ketoan → worker gửi → UI hiện `pending` (chế độ `approve`) rồi `posted` khi kế toán ghi.
3. Đối chiếu `docKey@version`, tiền, thuế, phương thức.
4. Gửi lặp 100 lần cùng khoá → 0 đơn / biên nhận / bút toán thêm.
5. Bấm một mã đi được: biên nhận → sale → chuyển động kho → chứng từ kế toán / trạng thái.

Chưa đạt lát dọc thì không mở P5, P6, P7.

## Mốc tham chiếu bên ngoài

- Hạn thuế: mã `8` cũ phải đổi thành `R08` trước **2026-12-31** (OKT 10-ROADMAP). Open-Kiot gửi `R08` ngay từ đầu.
- Thí điểm hệ cũ (chương trình OKT) M4: 18–29/01/2027, scoreboard 57,6% / ngưỡng 72,5%. Open-Kiot **không** chen vào lịch này; P8 chỉ mở sau lát dọc + P5.
