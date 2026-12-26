# R0 — Tổng hợp nghiên cứu OpenKiot từ OpenPOS (26/12/2026)
<!-- [2026-12-26 09:46 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — trang vào của bộ tài liệu R0: kết luận chính, mốc nguồn, mục lục, câu cần chủ -->

Trạng thái: **DRAFT — nghiên cứu, chưa triển khai.** Không có mã sản phẩm nào đổi. Không test nghiệp vụ nào được chạy (không có `node_modules` ở các worktree); `node tests/conformance/selfcheck.mjs` của repo này chạy sau khi viết tài liệu.

## Kết luận chính
1. OpenKiot đã xong lõi bán phía máy chủ (P3-1: quote / confirm một transaction + outbox), nhưng chưa có màn bán, cổng kế toán, hàng đợi, trả hàng, ca, chuyển đổi. Lát dọc kế tiếp là P3-2/3/4 + P4-1…4.
2. OpenPOS đã 100% React và gọi thẳng module `pos` của Open-Kế toán; PHP POS cũ đã gỡ. Mẫu đáng kế thừa nhất là giữ ý định thanh toán bền (một khoá mỗi lần bấm, ghi IndexedDB trước khi gửi) — xem 03 §5.
3. Tiền: OpenPOS và Open-Kế toán tính giống nhau (hoàn 100đ/3 ⇒ 33/33/34; 1.104,6đ VAT 10% ⇒ trước thuế 1.004). **Chỉ OpenKiot lệch** (33/34/33; 1.005). Phải chốt trước khi Kiot gửi chứng từ (Q-R0-2, Q-R0-3).
4. Open-Kế toán chưa có route tra trạng thái theo docKey; cổng Store Day có mã nhưng chưa bật và chưa có chỗ cho `kiot.sale:`. QR đủ tiền không được miễn cổng.
5. Ghim lõi của Kiot lệch (lock 0.8.1, package 0.9.0, đích 0.9.15) và `@bizcity/cli` 0.9.0 chưa có `tool run` ⇒ Kiot chưa tự chạy được intake chính thức.
6. Kế thừa liên tục làm được bằng công cụ có sẵn (intake → gate → index → receipt), nhưng thiếu: trường đích hạ nguồn, open-pos chưa đăng ký Open BA, PHP chỉ được nhận một phần, và một lỗi khả nghi khiến M4 xuyên repo không bao giờ "proven" (Q-R0-13).

## Mốc nguồn
Xem `00-SOURCE-INDEX.md` §5: open-pos 4fe8adbd · open-kiot 49cdb738 · open-ketoan f17bb61b · bridge 6138e4b8 · open-pos-backend b607b66a · open-silk 1fd75d9f (v0.9.15) · bizcity-platform 268df7e6 (pin trong 0.9.15: 70f8f376) · open-ba 9006cca7.

## Mục lục
| Tệp | Nội dung |
|---|---|
| 00-SOURCE-INDEX.md §5 | ghim nguồn 26/12, đã chạy / chưa chạy |
| 05-open-pos-delta-2026-12-26.md | 197 commit theo nhóm, PR #297/#299 |
| 06-blocker-disposition.md | B01–B08, cổng mở khoá, Q-R0-1…13 |
| 03-react-reuse-matrix.md §5 · 04-gap-analysis.md §7 · ../CAPABILITY-MAP.md | ma trận tái dùng, khoảng trống lõi 0.9.15 / Ketoan |
| CONFLICTS.md C-16…C-22 | mâu thuẫn mới |
| ../contracts/ACCOUNTING-PORT-v0-DRAFT.md + -SEQUENCE.md | hợp đồng Kiot ↔ Kế toán (PROPOSED) |
| ../dac-ta-nghiep-vu/BAN-HANG-TAI-QUAY*.md | đặc tả 20 mục (DRAFT, điểm sẵn sàng 63/100) |
| 07-golden-test-catalog.md | KI-01…KI-14 |
| 08-continuous-inheritance.md · 09-native-pilot-plan.md · handoff/NT-BH-144.md | kế thừa liên tục, ca native, thí điểm hồi cứu (DEFERRED) |
| ../phases/BACKLOG.md (khối R0, cổng P3/P4) · CLAIMS.md | việc tiếp theo |
| open-pos nhánh docs/open-kiot-inheritance-proposal: docs/OPEN-KIOT-INHERITANCE.md | hướng dẫn người đóng góp OpenPOS (PROPOSED) |

## Thứ tự đề xuất sau khi chủ duyệt
1. PR tài liệu này (chỉ docs) vào open-kiot; PR đề xuất vào open-pos.
2. Chủ trả lời Q-R0-1…4 (giấy phép, hai luật tiền, nâng lõi) — chặn P3-2 và P4-1.
3. P1-R nâng lõi 0.9.15 + đồng bộ lock; rồi P3-2/3/4.
4. Song song: lane 1 trả lời Q-R0-5, Q-R0-7, Q-R0-10; Kế toán trả lời Q-R0-6; Platform Q-R0-9, Q-R0-13; Open BA Q-R0-8.
5. P4-1…4 sau khi B04, B05 chốt.
