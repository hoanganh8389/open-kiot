# ROADMAP — Open-Kiot 2.0

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 — lộ trình P0–P8 sau kiểm kê nguồn; trạng thái theo bằng chứng, không theo phần trăm cảm tính. -->

Nguyên tắc: mỗi phase chia thành PR nhỏ, mỗi PR có lệnh test và bằng chứng. "Xong" = tệp và test có trong repo + lệnh chạy lại được + PostgreSQL thật + kiểm chuẩn + người dùng thao tác thử + exit code. Chi tiết PR: [BACKLOG](BACKLOG.md).

## Trạng thái hiện tại (2026-12-01)

| Phase | Tên | Trạng thái | Bằng chứng |
|---|---|---|---|
| **P0** | Kiểm kê nguồn & chốt canon | **Bản nháp xong, chờ review** | `docs/research/*`, `docs/adr/*` (11 ADR Đề xuất), `tests/golden/*`, `node tests/conformance/selfcheck.mjs` → PASS |
| P1 | Khởi tạo trên OpenSilk | Chưa bắt đầu (**chặn bởi review P0**) | — |
| P2 | Danh mục & mô hình bán lẻ | Chưa | — |
| P3 | Checkout một cửa hàng | Chưa | — |
| P4 | Cổng kế toán | Chưa | — |
| P5 | Trả hàng & ca / két | Chưa | — |
| P6 | Đơn từ Open-Cake | Chưa (chặn: ORDER-FLOW còn nháp, nơi nhận là đường WP) | — |
| P7 | Cấp phát / nhiều shop / vận hành | Chưa (chặn: Open-Setup chưa có API cho app TS) | — |
| P8 | Chuyển đổi / bóng / thí điểm | Chưa | — |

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
