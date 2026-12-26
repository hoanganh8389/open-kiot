# Golden — bộ kịch bản nghiệm thu và fixture

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 — chỉ mục G01–G30 của brief §9 + fixture G-L* trích từ hệ cũ và ví dụ vàng của open-ketoan. -->

- `ketoan/` — ví dụ vàng của open-ketoan **chép nguyên văn** (`docs/api/vi-du/`, commit `bc8fa950`). Không được sửa số để test qua.
- `legacy/G-L*.json` — số liệu trích từ test / chú thích có số của hệ cũ; mỗi tệp ghi `source.repo/commit/file/lines`.
- `rule/G-R*.json` — vector tính tay từ luật của module `pos` open-ketoan (ADR-0011 Bổ sung 26/12): G-R01 / G-R02 hoàn từng phần luật A, G-R03 tách thuế từ số chưa làm tròn. <!-- [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY -->
- Bộ chạy: `node tests/conformance/selfcheck.mjs` (P0: kiểm thuật toán ADR-0011 bằng bigint). Từ P2, cùng vector chạy với `packages/retail-kernel` qua Vitest.

## Fixture đã có (P0)

| Mã | Nội dung | Nguồn | Kiểm bởi |
|---|---|---|---|
| G-L01 | Đơn 193.920 = 179.555 + 14.365 (2 dòng, Lốc_6, chiết khấu) | bridge `tests/source-pos-test.php` | selfcheck ✔ |
| G-L02 | Đơn 205.200 = 190.000 + 15.200, chia tiền TM 100.000 + QR 105.200 | open-pos `tests/test-fallback-mapper.php` | selfcheck ✔ |
| G-L03 | Hoàn từng phần 443.333 / 443.333 / 443.334 (luật A); hệ cũ luỹ kế 443.333 / 443.334 / 443.333 — `legacy_differs` <!-- [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY --> | open-pos `return-service.php` | selfcheck ✔ |
| G-L04 | Làm tròn từng dòng 182.000 (không ra 182.001) | open-pos `class-tgs-pos-money.php` | selfcheck ✔ |
| G-L05 | 10 ca giá DM14 | open-pos `tests/test-price-rules.php` | hình dạng ✔; chạy ở P2 |
| KT ban-hang | 430.000 = 398.148 + 31.852; TM 230.000 + QR 200.000; dòng quà 0đ | open-ketoan `docs/api/vi-du/ban-hang.json` | selfcheck ✔ |
| KT tra-hang-ban | Trả 1 lon, hoàn TM 430.000, `originalDocKey` | open-ketoan `docs/api/vi-du/tra-hang-ban.json` | selfcheck ✔ |

Ứng viên tiếp theo (chưa trích): tiền thối 345.222 / 346.000 (A G-7), gợi ý thối 757.778 (A G-8, **hai hàm cũ lệch nhau**), tồn 8 vỉ + 2 hộp quà / 33 (A G-11), bill Z (A G-12), giá cũ sai 980.000 (A G-13), bảng trạng thái push-log (C G-9), ngắt mạch 2/4/8/15 phút (C G-11), lùi luỹ thừa (C G-18), test đối chiếu của `@tgs/pos-core` (`*.legacy.test.ts`, `scripts/spike-thue`).

## Kịch bản G01–G30 (brief §9) → phase, fixture, trạng thái

`chưa` = chưa có test; `fixture` = có số liệu, chưa có bộ chạy trên hệ mới; `✔ P0` = selfcheck P0 đã khoá thuật toán.

| Mã | Kịch bản | Phase | Fixture / nguồn | Trạng thái |
|---|---|---|---|---|
| G01 | Một dòng VAT 8% | P2 | KT ban-hang, G-L02 | ✔ P3-1 (HTTP + PG) <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> |
| G02 | Giá gồm VAT, VAT 10 / 0 / KCT | P2 | bridge `line_money` 4 ca (C G-1…G-4) | fixture |
| G03 | 2 mặt hàng, giảm dòng / đơn, chia dư | P2 | G-L01, G-L04 | ✔ P0 (một phần: chưa có giảm đầu đơn) |
| G04 | Quà / 3+1, quà 0đ | P3 | KT ban-hang (dòng quà) | fixture; luật 3+1 **TBD—SOURCE** |
| G05 | ĐVT thùng / lon | P2 | G-L01 (Lốc_6), G-L05 | ✔ P0 (qtyBase) |
| G06 | TM 230.000 + QR 200.000 cho 430.000 | P3 / P4 | KT ban-hang | ✔ P3-1 (thanh toán, thối tiền); gửi kế toán ở P4 <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> |
| G07 | Thiếu / thừa / bán nợ | P3 | A G-7, G-8, BR-26 | chưa |
| G08 | Bấm đôi / trình duyệt gửi lại / timeout | P3 | — | ✔ P3-1 (cùng khoá ⇒ một đơn, cùng biên nhận) <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> |
| G09 | 2 thu ngân bán SKU cuối | P3 | A BR-06 | ✔ P3-1 (HTTP + ép chen ở tầng CSDL) <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> |
| G10 | Kế toán tắt trước khi mở ca | P4 | — | chưa |
| G11 | Kế toán tắt giữa checkout | P4 | — | chưa |
| G12 | Bật lại sau N đơn: N docKey, 0 thiếu / trùng | P4 | — | chưa |
| G13 | Timeout sau khi Kế toán đã nhận → gửi lại cùng khoá → `unchanged` | P4 | Ketoan `api-examples.test.ts:64-67` | chưa |
| G14 | `pending` chưa `posted` | P4 | chế độ `approve` mặc định | chưa |
| G15 | `error` do thiếu ánh xạ thuế / phương thức | P4 | C R-B11 | chưa |
| G16 | Tenant sai / trùng / khoá bị thu hồi | P4 | SC-2, SC-3; Ketoan `pos-installation.test.ts` | chưa |
| G17 | Đổi danh mục `local → ketoan` | P2 | C R-A05b | chưa |
| G18 | `ketoan` mất kết nối, sửa trường chủ | P2 | C R-A05 | chưa |
| G19 | Hai nguồn khách cùng SĐT khác `contact_id` | P6 | SPINE §2 | chưa |
| G20 | Trả sau bán, hoàn thật / đổi trừ | P5 | G-L03, G-R01, G-R02, KT tra-hang-ban | ✔ P0 (hoàn từng phần, luật A từ 26/12) |
| G21 | Trả vào kỳ đã khoá sổ | P5 | Ketoan `PERIOD_LOCKED` | chưa |
| G22 | Cake gửi trùng 10 lần | P6 | ORDER-FLOW R-STD-ORD | chưa |
| G23 | Đơn Cake chưa xác nhận không sinh `sale` | P6 | ORDER-FLOW §4 | chưa |
| G24 | Shop A / B cùng SKU, không lộ dữ liệu | P1 / P7 | RLS lõi | chưa |
| G25 | Thu ngân thiếu quyền sửa giá / void | P3 | KB-QUYEN-01 | chưa |
| G26 | Mất kết nối trình duyệt ↔ máy chủ | P3 | ADR-0007 | chưa |
| G27 | Nâng lõi đã pin | P1+ | — | chưa |
| G28 | Chuyển 100 đơn cũ + đơn chưa ghi sổ | P8 | ADR-0010 | chưa |
| G29 | Hàng đợi cũ > 24 giờ, sai tenant, lệch tồn | P4 / P7 | SC-10, SC-12 | chưa |
| G30 | Sao lưu / phục hồi sau sự cố | P7 | — | chưa |
