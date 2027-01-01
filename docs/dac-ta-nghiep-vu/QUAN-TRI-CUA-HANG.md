# Quản trị cửa hàng trong chuỗi — đặc tả nghiệp vụ

<!-- [2027-01-01 11:15 AM Johnny Chu - Chu Hoàng Anh] P9-0 — đặc tả quản trị cửa hàng trong chuỗi theo khuôn 20 mục; BẢN NHÁP chờ chủ dự án duyệt -->

| Mục | Nội dung |
|---|---|
| Tên | Quản trị cửa hàng trong chuỗi: danh sách, tạo một, tạo hàng loạt, chuyển cửa hàng, đình chỉ, mở lại, lưu trữ, giao quyền theo vùng |
| Ngày | 2027-01-01 |
| Phiên bản | 0.1 |
| Trạng thái | **Bản nháp (DRAFT)**, chưa có mã, chưa nghiệm thu |
| Kế hoạch làm | [Lane 1 của P9](../phases/P9-QUAN-TRI-CUA-HANG/20-LANE1-CUA-HANG-VA-CHUOI.md) |

Viết tắt nguồn: **KI** open-kiot@ee2f480e · **OB18** open-backend@61c9c79c (v0.9.18) · **OB** open-backend@09b3909a · **KT** open-ketoan@ba72e998 · **PF** bizcity-platform@832ed5f7 · **QT** open-pos-backend@1a5050ff (hệ cũ).

## 1. Tổng quan nghiệp vụ

**Vấn đề.** Open-Kiot bán được ở từng cửa hàng nhưng chưa có chỗ cho người quản nhiều cửa hàng. Muốn thêm cửa hàng phải chạy lệnh trên máy chủ. Một người làm ở hai cửa hàng phải dùng hai tài khoản. Chưa có cách tạm dừng một cửa hàng.

**Đề xuất.** Thêm phần Chuỗi trong khung quản trị. Người quản chuỗi thấy mọi cửa hàng được giao, tạo từng cái hoặc nạp cả tệp, chuyển qua lại mà không đăng nhập lại, đình chỉ và mở lại, giao quyền theo vùng. Dữ liệu mỗi cửa hàng vẫn tách riêng. Mọi việc ghi luôn nằm trong đúng một cửa hàng.

**Cửa hàng lẻ** không thấy gì thay đổi.

**Đã quyết 01/01/2027:** tầng chuỗi đặt ở lõi (Q1), có văn phòng chuỗi (Q2). **Còn cần quyết:** trả hàng khi đình chỉ (Q3), quản vùng xem hay sửa (Q4), khuôn mã cửa hàng (Q6).

## 2. Hiện trạng

| Phần | Đang có | Nguồn |
|---|---|---|
| Nhiều cửa hàng trong một bản cài | có: mỗi cửa hàng một đơn vị, dữ liệu tách ở cơ sở dữ liệu | KI:`docs/adr/ADR-0004-mo-hinh-trien-khai.md:20` |
| Người dùng | mỗi tài khoản thuộc đúng một cửa hàng | OB18:`packages/platform/db/migrations/0001_platform_nen_tang.sql:2500` |
| Tạo cửa hàng | bằng lệnh triển khai; v0.9.18 chỉ tạo cái đầu tiên, nhánh chính thêm được cái tiếp theo | OB18:`packages/platform/src/core/first-owner.ts:99`; OB:`packages/platform/src/core/first-owner.ts:172` |
| Mở phiên không hỏi mật khẩu sau khi máy chủ tự kiểm | có hàm ở lõi | OB18:`packages/platform/src/core/auth-external.ts:75` |
| Thu hồi có hiệu lực ngay yêu cầu sau | có | OB18:`packages/platform/src/core/security/session-state.ts:67` |
| Nhóm đơn vị, vùng của chuỗi | **đã chốt ở Kế toán ngày 05/11/2026, chưa có mã** | KT:`docs/adr/ADR-0022-quan-tri-du-lieu-goc-nen-mong.md:34` |
| Chuyển cửa hàng, danh sách cửa hàng của tôi | không thấy ở lõi, Kế toán, Kiot | tìm trong CLAIMS, LANES, ADR |
| Đình chỉ một cửa hàng | chưa có. Lõi có khoá chỉ đọc cho cả bản cài | OB18:`packages/platform/src/db/site-lifecycle.ts:7` |
| Vùng trong Kiot | là vùng của chi nhánh bên trong một cửa hàng | KI:`modules/quay/vung.ts` |
| Hệ cũ | ô chọn chi nhánh, giữ lựa chọn 30 ngày, kiểm quyền mỗi yêu cầu; màn danh sách shop thiếu tệp; không có tạo hàng loạt | QT:`includes/class-tgs-work-blog.php:117`, `:193`; QT:`tgs-shop-management.php:669` |

## 3. Mục tiêu và phạm vi

**Trong phạm vi:** danh sách và tổng quan, tạo một, tạo hàng loạt tới 10.000, chuyển cửa hàng, vòng đời, vùng, giao quyền theo chuỗi, vùng, cửa hàng, nhật ký của các việc trên.

**Ngoài phạm vi:** báo cáo doanh thu cả chuỗi (lane L2B), chuyển hàng giữa cửa hàng (lane L2B), màn kết nối Kế toán (lane L3), gói thuê bao, xoá dữ liệu một cửa hàng, khôi phục riêng một cửa hàng, quản lý chi nhánh bên trong một cửa hàng (đã có).

## 4. Bản đồ tri thức Silk

Đọc danh mục ở KI:`docs/silk/index.json`.

| Silk (ID, phiên bản) | Repo, commit | Dùng thật không | Trạng thái của Silk | Quy tắc kế thừa |
|---|---|---|---|---|
| `identity.erp-authority-axis` 0.1.0 | KI@ee2f480e | một phần, chưa nghiệm thu | đề xuất (proposed) | người dùng do Kế toán quản thì Kiot không sửa (BR13) |
| `retail.store-cutover` 0.3.0 | KI@ee2f480e | một phần, chưa nghiệm thu | đề xuất (proposed) | mẫu đổi trạng thái: kiểm trạng thái đang có, bắt buộc lý do (BR09) |
| `retail.shop-profile` 0.2.0 | KI@ee2f480e | một phần, chưa nghiệm thu | đề xuất (proposed) | tên, địa chỉ, logo theo cửa hàng (BR17) |
| `retail.counter-access` 0.1.0 | KI@ee2f480e | một phần, chưa nghiệm thu | đề xuất (proposed) | quyền theo quầy giữ nguyên, nằm dưới quyền cửa hàng |
| `retail.activity-log` 0.2.1 | KI@ee2f480e | một phần, chưa nghiệm thu | đề xuất (proposed) | ghi ai làm gì |

- Năm Silk trên đều mới ở mức đề xuất, mã làm một phần, chưa có bằng chứng nghiệm thu. Kế thừa quy tắc thì phải chạy ca kiểm lại.
- `NOT_FOUND`: Silk về chuỗi, vùng của chuỗi, tạo cửa hàng, vòng đời cửa hàng. Đã tìm trong danh mục Silk của Kiot.
- Tri thức mới: nối các tài khoản của cùng một người, tạo hàng loạt chạy tiếp được, đình chỉ không làm mất chứng từ.
- Ứng viên: `retail.chain-admin` (chưa tạo).
- Mâu thuẫn giữa nguồn: PF:`docs/research/NC-006-DA-CHI-NHANH-DANH-MUC-SO-CAI.md` nói sổ theo pháp nhân; quyết định của P9 là một cửa hàng ↔ một đơn vị Kế toán. Theo quyết định P9. Khuôn mã đơn vị ở chuẩn và ở lõi khác nhau, xem Q6.

## 5. Phần còn thiếu

| Muốn | Đã có | Thiếu | Ở repo |
|---|---|---|---|
| Biết cửa hàng nào thuộc chuỗi, vùng nào | thiết kế đã duyệt | bảng, thao tác | open-backend |
| Một người vào nhiều cửa hàng | hàm mở phiên | nối tài khoản, chuyển đơn vị | open-backend |
| Tạo cửa hàng từ màn | lệnh triển khai | hàm chạy lúc ứng dụng đang chạy, cấp số an toàn khi chạy song song | open-backend |
| Đình chỉ, lưu trữ | khoá cả bản cài | vòng đời từng đơn vị, chặn ở máy chủ | open-backend |
| Quyền theo vùng | quyền trong một cửa hàng | quyền theo nhóm | open-backend |
| Nạp 10.000 cửa hàng | đọc tệp, xem trước theo từng loại dữ liệu | việc nền chạy tiếp được, chốt từng cửa hàng | open-kiot |
| Màn hình chuỗi | khung quản trị | toàn bộ | open-kiot |

## 6. Quy trình nghiệp vụ

```mermaid
flowchart LR
  A[Lập vùng] --> B{Thêm cửa hàng}
  B -->|một cái| C[Nhập mã, tên, vùng]
  B -->|nhiều| D[Tải tệp, xem trước]
  D --> E{Có dòng lỗi?}
  E -->|có| F[Tải danh sách lỗi, sửa tệp] --> D
  E -->|chấp nhận phần đúng| G[Chạy nền, dừng và chạy tiếp được]
  C --> H[Cửa hàng đang mở]
  G --> H
  H --> I[Giao người theo vùng hoặc cửa hàng]
  I --> J[Người đó chuyển vào và làm việc]
  H --> K[Đình chỉ] --> L{Còn việc dở?}
  L -->|còn| M[Đóng ca, xử đơn, gửi hết chứng từ] --> L
  L -->|hết| N[Lưu trữ]
  K --> H
```

| Bước | Ai | Ở đâu | Làm gì | Ra gì |
|---|---|---|---|---|
| 1 | Quản chuỗi | Vùng | lập cây vùng | vùng để xếp cửa hàng |
| 2 | Quản chuỗi | Thêm cửa hàng | nhập mã, tên, vùng, mẫu | cửa hàng đang mở, có quầy đầu tiên |
| 3 | Quản chuỗi | Nạp từ tệp | tải tệp, xem lỗi từng dòng, xác nhận | việc chạy nền, có tiến độ |
| 4 | Quản chuỗi | Giao quyền | chọn người, vai, phạm vi | người đó thấy thêm cửa hàng |
| 5 | Quản vùng, nhân viên | ô chọn trên thanh | chọn cửa hàng | làm việc ở cửa hàng mới |
| 6 | Quản chuỗi | Chi tiết cửa hàng | đình chỉ kèm lý do | không bán mới, việc dở vẫn xong được |
| 7 | Quản chuỗi | Chi tiết cửa hàng | lưu trữ khi hết việc dở | chỉ còn xem |

## 7. Kết quả mong đợi

- Quản chuỗi mở danh sách thấy 128 cửa hàng: 120 đang mở, 5 đình chỉ, 3 lưu trữ. Lọc vùng nào thì số phía trên đổi theo vùng đó.
- Nạp tệp 10.000 dòng thấy 9.990 tạo được, 10 lỗi, mỗi lỗi có câu nói rõ. Dừng rồi chạy tiếp vẫn ra 9.990.
- Nhân viên có hai cửa hàng chuyển qua lại không nhập lại mật khẩu. Người chỉ có một cửa hàng không thấy ô chọn.
- Đình chỉ xong, quầy không mở ca mới được; ca cũ vẫn đóng được; chứng từ chờ vẫn sang Kế toán.

## 8. Mockup

Màu đỏ là phần cần thêm. Mọi dữ liệu là giả lập.

### M01 Danh sách cửa hàng (bình thường và thiếu dữ liệu)

![M01 Danh sách cửa hàng](hinh/qtch-m01-danh-sach.svg)

*Mockup đề xuất, không phải ảnh chụp màn hình hiện tại.*

| Số | Thay đổi | FR |
|---|---|---|
| ① | Ô chọn cửa hàng, kể cả Văn phòng chuỗi | FR06 |
| ② | Số tổng theo trạng thái, khớp bộ lọc | FR02 |
| ③ | Nạp từ tệp, Thêm cửa hàng | FR03, FR04 |
| ④ | Vào thẳng cửa hàng | FR06 |

Dòng `dn-001` là ca **thiếu dữ liệu**: ghi "Chưa có số", không hiện 0.

### M02 Nạp từ tệp

![M02 Nạp từ tệp](hinh/qtch-m02-nap-tep.svg)

*Mockup đề xuất, không phải ảnh chụp màn hình hiện tại.*

| Số | Thay đổi | FR |
|---|---|---|
| ① | Đếm dòng trước khi tạo | FR04 |
| ② | Lỗi từng dòng, tải về được | FR04 |
| ③ | Tiến độ, dừng, chạy tiếp, huỷ phần còn lại | FR05 |

### M03 Chi tiết cửa hàng và đình chỉ

![M03 Chi tiết cửa hàng](hinh/qtch-m03-chi-tiet.svg)

*Mockup đề xuất, không phải ảnh chụp màn hình hiện tại.*

| Số | Thay đổi | FR |
|---|---|---|
| ① | Nút Đình chỉ, chỉ hiện với người có quyền | FR07 |
| ② | Nói rõ việc dở trước khi đình chỉ, bắt buộc lý do | FR07 |
| ③ | Ai được vào, nhờ quyền ở vùng hay ở cửa hàng | FR09 |

### M04 Chuyển cửa hàng và ca không đủ quyền

![M04 Chuyển cửa hàng và không đủ quyền](hinh/qtch-m04-chuyen-va-khong-quyen.svg)

*Mockup đề xuất, không phải ảnh chụp màn hình hiện tại.*

| Số | Thay đổi | FR |
|---|---|---|
| ① | Chọn cửa hàng, hỏi khi còn giỏ dở | FR06 |
| ② | Không đủ quyền: không lộ tên, không lộ số cửa hàng | FR10 |

## 9. Quy tắc nghiệp vụ

| Mã | Quy tắc | Nguồn | Trạng thái |
|---|---|---|---|
| BR01 | Một cửa hàng là một đơn vị dữ liệu riêng; chuỗi là nhiều cửa hàng | KI:`docs/adr/ADR-0004-mo-hinh-trien-khai.md:20` | kế thừa |
| BR02 | Mỗi việc ghi nằm trong đúng một cửa hàng. Xem gộp thì chỉ xem | PF:`docs/research/NC-006-DA-CHI-NHANH-DANH-MUC-SO-CAI.md:18` | kế thừa |
| BR03 | Một cửa hàng thuộc nhiều nhất một chuỗi và một vùng tại một thời điểm; đổi vùng thì giữ lịch sử | KT:ADR-0022 cho hiệu lực theo ngày | đề xuất |
| BR04 | Mã cửa hàng duy nhất trong cả bản cài, không đổi sau khi tạo, không dùng lại | mã đơn vị duy nhất ở lõi | một phần kế thừa; "không dùng lại" là đề xuất |
| BR05 | Tạo cửa hàng hỏng ở bước nào thì không để lại gì | — | đề xuất |
| BR06 | Tạo cửa hàng không tự tạo đơn vị bên Kế toán | KT:`docs/adr/ADR-0037-khoa-cai-dat-open-pos-moi-blog-mot-tenant.md` | kế thừa |
| BR07 | Gửi lại cùng một yêu cầu hoặc chạy lại cùng một dòng tệp không tạo thêm cửa hàng | brief, ca B03 | kế thừa |
| BR08 | Dòng lỗi không chặn dòng đúng; huỷ việc không xoá cửa hàng đã tạo | — | đề xuất |
| BR09 | Đổi trạng thái phải có lý do, và bị từ chối nếu trạng thái vừa bị người khác đổi | Silk `retail.store-cutover` | kế thừa |
| BR10 | Đình chỉ: không mở ca mới, không bán mới. Ca đang mở vẫn đóng, đơn chờ vẫn xử, chứng từ vẫn gửi hết | — | đề xuất, xem Q3 |
| BR11 | Chỉ lưu trữ khi không còn ca mở, đơn chờ, đơn mất mạng chờ duyệt, chứng từ chờ gửi. Không xoá cửa hàng | brief §2.1 | một phần kế thừa |
| BR12 | Không giao quyền mà người giao không có. Vai chủ không giao theo vùng | PF:`docs/standard/BIZCITY-USERS-ROLES-v1.md` (R-USER-4) | kế thừa |
| BR13 | Người dùng do Kế toán quản thì Kiot chỉ xem, không sửa | Silk `identity.erp-authority-axis` | kế thừa |
| BR14 | Thu hồi quyền có hiệu lực ở yêu cầu kế tiếp | OB18:`packages/platform/src/core/security/session-state.ts:67` | kế thừa |
| BR15 | Không tự nối hai tài khoản chỉ vì trùng email | cùng nguyên tắc mã nối ở KT:ADR-0037 | đề xuất |
| BR16 | Số chưa đo được ghi "Chưa có số", không ghi 0 | khuôn đặc tả | kế thừa |
| BR17 | Tên, địa chỉ, logo in trên hoá đơn là của từng cửa hàng; chuỗi không ghi đè | Silk `retail.shop-profile` | kế thừa |

## 10. Ví dụ số

**Ví dụ 1, số tổng.** 120 đang mở + 5 đình chỉ + 3 lưu trữ = **128**. Chưa nối Kế toán 14 là một cách đếm khác, không cộng vào 128. Đình chỉ thêm 1 cửa hàng: 119 + 6 + 3 = 128.

**Ví dụ 2, nạp tệp.**

| Bước | Số |
|---|---:|
| Dòng trong tệp | 10.000 |
| Mã đã có trong hệ thống | 4 |
| Trùng mã trong tệp (dòng sau bị loại) | 3 |
| Thiếu tên | 2 |
| Vùng không có | 1 |
| Tổng dòng lỗi | 4 + 3 + 2 + 1 = **10** |
| Tạo được | 10.000 − 10 = **9.990** |
| Dừng khi đã xong | 4.210 |
| Còn lại khi chạy tiếp | 9.990 − 4.210 = **5.780** |
| Tổng sau khi chạy tiếp | 4.210 + 5.780 = **9.990** |
| Chạy lại cả việc với cùng khoá | thêm **0** |

**Ví dụ 3, quyền theo vùng.** Miền Nam có 30 cửa hàng. Nhân viên A được giao vai quản vùng Miền Nam: thấy 30. Chuyển 1 cửa hàng từ Miền Nam sang Miền Trung: thấy 29 ở yêu cầu kế tiếp. Thu hồi quyền: thấy 0.

**Ví dụ 4, đình chỉ.** Cửa hàng có 1 ca mở, 2 đơn chờ tiền, 3 chứng từ chờ gửi. Đình chỉ được. Lưu trữ bị từ chối vì còn 1 + 2 + 3 = 6 việc dở. Đóng ca, xử 2 đơn; 2 đơn được xác nhận sinh thêm 2 chứng từ nên có 3 + 2 = 5 chứng từ phải gửi. Gửi hết thì lưu trữ được.

## 11. Yêu cầu chức năng

| Mã | Yêu cầu | BR | Mockup | UAT |
|---|---|---|---|---|
| FR01 | Danh sách cửa hàng: tìm mã hoặc tên không dấu, lọc vùng và trạng thái, phân trang ở máy chủ | BR01, BR02, BR16 | M01 | UAT01, UAT02 |
| FR02 | Số tổng theo trạng thái, khớp bộ lọc và phạm vi của người xem | BR16 | M01 ② | UAT01, UAT02 |
| FR03 | Tạo một cửa hàng, có quầy đầu tiên và áp mẫu | BR04, BR05, BR06, BR07, BR17 | M01 ③ | UAT03, UAT04 |
| FR04 | Nạp tệp: xem trước, lỗi từng dòng, tải danh sách lỗi | BR04, BR08 | M02 ①, M02 ② | UAT05 |
| FR05 | Chạy nền: tiến độ, dừng, chạy tiếp, huỷ phần còn lại | BR05, BR07, BR08 | M02 ③ | UAT06, UAT07 |
| FR06 | Chuyển cửa hàng không nhập lại mật khẩu; hỏi khi còn giỏ dở | BR02, BR15 | M01 ①, M01 ④, M04 ① | UAT08, UAT09 |
| FR07 | Đình chỉ và mở lại, nói trước việc dở, bắt buộc lý do | BR09, BR10 | M03 ①, M03 ② | UAT10, UAT11 |
| FR08 | Lưu trữ khi hết việc dở, báo rõ còn gì | BR11 | M03 | UAT12 |
| FR09 | Lập vùng, chuyển vùng, giao và thu hồi quyền theo chuỗi, vùng, cửa hàng | BR03, BR12, BR13, BR14 | M03 ③ | UAT13, UAT14 |
| FR10 | Máy chủ từ chối người không có quyền; màn không lộ dữ liệu | BR02, BR12 | M04 ② | UAT15 |
| FR11 | Nhật ký: ai, lúc nào, việc gì, cửa hàng nào, lý do, trước và sau | BR09 | M03 | UAT16 |
| FR12 | Kế toán tắt thì vẫn tạo, chuyển, đình chỉ được; việc cấp quyền do Kế toán quản thì dừng và nói rõ | BR06, BR13 | M01 | UAT17 |

**PR làm từng yêu cầu** (mã ở mục 8 của tài liệu lane): FR01, FR02 → P9-L1-11 · FR03 → P9-L1-12 · FR04, FR05 → P9-L1-15 · FR06 → P9-L1-13 · FR07, FR08 → P9-L1-16 · FR09 → P9-L1-11, P9-L1-14 · FR10, FR12 → mọi PR từ P9-L1-11 · FR11 → P9-L1-03, P9-L1-17.

## 12. Dữ liệu

| Dữ liệu | Kiểu | Nguồn | Bắt buộc | Đã có? |
|---|---|---|---|---|
| Mã cửa hàng | chữ, khuôn theo Q6 | người nhập, tệp | có | có cột ở lõi |
| Tên | chữ, 1 tới 160 | người nhập, tệp | có | có |
| Vùng | chọn trong cây | người nhập, tệp | không; thiếu thì "Chưa xếp vùng" | **thêm** ở lõi |
| Địa chỉ, điện thoại | chữ | người nhập, tệp | không | có ở thông tin in |
| Mẫu cửa hàng | chọn | người nhập, tệp | không; thiếu thì mẫu mặc định | **thêm** ở Kiot |
| Người quản lý | email để gửi lời mời | người nhập, tệp | không | lời mời có ở lõi |
| Trạng thái | đang mở, đình chỉ, lưu trữ | hệ thống | có | **thêm** ở lõi |
| Lý do đổi trạng thái | chữ, 1 tới 500 | người nhập | có khi đổi | **thêm** |
| Nối các tài khoản của một người | mã chung, không chứa tên, email | hệ thống | có khi có từ hai nơi | **thêm** ở lõi |
| Giao quyền theo nhóm | người, vai, phạm vi, hiệu lực | người nhập | có | **thêm** ở lõi |
| Việc nạp, dòng nạp | trạng thái từng dòng, khoá chống trùng | hệ thống | có | **thêm** ở Kiot |
| Tình trạng từng cửa hàng | ca mở, chờ gửi, giờ đo | việc nền | không | **thêm** ở Kiot |

Chi tiết bảng, khoá, chỉ mục: mục 4 của [tài liệu lane](../phases/P9-QUAN-TRI-CUA-HANG/20-LANE1-CUA-HANG-VA-CHUOI.md).

## 13. Ảnh hưởng kế toán

- **Không sinh bút toán.** Tạo, chuyển, đình chỉ, lưu trữ cửa hàng không tạo chứng từ tiền, hàng hay công nợ.
- Đình chỉ **không** dừng gửi chứng từ đã có. Dừng gửi là thao tác riêng của phần kết nối Kế toán.
- Lưu trữ khi còn chứng từ chờ gửi bị từ chối, để không thiếu doanh thu ở Kế toán.
- Đổi vùng không đổi sổ: mỗi cửa hàng vẫn nối đúng một đơn vị Kế toán.
- Kỳ đã khoá ở Kế toán: không liên quan việc quản cửa hàng; chứng từ gửi muộn theo luật sẵn có của phần gửi.

## 14. Phân quyền

Quyền đánh dấu "mới" chưa có trong repo.

| Thao tác | Quyền | Quản chuỗi | Quản vùng | Quản lý cửa hàng | Thu ngân |
|---|---|---|---|---|---|
| Xem danh sách, tổng quan | `chuoi:xem` (mới) | cả chuỗi | trong vùng | không | không |
| Sửa thông tin, chuyển vùng | `chuoi:sua` (mới) | được | không | không | không |
| Tạo một, nạp tệp | `chuoi:cua-hang-tao` (mới) | được | không | không | không |
| Đình chỉ, mở lại, lưu trữ | `chuoi:vong-doi` (mới) | được | không | không | không |
| Giao quyền theo vùng | `chuoi:phan-quyen` (mới) | được, xác thực lại | không | không | không |
| Áp cài đặt nhiều nơi | `chuoi:cai-dat` (mới) | được | không | không | không |
| Quản người của một cửa hàng | `users:write`, `roles:assign` (lõi) | được | Q4 | theo vai hiện có | không |
| Sửa cấu hình cửa hàng | `kiot:cau-hinh-sua` (có) | được | Q4 | chưa gán sẵn cho vai này | không |
| Chuyển cửa hàng | không cần quyền riêng | nơi được giao | nơi được giao | nơi có tài khoản | nơi có tài khoản |

Ẩn nút không thay cho kiểm ở máy chủ. Quyền theo quầy giữ nguyên.

## 15. Ngoại lệ và điều không được sai

| Mã | Ca | Xử lý |
|---|---|---|
| EX01 | Mã đã có | từ chối, báo mã trùng; không lộ tên cửa hàng nếu thuộc chuỗi khác |
| EX02 | Máy chủ tắt giữa lúc nạp | dòng đang dở huỷ hết; chạy tiếp từ dòng chưa xong |
| EX03 | Hai người cùng đổi trạng thái | người sau bị từ chối, tải lại |
| EX04 | Bị thu hồi quyền khi đang làm | yêu cầu kế tiếp bị từ chối, về cửa hàng khác hoặc màn đăng nhập |
| EX05 | Chuyển khi còn giỏ dở | hỏi lại; giỏ ở lại cửa hàng cũ |
| EX06 | Còn đơn bán lúc mất mạng chưa gửi trên máy | không cho chuyển cho tới khi gửi xong |
| EX07 | Email đã có ở cửa hàng đích mà chưa nối | dừng, yêu cầu xác nhận |
| EX08 | Kế toán tắt | quản cửa hàng vẫn chạy; việc cấp quyền do Kế toán quản thì dừng |
| EX09 | Chuyển vùng khi còn người có quyền theo vùng cũ | báo trước ai mất quyền, rồi mới cho chuyển |
| EX10 | Xoá vùng còn cửa hàng | từ chối, nêu số cửa hàng |

| Mã | Điều không được sai |
|---|---|
| INV01 | Người của chuỗi hoặc cửa hàng này không đọc, không ghi được dữ liệu của nơi khác |
| INV02 | Một dòng tệp tạo nhiều nhất một cửa hàng |
| INV03 | Số đang mở + đình chỉ + lưu trữ = tổng số cửa hàng |
| INV04 | Không có cửa hàng tạo dở |
| INV05 | Đình chỉ và lưu trữ không làm mất đơn, ca, chứng từ chờ gửi |
| INV06 | Không ai tự nâng quyền của mình, trực tiếp hay qua vùng |
| INV07 | Mỗi lần tạo, đổi trạng thái, giao quyền có đúng một dòng nhật ký |

## 16. Nghiệm thu

Tất cả **chưa chạy**.

| Mã | Ca | Kết quả đúng | FR |
|---|---|---|---|
| UAT01 | Mở danh sách 128 cửa hàng, lọc vùng, sang trang | không trùng, không sót; số tổng khớp bộ lọc | FR01, FR02 |
| UAT02 | Một cửa hàng chưa đo được tình trạng | ghi "Chưa có số", tổng nói còn thiếu 1 | FR01, FR02 |
| UAT03 | Tạo 2 cửa hàng bằng màn thật, bán thử khi chưa nối Kế toán | bán được; Kế toán không có đơn vị mới | FR03 |
| UAT04 | Bấm tạo hai lần; tạo trùng mã; làm hỏng bước tạo quầy | 1 cửa hàng; báo trùng; không còn dòng nào | FR03 |
| UAT05 | Nạp tệp theo ví dụ 2 | 9.990 tạo được, 10 lỗi đúng loại | FR04 |
| UAT06 | Tắt tiến trình khi đang chạy, bật lại, chạy tiếp | đúng 9.990, không trùng | FR05 |
| UAT07 | Chạy lại cùng khoá; huỷ khi còn dòng | thêm 0; cửa hàng đã tạo còn nguyên | FR05 |
| UAT08 | Người có 2 cửa hàng chuyển qua lại | dữ liệu đúng nơi; phiên cũ không dùng được | FR06 |
| UAT09 | Chuyển khi còn giỏ dở; chuyển khi còn đơn mất mạng chưa gửi | giỏ: có hỏi, giỏ ở lại cửa hàng cũ; đơn: không cho chuyển tới khi gửi xong | FR06 |
| UAT10 | Đình chỉ khi có ca mở, đơn chờ, chứng từ chờ | không bán mới; đóng ca được; chứng từ gửi hết | FR07 |
| UAT11 | Hai người cùng đình chỉ; đình chỉ không lý do | một người bị từ chối; không lý do thì không cho | FR07 |
| UAT12 | Lưu trữ theo ví dụ 4 | bị từ chối khi còn việc dở, được khi hết | FR08 |
| UAT13 | Giao quyền vùng, chuyển vùng, thu hồi theo ví dụ 3 | 30, 29, 0 | FR09 |
| UAT14 | Giao quyền mình không có; giao chéo chuỗi | bị từ chối, có nhật ký | FR09 |
| UAT15 | Thu ngân mở thẳng địa chỉ màn chuỗi và gọi thẳng máy chủ | bị từ chối; không thấy tên hay số cửa hàng | FR10 |
| UAT16 | Xem nhật ký sau các ca trên | đủ người, giờ, lý do, trước và sau | FR11 |
| UAT17 | Tắt Kế toán rồi tạo, chuyển, đình chỉ, giao quyền | ba việc đầu chạy; việc do Kế toán quản nói rõ vì sao dừng | FR12 |

## 17. Bảng điểm sẵn sàng của tài liệu

| Tiêu chí | Trọng số | Mức | Điểm |
|---|---:|---|---:|
| Xác minh hiện trạng | 10 | Đã kiểm chứng (đọc mã ở commit ghi rõ) | 10 |
| Mục tiêu và phạm vi | 10 | Đã đặc tả | 7 |
| Quy trình | 10 | Đã đặc tả | 7 |
| Mockup và kết quả mong đợi | 10 | Đã đặc tả | 7 |
| Quy tắc và ví dụ | 15 | Đã đặc tả | 10,5 |
| Yêu cầu chức năng | 10 | Đã đặc tả | 7 |
| Kế toán và toàn vẹn dữ liệu | 10 | Đã đặc tả | 7 |
| Ngoại lệ và phân quyền | 10 | Đang chờ (Q3, Q4) | 3 |
| Nghiệm thu | 10 | Đã đặc tả, chưa chạy | 7 |
| Truy vết và Silk | 5 | Đã đặc tả | 3,5 |
| **Tổng** | **100** | | **69** |

**Điều kiện chặn:** Q3, Q4, Q6 chưa quyết. Lõi chưa có năm phần ở mục 5. Kết luận: **Chưa sẵn sàng triển khai**.

## 18. Bảng điểm Silk

| Tiêu chí | Kết quả |
|---|---|
| Discovery | tìm ở danh mục Silk của Kiot: 5 Silk liên quan, 0 Silk cùng ý định |
| Reuse | 9 quy tắc kế thừa trọn vẹn trên 17: BR01, BR02, BR06, BR07, BR09, BR12, BR13, BR14, BR17; thêm BR16 theo khuôn là 10 trên 17 |
| Coverage | có: thông tin cửa hàng, quyền theo quầy, đổi trạng thái. Chưa có: chuỗi, vùng, tạo, vòng đời |
| Delta | 5 quy tắc mới: BR03, BR05, BR08, BR10, BR15; 2 quy tắc kế thừa một phần: BR04, BR11 |
| Traceability | 12 trên 12 FR có BR và UAT |
| Continuity | CREATE |
| Handoff Readiness | đủ khối bàn giao, còn 5 câu chặn |
| Rediscovery Cost Saved | Chưa đo |

## 19. Điều cần quyết

Q1 tới Q7 ở đây là Q-L1-1 tới Q-L1-7 của tài liệu lane. Thứ tự trả lời: [trang câu hỏi của P9](../phases/P9-QUAN-TRI-CUA-HANG/70-CAU-HOI-CHU-DU-AN.md).

| Mã | Câu hỏi | Repo đã có gì | Còn phải chốt | Đề xuất | Hệ quả | Ai quyết | Chặn |
|---|---|---|---|---|---|---|---|
| Q1 | Tầng chuỗi và "một người nhiều cửa hàng" đặt ở lõi? | mô hình nhóm đã duyệt ở Kế toán | đưa vào open-backend hay để ở Kiot | lõi | ở Kiot thì thành hệ danh tính thứ hai | chủ dự án | **đã quyết 01/01/2027: ở lõi** |
| Q2 | Mỗi chuỗi có một văn phòng chuỗi không bán hàng? | `ho_tenant_id` trong ADR-0022 | dùng cho Kiot không | có | không có thì cần luật tách dữ liệu mới | chủ dự án | **đã quyết 01/01/2027: có** |
| Q3 | Đình chỉ rồi còn nhận trả hàng không? | `NOT_FOUND` ở ADR, CAU-HOI-P0, Silk | luật | không nhận | nhận thì két còn biến động | chủ dự án | có |
| Q4 | Quản vùng vào cửa hàng được sửa không? | chuẩn: quản vùng không mở hết sổ | mức mặc định | chỉ xem | cho sửa thì một người đổi nhiều nơi | chủ dự án | có |
| Q5 | Ai được tạo cửa hàng? | `NOT_FOUND` | vai | chỉ quản chuỗi | rộng hơn thì khó kiểm | chủ dự án | không |
| Q6 | Khuôn mã cửa hàng? | chuẩn và lõi khác nhau; hệ cũ dùng mã số | chọn khuôn, chỗ giữ mã cũ | theo chuẩn, mã cũ ở cột riêng | mã số thì lệch chuẩn liên thông | chủ dự án | có |
| Q7 | Mã đã lưu trữ có dùng lại? | mã duy nhất cả bản cài | luật | không | dùng lại thì tra cứu cũ lẫn nhau | chủ dự án | không |

## 20. Bàn giao Silk và nguồn

```yaml
silk_handoff:
  intent: Quản nhiều cửa hàng của một chuỗi trong một bản cài, dữ liệu từng cửa hàng vẫn tách riêng
  decision: CREATE
  existing:
    - {id: identity.erp-authority-axis, version: 0.1.0, repo: open-kiot, commit: ee2f480e}
    - {id: retail.store-cutover, version: 0.3.0, repo: open-kiot, commit: ee2f480e}
    - {id: retail.shop-profile, version: 0.2.0, repo: open-kiot, commit: ee2f480e}
    - {id: retail.counter-access, version: 0.1.0, repo: open-kiot, commit: ee2f480e}
    - {id: retail.activity-log, version: 0.2.1, repo: open-kiot, commit: ee2f480e}
  candidate: retail.chain-admin
  base_commit: ee2f480e
  rules: [BR01, BR02, BR03, BR04, BR05, BR06, BR07, BR08, BR09, BR10, BR11, BR12, BR13, BR14, BR15, BR16, BR17]
  invariants: [INV01, INV02, INV03, INV04, INV05, INV06, INV07]
  exceptions: [EX01, EX02, EX03, EX04, EX05, EX06, EX07, EX08, EX09, EX10]
  requirements: [FR01, FR02, FR03, FR04, FR05, FR06, FR07, FR08, FR09, FR10, FR11, FR12]
  uat: [UAT01, UAT02, UAT03, UAT04, UAT05, UAT06, UAT07, UAT08, UAT09, UAT10, UAT11, UAT12, UAT13, UAT14, UAT15, UAT16, UAT17]
  confirmed: [một cửa hàng là một đơn vị, chuỗi là nhiều đơn vị, một cửa hàng nối đúng một đơn vị Kế toán, Kế toán tắt vẫn bán]
  open_decisions: [Q3, Q4, Q5, Q6, Q7]
  blocking: [Q3, Q4, Q6]
  sources: [docs/adr/ADR-0004-mo-hinh-trien-khai.md, docs/phases/CAU-HOI-P0.md, docs/phases/P9-QUAN-TRI-CUA-HANG/20-LANE1-CUA-HANG-VA-CHUOI.md, open-ketoan ADR-0022, open-ketoan ADR-0037, bizcity-platform BIZCITY-USERS-ROLES-v1, bizcity-platform NC-006]
  contributors: []
  sharing: private
```

Đưa tệp này cho người làm đang mở repo và nói: *Triển khai nghiệp vụ này.*
