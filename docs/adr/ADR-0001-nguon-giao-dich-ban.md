# ADR-0001 — Nguồn giao dịch bán: PostgreSQL của Open-Kiot, một transaction + outbox

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 A01 — đề xuất. -->

| | |
|---|---|
| Trạng thái | **Chấp nhận** — 2026-12-01 (chủ dự án chốt theo [CAU-HOI-P0](../phases/CAU-HOI-P0.md)) |
| Brief | A01, §2.1, §4.4 |
| Liên quan | [ADR-0002](ADR-0002-so-van-hanh-ban-le.md), [ADR-0008](ADR-0008-cong-ke-toan.md), [CONFLICTS C-01](../research/CONFLICTS.md) |

## Bối cảnh

- Luật P-0 ý 4 / I-3 / R-OKT-CONN-11: quầy phải bán được khi Kế toán tắt; chứng từ gửi **sau commit**, không gửi trong transaction bán.
- Thực tế từ 2026-11-26: React POS ghi đơn thẳng vào module `pos` của open-ketoan. Shop không có kết nối nhận trang 503. Dự phòng ghi sổ WP bằng tiền tính ở máy khách (A F1–F4; B S1).
- Đường PHP cũ đúng tinh thần (ghi sổ cục bộ trước), nhưng bridge bắt bằng cách ngửi SQL, hàng đợi là tệp, không cùng transaction (C R-X6, R-X7).

## Quyết định

1. Open-Kiot có **một đường bán duy nhất**: action `kiot.sale.confirm` (`defineAction`, `idempotency:'required'`) ghi trong **một transaction PostgreSQL**: đầu phiếu, dòng, thanh toán, chuyển động kho vận hành, phiên bản chứng từ (`documentSpine`) và **outbox** (`emitEvent(trx)`).
2. Sau COMMIT, worker (`startEventRuntime` + subscriber) gửi chứng từ sang Ketoan. **Không có HTTP tới Ketoan trong transaction đang giữ khoá.**
3. `sale_status` (nghiệp vụ) và `accounting_status` (giao chứng từ) là **hai trục riêng**. `sale_confirmed` không có nghĩa `posted`.
4. Không port đường dự phòng ghi sổ từ máy khách; không chạy song song hai đường bán.

## Hệ quả

- Kế toán tắt: quầy vẫn bán, outbox bền, gửi bù khi Kế toán bật lại.
- Khoá chống trùng phía máy chủ là `action_requests` của lõi; phía UI phải giữ **một khoá cho một ý định trả tiền** (web-shell mặc định sinh khoá mới mỗi lần gọi — D §4).
- Không đụng production cũ; đường module `pos` của Ketoan dừng theo từng shop khi chuyển đổi ([ADR-0010](ADR-0010-chuyen-doi-tung-shop.md)).

## Kiểm (định nghĩa xong)

- G08, G10, G11, G12, G13, G30 trong [tests/golden/README.md](../../tests/golden/README.md) chạy trên PostgreSQL thật.
- Test lỗi chen ngang: tắt Ketoan giữa ca, bật lại sau N đơn → N chứng từ, 0 thiếu, 0 trùng.
