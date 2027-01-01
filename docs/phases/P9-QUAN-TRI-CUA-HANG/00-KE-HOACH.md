# 00 · Kế hoạch P9
<!-- [2027-01-01 11:20 AM Johnny Chu - Chu Hoàng Anh] P9-0 — mục tiêu, ranh giới, điểm thống nhất giữa lane, thứ tự PR, cổng; chờ duyệt -->

## 1. Mục tiêu

1. Người quản lý làm trọn việc quản trị ngay trong Open-Kiot, không cần WordPress.
2. Một bản cài chứa được từ một cửa hàng tới chuỗi 10.000 cửa hàng; dữ liệu từng cửa hàng tách riêng.
3. Mỗi cửa hàng nối đúng một đơn vị Kế toán. Kế toán tắt thì quầy vẫn bán.
4. Mỗi việc nói là "đã chuyển" phải có lượt chạy làm bằng chứng.

## 2. Ranh giới

| Trong P9 | Ngoài P9 |
|---|---|
| Chuỗi, vùng, cửa hàng, người dùng, quyền | Ghi sổ cái, khoá kỳ: chỉ Kế toán làm |
| Hàng, giá, thuế, khách, nhà cung cấp, nhập Excel | Bảng quyền, đồng bộ, hàng đợi thứ hai: dùng của lõi |
| Nhận hàng, trả nhà cung cấp, kho, thu chi, báo cáo | Xoá hoặc khôi phục lẻ một cửa hàng |
| Nối Kế toán theo từng cửa hàng, chuyển từ hệ cũ | Triển khai lên máy chủ đang chạy |

Những điều đã chốt, không bàn lại: một repo và một bản cài; một cửa hàng là một đơn vị dữ liệu; chuỗi là nhiều cửa hàng; một cửa hàng ứng với đúng một đơn vị Kế toán.

## 3. Các điểm đã thống nhất giữa các lane

Các lane viết song song nên có chỗ chọn khác nhau. Bảng này là bản dùng chung. Các dòng về module, lõi, văn phòng chuỗi, đơn mua đã duyệt ngày 01/01/2027 (B1–B6); các dòng còn lại là **đề xuất**.

| Điểm | Bản dùng chung |
|---|---|
| Module | Giữ `kiot`; thêm `chuoi`, `danh-muc`, `mua-hang`, `bao-cao-chuoi`. Quầy không được phụ thuộc bốn module mới |
| Nhóm đơn vị, vùng, thành viên, quyền theo nhóm | Bảng ở **lõi**. Module `chuoi` giữ hồ sơ bán lẻ, mẫu cửa hàng, việc nạp tệp, tình trạng |
| Văn phòng chuỗi | Một đơn vị riêng, không bán hàng, không nối sổ cửa hàng nào |
| Khách hàng, tính khuyến mại | Phần chạy tại quầy ở `kiot`; `danh-muc` chỉ giữ bản chung của chuỗi để phát xuống |
| Đơn mua, công nợ nhà cung cấp | Ở Kế toán. `mua-hang` chỉ nhận hàng và trả hàng |
| Báo cáo chuỗi | L2B giữ. Cửa hàng tự tính số ngày rồi gửi tóm tắt; không quét dữ liệu từng cửa hàng |
| Vòng gửi và kéo Kế toán | L3 giữ, gồm cả vòng kéo danh mục mà L1 nêu |
| Trễ gửi Kế toán | Mục tiêu đề xuất: 95% cửa hàng dưới 5 phút |
| Số migration | `kiot_*`: L1 0400–0419, L2A 0420–0449, L2B 0450–0479, L3 0480–0499. Module mới đánh số riêng |
| Chia `kiot` | P9 giữ năm module. Trong `kiot` chia mười khoang, mỗi bảng một khoang ghi; chưa tách khoang thành module ([51](51-CHIA-MODULE-THEO-NGHIEP-VU.md)). Thanh toán tại quầy vẫn là một giao dịch |
| Ai được sửa | Mỗi loại dữ liệu, mỗi lúc chỉ một nơi được sửa; chuyển chủ một lần, có số phiên ([21](21-DINH-DANH-VA-THAM-QUYEN.md)). Kiot giữ danh sách cửa hàng tới khi Kế toán mở được cửa hàng thật (chờ V2-C-1) |
| Giá và thuế | Giá gốc là giá trước thuế, thuế theo ngày; [ADR-0013](../../adr/ADR-0013-gia-goc-truoc-thue.md) đã duyệt 01/01/2027. L2A-01 và mọi việc về giá làm theo GIA-1 tới GIA-5 |
| Chốt ngày | Kế toán chốt, Kiot chỉ gửi số và hiện kết quả. Giữ chính sách 24/12/2026: nợ, thu nợ, đơn về muộn được ghi ngay ([41, mục 6](41-CHUNG-TU-VA-NGAY-CUA-HANG.md)) |
| Ghi "đã chạy" | Chỉ sau khi BC-1, BC-2 xong, tức là bộ kiểm đã từ chối được bằng chứng giả ([61](61-BANG-CHUNG-VA-BO-KIEM.md)) |
| Mẫu số bảng điểm | 194 năng lực: 233 trừ 39 mục chủ dự án duyệt bỏ ngày 01/01/2027. 20 mục thiếu nguồn vẫn tính |

## 4. Việc phải gửi lên lõi

Ba lane nêu bằng ba bộ mã. Dùng cột đầu khi mở việc ở open-backend.

| Mã chung | Việc | Mã trong các trang | Chặn |
|---|---|---|---|
| LOI-1 | Nhóm đơn vị, cây vùng, thành viên | CORE-1, một phần U-3 | Mọi màn chuỗi |
| LOI-2 | Một người ở nhiều cửa hàng; chuyển cửa hàng | CORE-2, CORE-3, U-2 | Cổng S2 |
| LOI-3 | Tạo cửa hàng khi ứng dụng đang chạy | CORE-4, U-1 | Cổng S2 |
| LOI-4 | Đình chỉ, mở lại, lưu trữ | CORE-5, U-1 | L1-16 |
| LOI-5 | Giao quyền theo nhóm, vùng | CORE-6, U-3 | L1-14 |
| LOI-6 | Chuyển sự kiện giữa hai đơn vị cùng bản cài | U-4 | Chuyển hàng giữa cửa hàng, báo cáo chuỗi |
| LOI-7 | Giao việc nền công bằng, song song; đồng hồ nhiều đơn vị | CORE-7, U-5, U-6, L3-C01 | Nấc 1.000 |
| LOI-8 | Số kết nối CSDL chỉnh được; giữ phần việc không tốn kết nối | U-7, L3-C03 | Nấc 1.000 |
| LOI-9 | Ghi danh mục trong cùng giao dịch; nhập có cập nhật; khoá mặt hàng theo đơn vị | L2A-02 | L2A-04, L2A-11 |
| LOI-10 | Gửi ra ngoài theo lô | L3-C02 | Không chặn |
| LOI-11 | Quay lui module; kiểm phụ thuộc module | U-8, U-9 | B17, B18 |
| LOI-12 | Lưu kho rồi cắt nhật ký cũ | Năng lực QTCH-L1-026 | Không chặn |

LOI-1 tới LOI-5 dựa trên mô hình nhóm đã duyệt bên Kế toán (ADR-0022) nhưng chưa có mã. Cần một ADR ở open-backend trước.

<!-- [2027-01-01 12:38 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — việc mới gửi lõi và Kế toán từ bốn lane -->
### 4.1 Việc thêm sau đợt V2

| Nơi | Mã | Việc | Chặn |
|---|---|---|---|
| Lõi | LOI-MOI-C-1 (gộp vào LOI-2) | Nhận ra một người theo nơi phát và mã cố định | Cấp quyền từ Kế toán |
| Lõi | LOI-MOI-C-2 (gộp LOI-MOI-B-1) | Bộ nhận quyền, khoá tài khoản theo nơi phát | Cấp quyền từ Kế toán |
| Lõi | LOI-MOI-C-3, C-4, C-5 | Đăng nhập một lần; khuôn nối cửa hàng, kho; đường trả chủ về | J01–J04 |
| Lõi | LOI-MOI-B-2, B-3 | Khai vòng nền trong module; in đủ thao tác do lõi sinh | Tách module sau P9 |
| Lõi | LOI-MOI-A-1 tới A-4 | Biên nhận theo ca; chốt nghĩa 12 cổng | Cột chứng nhận |
| Lõi | LOI-MOI-D-1 | Chỉ cần bản 0.9.19 chính thức, đã có mã | Nối nhiều cửa hàng |
| Kế toán | KT-MOI-C-1 tới C-5 | Mở cửa hàng, gửi quyền, hộp yêu cầu, trung tâm kết nối | J01–J04 |
| Kế toán | KT-MOI-D-1 tới D-7 | Cho cổng chốt ngày nhận chứng từ Kiot | X08, cổng S2 |
| Kế toán | KT-MOI-E-1, E-2 | Bảng giá và máy bán tính từ giá trước thuế | ADR-0013, GIA-3 |
| Kế toán | KT-MOI-A-1 | Ghi biên nhận phía Kế toán khi kiểm chung | Cổng S2 |

Chi tiết: [21, mục 10](21-DINH-DANH-VA-THAM-QUYEN.md#10-việc-phải-làm), [41, mục 9](41-CHUNG-TU-VA-NGAY-CUA-HANG.md#9-việc-ở-từng-repo), [52, mục 5](52-KE-THUA-LOI.md#5-việc-gửi-lên-lõi), [61, mục 9](61-BANG-CHUNG-VA-BO-KIEM.md#9-chia-pr).

## 5. Thứ tự làm

```mermaid
flowchart LR
  D[Duyệt tài liệu] --> A[Nền: dọn module, chạy lại trọn bộ test]
  A --> B1[Không chờ lõi: hàng, giá, nhận hàng, màn người dùng]
  A --> B2[Kế toán thật: 2 cửa hàng, 2 sổ]
  D --> C[Lõi: nhóm, nhiều cửa hàng, tạo cửa hàng]
  C --> E[Màn chuỗi, chuyển cửa hàng, nạp tệp]
  B1 --> F[Giá cấp chuỗi, chuyển hàng, báo cáo chuỗi]
  E --> F
  B2 --> G[Vòng gửi mới, thử tải theo nấc]
  E --> G
  F --> H[Chạy bóng, cắt chuyển, thử thật]
  G --> H
```

| Đợt | Việc | Chờ lõi? |
|---|---|---|
| 1. Nền | **BC-1, BC-2 đi đầu**; KT-0.4 (đo phụ thuộc) rồi KT-0.1, KT-0.3, KT-0.5; sửa `so-migration.mjs`; trọn bộ test trên lõi 0.9.18 có biên nhận | Không |
| 2a. Danh mục | GIA-1, GIA-2 trước; L2A-01 (khoá giá, thuế) đi đầu; rồi L2A-03, 12, 14 | Không |
| 2b. Nhận hàng | KHO-1 (ADR) → KHO-2 → KHO-2b → KHO-3 → KHO-4 | Không |
| 2c. Quản trị một cửa hàng | P9-L1-01 tới 08; P9-C-01, 02 (mã cố định cho bản cài, cho khách) | Không |
| 2d. Kế toán thật | L3-K01 → K02 → K03; D-K01, D-K02, D-K05 | Không; cần bản Kế toán thử |
| 3. Lõi và Kế toán | LOI-1 tới LOI-5, LOI-MOI-C; KT-MOI-C, KT-MOI-D; rồi P9-L1-10 nâng lõi | — |
| 4. Chuỗi | P9-L1-11 tới 17 | Có |
| 5. Mở rộng | L2A-18 tới 21, CH-1 tới CH-3, L3-K04 tới K14 | Một phần |
| 6. Tải và chuyển đổi | P9-L1-18, L3-K15 tới K20 | Có |

Đợt 2a tới 2d chạy song song được sau đợt 1. Đợt 3 mở việc ở open-backend ngay khi duyệt, không đợi đợt 2.

**Lát dọc đầu tiên:** khai một mặt hàng trên một form → nhận hàng → bán → chứng từ tới Kế toán thật, với **hai** cửa hàng, hai sổ.

## 6. Số PR

| Nhóm | Số PR | Danh sách |
|---|---:|---|
| Nền và kiến trúc | 5 + 4 | 50, mục 5 |
| L1 ở Kiot | 17 | 20, mục 8 |
| L2A | 21 | 30, mục 12 (gồm một đề nghị lõi) |
| L2B | 24 | 31, mục 11 |
| L3 ở Kiot | 20 | 40, mục 9.1 |
| Ở open-ketoan | 9 | 40, mục 9.2 |
| Bộ kiểm bằng chứng | 8 | 61, mục 9 |
| Danh tính, thao tác hai chiều ở Kiot | 9 | 21, mục 10 |
| Chứng từ, ngày cửa hàng ở Kiot | 6 | 41, mục 9 (D-K01 gộp vào L3-K03) |
| Ở open-ketoan, thêm | 15 | mục 4.1; một phần chia nhỏ từ 9 việc ở trên |
| Ở lõi | 12 việc + 13 đề nghị mới | mục 4; ba đề nghị đã gộp hoặc chỉ cần nâng bản |

Chưa ước lượng ngày công: phụ thuộc số người làm và thời điểm lõi nhận việc.

## 7. Cổng

| Cổng | Qua khi | Hôm nay |
|---|---|---|
| S0 Kiểm kê, bộ kiểm | Kiểm kê 0 lỗi, bằng chứng giả bị từ chối, chủ dự án duyệt phạm vi, danh sách bỏ, câu hỏi chặn | Kiểm kê xong, nhóm B đã duyệt 01/01/2027. C7 đã mở cho đợt nền. **Còn chờ** bộ kiểm (BC-1, BC-2) và giấy phép dùng lại mã |
| S1 Nền, một cửa hàng | Trọn bộ test xanh trên lõi 0.9.18; một module mới cài, tắt, bật, nâng được | Chưa đạt. Ngày 01/01/2027 cả 304 tệp test đều đã đạt ít nhất một lần, nhưng chưa có lượt nào xanh trọn bộ, chưa có biên nhận |
| S2 Hai bản cài, hai cửa hàng | Không lẫn dữ liệu; mở cửa hàng, cấp quyền từ hai phía; một đơn đi tới Kế toán thật và vào sổ đúng một lần sau chốt ngày | Chờ LOI-2, LOI-3, KT-MOI-C, KT-MOI-D |
| S3 Theo nhóm, theo nấc | Từng nhóm năng lực có bằng chứng; tải đạt nấc 100 rồi 1.000 | Chưa chạy |
| S4 Tải, lỗi, nhiều nơi | Nấc 10.000 đạt 3 lượt; ngắt mạng, khởi động lại vẫn đúng; module thí điểm cài cùng gói ở nhiều nơi | Chưa chạy |
| S5 Hệ thật, phát hành | Đối soát khớp 7 ngày; nâng, lui, khôi phục được; chủ dự án nghiệm thu | Chưa chạy |

Bộ S0–S5 chờ xác nhận ở V2-A-6. Chỗ nào còn ghi S4 theo nghĩa hệ thật thì đọc là S5. Cổng riêng: chưa đạt TC-08 tới TC-18 ([21, mục 7.3](21-DINH-DANH-VA-THAM-QUYEN.md#73-ca-từ-chối-bắt-buộc)) thì không giao tài khoản và vai của cửa hàng thật cho Kế toán.

Điều kiện đầy đủ và các điểm phải dừng: [60, mục 5](60-NGHIEM-THU-VA-TAI.md#5-cổng-s0s5).

## 8. Liên quan việc đang dở

- Lệnh tạm dừng ngày 28–29/12/2026 là của phần port máy bán. P9 **không tự mở lại** lệnh đó; xem câu hỏi C7.
- Tám PR bán khi mất mạng (#305–#312) đã gộp ngày 31/12/2026 và 01/01/2027. Các ghi chú "chưa gộp" ở trang tạm dừng là của ngày viết.
- P9 không chạm phần bán tại quầy. Cần sửa thì xin lane bán hàng.
