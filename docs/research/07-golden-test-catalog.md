# 07 — Danh mục ca nghiệm thu vàng KI-01…KI-14 (lát dọc bán → kế toán)

<!-- [2026-12-26 09:44 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — danh mục ca nghiệm thu cho P3/P4, nối G01–G30 và test có sẵn ở repo nguồn; chưa ca nào được chạy -->

**Trạng thái: DRAFT.** Đây là danh mục, không phải kết quả. **Không ca nào ở đây được chạy** trong lượt R0 (không có `node_modules`, không PG, không Kế toán chạy thật). "TEST-EXISTS ở nguồn" = có tệp test ở repo nguồn tại commit ghi bên dưới, chưa chạy lại. Đường dẫn đích ở Kiot là **PROPOSED**. Mock / MSW chỉ được dùng cho kiểm giao diện; mọi ca về tiền, khoá, kho, kế toán phải chạy trên PG thật và / hoặc Open-Kế toán thật (docker cục bộ).

Mốc nguồn: **KI** open-kiot@49cdb73 · **KT** open-ketoan@f17bb61 · **POS** open-pos@4fe8adb · **BR** open-ketoan-bridge@6138e4b · **OS** open-silk@1fd75d9. Mã G lấy từ `tests/golden/README.md:27-58`. Mức: unit · PG thật · API thật (Kiot + Kế toán thật) · UAT (người nghiệp vụ trên màn).

## 1. Bảng tổng

| Mã | Ca | G | Mức | Hiện trạng | Người nghiệm thu |
|---|---|---|---|---|---|
| KI-01 | Báo giá, làm tròn, nhiều thuế suất trong một đơn | G01, G02, G03, G06 | unit + PG thật | G01, G06 TEST-EXISTS ở Kiot; ca 1.104,6 chưa có ở đâu dạng test | chủ dự án + kế toán trưởng |
| KI-02 | Bấm đôi / mất ACK / tải lại cùng khoá | G08, G26 | API thật + UAT (Playwright) | phía máy chủ TEST-EXISTS ở Kiot; màn bán chưa có | nhóm Kiot |
| KI-03 | Rollback trọn gói khi một bước trong transaction lỗi | G09 (một phần) | PG thật | một phần TEST-EXISTS ở Kiot | nhóm Kiot |
| KI-04 | Tranh món cuối / RLS / vai | G09, G24, G25 | PG thật + API thật | TEST-EXISTS ở Kiot (trừ G25 đủ) | nhóm Kiot |
| KI-05 | Kế toán tắt → bật, N đơn; gửi lại 100 = 0 bút toán thêm | G10, G11, G12, G13 | API thật | TEST-EXISTS ở KT (unchanged); chưa có ở Kiot | Lane 1 + nhóm Kiot |
| KI-06 | Xung đột / version / khoá / thử lại / cách ly | G13, G15, G16 | unit (vector máy trạng thái) + API thật | TEST-EXISTS ở KT, BR; chưa có ở Kiot | Lane 1 + nhóm Kiot |
| KI-07 | Một khoản tiền một bút toán | G06 | API thật | TEST-EXISTS ở KT; chưa có ở Kiot | Kế toán (Lane 1) |
| KI-08 | Trả / đổi hàng / combo | G04, G20 | unit + API thật | TEST-EXISTS ở KT, POS; Kiot chỉ hoàn luỹ kế | chủ dự án + kế toán trưởng |
| KI-09 | Không ghi sổ trước khi đóng ngày (trong phạm vi) | — | API thật | TEST-EXISTS ở KT; Kiot ngoài phạm vi cổng | Lane 1 + Lane 2 |
| KI-10 | Dữ liệu muộn / mở lại ngày, không tự mở kỳ | G21 | API thật | TEST-EXISTS ở KT | kế toán trưởng |
| KI-11 | Chuyển một người ghi + quay lui | G28 | PG thật + UAT | chưa có ở đâu | chủ dự án + Lane 2 |
| KI-12 | Truy vết đầu-cuối một đơn | — (tiêu chí P3-3) | API thật + UAT | BR có test truy vết; Kiot chưa | nhóm Kiot |
| KI-13 | Cổng trên + cổng dưới cùng chống trùng, từ chối bản cũ | G13 | API thật | TEST-EXISTS ở KT; outbox Kiot có `dedupeKey` | Lane 1 + nhóm Kiot |
| KI-14 | Tải ERP10K theo SLO chủ duyệt | G29 | tải (kế hoạch) | chưa có; SLO chưa có | chủ dự án |

## 2. Chi tiết từng ca

**KI-01 — báo giá / làm tròn / thuế trộn.**
Nguồn: KI:`packages/retail-kernel/test/quote.test.ts:16,46`, KI:`apps/api/test/ban-hang.test.ts:71,105`, KI:`tests/golden/ketoan/ban-hang.json:31-65`; KT:`modules/pos/test/order.test.ts:46-53` (324.000 @8% → 300.000 + 24.000; 215.000 @10% → 195.455 + 19.545); POS:`react/packages/pos-core/src/tax.test.ts:7-8,22`.
Đích: `packages/retail-kernel/test/money-parity.test.ts` (PROPOSED) + fixture `tests/golden/ketoan/*-parity.json` ghi `ketoan_differs`.
Kỳ vọng: 430.000 = 398.148 + 31.852 (đã có); đơn trộn R08 + R10 + KCT: cộng dòng đã tròn (R02); 1.104,6 @10% ⇒ **chờ Q-R0-2** (Kiot 1.005, Kế toán và POS 1.004).

**KI-02 — bấm đôi / mất ACK / tải lại.**
Nguồn: KI:`apps/api/test/ban-hang.test.ts:115` (G08 máy chủ); POS:`react/src/features/checkout/useCheckout.ts:44-47,120` (ghi giỏ + khoá trước khi gửi), POS:`react/src/api/orders.ts` (thử lại cùng khoá, tối đa 4 lần), POS:`react/e2e/checkout.spec.ts` (Playwright, TEST-EXISTS).
Đích: `apps/web/e2e/ban-hang-khoa.spec.ts` (PROPOSED) + `apps/api/test/ban-hang.test.ts` mở rộng.
Kỳ vọng: một đơn, cùng biên nhận; tải lại giữa lúc gửi ⇒ cùng khoá; mất máy chủ ⇒ báo, giữ giỏ (ADR-0007 §2).

**KI-03 — rollback nguyên khối.**
Nguồn: KI:`apps/api/test/ban-hang.test.ts:135` (lệch tổng ⇒ không ghi), KI:`apps/api/test/luoc-do-ban.test.ts:78,84`.
Đích: `apps/api/test/ban-hang-rollback.test.ts` (PROPOSED): ép lỗi sau khi trừ kho / trước outbox.
Kỳ vọng: không đơn, không dòng, không chuyển động, không outbox, số dư kho như trước.

**KI-04 — món cuối / RLS / vai.**
Nguồn: KI:`apps/api/test/ban-hang.test.ts:78,127,146,155`, KI:`apps/api/test/luoc-do-ban.test.ts:93`, KI:`apps/api/test/authz.test.ts:47,60`.
Đích: giữ tệp hiện có; thêm G25 đủ (sửa giá, huỷ) ở `apps/api/test/authz.test.ts` (PROPOSED).
Kỳ vọng: một đơn thành, một đơn `STOCK_INSUFFICIENT`, tồn không âm; shop B không thấy đơn A; thu ngân 403 với giảm giá / sửa giá / huỷ.

**KI-05 — Kế toán tắt → bật, gửi lại 100.**
Nguồn: KT:`apps/api/test/api-examples.test.ts:64-67` (`unchanged`), KT:`apps/api/test/l233-tinh-chat-cung-ma-cung-phien-ban.test.ts:66,103`; BR:`includes/class-tgs-acc-pusher.php:429-448` (ánh xạ trạng thái, giữ version khi lỗi đường truyền), BR:`tests/retry-blog-gone-wp-test.php`.
Đích: `apps/api/test/it/giao-ke-toan.test.ts` (PROPOSED, chạy với Open-Kế toán docker).
Kỳ vọng: bán N đơn khi tắt ⇒ N `queued`; bật ⇒ N chứng từ, 0 thiếu, 0 trùng; gửi lại 100 ⇒ 100 `unchanged`, số bút toán không đổi, `accounting_status` không lùi.

**KI-06 — xung đột / version / khoá / thử lại / cách ly.**
Nguồn: KT:`packages/kernel/src/modules/documents/document.service.ts:503-516` (409, `IN-BIZ-005`), KT:`apps/api/test/pos-installation.test.ts:30`; BR:`tests/breaker-test.php`; ADR-0008 §6.
Đích: `packages/retail-kernel/test/delivery-state.test.ts` (vector thuần, PROPOSED) + `apps/api/test/it/giao-ke-toan.test.ts`.
Kỳ vọng: bảng §6 của `docs/contracts/ACCOUNTING-PORT-v0-DRAFT.md`; 401/403 ⇒ shop `paused`; 5xx ⇒ lùi 2/4/8/15 phút; `rejected_blocked` không tự gửi lại.

**KI-07 — một khoản tiền một bút toán.**
Nguồn: KT:`apps/api/test/bl-03-mot-lan-thu-mot-but-toan.test.ts:52,100,111,119,126,135`; lõi OS:`packages/contracts/src/documents.ts:139,151`.
Đích: `apps/api/test/it/ma-lan-thu.test.ts` (PROPOSED).
Kỳ vọng: **chờ Q-R0-6**. Đề xuất: sale có `collectionId` + `customer_payment` cùng mã ⇒ tiền ghi một lần; version mới giữ mã.

**KI-08 — trả / đổi / combo.**
Nguồn: KT:`modules/pos/test/returns.test.ts:19,26,50,63`; POS:`react/src/features/returns/refund.ts:7-10`; KI:`tests/golden/legacy/G-L03-hoan-luy-ke.json`; combo: KT:`modules/pos/test/nt-bh-144-bill-combo.test.ts:44`, KT:`apps/api/test/nt-bh-144-bill-combo-pos.test.ts:74`, POS:`react/src/features/promotions/comboBill.test.ts:79,175`, POS:`react/src/features/promotions/comboLimits.test.ts:43,58`.
Đích: `packages/retail-kernel/test/refund-parity.test.ts` (PROPOSED, P5); combo hoãn tới P3-3 + P5.
Kỳ vọng: 100 đ / 3 lần ⇒ **chờ Q-R0-3** (Kế toán = POS 33/33/34, Kiot 33/34/33); đổi hàng = `offsets` trên `sale` mới; combo không đổi tổng, thuế, thanh toán (LUẬT I-0).

**KI-09 — không ghi sổ trước khi đóng ngày.**
Nguồn: KT:`apps/api/test/bl-30-cong-ghi-so.test.ts:31,45,56,68,76,91`; KT:`packages/kernel/src/modules/store-day/gate.ts:50-63,127-162`.
Đích: `apps/api/test/it/store-day.test.ts` (PROPOSED).
Kỳ vọng: **chờ Q-R0-5**. Khi `kiot.sale:` trong phạm vi: đơn đủ tiền ⇒ `pending` + `SD-HOLD`; đơn bán nợ ⇒ ghi ngay; Kiot không gọi ghi sổ tường minh. Đơn TM + QR đủ tiền vẫn bị giữ nếu QR không khai `is_receivable`.

**KI-10 — muộn / mở lại, không tự mở kỳ.**
Nguồn: KT:`apps/api/test/bl-30-hoi-tu.test.ts:95,110`, KT:`apps/api/test/bl-30-cong-ghi-so.test.ts:262`, KT:`apps/api/test/bl-30-cong-ghi-so-lon.test.ts:104`, KT:`apps/api/test/period-locks.test.ts:26`.
Đích: như KI-09. Kỳ vọng: đơn muộn ghi ngay + ngày "cần kiểm lại"; mở lại ngày không mở kỳ; Kiot hiển thị đúng trạng thái Kế toán trả.

**KI-11 — một người ghi + quay lui.**
Nguồn: ADR-0010 §1-5 (chưa có mã ở đâu). Đích: `apps/api/test/cutover.test.ts` + phiếu UAT (PROPOSED, P8).
Kỳ vọng: **chờ Q-R0-10**; ở `shadow` gửi thật bị chặn; ở `kiot` module `pos` từ chối đơn mới của shop; quay lui không gửi lại đơn Kiot từ hệ cũ.

**KI-12 — truy vết đầu-cuối.**
Nguồn: BR:`tests/trace-test.php`; KT ACC14 `sourceRef` (OS:`packages/contracts/src/documents.ts:200-203`). Đích: `apps/web/e2e/tra-mot-ma.spec.ts` (PROPOSED).
Kỳ vọng: từ `HD…` thấy biên nhận → đơn → chuyển động → `docKey@version` → kết quả Kế toán; từ ACC14 thấy `sourceRef.type = kiot.sale`.

**KI-13 — cổng trên + cổng dưới chống trùng, từ chối bản cũ.**
Nguồn: KI:`apps/api/src/actions/ban-hang.ts:131-132` (`dedupeKey docRef@version`); KT:`apps/api/test/bl-30-hoi-tu.test.ts:83`; KT:`gate.ts:137-151` (`STORE_DAY_DECISION_STALE`, `STORE_DAY_VERSION_STALE`).
Đích: `apps/api/test/it/giao-ke-toan.test.ts` (PROPOSED). Kỳ vọng: sự kiện outbox lặp không sinh lần giao thứ hai; version cũ ⇒ 409, không ghi đè.

**KI-14 — ERP10K.**
Nguồn: không có. Đích: `tools/tai/erp10k.mjs` + kế hoạch (PROPOSED). Kỳ vọng: **chờ chủ duyệt SLO** (độ trễ confirm, tuổi hàng đợi, thông lượng lô 100); chưa có mã câu Q-R0 cho SLO — đề nghị điều phối thêm.

## 3. Việc tiếp theo

Thứ tự đề xuất: KI-01, KI-06 (thuần, rẻ) → KI-02, KI-03, KI-04 (P3) → KI-05, KI-07, KI-12, KI-13 (P4) → KI-08 (P5) → KI-09, KI-10 (sau Q-R0-5) → KI-11 (P8) → KI-14. Mỗi ca khi chạy ghi lệnh + exit code vào đây và vào BACKLOG.
