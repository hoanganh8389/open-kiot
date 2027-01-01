# Lane 2B — Chứng từ, kho, lô, thu chi, báo cáo

<!-- [2027-01-01 11:16 AM Johnny Chu - Chu Hoàng Anh] P9-0 — khảo sát và kế hoạch phần chứng từ, kho, tiền, báo cáo của quản trị cửa hàng -->

Tài liệu này nói: hệ quản trị cửa hàng cũ làm gì với chứng từ, kho và tiền; Kiot hôm nay đã có gì; phần nào cần làm; làm theo thứ tự nào. **Chưa có gì ở đây được lập trình.** Danh sách máy đọc được: [kiem-ke/nang-luc-L2B.jsonl](kiem-ke/nang-luc-L2B.jsonl).

**Kết luận ngắn**

- Kiot đã có bán, trả theo đơn, chuyển kho trong một cửa hàng, xuất điều chỉnh, đếm tồn, lô, định mức, sổ quỹ két. Nhiều luật chặt hơn hệ cũ.
- Kiot thiếu đúng chỗ hàng **đi vào** cửa hàng: nhận hàng từ nhà cung cấp, kiểm đếm, trả nhà cung cấp. Đây là việc làm trước.
- Kiot cũng chưa có: chuyển hàng giữa hai cửa hàng, phiếu thu chi có duyệt, phiên kiểm kê có duyệt, sổ chứng từ chung, báo cáo nhiều cửa hàng.
- Đề xuất: đơn mua, giá mua, công nợ nhà cung cấp ở Open Kế toán. Cửa hàng chỉ nhận hàng, đếm hàng, trả hàng.
- Hệ cũ có một số chỗ tính sai tồn. Không chép; liệt kê ở mục 9 để chủ dự án chốt.

## 1. Cách đọc nguồn

| Ký hiệu | Nghĩa |
|---|---|
| `TSM:` | `open-pos-backend@1a5050ff:` |
| `TB:` | `open-pos-backend@1a5050ff:functions/ajax/class-tgs-ajax-ticket-base.php:` |
| `TK:` | `open-pos-backend@1a5050ff:functions/ajax/class-tgs-ajax-ticket.php:` |
| `GT:` | `open-pos-backend@1a5050ff:functions/class-tgs-global-transfer.php:` |
| `KT:` | `open-ketoan@ba72e998:` |
| `CAU:` | `open-ketoan-bridge@0e2badb0:` |
| `LOI:` | `open-backend` bản `v0.9.18` mà Kiot đang ghim |
| `KIOT:` | `open-kiot@ee2f480e:` |

"Có mã" chỉ nghĩa là đọc thấy mã. Lane này không chạy hệ cũ và không chạy Kiot.

## 2. Hiện trạng

Tổng cộng 78 năng lực:

| Xử lý | Số | Nghĩa |
|---|---|---|
| Đã có | 23 | Kiot có mã; điểm khác luật ghi ở cột lý do của jsonl |
| Làm mới theo nguồn | 27 | Kiot chưa có hoặc thiếu phần đáng kể |
| Làm trên lõi | 16 | Dùng khung sẵn của lõi, chỉ thêm phần nghiệp vụ |
| Đề xuất không làm | 9 | Chờ chủ dự án đồng ý |
| Thiếu mã nguồn | 3 | Màn nằm ở plugin không có trong repo |

### 2.1 So với Kiot hôm nay

| Việc | Kiot đã có | Khác luật hệ cũ | Còn thiếu |
|---|---|---|---|
| Nhận hàng từ nhà cung cấp | Không. ADR-0012 §9 ghi "Kiot không có phiếu nhập mua" (`KIOT:docs/adr/ADR-0012-lo-va-han-dung.md:37`) | — | Toàn bộ: phiếu, dòng, lý do chuyển động kho, màn |
| Trả nhà cung cấp | Không | — | Toàn bộ |
| Chuyển kho | `KIOT:apps/api/src/chuyen-kho/actions.ts:101-174` | Nhận thiếu thì phần thiếu vẫn là hàng đang đi; hệ cũ mất dấu | Chuyển giữa hai cửa hàng, nhập từ Excel, lịch giao |
| Đề nghị điều chuyển | `KIOT:apps/api/src/de-nghi-chuyen/actions.ts:69-123` | Duyệt xong tự lập phiếu nháp | Xin hàng từ cửa hàng khác |
| Xuất, huỷ hàng | `KIOT:apps/api/src/xuat-dieu-chinh/actions.ts:34,66` | Trừ tồn ngay, không chờ duyệt; huỷ hàng trừ đúng | Duyệt theo ngưỡng, kiểm đường thuế theo lý do |
| Kiểm kê | `KIOT:apps/api/src/actions/ton-kho.ts:17` | Nhập số đếm, không nhập số chênh | Phiên kiểm nhiều người, có duyệt, có bản in |
| Lô và hạn | `KIOT:db/migrations/0260_kiot_lo_hang.sql:4-31` | Theo số lô + hạn + số lượng, không theo từng chiếc | Sửa lô, lịch sử một lô, in tem từ phiếu nhận |
| Định mức | `KIOT:apps/api/src/dinh-muc/actions.ts:78-117` | Chỉ mức tối đa | Mức tối thiểu, danh sách cần nhập thêm |
| Quỹ, chuyển tiền | `KIOT:apps/api/src/quy/actions.ts:34-121`, `quy/chuyen-tien.ts:61-122` | Ghi tay, không duyệt | Phiếu thu chi có đối tượng, lý do, duyệt |
| Thu nợ khách | `KIOT:apps/api/src/actions/thu-no.ts:47` | Chia đơn cũ trước, trừ đúng phần đã thu | Khách trả trước |
| Báo cáo | `KIOT:apps/api/src/bao-cao/ban-hang.ts:43-83`, `ton-kho/bao-cao.ts:26-74` | Tính thẳng từ chứng từ | Bảng tổng hợp ngày, báo cáo nhiều cửa hàng, sổ chứng từ chung |
| Ca bán, đếm két <!-- [2027-01-01 12:35 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — thêm dòng ca bán, tách khỏi chốt ngày --> | `KIOT:apps/api/src/actions/ca.ts:124-198` | Đếm theo mệnh giá; còn đơn chờ tiền thì phải ghi lý do mới đóng được | Giờ cắt ngày: ca qua đêm đang bị chia hai ngày. Đóng ca **không** phải chốt ngày; chốt ngày ở Kế toán, xem [trang 41, mục 5](41-CHUNG-TU-VA-NGAY-CUA-HANG.md#5-đóng-ca-khác-chốt-ngày) |
| Khoá sổ, mã phiếu, nhật ký | `KIOT:apps/api/src/khoa-so`, `ma-phieu`, `nhat-ky` | Số tăng dần, không ngẫu nhiên | Áp cho các phiếu mới |

Loại chuyển động kho Kiot cho phép hôm nay: bán, huỷ bán, khách trả, điều chỉnh, đầu kỳ, chuyển đi/đến/trả/bỏ nhận, xuất điều chỉnh (`KIOT:db/migrations/0271_kiot_ly_do_xuat_dieu_chinh.sql:3-5`). Chưa có loại cho nhập mua và trả nhà cung cấp.

## 3. Bảng trạng thái từng loại phiếu

### 3.1 Hệ cũ

Mỗi phiếu có cờ duyệt: 0 chờ, 1 đã duyệt, 2 từ chối (`TSM:includes/class-tgs-constants.php:442-451`). Loại phiếu đánh số từ 1 đến 21 (`TSM:includes/class-tgs-constants.php:598-660`).

Luật chung của nút duyệt: phiếu đã duyệt không duyệt lại; phiếu cha chưa duyệt thì con không duyệt được (`TK:1203-1240`). Từ chối bắt buộc có lý do và kéo theo phiếu con (`TK:1312-1585`). Xoá và khôi phục chỉ đổi một cờ (`TK:4486`, `TK:4530`).

| Loại (số) | Sinh phiếu con | Khi nào sửa được | Tồn | Lô / mã | Tiền, công nợ | Số phiếu |
|---|---|---|---|---|---|---|
| Mua (9) | Không. Chú thích vẫn nói có (`TSM:includes/class-tgs-constants.php:631`, mã ở `TB:918`) | Khi phiếu nhập con còn chờ (`TB:3776-3784`) | Không đổi | Không gắn mã (`TB:3402`) | Không thu chi; về Kế toán | PM + 8 số ngẫu nhiên (`TB:1802`) |
| Nhập kho (1) | Không | Cả khi đã duyệt, trừ bị từ chối (`TB:5073`) | + khi duyệt | Lô mới có hiệu lực khi duyệt | Về Kế toán | NK |
| Xuất sử dụng (2) | Không | Chỉ khi chờ (`TB:5793`) | − khi duyệt | Mã về "đã xuất" | Không | XSD |
| Huỷ hàng (6) | Không | Không có màn sửa | Sai: xem mâu thuẫn M-1 | Mã về "huỷ" khi duyệt | Không | PHU |
| Trả nhà cung cấp (16) | Phiếu xuất | Phiếu con sửa cả khi đã duyệt (`TB:5684`) | − theo phiếu con | Phải chọn mã, số lượng = số mã | Về Kế toán | PRN |
| Khách trả theo đơn (11) | Phiếu nhập | Không | + khi duyệt | Mã về "trong kho" | Phiếu chi | PH |
| Khách trả tự do (11) | Phiếu nhập, tự duyệt (`TB:5525`) | Không | + ngay | Tạo mới nếu cần | Phiếu chi tự duyệt, trừ "ghi nợ" | PH |
| Bán (10) | Phiếu xuất | Khi phiếu xuất còn chờ (`TB:4281`) | − khi duyệt | Mã về "đã bán" | Phiếu thu, không quá tổng (`TSM:functions/api/class-tgs-api-sales.php:412`) | Tuần tự theo cửa hàng (`TB:1770-1795`) |
| Điều chỉnh (21) | Không | Chỉ sửa ngày | ± chênh đã chốt lúc lập | Hàng theo mã bị chặn | Có loại "giá", "nợ", "doanh thu" nhưng chỉ loại tồn đổi số lượng | DC |
| Chuyển kho (bảng riêng) | Không, một phiếu hai đầu | Chỉ khi nháp (`GT:699-723`) | − khi duyệt xuất, + khi nhận | Ghi số lô, hạn | Không | Theo ngày (`GT:491`) |
| Thu (7), chi (8) | — | Không | Không | Không | Chờ duyệt, tổng chờ + duyệt ≤ tổng phiếu (`TK:1590-1776`) | PT, PC |
| Sinh mã định danh (20) | — | Hoàn tác khi phiếu nhập chưa duyệt | Không | 1–50.000 mã trống, trạng thái 22 | Không | SM |

Ai duyệt ở hệ cũ: người quản trị cửa hàng. Đích đặt quyền duyệt theo từng loại phiếu, xem mục 7.

**Chuyển kho hệ cũ**

| Từ | Thao tác | Sang | Nguồn |
|---|---|---|---|
| Nháp | Duyệt xuất | Chờ nhận | `GT:756` |
| Chờ nhận | Nhận, có thể ghi số thực | Đã nhận | `GT:804` |
| Chờ nhận | Từ chối | Từ chối, bên đi được trả tồn | `GT:843`, `GT:897` |
| Chờ nhận | Bỏ duyệt xuất, ghi lý do | Nháp | `GT:786` |
| Đã nhận | Bỏ nhận, ghi lý do | Chờ nhận | `GT:828` |
| Từ chối | Nhận | Đã nhận (mã không chặn) | `GT:804-814` |

### 3.2 Đích ở Kiot

Một khung chung cho phiếu mới, viết một lần ở `retail-kernel` (049):

| Từ | Thao tác | Sang | Điều kiện | Tồn / tiền |
|---|---|---|---|---|
| — | Lập | Nháp | Có quyền lập | Không đổi |
| Nháp | Sửa, bỏ | Nháp / Đã bỏ | Đúng phiên bản đang xem | Không đổi |
| Nháp | Gửi duyệt | Chờ duyệt | Cửa hàng bật duyệt cho loại này | Không đổi |
| Nháp, Chờ duyệt | Hoàn tất / Duyệt | Đã ghi | Đủ tồn, kỳ còn mở, người duyệt khác người lập khi bật | Đổi một lần, trong một giao dịch |
| Chờ duyệt | Từ chối | Từ chối | Có lý do | Không đổi |
| Đã ghi | Huỷ | Đã huỷ | Có lý do, kỳ còn mở, không có phiếu sau dựa vào | Chuyển động ngược, đúng lô |

Không có: duyệt lại phiếu bị từ chối, từ chối phiếu đã ghi, sửa phiếu đã ghi, xoá, khôi phục. Lỡ tay thì huỷ rồi sao chép lập phiếu mới. Đây là hệ quả của ADR-0002 (sổ chỉ thêm).

| Phiếu đích | Số | Trạng thái riêng | Phiếu liên quan |
|---|---|---|---|
| Nhận hàng | NH | như khung chung | đơn mua ở Kế toán, phiếu trả |
| Trả nhà cung cấp | TNCC | như khung chung | phiếu nhận gốc |
| Kiểm kê | KKE | Đang đếm → Đã đếm → khung chung | chuyển động điều chỉnh |
| Chuyển giữa cửa hàng | CCH | Nháp → Đã gửi → Đang nhận → Xong / Từ chối / Huỷ | phiếu đối ứng ở cửa hàng kia |
| Thu, chi | PTH, PCH | như khung chung | đơn bán, phiếu trả |

Các tiền tố này không trùng tiền tố Kiot đang cấp số: CK, CT, DKM, DNDC, HD, QUY, TH, TN, XDC.

## 4. Bảng luật

### 4.1 Nhận hàng và trả nhà cung cấp

| # | Luật đích | Từ đâu |
|---|---|---|
| R1 | Mỗi dòng ghi ba số: theo chứng từ, đếm tốt, từ chối. Chỉ số đếm tốt vào tồn | Nguồn có số chứng từ riêng (`TB:1051-1056`); tách từ chối là đề xuất |
| R2 | Còn chờ của đơn = đặt − tổng đã nhận tốt còn hiệu lực | Đề xuất; nguồn không trừ (`TB:1541-1600`) |
| R3 | Nhận quá số còn chờ thì chặn; có quyền riêng mới được vượt, phải ghi lý do | Đề xuất, Q-L2B-3 |
| R4 | Hàng quá hạn không được nhận vào kho bán; hạn ngắn thì cảnh báo | Đề xuất |
| R5 | Trùng hoá đơn so theo nhà cung cấp + ký hiệu + số | Nguồn chỉ so số (`TB:4968`) |
| R6 | Trả nhà cung cấp: bắt buộc nhà cung cấp, không quá tồn, không quá số còn trả của phiếu gốc, đúng lô | `TSM:admin-views/pages/ticket/create/configs/ticket_types_config.php` |
| R7 | Số còn trả không tính phiếu đã huỷ, bị từ chối | Nguồn tính cả (`TB:2886-2893`) |
| R8 | Một lần nhận hàng chỉ có một cửa nhập: hoặc Kiot, hoặc Kế toán | Xem 6.2 |

### 4.2 Tiền của dòng

Thành tiền trước thuế = số lượng × giá − chiết khấu cả dòng. Thuế tính sau chiết khấu (`TSM:functions/class-tgs-money.php:77-104`). Tổng phiếu = cộng các dòng đã làm tròn đồng (`TSM:functions/class-tgs-money.php:300-327`). Kiểu chiết khấu phải lưu rõ: phần trăm, tiền mỗi đơn vị, tiền cả dòng.

### 4.3 Lý do nhập, xuất và đường thuế

Lý do lấy từ Kế toán, giữ đệm 6 giờ, lỗi thì thử lại sau 10 phút (`TSM:admin-views/pages/ticket/create/configs/ticket_import_reasons.php:49-104`). Mất kết nối thì dùng bộ đi kèm trong cùng tệp (`:120`, `:177`).

| Nhóm | Mã đi kèm ở nguồn |
|---|---|
| Nhập mua, khác | NMH1, NMH3, NMH4, NMH9; NCK151; NCKhau1, NCKhau9; NCKho; NCN |
| Nhập điều chỉnh, kiểm kê | NDC, NDC-GV; NKKB, NKKT; NNB1, NNB3; NSD1, NSD2; NSDK311 |
| Nhập trả, tặng, thưởng, vật tư | NTH1, NTH9; NTR1, NTR9; NTT1, NTT9; NVT1, NVT4, NVT9 |
| Xuất sử dụng, chuyển, điều chỉnh | XSD1, XSD2; XBA, XBB; XCK151; XCKho; XCN, XCN3; XCXL; XDC, XDC-GV, XDCKGV, XDCSD; XDV1, XDV2 |
| Xuất huỷ, kiểm kê, nội bộ, tặng, trả | XHH01, XHH02, XHH03; XKK; XMKT1; XNB1, XNB3; XTA, XTA1.2, XTA2, XTA3; XTR1, XTR3, XTR9; XTT1, XTT9 |

Mặc định: nhập NMH1, xuất XSD1, trả nhà cung cấp XTR1.

| Lý do | Mã hàng được dùng | Sai thì |
|---|---|---|
| NMH9, NTR9, NTT9, NVT9 | Mọi dòng là mã không gửi thuế | Chặn |
| NMH1, NMH3, NMH4, NTR1, NTT1, NVT1, NVT4 | Dòng thường là mã gửi thuế; dòng tặng kèm bỏ qua | Chặn |
| XTA, XTA3 | Mã không gửi thuế | Cảnh báo hoặc chặn theo cài đặt |

Nguồn: `TSM:functions/class-tgs-item-variant.php:93-133`. Mã chưa có trong danh mục được coi là gửi thuế. Kiot hôm nay có 19 lý do xuất viết cứng (`KIOT:packages/retail-kernel/src/xuat-dieu-chinh.ts:10-16`), chưa có lý do nhập, chưa kiểm đường thuế.

### 4.4 Tồn và lô

- Tồn đổi bằng chuyển động, chỉ thêm, cùng giao dịch với phiếu (ADR-0002, ADR-0009).
- Bán tự chọn lô hạn gần trước và bỏ lô quá hạn. Chuyển, huỷ, trả nhà cung cấp vẫn lấy được lô quá hạn (ADR-0012 §6).
- Hàng quay lại về đúng lô đã đi.
- Kiểm kê: chênh = số đếm − tồn **tại lúc đếm**. Giờ đếm là một trường của phiếu.
- Huỷ hàng luôn làm giảm tồn.

## 5. Bản đồ nguồn → đích

Cột nguồn là đường dẫn trong `TSM:`. Chi tiết luật, ca lỗi, quyền, ca kiểm ở jsonl.

**Nhận hàng và mua hàng**

| Mã | Năng lực | Nguồn chính (TSM) | Đích ở Kiot | Xử lý |
|---|---|---|---|---|
| 001 | Xem đơn đặt mua đang chờ nhận | `functions/ajax/class-tgs-ajax-ticket-base.php:1541` | `apps/api/src/ke-toan/keo-ve.ts`; danh sách đơn chờ nhận, đọc từ Kế toán GET /api/v1/purchase/orders-open | Làm trên lõi |
| 002 | Lập đơn đặt mua tại cửa hàng | `functions/ajax/class-tgs-ajax-ticket-base.php:933` | nút mở đơn mua ở Kế toán; không có bảng đơn mua ở Kiot | Đề xuất không làm |
| 003 | Sửa đơn mua khi chưa nhận hàng | `functions/ajax/class-tgs-ajax-ticket-base.php:3776` | chỉ báo lệch phiên bản ở phiếu nhận | Đề xuất không làm |
| 004 | Nhận hàng và kiểm đếm | `functions/ajax/class-tgs-ajax-ticket-base.php:360` | `db/migrations/0271_kiot_ly_do_xuat_dieu_chinh.sql`; `apps/api/src/ban-hang/kiem-ke.ts`; mua-hang.goods-receipt.create/save/complete; màn Nhận hàng; lý do chuyển động purchase_in | Làm mới theo nguồn |
| 005 | Sửa, huỷ phiếu nhận hàng | `functions/ajax/class-tgs-ajax-ticket-base.php:5073` | `apps/api/src/khoa-so/chan.ts`; mua-hang.goods-receipt.cancel | Làm mới theo nguồn |
| 006 | Ghi số hoá đơn, số chứng từ nhà cung cấp trên phiếu nhận | `functions/ajax/class-tgs-ajax-ticket-base.php:4968` | trường hoá đơn ở phiếu nhận; không tính thuế đầu vào ở Kiot | Làm mới theo nguồn |
| 007 | Gửi phiếu nhận hàng sang Kế toán | `database/migration-add-sync-columns.php:27` | `apps/api/src/ke-toan/port.ts`; `apps/api/src/ke-toan/dieu-chinh-kho.ts`; ánh xạ phiếu nhận → khuôn L3 chốt | Làm trên lõi |
| 008 | Trả hàng nhà cung cấp | `functions/ajax/class-tgs-ajax-ticket-base.php:2871` | `apps/api/src/ton-kho/lo.ts`; mua-hang.supplier-return.create/get/list; lý do chuyển động purchase_return | Làm mới theo nguồn |
| 009 | Xem, sửa nháp, huỷ phiếu trả nhà cung cấp | `functions/ajax/class-tgs-ajax-ticket-base.php:5684` | `apps/api/src/ke-toan/huy.ts`; mua-hang.supplier-return.cancel | Làm mới theo nguồn |
| 010 | Trả tiền và công nợ nhà cung cấp | `includes/class-tgs-constants.php:276` | `apps/api/src/quy/actions.ts`; lý do chi "trả nhà cung cấp" ở sổ quỹ | Đề xuất không làm |
| 011 | Xem gợi ý chính sách mua khi nhận hàng | `functions/ajax/class-tgs-ajax-purchase-policy-assistant.php:27` | không làm ở Kiot; mở màn tra chính sách của Kế toán | Đề xuất không làm |
| 012 | Quét kiểm khi nhận và khi xuất | `database/migrations/2026_06_14_000200_create_outbound_scan_check_tables.php:21` | `modules/ban-hang/ma-vach-lo.ts`; màn quét đếm dùng chung cho nhận hàng, nhận chuyển kho | Làm mới theo nguồn |

**Bán và khách trả**

| Mã | Năng lực | Nguồn chính (TSM) | Đích ở Kiot | Xử lý |
|---|---|---|---|---|
| 013 | Lập phiếu bán từ màn quản trị | `functions/api/class-tgs-api-sales.php:133` | `apps/api/src/actions/ban-hang.ts`; `apps/api/src/actions/ban-hang-doc.ts` | Đã có |
| 014 | Sửa phiếu bán | `functions/ajax/class-tgs-ajax-ticket-base.php:4281` | `apps/api/src/actions/sua-hinh-thuc.ts`; `apps/api/src/actions/ban-hang.ts` | Đã có |
| 015 | Khách trả hàng theo đơn | `functions/ajax/class-tgs-ajax-ticket-base.php:2871` | `apps/api/src/actions/tra-hang.ts`; `apps/api/src/tra-hang/luat.ts`; `apps/api/src/tra-hang/yeu-cau.ts` | Đã có |
| 016 | Nhận hàng bán trả lại không có đơn gốc | `functions/ajax/class-tgs-ajax-ticket-base.php:5525` | `apps/api/src/tra-hang/yeu-cau.ts`; kiot.return-free.create/decide | Làm mới theo nguồn |
| 017 | Gộp khách lẻ trùng lặp | `admin-views/pages/tools/merge-guest-persons.php:1` | không làm | Đề xuất không làm |
| 018 | Xem hoá đơn bán lẻ của chi nhánh | `admin-views/pages/pos-hoa-don.php:1` | `apps/api/src/actions/ban-hang-doc.ts` | Đã có |

**Xuất, huỷ, điều chỉnh**

| Mã | Năng lực | Nguồn chính (TSM) | Đích ở Kiot | Xử lý |
|---|---|---|---|---|
| 019 | Xuất điều chỉnh, xuất sử dụng, xuất tặng | `functions/ajax/class-tgs-ajax-ticket-base.php:1051` | `apps/api/src/xuat-dieu-chinh/actions.ts`; `apps/api/src/xuat-dieu-chinh/doc.ts` | Đã có |
| 020 | Sửa phiếu xuất khi còn chờ | `functions/ajax/class-tgs-ajax-ticket-base.php:5793` | `apps/api/src/xuat-dieu-chinh/actions.ts` | Đã có |
| 021 | Huỷ hàng hỏng, hết hạn, thất thoát | `functions/ajax/class-tgs-ajax-ticket-base.php:1051` | `apps/api/src/xuat-dieu-chinh/actions.ts` | Đã có |
| 022 | Danh mục lý do nhập, xuất lấy từ Kế toán | `admin-views/pages/ticket/create/configs/ticket_import_reasons.php:120` | `packages/retail-kernel/src/xuat-dieu-chinh.ts`; `apps/api/src/quy/chuyen-tien-ke-toan.ts`; kiot.stock-reason.list/sync | Làm mới theo nguồn |
| 023 | Chặn nhập, xuất sai đường thuế theo lý do | `functions/class-tgs-item-variant.php:93` | `packages/retail-kernel/src/xuat-dieu-chinh.ts`; hàm thuần kiểm đường thuế, dùng ở nhận hàng và xuất điều chỉnh | Làm mới theo nguồn |
| 024 | Kiểm kê và điều chỉnh tồn | `functions/ajax/class-tgs-ajax-adjustment.php:198` | `apps/api/src/actions/ton-kho.ts`; `apps/api/src/ban-hang/kiem-ke.ts`; kiot.stock-count-session.* | Làm mới theo nguồn |
| 025 | Tự ghi phiếu điều chỉnh khi sửa lô, hạn dùng | `functions/class-tgs-adjustment-ledger-helper.php:1` | `apps/api/src/ton-kho/lo.ts`; `apps/api/src/actions/ton-kho.ts` | Đã có |

**Chuyển kho**

| Mã | Năng lực | Nguồn chính (TSM) | Đích ở Kiot | Xử lý |
|---|---|---|---|---|
| 026 | Chuyển kho giữa các kho của một cửa hàng | `functions/class-tgs-global-transfer.php:665` | `apps/api/src/chuyen-kho/actions.ts`; `apps/api/src/chuyen-kho/tra-thieu.ts`; `apps/api/src/chuyen-kho/lam-lai.ts` | Đã có |
| 027 | Chuyển hàng giữa hai cửa hàng trong chuỗi | `functions/class-tgs-global-transfer.php:140` | `packages/retail-kernel/src/index.ts`; `apps/api/src/chuyen-kho/gia-tri.ts`; kiot.store-transfer.*; gửi nhận qua outbox và kênh giao của lõi | Làm trên lõi |
| 028 | Nhập phiếu chuyển kho từ Excel | `tgs-shop-management.php:693` | `apps/api/src/chuyen-kho/actions.ts`; bước đọc bảng dùng chung với nhận hàng | Làm mới theo nguồn |
| 029 | Lịch giao hàng từ kho tới cửa hàng | `functions/class-tgs-delivery-schedule-helper.php:316` | kiot.delivery-schedule.* | Làm mới theo nguồn |
| 030 | Đề nghị điều chuyển, yêu cầu trả hàng về kho | `database/class-tgs-database.php:3316` | `apps/api/src/de-nghi-chuyen/actions.ts`; `apps/api/src/de-nghi-chuyen/doc.ts` | Đã có |

**Lô và mã định danh**

| Mã | Năng lực | Nguồn chính (TSM) | Đích ở Kiot | Xử lý |
|---|---|---|---|---|
| 031 | Xem tồn theo lô và hạn dùng | `functions/base/class-tgs-batch-distribution.php:604` | `apps/api/src/ton-kho/lo-doc.ts`; `apps/api/src/ton-kho/sap-het-han.ts` | Đã có |
| 032 | Chọn lô khi xuất, ưu tiên hạn gần | `functions/base/class-tgs-batch-distribution.php:145` | `apps/api/src/ton-kho/lo.ts`; `apps/api/src/ton-kho/lo-chon.ts` | Đã có |
| 033 | Sửa số lô, hạn dùng của hàng đang có | `functions/ajax/class-tgs-ajax-lot.php:98` | `apps/api/src/ton-kho/lo.ts`; kiot.stock-lot.move | Làm mới theo nguồn |
| 034 | In tem và quét mã vạch theo lô | `functions/ajax/class-tgs-ajax-lot.php:35` | `modules/ban-hang/ma-vach-lo.ts`; nút in tem từ phiếu nhận hàng | Làm mới theo nguồn |
| 035 | Sinh mã định danh từng đơn vị hàng | `functions/ajax/class-tgs-ajax-identifier.php:58` | dùng item-serials của lõi v0.9.18, không lập bảng mã thứ hai | Làm trên lõi |
| 036 | Quét mã định danh khi lập phiếu | `functions/ajax/class-tgs-ajax-ticket-base.php:1815` | bộ xử lý quét dùng chung | Làm trên lõi |
| 037 | Xoá, hoàn tác mã đã sinh | `functions/ajax/class-tgs-ajax-identifier.php:478` | chuyển trạng thái huỷ có lý do | Làm trên lõi |
| 038 | Tra lịch sử một lô hoặc một mã | `functions/class-tgs-lot-detail-helper.php:87` | `apps/api/src/ton-kho/lo-doc.ts`; kiot.stock-lot.history, đọc kiot_lot_move | Làm mới theo nguồn |
| 039 | Trả nhanh bằng cách quét mã | `functions/ajax/class-tgs-ajax-lot.php:1685` | `apps/api/src/actions/tra-hang.ts`; tìm đơn theo mã định danh | Làm trên lõi |
| 040 | Cửa máy – máy cho kho mã toàn hệ thống | `functions/api/class-tgs-api-global-lots.php:177` | không làm | Đề xuất không làm |
| 041 | Định danh thùng hàng | `database/class-tgs-database.php:1962` | chưa xếp | Thiếu mã nguồn |

**Thu chi**

| Mã | Năng lực | Nguồn chính (TSM) | Đích ở Kiot | Xử lý |
|---|---|---|---|---|
| 042 | Lập phiếu thu, phiếu chi | `functions/ajax/class-tgs-ajax-transaction-create.php:40` | `apps/api/src/quy/actions.ts`; `apps/api/src/actions/thu-no.ts`; kiot.cash-voucher.* | Làm mới theo nguồn |
| 043 | Duyệt, từ chối phiếu thu chi | `functions/ajax/class-tgs-ajax-transaction-create.php:700` | `apps/api/src/quy/nap.ts`; kiot.cash-voucher.approve/reject | Làm mới theo nguồn |
| 044 | Một phiếu thu chia cho nhiều đơn nợ | `database/class-tgs-database.php:2375` | `apps/api/src/actions/thu-no.ts` | Đã có |
| 045 | Chuyển tiền giữa quỹ, nộp ngân hàng | `database/migrations/2026_09_19_000500_create_global_cash_transfer.php:26` | `apps/api/src/quy/chuyen-tien.ts`; `apps/api/src/quy/chuyen-tien-ke-toan.ts` | Đã có |
| 046 | Danh mục lý do thu chi và hình thức thanh toán | `database/class-tgs-database.php:2097` | `apps/api/src/quy/chuyen-tien-ke-toan.ts`; `modules/quay/tai-khoan-thu.ts`; kiot.cash-reason.* | Làm mới theo nguồn |

**Sổ chứng từ chung**

| Mã | Năng lực | Nguồn chính (TSM) | Đích ở Kiot | Xử lý |
|---|---|---|---|---|
| 047 | Sổ nhật ký chứng từ của cửa hàng | `functions/ajax/class-tgs-ajax-ticket.php:4104` | `apps/api/src/ton-kho/chung-tu.ts`; kiot.document.list/export, đọc chứng từ của lõi | Làm trên lõi |
| 048 | Xem chứng từ liên quan | `functions/ajax/class-tgs-ajax-ticket.php:3482` | `apps/api/src/ton-kho/chung-tu.ts`; khối "Chứng từ liên quan" dùng liên kết chứng từ của lõi | Làm trên lõi |
| 049 | Duyệt, từ chối chứng từ | `functions/ajax/class-tgs-ajax-ticket.php:1203` | `apps/api/src/duyet-nhom/actions.ts`; luật chuyển trạng thái thuần ở retail-kernel | Làm trên lõi |
| 050 | Xoá mềm, khôi phục chứng từ | `functions/ajax/class-tgs-ajax-ticket.php:4486` | không làm | Đề xuất không làm |
| 051 | Ghi chú và tệp đính kèm chứng từ | `functions/ajax/class-tgs-ajax-ticket.php:888` | `apps/api/src/chuyen-kho/ghi-chu.ts`; khối tệp đính kèm dùng kho tệp của lõi | Làm trên lõi |
| 052 | Lịch sử thay đổi của chứng từ | `functions/tgs-ledger-log-helper.php:65` | `apps/api/src/chuyen-kho/ghi-chu.ts`; khối lịch sử đọc phiên bản chứng từ của lõi | Làm trên lõi |
| 053 | Sao chép chứng từ | `functions/ajax/class-tgs-ajax-ticket.php:3747` | nút sao chép ở phiếu nhận, xuất, chuyển | Làm mới theo nguồn |
| 054 | Đánh số chứng từ | `functions/ajax/class-tgs-ajax-ticket-base.php:1770` | `apps/api/src/ma-phieu/actions.ts`; `apps/api/src/ma-phieu/cap-so.ts` | Đã có |
| 077 | Cách tính tiền của dòng chứng từ | `functions/class-tgs-money.php:77` | `packages/retail-kernel/src/money.ts`; `packages/retail-kernel/src/decimal.ts`; hàm dòng nhập mua có ba kiểu chiết khấu | Làm mới theo nguồn |
| 078 | Cột nhà cung cấp tin nhắn trong phiếu Zalo | `database/migrations/2026_05_21_000100_add_provider_to_zalo_tables.php:38` | `apps/api/src/bao-zalo` | Đề xuất không làm |

**Nhập từ Excel**

| Mã | Năng lực | Nguồn chính (TSM) | Đích ở Kiot | Xử lý |
|---|---|---|---|---|
| 055 | Nhập dòng hàng của phiếu từ Excel | `functions/ajax/class-tgs-ajax-ticket-excel-import.php:44` | `packages/retail-kernel/src/price-list.ts`; bước đọc bảng dùng chung, dùng bộ đọc tệp của lõi | Làm trên lõi |
| 056 | Tạo nhanh hàng mới từ tệp nhập | `functions/ajax/class-tgs-ajax-ticket-excel-import.php:352` | nối bước tạo hàng của L2A | Làm mới theo nguồn |
| 057 | Nhập danh mục, hàng hoá, khách từ Excel | `functions/ajax/class-tgs-ajax-excel-import.php:1165` | màn nhập của L2A | Làm trên lõi |
| 058 | Cập nhật hàng loạt giá, đơn vị, mã vạch, ảnh, nhóm từ Excel | `functions/ajax/class-tgs-ajax-excel-import.php:1828` | màn cập nhật hàng loạt của L2A | Làm mới theo nguồn |
| 059 | Đối chiếu danh mục với tệp ngoài | `functions/ajax/class-tgs-ajax-excel-import.php:2755` | màn đối chiếu của L2A | Làm mới theo nguồn |
| 060 | Bật, tắt quản lý theo lô hoặc mã cho hàng loạt mặt hàng | `functions/ajax/class-tgs-ajax-excel-import.php:1569` | không làm | Đề xuất không làm |

**Kho và kế hoạch hàng**

| Mã | Năng lực | Nguồn chính (TSM) | Đích ở Kiot | Xử lý |
|---|---|---|---|---|
| 061 | Phân kho trong cửa hàng | `functions/ajax/class-tgs-ajax-warehouse-zone.php:49` | `apps/api/src/kho-qua/kho.ts`; `apps/api/src/ke-toan/tu-kiem-danh-muc.ts`; kiot.warehouse.list/save, đọc danh mục kho của Kế toán | Làm mới theo nguồn |
| 062 | Đổi kho cho mọi dòng của phiếu, xuất dòng phiếu ra tệp | `functions/ajax/class-tgs-ajax-warehouse-zone.php:371` | `apps/api/src/quy/xuat-excel.ts`; nút ở phiếu nhận, dùng xuất tệp của lõi | Làm mới theo nguồn |
| 063 | Tìm hàng khi lập phiếu | `functions/tgs-ticket-products-catalog.php:43` | `apps/api/src/xuat-dieu-chinh/doc.ts`; `apps/api/src/de-nghi-chuyen/doc.ts`; ô tìm hàng dùng chung cho phiếu nhận | Đã có |
| 064 | Tồn tự điền và chụp tồn theo tháng | `functions/ajax/class-tgs-ajax-inventory-manual.php:142` | `apps/api/src/doi-chieu-ton/actions.ts`; `apps/api/src/actions/ton-kho.ts` | Đã có |
| 065 | Định mức tồn tối thiểu, tối đa | `database/class-tgs-database.php:3494` | `apps/api/src/dinh-muc/actions.ts`; `apps/api/src/dinh-muc/doc.ts` | Đã có |
| 066 | Mức tối thiểu và danh sách hàng cần nhập thêm | `database/class-tgs-database.php:1484` | `apps/api/src/dinh-muc/ghi.ts`; cột tối thiểu, action kiot.replenish.suggest | Làm mới theo nguồn |
| 067 | Tốc độ bán dùng cho gợi ý | `database/class-tgs-database.php:1533` | `apps/api/src/dinh-muc/doc.ts`; cài đặt số ngày tính | Đã có |
| 068 | Phân tích mua theo nhà cung cấp, đơn đặt, đợt mua | `database/class-tgs-database.php:3427` | Open Kế toán › mua-hang | Thiếu mã nguồn |

**Báo cáo**

| Mã | Năng lực | Nguồn chính (TSM) | Đích ở Kiot | Xử lý |
|---|---|---|---|---|
| 069 | Báo cáo tồn kho, nhập xuất tồn | `functions/class-tgs-inventory-helper.php:39` | `apps/api/src/ton-kho/bao-cao.ts` | Đã có |
| 070 | Báo cáo chuyển kho nội bộ | `functions/class-tgs-global-transfer.php:421` | `apps/api/src/chuyen-kho/bao-cao.ts` | Đã có |
| 071 | Báo cáo chính sách bán đã áp dụng | `admin-views/pages/selling-policy-report.php:397` | `apps/api/src/bao-cao/chinh-sach.ts`; kiot.report.promo-effect | Làm mới theo nguồn |
| 072 | Trang báo cáo chung | `tgs-shop-management.php:670` | `apps/api/src/bao-cao/ban-hang.ts`; `apps/api/src/bao-cao/tong-quan.ts` | Đã có |
| 073 | Bảng tổng hợp ngày của từng cửa hàng | `admin-views/components/header-mega-nav.php:768` | `apps/api/src/bao-cao/nap.ts`; việc nền tổng hợp ngày | Làm trên lõi |
| 074 | Báo cáo chuỗi nhiều cửa hàng | `admin-views/components/header-mega-nav.php:768` | bao-cao-chuoi.report.* | Làm trên lõi |
| 075 | Năm màn báo cáo nằm ở plugin ngoài repo | `admin-views/components/header-mega-nav.php:764` | modules/bao-cao-chuoi | Thiếu mã nguồn |
| 076 | Cấu hình và nhật ký hoá đơn điện tử | `database/migration-add-sync-columns.php:43` | `apps/api/src/hoa-don/nha-cung-cap.ts`; `apps/api/src/hoa-don/gui.ts` | Đã có |

## 6. Việc nào ở Kiot, việc nào ở Kế toán

### 6.1 Chia việc

ADR-0009 để ngỏ: "chuyển kho giữa shop, nhập mua: chủ là Ketoan hay Kiot cần ADR riêng" (`KIOT:docs/adr/ADR-0009-tham-quyen-ton-kho.md:20`). Đề xuất để viết ADR đó:

| Việc | Kiot | Open Kế toán |
|---|---|---|
| Yêu cầu cần hàng | Lập | Đọc, quyết |
| Đơn mua, chính sách, giá mua | Chỉ đọc đơn đang chờ nhận | Lập, duyệt (`KT:apps/api/src/phan-he/mua-hang/routes.ts:154`) |
| Nhận hàng, kiểm đếm, lô, tem | **Lập, hoàn tất** | Nhận kết quả |
| Hoá đơn mua, thuế đầu vào, giá thực | Ghi số hoá đơn để ghép | Lập chứng từ mua từ phiếu nhận |
| Trả hàng nhà cung cấp | **Lập, trừ tồn** | Ghi sổ, giảm công nợ |
| Công nợ, trả tiền nhà cung cấp | Không | Toàn bộ |
| Tồn vận hành theo lô | Giữ | Giữ tồn sổ, giá vốn |

Kế toán đã có đúng luồng "hàng về trước, chứng từ mua sau": kho lập phiếu nhập chưa giá; kế toán lập chứng từ mua từ phiếu đó; hàng **không** nhập lần hai (`KT:apps/api/src/phan-he/mua-hang/nhap-truoc.ts:4-17`, `KT:docs/nghiep-vu/52-chung-tu-kiem-nhap-xuat-kho.md:86-98`).

**Chỗ vướng đã thấy trong mã.** Danh sách "phiếu nhập chờ chứng từ mua" chỉ lấy phiếu có khoá bắt đầu bằng `kho:nk:` (`KT:…/nhap-truoc.ts:65-75`), tức phiếu lập ngay trong Kế toán. Phiếu Kiot gửi sang sẽ không hiện ở đó. Lane 3 cần chốt một trong hai:

1. Kế toán nhận phiếu nhập chờ mua từ ngoài (đề xuất).
2. Kiot gửi chứng từ mua đầy đủ giá và thuế. Không nên: bắt thủ kho gõ giá, và cửa hàng thành nơi quyết công nợ.

Lõi đã có khuôn `purchase`, `purchase_return`, `supplier_payment`, `stock_adjustment` (`LOI:packages/contracts/src/documents.ts:250,262,335,454`). Cổng của Kiot chưa gửi hai loại mua (`KIOT:apps/api/src/ke-toan/port.ts:11`).

### 6.2 Tránh nhập đôi

Chứng từ mua ở Kế toán mặc định **kiêm nhập kho**. Nếu thủ kho nhận ở Kiot và kế toán lại lập chứng từ mua thường, hàng vào hai lần. Cần một cài đặt cho từng cửa hàng: "Nhận hàng tại Kiot". Bật rồi thì kế toán chỉ lập chứng từ mua từ phiếu nhận. Báo cáo đối chiếu ngày phải chỉ ra mã hàng có cả hai nguồn nhập.

### 6.3 Chạy một mình, không có Kế toán

| Có | Không có |
|---|---|
| Danh bạ nhà cung cấp tối thiểu: mã, tên, điện thoại | Đơn mua, chính sách mua |
| Nhận hàng không theo đơn, kiểm đếm, lô, in tem | Giá vốn, lãi gộp |
| Ô "giá nhập tham khảo", chỉ để xem lại | Công nợ nhà cung cấp |
| Trả nhà cung cấp, trừ tồn | Thuế đầu vào, sổ cái |
| Chi tiền mặt lý do "trả nhà cung cấp" vào sổ quỹ | Nhắc hạn trả |

Khi nối Kế toán về sau: phiếu cũ không tự gửi bù; lấy tồn đầu kỳ tại ngày nối.

### 6.4 Chuyển hàng giữa hai cửa hàng

Hệ cũ dùng một bảng chung cho mọi cửa hàng (`GT:897-917`). Kiot mỗi cửa hàng một vùng dữ liệu riêng nên không dùng được cách đó.

1. Cửa hàng A lập phiếu đi, trừ tồn A, phát tin.
2. Lõi giao tin. B có phiếu đến cùng mã nối. Tin trùng bị bỏ.
3. B đếm và nhận. Chỉ B ghi tồn B.
4. B phát tin kết quả. A cập nhật "đã nhận 95, còn chờ 5".
5. Lệch thì lập biên bản như chuyển kho trong một cửa hàng hôm nay.

Không tự nhận thay bên kia. Mặt hàng ghép theo mã dùng chung của chuỗi; thiếu mã thì phiếu đứng ở "chờ ghép mã". Khuôn chuyển kho của lõi hỗ trợ gửi từng đầu (`LOI:packages/contracts/src/documents.ts:307-330`). Nhưng hai cửa hàng nối hai tenant Kế toán khác nhau, nên khoản "hàng đang đi" không tự tắt trong một sổ: Lane 3 phải chốt cách ghi.

## 7. Mô hình dữ liệu, action, màn

Xếp theo bản đồ module ở [50-KIEN-TRUC-MODULE](50-KIEN-TRUC-MODULE.md) §3: nhận hàng và trả nhà cung cấp ở module `mua-hang`; kho, chuyển kho, quỹ, báo cáo một cửa hàng ở `kiot`; báo cáo chuỗi ở `bao-cao-chuoi`. Bảng `kiot_*` mới lấy số migration 0450–0479; bảng của module đánh số riêng trong module. Tài liệu đó xếp cả "đơn mua" và "công nợ mua ở mức vận hành" vào `mua-hang`; lane này đề xuất **không** làm hai phần đó cho tới khi có câu trả lời Q-L2B-1 và Q-L2B-2.

Tên bảng, mã quyền là đề xuất. Mọi bảng có `tenant_id`, chính sách tách dữ liệu từng cửa hàng như các bảng hiện có, khoá chính mở đầu bằng `tenant_id`.

| Bảng | Dùng cho | Cột đáng chú ý |
|---|---|---|
| `mod_mua_hang.phieu_nhan`, `mod_mua_hang.phieu_nhan_dong` | Nhận hàng | nhà cung cấp, đơn nguồn + phiên bản, số/ký hiệu/ngày hoá đơn; dòng: số chứng từ, đếm tốt, từ chối, lý do từ chối, đơn vị + tỉ lệ, lô, hạn, giá tham khảo |
| `mod_mua_hang.phieu_tra`, `mod_mua_hang.phieu_tra_dong` | Trả nhà cung cấp | phiếu nhận gốc, dòng gốc, lô |
| `kiot_kiem_ke`, `kiot_kiem_ke_dong` | Phiên kiểm kê | tồn máy lúc đếm, giờ đếm, số đếm, người đếm |
| `kiot_kho` | Danh mục kho | mã, loại (bán / lỗi / quà / tổng), nguồn Kế toán, ngừng dùng |
| `kiot_ly_do_kho`, `kiot_ly_do_tien` | Lý do | mã, chiều, nhóm thuế, nguồn, ngừng dùng |
| `kiot_phieu_tien`, `kiot_phieu_tien_phan_bo` | Thu, chi | đối tượng, lý do, hình thức, trạng thái; nối `kiot_quy_khoan` khi ghi |
| `kiot_chuyen_ch`, `kiot_chuyen_ch_dong`, `kiot_chuyen_ch_nhan` | Chuyển giữa cửa hàng | mã nối chung, vai (gửi/nhận), cửa hàng kia, số lần tin |
| `kiot_lich_giao` | Lịch giao | kho nguồn, cửa hàng đích, các thứ |
| `kiot_tong_hop_ngay`, `kiot_tong_hop_ngay_nhom` | Tổng hợp ngày | ngày, chi nhánh, đơn, bán, trả, giảm, thu theo hình thức, nhập, xuất, giờ tính |
| `mod_bao_cao_chuoi.ngay` | Bản chuỗi nhận | ngày, cửa hàng, số liệu, phiên bản tin |

Thêm hai loại chuyển động kho: `purchase_in`, `purchase_return`. Không lập bảng mã định danh riêng: lõi có sẵn khung mã từng đơn vị (`LOI:packages/platform/src/core/item-serials.ts:4-7`).

| Màn | Người dùng chính | Action | Quyền đề xuất |
|---|---|---|---|
| Nhận hàng: chờ nhận, phiếu, quét đếm | Thủ kho | `mua-hang.goods-receipt.{pending,list,get,create,save,complete,cancel}` | `mua-hang:nhan-{xem,lap,huy,vuot}` |
| Trả nhà cung cấp | Thủ kho | `mua-hang.supplier-return.{list,get,create,complete,cancel}` | `mua-hang:tra-ncc-{xem,lap,huy}` |
| Kiểm kê | Thủ kho, quản lý | `kiot.stock-count-session.{open,count,submit,approve,reject}` | `kiot:ton-kho-sua`, `kiot:kiem-ke-duyet` |
| Chuyển giữa cửa hàng | Thủ kho | `kiot.store-transfer.{create,send,incoming,receive,reject,cancel,settle}` | `kiot:chuyen-cua-hang-{xem,lap,duyet,nhan}` |
| Lịch giao | Quản lý kho | `kiot.delivery-schedule.{list,save,delete,upcoming}` | `kiot:lich-giao-{xem,sua}` |
| Thu chi | Thu ngân, quản lý | `kiot.cash-voucher.{list,get,create,approve,reject,cancel}` | `kiot:quy-ghi`, `kiot:quy-duyet` |
| Sổ chứng từ | Quản lý | `kiot.document.{list,get,export}` | quyền xem của từng loại |
| Kho, lý do | Quản lý | `kiot.warehouse.*`, `kiot.stock-reason.*`, `kiot.cash-reason.*` | `kiot:cau-hinh-sua` |
| Lô: lịch sử, chuyển lô, in tem | Thủ kho | `kiot.stock-lot.{history,move,label}` | `kiot:ton-kho-{xem,sua}` |
| Báo cáo chuỗi | Trụ sở | `bao-cao-chuoi.report.{summary,by-store,freshness}` | `bao-cao-chuoi:read` |

Mọi action ghi dùng khung action, chứng từ, số phiếu, sự kiện, hàng đợi của lõi. Không dựng khung duyệt, tệp đính kèm, nhập Excel hay quyền thứ hai.

## 8. Báo cáo

### 8.1 Báo cáo nguồn và Kiot

| Báo cáo nguồn | Mã trong repo | Kiot |
|---|---|---|
| Tồn kho, nhập xuất tồn, bản in | Có (`TSM:functions/class-tgs-inventory-helper.php:39`) | Có `kiot.stock.report`, `kiot.stock.ledger`; thiếu cột nhập mua và bản in |
| Chuyển kho nội bộ | Có hàm (`GT:421`), không có màn | Có `kiot.transfer.report` |
| Chính sách bán đã áp dụng | Có màn (`TSM:admin-views/pages/selling-policy-report.php`) | Chỉ có danh sách đang chạy; cần 071 |
| Sổ nhật ký chứng từ | Có (`TK:4104`, `TK:4290`) | Chưa có sổ chung |
| Trang "Báo cáo" | Tệp trống | Đã có nhóm báo cáo bán hàng |
| Điều hành, doanh số, tồn kho, luân chuyển dạng tổng hợp; báo cáo thủ kho | **Không**: plugin ngoài repo (`TSM:admin-views/components/header-mega-nav.php:764-771`) | Không đối chiếu được số (075) |
| Lịch sử lô, mã | Có (`TSM:functions/class-tgs-lot-detail-helper.php:87`) | Thiếu (038) |

Kiot còn có: thẻ kho, hàng phát sinh, sắp hết hạn, tồn theo lô, thu tiền, theo nhóm, theo ngày, tổng quan, chăm sóc khách, nhật ký hoạt động.

### 8.2 Tổng hợp cho 10.000 cửa hàng

**Cách làm.** Mỗi cửa hàng tự tính bảng ngày của mình rồi gửi một tin tóm tắt tới chuỗi mà nó thuộc về. Chuỗi cũng là một tenant và chỉ đọc bảng đã nhận của chính nó. Người dùng trụ sở không cần, và không có, quyền đọc xuyên dữ liệu cửa hàng. Danh sách cửa hàng được xem lấy từ phân công ở Lane 1.

**Ước lượng dòng** (giả định 150 đơn/ngày, 3 dòng/đơn, 20 nhóm hàng và 200 mã có bán mỗi ngày; cần thay bằng số đo thật):

| Bảng | Một ngày | Giữ | Tổng |
|---|---|---|---|
| Dòng đơn gốc | 10.000 × 450 = 4.500.000 | theo luật lưu trữ | 1.642.500.000 / năm |
| Tổng hợp cửa hàng – ngày | 10.000 | lâu dài | 3.650.000 / năm |
| Tổng hợp theo nhóm hàng | 200.000 | 2 năm, sau đó gộp tháng | 73.000.000 / năm |
| Tổng hợp theo mã hàng | 2.000.000 | 90 ngày | 180.000.000 |
| Bản chuỗi nhận | 10.000 | theo cam kết chuỗi | 3.650.000 / năm |

Trụ sở xem 200 cửa hàng trong 31 ngày: đọc 6.200 dòng thay vì hàng triệu dòng đơn.

**Làm mới khi nào**

| Lúc | Việc |
|---|---|
| Có đơn, trả, nhận, chuyển, thu chi | Đánh dấu (cửa hàng, ngày chứng từ) cần tính lại |
| Mỗi 5 phút | Tính lại cả ngày đã đánh dấu, ghi đè. Tối đa khoảng 33 lượt/giây nếu cả 10.000 cửa hàng cùng có việc |
| Xong một ngày kinh doanh (theo giờ cắt của cửa hàng, [trang 41, mục 5.1](41-CHUNG-TU-VA-NGAY-CUA-HANG.md#51-ngày-kinh-doanh-giờ-cắt-ca-qua-đêm)) | Gửi tin tóm tắt có số phiên bản; chuỗi chỉ nhận bản mới hơn |
| Mỗi đêm | Tính lại 7 ngày gần nhất, so với chứng từ, lệch thì báo |
| Sửa ngày cũ | Đánh dấu đúng ngày cũ; ngày đã khoá sổ thì không đổi |

Luật hiển thị: luôn có "số liệu lúc hh:mm"; cửa hàng chậm quá 30 phút thì ghi tên, không lẳng lặng tính 0. Hôm nay của một cửa hàng vẫn đọc thẳng chứng từ. Bảng theo mã hàng nên chia theo tháng để xoá nhanh.

## 9. Mâu thuẫn cần chốt

| # | Hệ cũ làm gì | Nguồn | Kiot / đề xuất |
|---|---|---|---|
| M-1 | Huỷ hàng: một công thức **cộng** vào tồn, công thức báo cáo **bỏ qua**. Không nơi nào trừ | `TSM:functions/class-tgs-global-product-source.php:905-917`; `TSM:functions/class-tgs-inventory-helper.php:54-60`; dòng loại 6 ở `TB:1051` | Trừ tồn, như Kiot đang làm. Khi chuyển dữ liệu phải tính lại tồn các mã từng có phiếu huỷ |
| M-2 | Tồn báo cáo tính theo ngày tạo dòng, không theo ngày chứng từ | `TSM:functions/class-tgs-inventory-helper.php:67` | Theo ngày chứng từ |
| M-3 | Xoá, khôi phục phiếu: tồn đổi, mã định danh và phiếu con không đổi | `TK:4486-4560` | Không có xoá phiếu đã ghi |
| M-4 | Từ chối được phiếu đã duyệt; duyệt lại được phiếu đã từ chối | `TK:1203-1229`, `TK:1312` | Cả hai đều chặn |
| M-5 | Từ chối phiếu hoàn: mã hàng về hai trạng thái khác nhau tuỳ từ chối phiếu cha hay phiếu con | `TK:1405`, `TK:1502` | Một luật: giữ trạng thái trước khi lập phiếu |
| M-6 | Số đã hoàn tính cả phiếu bị từ chối | `TB:2886-2893`; `TSM:functions/api/class-tgs-api-return.php:243` | Chỉ tính phiếu còn hiệu lực |
| M-7 | Chiết khấu kiểu "tiền": chỗ hiểu mỗi đơn vị, chỗ hiểu cả dòng | `TSM:functions/class-tgs-money.php:152`; `TSM:functions/base/class-tgs-base-import-export.php:970` trở đi | Lưu rõ kiểu, không suy |
| M-8 | Khách trả tự do cộng thô rồi mới làm tròn; nơi khác làm tròn từng dòng | `TB:5525-5680`; `TSM:functions/class-tgs-money.php:300` | Làm tròn từng dòng |
| M-9 | Chú thích nói phiếu mua sinh phiếu nhập; mã không sinh | `TSM:includes/class-tgs-constants.php:631`; `TB:918` | Theo mã: không sinh |
| M-10 | Chú thích nói phiếu nhập chỉ sửa khi chờ; mã cho sửa cả khi đã duyệt | `TB:5000-5078` | Không sửa phiếu đã ghi |
| M-11 | Chọn phiếu mua để nhập: không trừ phần đã nhận | `TB:1541-1700` | Hiện số còn chờ |
| M-12 | Điều chỉnh lấy gốc là tồn dự kiến, gồm cả phiếu chưa duyệt | `TSM:functions/ajax/class-tgs-ajax-adjustment.php:198-450` | Lấy tồn thật lúc đếm |
| M-13 | Chuyển kho nhận thiếu: phần thiếu không nằm ở đâu | `GT:897-917` | Kiot giữ "đang đi" tới khi có biên bản |
| M-14 | Nhận được phiếu chuyển đã từ chối | `GT:804-814` | Chặn; lập phiếu mới |
| M-15 | Phân bổ tiền được trừ ở danh sách nhưng không trừ lúc lưu, nên có thể thu hai lần | `TSM:functions/ajax/class-tgs-ajax-transaction-create.php:95-102`, `:386` | Trừ ở cả hai, dưới khoá |
| M-16 | Cấu hình nói tiền nhà cung cấp ở Kế toán, màn chi vẫn liệt kê phiếu nhập chờ chi | `TSM:…/ticket_types_config.php`; `…/class-tgs-ajax-transaction-create.php:591` | Chỉ ở Kế toán |
| M-17 | Ba mô hình lô cùng tồn tại: mã từng chiếc, đợt nhập, số lô + hạn | `TSM:functions/base/class-tgs-batch-distribution.php:42`; `TSM:docs/lo-hang-xuyen-suot.md` | Số lô + hạn (ADR-0012) |
| M-18 | Mặc định **không** kiểm tồn khi xuất | `TSM:functions/base/class-tgs-base-import-export.php:66-71` | Kiot chặn theo chính sách cửa hàng |
| M-19 | Nhập Excel bắt hàng phải gắn nhà cung cấp; lưu phiếu đã bỏ luật đó | `TSM:functions/ajax/class-tgs-ajax-ticket-excel-import.php:266,364` | Cảnh báo, không chặn |
| M-20 | Phiếu nhập nội bộ có cấu hình nhưng không có cửa lưu | `TSM:…/ticket_types_config.php` | Dùng luồng chuyển kho |
| M-21 | Ô thuế trống ở hàng mới: chú thích nói 0%, mã dùng mức mặc định | `TSM:functions/ajax/class-tgs-ajax-excel-import.php:1165` trở đi | Hiện mức sẽ dùng trước khi ghi (Lane 2A) |
| M-22 | Trùng số hoá đơn chỉ cảnh báo, so mỗi số | `TB:4968` | So đủ ba phần; vẫn cảnh báo |

## 10. Ca golden đề xuất

Số dưới đây tính lại bằng tay và bằng máy, **chưa chạy trên phần mềm nào**.

| Ca | Đầu vào | Kết quả đúng | Hệ cũ cho |
|---|---|---|---|
| G-01 Nhận thiếu, có hỏng | Đơn 100; chứng từ 70; đếm tốt 60; từ chối 5 | Tồn +60; thiếu 70−60−5 = 5; đơn còn chờ 40 | Tồn theo số gõ; đơn vẫn hiện 100 |
| G-02 Nhận quá | Tiếp G-01, đếm tốt 45 | Chặn: 45 > 40. Có quyền vượt + lý do: tồn 105 | Cho qua |
| G-03 Đơn vị | 3 thùng × 24 + 5 hộp | 77 hộp | 77 |
| G-04 Xuất hai lô | Lô A (hạn 10/2027) 30, lô B (12/2027) 30; xuất 40 | A −30, B −10; còn B 20 | Theo đợt nhập trước |
| G-05 Trả nhà cung cấp | Tiếp G-04, tồn 20 đều lô B | Trả 25: chặn. Trả 1 của lô A: chặn. Trả 12 lô B: còn 8 | Chặn theo tồn |
| G-06 Huỷ phiếu nhận | Nhận 60, đã bán 50, huỷ nhận | Chặn, thiếu 50. Chưa bán: tồn về số cũ | Sửa được phiếu đã duyệt |
| G-07 Huỷ hàng | Tồn 20, huỷ 3 | 17 | 23 ở màn phiếu; 20 ở báo cáo |
| G-08 Chuyển thiếu | Gửi 100, nhận 95, biên bản mất 5 | Bên gửi −100, bên nhận +95, mất 5, đang đi 0 | −100, +95, 5 không dấu vết |
| G-08b Giao thiếu | Như trên, biên bản "bên gửi giao thiếu" | Bên gửi −95, bên nhận +95 | Không có |
| G-09 Tin đến hai lần | Chuyển giữa hai cửa hàng, tin gửi lặp, nhận 95 | Một phiếu đến; +95 một lần | Không áp dụng |
| G-10 Tiền có thuế | 5 × 87.962,96; thuế 8% | 439.814,8 + 35.185,184 = 474.999,984 → **475.000** | 475.000 |
| G-11 Chiết khấu mỗi đơn vị | 3 × 50.000, giảm 5.000/đơn vị, 8% | 135.000 + 10.800 = **145.800** | 145.800 hoặc 156.600 tuỳ màn |
| G-12 Chiết khấu cả dòng | 3 × 50.000, giảm 5.000/dòng, 8% | 145.000 + 11.600 = **156.600** | như trên |
| G-13 Làm tròn | 3 dòng, mỗi dòng 9.260 + 8% = 10.000,8 | 3 × 10.001 = **30.003** | Trả tự do: 30.002 |
| G-14 Tách theo hạn | Chia 100.000 cho 3 phần bằng nhau | 33.333,33 + 33.333,33 + 33.333,34 | Giống |
| G-15 Đếm rồi mới duyệt | Tồn 10, đếm 8, bán 1, rồi duyệt | Chênh −2; cuối 7 | 7 khi không có phiếu chờ |
| G-16 Đếm khi có phiếu chờ | Tồn 10, phiếu xuất 4 chưa duyệt, đếm 10, duyệt cả hai | Chênh 0; cuối 6 | Gốc 6, chênh +4; cuối 10 |
| G-17 Số còn trả | Bán 5; trả 2 đã ghi; yêu cầu trả 1 bị từ chối | Còn trả 3 | 2 |
| G-18 Thu quá | Đơn 1.000.000; đã phân bổ 600.000; thu thêm 500.000 | Chặn; tối đa 400.000 | Cho tới 1.000.000 nếu chỉ có phân bổ |
| G-19 Chia phiếu thu | Thu 1.500.000; đơn 1.000.000 và 800.000 | Đơn đầu hết nợ; đơn sau còn 300.000 | TBD—SOURCE |
| G-20 Cần nhập thêm | Tối thiểu 10, tối đa 50, tồn 8 | Đang về 12: dự kiến 20, không báo. Đang về 0: xin 42 | UNKNOWN |
| G-21 Tổng hợp ngày | Huỷ đơn 200.000 của hôm qua | Chỉ hôm qua giảm 200.000; tính lại hai lần không đổi thêm | UNKNOWN |

Ca lỗi bắt buộc cho mọi phiếu ghi: gửi lại cùng khoá, hai người cùng hoàn tất, sai phiên bản, kỳ đã khoá, thiếu quyền, kho hoặc nhà cung cấp của cửa hàng khác, mã hàng ngừng dùng, lô không đủ, Kế toán không trả lời.

## 11. Danh sách PR

Mỗi PR nhỏ, gộp được độc lập. "Xong" gồm: kiểm đạt, có màn hoặc nói rõ là PR nền, chạy lại bộ kiểm Kiot sẵn có không đổi.

| PR | Việc | Năng lực | Cần trước | Xong khi | Ca |
|---|---|---|---|---|---|
| KHO-1 | ADR nhập mua tại cửa hàng, chuyển giữa cửa hàng; sửa ADR-0012 §9 | — | Q-L2B-1, Q-L2B-4 | Chủ dự án duyệt | — |
| KHO-2 | Luật thuần: chuyển trạng thái, số còn chờ, tiền dòng mua | 049, 077 | KHO-1 | Hàm thuần, không đọc ghi dữ liệu | G-10…G-14 |
| KHO-2b | Gom mọi nơi ghi tồn về một cổng (xem 50-KIEN-TRUC-MODULE §2.3, §6.3) | 004 (phần nền) | KHO-2; thống nhất với lane bán hàng | Bán, trả, chuyển, đếm chạy qua một hàm; kết quả cũ không đổi | bộ kiểm tồn và lô sẵn có |
| KHO-3 | Bảng và action nhận hàng, số phiếu, sự kiện | 004, 005, 054 | KHO-2b; L2A nhà cung cấp; KT khung module | Tồn, lô đúng; gửi lại không đôi | G-01…G-03, G-06 |
| KHO-4 | Màn nhận hàng, tìm hàng, số hoá đơn | 006, 063, 053 | KHO-3 | Dùng được trên máy tính bảng | thao tác trọn một phiếu |
| KHO-5 | Quét đếm | 012 | KHO-4 | Bốn trạng thái đúng, mất mạng không mất số | quét thiếu, đủ, dư, lạ |
| KHO-6 | Trả nhà cung cấp | 008, 009 | KHO-3 | Không quá tồn, không quá số gốc | G-04, G-05 |
| KHO-7 | Gửi phiếu nhận, phiếu trả sang Kế toán; cài đặt một cửa nhập | 007 | KHO-3, KHO-6; L3 khuôn chứng từ | Kế toán có đúng một phiếu, tắt mạng vẫn nhận | gửi lặp, tắt Kế toán |
| KHO-8 | Đọc đơn mua chờ nhận | 001 | KHO-4; L3 cửa đọc đơn | Nhận theo đơn, nhiều lần | G-01, G-02 |
| KHO-9 | Danh mục kho, danh mục lý do, đường thuế | 061, 062, 022, 023 | KHO-3; L2A cờ gửi thuế | Mã lạ bị từ chối; Kế toán tắt vẫn dùng bản cũ | ba nhóm lý do |
| KHO-10 | Nhập dòng phiếu từ Excel, gồm phiếu chuyển | 055, 028, 056 | KHO-4 | Lỗi chỉ đúng dòng, cột | mã 0 đầu, hạn sai, mã lạ |
| KHO-11 | Phiên kiểm kê có duyệt | 024 | KHO-2 | Bán trong lúc đếm vẫn đúng | G-15, G-16 |
| KHO-12 | Lô: lịch sử, chuyển lô, in tem | 033, 038, 034 | KHO-4 | Tổng tồn không đổi khi đổi lô | 30 → 20 + 10 |
| TIEN-1 | Lý do tiền, phiếu thu chi | 042, 046, 010 | KHO-2; L3 | Không thu quá; sổ quỹ khớp | G-18 |
| TIEN-2 | Duyệt thu chi; khách trả không có đơn | 043, 016 | TIEN-1 | Duyệt hai lần chỉ ghi một | G-13 |
| SO-1 | Sổ chứng từ chung, chứng từ liên quan | 047, 048, 052 | KHO-3 | Người thiếu quyền không thấy loại đó | phân trang khi có phiếu mới |
| SO-2 | Ghi chú, tệp đính kèm dùng chung | 051 | SO-1 | Dùng kho tệp của lõi | tệp 16 MB bị từ chối |
| BC-1 | Tổng hợp ngày của cửa hàng | 073 | KT việc nền | Bảng = chứng từ | G-21 |
| BC-2 | Nhập xuất tồn đủ cột, bản in; kết quả khuyến mại | 069, 071 | KHO-6, BC-1 | Đầu + nhập − xuất = cuối | G-07 |
| HANG-1 | Mức tối thiểu, danh sách cần nhập thêm | 066, 067 | KHO-8 | Tính cả hàng đang về | G-20 |
| CH-1 | Chuyển giữa hai cửa hàng: gửi, nhận, huỷ | 027 | KHO-1; L1 chuỗi; KT kênh giao tin | Tin lặp, tin trễ, một bên tắt đều đúng | G-08, G-09 |
| CH-2 | Xin hàng cửa hàng khác, lịch giao | 030, 029 | CH-1 | Nhắc đúng chuyến kế | thứ 6 → thứ 2 |
| CH-3 | Báo cáo chuỗi | 074 | BC-1, CH-1 | Chỉ thấy cửa hàng được giao | 2 trong 3 cửa hàng |
| MA-1 | Mã định danh từng chiếc (chỉ khi chọn làm) | 035, 036, 037, 039 | Q-L2B-5, KHO-5 | Dùng khung của lõi | 12 mã, gắn 13: chặn |

Thứ tự nên đi: KHO-1 → KHO-2 → KHO-2b → KHO-3 → KHO-4 là lát dọc đầu tiên. Sau đó ba nhánh chạy song song: kho (KHO-5…12), tiền (TIEN-1, 2), sổ và báo cáo (SO, BC). Chuỗi đi sau cùng vì chờ L1 và KT.

## 12. Rủi ro

| Rủi ro | Hệ quả | Giảm bằng |
|---|---|---|
| Nhập đôi: nhận ở Kiot và chứng từ mua kiêm nhập ở Kế toán | Tồn cao gấp đôi | Cài đặt một cửa nhập, đối chiếu ngày (6.2) |
| Kế toán chưa nhận phiếu nhập từ ngoài | KHO-7 đứng | KHO-3…6 không phụ thuộc; phiếu chờ trong hàng đợi |
| Tồn chuyển từ hệ cũ sai do M-1, M-13 | Cửa hàng mới mở đã lệch | Kiểm đếm thật ngày chuyển, không lấy số máy cũ |
| Tồn có thẩm quyền là Kế toán, phiếu nhận chưa ghi sổ | Bán thiếu hàng vừa nhận | Tồn bán được cộng chuyển động chưa ghi sổ, như ADR-0009 bổ sung 26/12 |
| Hai cửa hàng lệch mã hàng | Phiếu đến không nhận được | Ghép mã trước khi bật chuyển |
| Bảng tổng hợp lệch chứng từ | Báo cáo sai | Tính lại cả ngày, kiểm đêm, hiện giờ cập nhật |
| Ước lượng dòng dựa trên giả định | Chọn sai cách chia bảng | Đo ở BC-1 trước khi làm CH-3 |
| Nhiều bước duyệt làm chậm cửa hàng nhỏ | Người dùng bỏ qua phần mềm | Duyệt tắt sẵn, bật theo loại phiếu |

## 13. Câu hỏi chủ dự án

| Mã | Câu hỏi | Đề xuất | Hệ quả nếu chọn khác | Chặn |
|---|---|---|---|---|
| Q-L2B-1 | Đơn mua lập ở đâu? | Kế toán. Kiot nhận, đếm, trả; chạy một mình thì nhận không cần đơn | Lập cả ở Kiot: thêm đơn mua, chính sách, giá mua; có hai số phải giữ khớp | KHO-1, và qua đó mọi PR nhận hàng |
| Q-L2B-2 | Chạy một mình có cần sổ nợ nhà cung cấp không? | Không. Chỉ ghi khoản chi tiền mặt | Có thì Kiot giữ một sổ công nợ, trái hướng chỉ Kế toán ghi sổ | Một phần TIEN-1 |
| Q-L2B-3 | Nhận quá số đặt: chặn hay cảnh báo? Thủ kho có thấy giá mua không? | Chặn, có quyền vượt. Mặc định ẩn giá | Chỉ cảnh báo thì dễ nhận dư; hiện giá thì lộ giá mua cho kho | KHO-8 |
| Q-L2B-4 | Hai cửa hàng chuyển hàng cho nhau có thể thuộc hai pháp nhân không? | Đợt đầu chỉ cho chuyển khi cùng pháp nhân | Khác pháp nhân là mua bán, phải có hoá đơn, phải làm với Lane 3 | CH-1 |
| Q-L2B-5 | Có cần theo dõi từng chiếc bằng mã định danh không? | Chưa. Dùng lô + hạn. Làm MA-1 khi có ngành hàng cần (máy móc, bảo hành) | Làm ngay: thêm thao tác quét ở mọi phiếu | Chỉ MA-1 |
| Q-L2B-6 | Loại phiếu nào cần duyệt sẵn? | Trả hàng không đơn luôn cần. Kiểm kê, huỷ hàng, chi tiền: cửa hàng tự bật theo ngưỡng | Bật hết: chậm với cửa hàng một người | Không; cài đặt được |
| Q-L2B-7 | Cửa hàng rời chuỗi thì trụ sở còn xem số cũ không? | Giữ bản tổng hợp đã nhận, ngừng nhận bản mới | Xoá ngay: báo cáo năm của chuỗi bị hụt | CH-3 |
| Q-L2B-8 | Có lấy được mã các plugin báo cáo, mua hàng, thùng hàng không? | Lấy nếu có để đối chiếu cột và số | Không có thì báo cáo mới không hứa khớp số với màn cũ | Chỉ phần đối chiếu |

## 14. Phụ thuộc lane khác

| Cần từ | Nội dung |
|---|---|
| Lane 1 | Cây chuỗi, phân công cửa hàng, cài đặt cửa hàng, mẫu in tem |
| Lane 2A | Danh bạ nhà cung cấp, cờ gửi thuế của mã hàng, ghép mã giữa cửa hàng, nhập danh mục từ Excel |
| Lane 3 | Khuôn phiếu nhận và trả nhà cung cấp, cửa đọc đơn mua, danh mục lý do, cách ghi chuyển giữa hai cửa hàng |
| Kiến trúc | Khung module, cổng ghi tồn, kênh giao tin giữa hai cửa hàng, việc nền, chính sách đọc ở chuỗi |
