# Bán hàng tại quầy — đặc tả nghiệp vụ (phần 1: mục 1–10)

<!-- [2026-12-26 09:41 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — đặc tả lát dọc P3-2/3/4 + P4-1…4 theo khuôn 20 mục; DRAFT, chưa duyệt -->

| | |
|---|---|
| Tên | Bán hàng tại quầy — tìm hàng tới gửi kế toán |
| Ngày | 26/12/2026 |
| Phiên bản | 0.1 |
| Trạng thái | **Bản nháp (DRAFT)** — chưa có người nghiệp vụ duyệt |
| Phần 2 | [BAN-HANG-TAI-QUAY-2.md](BAN-HANG-TAI-QUAY-2.md) (mục 11–20) |

Nguồn viết tắt: **KI** = open-kiot@49cdb73 · **KT** = open-ketoan@f17bb61 · **POS** = open-pos@4fe8adb · **OS** = open-silk@1fd75d9. Nhãn "**đã quyết (ADR-xxxx)**" = luật đã Chấp nhận; "**bổ sung**" = đề xuất mới của tài liệu này, chưa ai duyệt.

## 1. Tổng quan nghiệp vụ

Bổ sung cho `retail.line-money` 0.1.0: thêm luồng bán tại quầy và gửi kế toán; đổi hai luật tiền khi Q1, Q2 được chốt.

**Vấn đề.** Kiot đã có máy chủ tính tiền và ghi đơn trong một transaction (P3-1), nhưng chưa có màn bán, chưa in bill, chưa gửi chứng từ sang Open-Kế toán. Shop hiện bán bằng OpenPOS (React gọi thẳng module `pos` của Kế toán).
**Đề xuất.** Làm lát dọc một cửa hàng: tìm / quét → giỏ nhiều tab → máy chủ báo giá → tiền mặt / QR / chia tiền → xác nhận (một khoá mỗi lần bấm) → bill 80 mm → tra đơn → hàng đợi gửi kế toán. Ba chế độ: độc lập, nối Kế toán, suy giảm (Kế toán tắt).
**Việc cần quyết** (mục 19): cách tách thuế (Q1), luật tiền hoàn (Q2), mã lần thu (Q3), tra trạng thái theo mã (Q4), Store Day cho Kiot (Q5), nâng lõi (Q6), giấy phép mã OpenPOS (Q7).

## 2. Hiện trạng

| Thứ | Ở đâu | Trạng thái |
|---|---|---|
| Báo giá máy chủ `kiot.sale.quote` | KI:`apps/api/src/actions/ban-hang.ts:76-89` | CODE, TEST-EXISTS |
| Xác nhận một transaction `kiot.sale.confirm`, `Idempotency-Key` bắt buộc | KI:`ban-hang.ts:91-135` | CODE, TEST-EXISTS (G01, G06, G08, G09) |
| `accounting_status` | cứng `'not_configured'` (KI:`ban-hang.ts:127`); thang 10 giá trị trong CSDL (KI:`db/migrations/0202_kiot_ban_hang.sql:24-25`) | CODE |
| Màn bán | **chưa có**: "Màn bán (checkout) KHÔNG đi qua đây" (KI:`apps/web/src/view/App.tsx:4`) | — |
| Bill 80 mm, trang tra một mã | chưa có | — |
| `AccountingPort`, mapper, worker, màn hàng đợi | chưa có (BACKLOG P4-1…P4-4 ☐) | — |
| Ca, két | chưa có bảng (`kiot_shift`, `kiot_cash_move` chỉ ở ADR-0002) | — |
| Màn bán OpenPOS (nguồn đặc tả) | POS:`react/src/features/checkout/useCheckout.ts` (233 dòng), khoá `uuidv7()` mỗi lần bấm (`:120`), ghi giỏ vào IndexedDB trước khi gửi (`:44-47`) | CODE ở repo khác, chỉ dùng làm đặc tả |
| Bán của module `pos` Kế toán | KT:`modules/pos/api/domain/order.ts:51-58` (tiền dòng), `:549-611` (chứng từ `sale`) | CODE ở repo khác |
| Phiếu nghiệm thu bán hàng | KT:`docs/nghiem-thu/ban-hang/` (NT-BH-* tới 149); Kiot: chưa có phiếu nào (`docs/nghiem-thu/` chỉ có khuôn) | — |

## 3. Mục tiêu và phạm vi

**Trong phạm vi:** P3-2 màn bán; P3-3 bill 80 mm + trang tra một mã; P3-4 quyền thu ngân kiểm ở máy chủ; P4-1 `AccountingPort` + mapper; P4-2 adapter + worker; P4-3 màn hàng đợi gửi; P4-4 selfcheck kết nối.
**Phụ thuộc, chỉ nhắc:** ca / két (P5), Store Day của Kế toán (Q5).
**Ngoài phạm vi:** trả / đổi hàng (P5), khuyến mại và combo (P5; NT-BH-144 hoãn), QR chờ xác nhận nhiều phút, bán nợ, huỷ đơn đã xác nhận (Q-02 của `docs/research/02-retail-business-canon.md:97`), máy bán ngoại tuyến (P-OFF, ADR-0007 §3), chuyển đổi shop (P8), hoá đơn điện tử.

## 4. Bản đồ tri thức Silk

| Silk (ID, phiên bản) | Repo, commit | Dùng thật không | Trạng thái | Quy tắc kế thừa |
|---|---|---|---|---|
| `retail.line-money` 0.1.0 | open-kiot, `790f56ed` | Có — `packages/retail-kernel` | spec decided · implemented · verification none · acceptance not-recorded | R01, R02, R03, R04, R05 |
| `sales.pos-line-money` 0.1.1 | open-ketoan, `0b3716a1` | Tham chiếu (Kiot `extends`) | decided · implemented · none · not-recorded | đối chiếu R01, R02 của nó; R03 khác (mục 10) |
| `sales.pos-store-day-realtime` 0.8.0 | open-ketoan, `f17bb61` | Tham chiếu | proposed · partial · run · not-recorded | R09, R13 (không tự đóng ngày; `da-chuyen` không phải đã ghi) |
| `catalog.combo-identity` 0.1.0 | open-ketoan | Không (combo ngoài phạm vi) | decided · spec-only | — |
| `accounting.posting-traceability` 0.3.2 | open-ketoan | Tham chiếu cho trang tra một mã | decided · partial · reported | chưa đọc quy tắc: UNKNOWN |

`NOT_FOUND`: Silk của open-pos (repo không có `docs/silk/`; không có trong `open-ba/library/repos.json` — tổng hợp R0 §3 B08). Tri thức mới: luồng xác nhận một khoá, thang trạng thái giao, một người ghi — đã quyết ở ADR nhưng chưa thành Silk ⇒ ứng viên CREATE (mục 20). Mâu thuẫn: ADR-0011 §2 và chú thích `packages/retail-kernel/src/money.ts:4` ghi "cùng thuật toán module pos" — sai một phần (mục 10).

## 5. Phần còn thiếu

| Muốn | Đã có | Thiếu — thuộc repo nào |
|---|---|---|
| Màn bán React 18 | ma trận tái dùng `docs/research/03-react-reuse-matrix.md` | mã màn (Kiot); cổng giấy phép Q7; peer React 18.3.1 của web-shell (lõi) |
| Bill 80 mm | luật in KB-IN-01 | mẫu bill, trang tra (Kiot) |
| Gửi kế toán | ADR-0008 | port, mapper, worker, bảng giao (Kiot); route tra theo docKey (Kế toán, Q4) |
| Chống ghi tiền hai lần | `collectionId` ở lõi + kernel Kế toán | cột mã lần thu ở `kiot_sale_payment` (Kiot, Q3) |
| Giữ đơn tới khi đóng ngày | cổng Store Day (chưa bật) | resolver gồm `kiot.sale:` (Kế toán Lane 1, Q5) |
| Một luật tiền với Kế toán | hai bên lệch | quyết định Q1, Q2 (chủ + kế toán trưởng) |

## 6. Quy trình nghiệp vụ

```mermaid
flowchart LR
  A[Tìm / quét] --> B[Giỏ nhiều tab, lưu IndexedDB]
  B --> C[Máy chủ báo giá]
  C -->|thiếu giá / ĐVT lạ| C1[Báo lỗi đúng dòng]
  C --> D[Chọn tiền mặt / QR / chia tiền]
  D --> E[Xác nhận: sinh khoá, ghi giỏ, gửi]
  E -->|giá đổi| C
  E -->|mất kết nối máy chủ| E1[Báo, giữ giỏ, bấm lại cùng khoá]
  E --> F[Biên nhận ⇒ in bill 80 mm]
  F --> G[Tra đơn theo mã]
  E --> H[Hàng đợi gửi kế toán]
  H -->|Kế toán tắt| H1[Chờ, quầy vẫn bán]
  H --> I[Trạng thái kế toán hiện ở tra đơn + hàng đợi]
```

| Bước | Ai | Ở đâu | Làm gì | Ra gì |
|---|---|---|---|---|
| 1 | Thu ngân | M01 | gõ tên / mã, quét mã vạch | dòng vào tab giỏ đang mở |
| 2 | Máy chủ | `kiot.sale.quote` | tính dòng, thuế, tổng | số tiền hiển thị |
| 3 | Thu ngân | M01 | chọn phương thức, nhập tiền khách đưa | tiền thối |
| 4 | Máy chủ | `kiot.sale.confirm` | khoá tồn, ghi đơn, outbox | biên nhận `HD…`, `doc_ref` |
| 5 | Thu ngân | M02 | in bill | giấy 80 mm |
| 6 | Worker | nền | gửi lô sang Kế toán | `accounting_status` |
| 7 | Quản lý | M03, M04 | tra đơn, xem hàng đợi, gửi lại | trạng thái từng đơn |

## 7. Kết quả mong đợi

- Mở M01, quét 1 lon sữa (giá 430.000 gồm VAT 8%) và 1 quà: thấy **Tổng 430.000**, trước thuế 398.148, thuế 31.852; dòng quà 0 đ.
- Trả TM 230.000 (khách đưa 250.000) + QR 200.000: thấy **Thối 20.000**; bấm "Thanh toán" hai lần liền chỉ ra **một** đơn `HD…`.
- M03 tra mã đơn thấy: biên nhận → đơn → chuyển động kho (−1 lon, −1 quà) → trạng thái kế toán (`not_configured` khi chưa nối; `pending` / `posted` khi đã nối).
- Kế toán tắt: quầy vẫn bán; M04 thấy số đơn `queued` tăng, tuổi đơn cũ nhất.

## 8. Mockup

*Mockup đề xuất, không phải ảnh chụp màn hình hiện tại.* Màn bán M01 là màn React chuyên dụng (model thuần / hook một màn / view chỉ nhận props, **đã quyết ADR-0006 §1**); M03, M04 là màn quản trị vẽ bằng `ScreenRenderer` của `@bizcity/web-shell` (**đã quyết ADR-0006 §2**). Bố cục dựa trên OpenPOS và luật của Kiot, **không chép giao diện KiotViet**. Dấu `{①}` = phần bổ sung (trên bản vẽ màu sẽ tô đỏ), bảng dưới mỗi hình nối FR.

**M01 — màn bán, ca bình thường** (số khớp mục 10, ca 1)

```
┌ Quầy Q01 · Kho CN01 ─ Tab: [Đơn 1*] [Đơn 2] [+] {①} ───────────── Thu ngân: Lan ┐
│ [ Tìm tên / mã / quét mã vạch ......................... ] (F2) {②}               │
├────────────────────────────────────────────────────────────────────────────────┤
│ # Mặt hàng            ĐVT  SL   Đơn giá(gồm VAT)  Giảm   Thành tiền   Thuế         │
│ 1 Sữa bột 400g        Lon  1        430.000          0     430.000    R08          │
│ 2 Quà tặng kèm        Cái  1              0        quà           0    R08          │
├────────────────────────────────────────────────────────────────────────────────┤
│ Trước thuế 398.148 · Thuế 31.852 ·  TỔNG 430.000   (máy chủ tính) {③}             │
│ Thanh toán: (•) Chia tiền  TM [230.000] đưa [250.000]  QR [200.000]  Thối 20.000  │
│ [ Thanh toán (F9) ] {④}            Kế toán: chưa nối / đang gửi 3 đơn {⑤}         │
└────────────────────────────────────────────────────────────────────────────────┘
```

| Số | Thay đổi | FR |
|---|---|---|
| ① | Nhiều tab giỏ, lưu IndexedDB | FR02 |
| ② | Tìm / quét | FR01 |
| ③ | Tổng chỉ lấy từ máy chủ | FR03 |
| ④ | Một khoá mỗi lần bấm, nút khoá khi đang gửi | FR05 |
| ⑤ | Dải trạng thái kế toán, không chặn bán | FR10 |

**M01 — thiếu dữ liệu:** dòng không có giá hiện `Chưa có giá` (không hiện 0); dòng tổng ghi `Còn 1 dòng chưa có giá — chưa thanh toán được`; nút Thanh toán mờ. Mất kết nối máy chủ Kiot: băng đỏ `Mất kết nối máy chủ — chưa bán được. Giỏ vẫn giữ.`; bấm lại dùng cùng khoá (ADR-0007 §2).
**M01 — không đủ quyền:** thu ngân (vai `kiot_thu_ngan`) không thấy ô "Giảm" và nút "Quà"; nếu gửi giảm giá qua API, máy chủ trả 403 `Chiết khấu / quà tặng cần quyền kiot:chiet-khau-sua` (KI:`ban-hang.ts:56-57`).

**M02 — bill 80 mm** (bổ sung; in từ biên nhận máy chủ, không từ giỏ)

```
   CỬA HÀNG CN01 · Quầy Q01
   HD000123 · 26/12/2026 10:15
   Sữa bột 400g   1 Lon        430.000
   Quà tặng kèm   1 Cái              0
   -------------------------------------
   Thuế 8%                      31.852   {⑥}
   TỔNG THANH TOÁN             430.000
   Tiền mặt 230.000 (đưa 250.000, thối 20.000)
   QR 200.000
   Mã tra: HD000123                       {⑦}
```

⑥ dòng thuế theo thuế suất — FR06 (cách gom dòng thuế chờ Q1). ⑦ mã tra mở M03 — FR07. Thiếu dữ liệu: không áp dụng (bill chỉ in đơn đã xác nhận). Không đủ quyền: in lại cần `kiot:ban-hang-xem`.

**M03 — tra một mã** (`ScreenRenderer`): ô mã → bốn khối: Biên nhận · Đơn (dòng, thanh toán) · Chuyển động kho · Kế toán (`accounting_status`, `docKey@version`, kết quả lần gửi cuối, `intakeId` nếu có) — FR07, FR10. Không thấy mã: `Không có đơn HD… ở cửa hàng này`. Không quyền `kiot:ke-toan-xem`: khối Kế toán ẩn, thay bằng `Bạn không có quyền xem trạng thái kế toán`.

**M04 — hàng đợi gửi** (`ScreenRenderer`): lọc theo trạng thái (thang mục 12 phần 2), cột tuổi, nút "Gửi lại" (chỉ cho `rejected_blocked`, `accepted_error` sau khi sửa) và "Tạm dừng shop" — FR11. Trống: `Không có đơn chờ`. Không quyền `kiot:ke-toan-gui`: không có hai nút.

## 9. Quy tắc nghiệp vụ

| Mã | Quy tắc | Nguồn | Trạng thái |
|---|---|---|---|
| R01 | Tiền dòng gồm thuế / chưa thuế / thuế như Silk | KI:`packages/retail-kernel/src/money.ts:56-62` | kế thừa; **sửa** nếu Q1 chọn chia trên số chưa tròn (câu mới: chưa thuế = làm tròn (giá × SL − giảm, chưa làm tròn) ÷ (1 + thuế suất); lý do: Kế toán là chủ sổ, POS đã trùng) |
| R02 | Tổng = cộng dòng đã tròn | KI:`money.ts:66-71` | kế thừa |
| R03 | Hoàn từng phần luỹ kế | KI:`money.ts:81-94` | kế thừa; **thay** nếu Q2 chọn A |
| R04 | Chuỗi thập phân ↔ bigint, làm tròn nửa xa số 0 | KI:`packages/retail-kernel/src/decimal.ts:39-47` | kế thừa |
| R05 | Thuế suất nguyên % hoặc KCT | KI:`money.ts#taxCodeOf` | kế thừa |
| BR01 | Máy chủ tính tiền; máy khách không gửi tiền dòng / tổng | KI:`ban-hang.ts:3-4`; KB-SALE-02 | đã quyết (ADR-0001) |
| BR02 | Một khoá `Idempotency-Key` cho mỗi lần bấm Thanh toán; gửi lại / tải lại trang dùng cùng khoá | ADR-0006 §1; ADR-0007 §2 | đã quyết; phía máy chủ CODE |
| BR03 | Đơn + dòng + thanh toán + kho + chứng từ + outbox trong một transaction | ADR-0001 | đã quyết, CODE |
| BR04 | Tổng màn hình lệch máy chủ ⇒ `PRICE_CHANGED`, báo giá lại | KI:`ban-hang.ts:105-107` | CODE |
| BR05 | Tổng các khoản thanh toán = tổng đơn, chính xác tới đồng; tối đa một dòng QR | KB-TT-03 | đã quyết (canon 02) |
| BR06 | Tiền mặt: lưu tiền khách đưa, tiền thối; gợi ý làm tròn chỉ ở giao diện | KB-TT-01, KB-TT-02 | đã quyết (canon 02) |
| BR07 | Chiết khấu / quà cần `kiot:chiet-khau-sua` | KI:`ban-hang.ts:56-57` | CODE |
| BR08 | Tồn theo chính sách shop, mặc định `block` | ADR-0009 §2 | CODE |
| BR09 | Khoản thu tại quầy nằm trong `sale.payments[]`; một khoản tiền không đi hai đường | ADR-0008 §4 | đã quyết |
| BR10 | Mỗi khoản thu mang mã lần thu ổn định qua các version | lõi `collectionId` OS:`packages/contracts/src/documents.ts:139,151` | **bổ sung**, chờ Q3 |
| BR11 | Kế toán tắt / chậm: quầy vẫn bán, chứng từ chờ hàng đợi | ADR-0007 §1 | đã quyết |
| BR12 | `pending` / `unchanged` không bao giờ hiện là "đã ghi sổ" | KT:`modules/pos/api/ghi-so.ts:116-122`; ADR-0008 §6 | đã quyết (Kiot), kế thừa ý từ Kế toán |
| BR13 | Bill in từ biên nhận máy chủ, sau khi xác nhận | KB-IN-01 | **bổ sung** |
| BR14 | Mỗi shop một người ghi vào Kế toán tại một thời điểm | ADR-0010 §1 | đã quyết |

## 10. Ví dụ số

**Ca 1 — G01 (vector đã có test).** 1 lon 430.000 gồm VAT 8% + 1 quà 0 đ.
gồm thuế = 430.000 × 1 − 0 = 430.000 · chưa thuế = làm tròn(430.000 ÷ 1,08 = 398.148,15) = 398.148 · thuế = 430.000 − 398.148 = 31.852. Quà: 0 / 0 / 0. Tổng 430.000 = 398.148 + 31.852 ✔. Thanh toán TM 230.000 (đưa 250.000, thối 20.000) + QR 200.000 = 430.000 ✔. Nguồn: KI:`tests/golden/ketoan/ban-hang.json:31-65`; test KI:`packages/retail-kernel/test/quote.test.ts:16,46`, KI:`apps/api/test/ban-hang.test.ts:71,105` (TEST-EXISTS). Ba cách tính ra cùng số ở ca này.

**Ca 2 — B04a: tách thuế 1.104,6 đ @10%** (đơn giá có phần lẻ dưới đồng). Kỳ vọng: **chờ Q1 (Q-R0-2)**.

| Cách | Bước | Kết quả |
|---|---|---|
| Kiot `priceLine` | làm tròn gồm thuế 1.104,6 → 1.105 trước, rồi 1.105 ÷ 1,1 = 1.004,545 → 1.005 | gồm 1.105 · chưa thuế **1.005** · thuế 100 (KI:`money.ts:56-62`) |
| Kế toán `lineMoney` | chia số chưa tròn 1.104,6 ÷ 1,1 = 1.004,18 → 1.004 | gồm 1.105 · chưa thuế **1.004** · thuế 101 (KT:`modules/pos/api/domain/order.ts:51-58`) |
| OpenPOS `lineAmounts` | như Kế toán, `Math.round` | gồm 1.105 · chưa thuế **1.004** · thuế 101 (POS:`react/packages/pos-core/src/tax.ts:27-32`) |

**Ca 3 — B04b: hoàn từng phần** dòng 100 đ bán 3, trả 1 + 1 + 1. Kỳ vọng: **chờ Q2 (Q-R0-3)**.

| Cách | Lần 1 | Lần 2 | Lần 3 | Tổng |
|---|---|---|---|---|
| Kiot luỹ kế: lần k = tròn(100·k/3) − đã hoàn | tròn(33,3) = 33 | tròn(66,7) − 33 = 34 | 100 − 67 = 33 | 100 (KI:`money.ts:81-94`) |
| Kế toán từng lần + lần cuối lấy phần còn | tròn(100·1/3) = 33 | 33 | 100 − 66 = 34 | 100 (KT:`modules/pos/api/domain/returns.ts#refundFor`) |
| OpenPOS `refundFor` (luật như Kế toán) | 33 | 33 | 34 | 100 (POS:`react/src/features/returns/refund.ts:7-10`, dùng ở `ReturnDialog.tsx:103,288`) |

Ghi chú cùng ca (không phải tiền hoàn): chia 100 đ cho 3 phần bằng nhau — Kế toán `allocate` [34, 33, 33] (OS:`packages/contracts/src/money.ts:80-100`), OpenPOS `allocateAcrossKeys` {a 34, b 33, c 33} (POS:`react/packages/pos-core/src/promo/apply.ts:19-34`); Kiot chưa có hàm. Số ca 2 và ca 3 tái lập bằng `node` trên mã chép nguyên văn, exit 0 (RUN-VERIFIED, tổng hợp R0 §1); test của từng repo chưa chạy.
