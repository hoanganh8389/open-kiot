# Bảng điểm module mang đi được và hành trình liên ứng dụng

<!-- [2027-01-01 12:26 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — bản dùng trong repo của PORTABLE-MODULE-SCOREBOARD: 12 cổng + trọng số, X01–X10, luật điểm, nhóm module đóng băng, sổ module; chưa chấm -->

**Hôm nay chưa chấm được điểm nào.** Mọi ô là `UNKNOWN`: chưa đủ biên nhận để nói đạt hay không đạt. Không đọc thành "0 điểm thực lực", cũng không đọc thành "sắp đạt".

Trang này là **điểm quản trị của Open-Kiot**: giúp chủ dự án thấy tiến độ. Nó **không phải chứng nhận**. Chứng nhận module mang đi được (APR100) do open-backend xét. Hai kết quả ghi ở hai cột riêng; khác nhau thì kết quả của open-backend thắng về chứng nhận.

Cách kiểm bằng chứng: [P9 · 61](../phases/P9-QUAN-TRI-CUA-HANG/61-BANG-CHUNG-VA-BO-KIEM.md). Bảng điểm theo nguồn cũ và bài tải: [P9 · 60](../phases/P9-QUAN-TRI-CUA-HANG/60-NGHIEM-THU-VA-TAI.md).

Viết tắt: `OB` = `open-backend@cae38095`, `BP` = `bizcity-platform@0a8e909a`, `OK` = `open-ketoan@b5884113`, `K` = `open-kiot@9710d21c`. `APR` = `OB:docs/phases/PHASE-009-UNIVERSAL-INHERITANCE-UPGRADE`.

## 1. Nguồn gốc của trọng số

| Câu hỏi | Kết quả đã kiểm |
|---|---|
| APR100 có 12 cổng không? | Có, PM-01…PM-12 (`APR/63-APR100-PORTABLE-MODULE.md:39`) |
| APR100 có chốt nghĩa từng cổng không? | **Chưa.** Tài liệu tự ghi tên cổng là suy ra, chờ chủ dự án xác nhận (`APR/63-apr100/pm-projection.md:19`) |
| APR100 có trọng số không? | **Không.** Nó chấm theo mức P0–P5 cộng dồn |
| "Phase-049" có ở đâu? | Không có phase này ở cả ba repo. Chữ `PHASE-049` chỉ nằm trong dữ liệu mẫu của bộ kiểm (`OK:tests/conformance/fixtures/flow-scoreboard/README.md:10`) |
| Vậy trọng số ở mục 2 từ đâu? | Từ tệp SCOREBOARD chủ dự án giao ngày 01/01/2027. Tệp nói "kế thừa nguyên Phase-049"; **không đối chiếu được** vì không có bản gốc |

Kết luận: dùng trọng số này làm trọng số quản trị của Kiot. Không ghi là "điểm APR100". Xác nhận ở câu V2-A-1 ([61, mục 10](../phases/P9-QUAN-TRI-CUA-HANG/61-BANG-CHUNG-VA-BO-KIEM.md#10-câu-hỏi-cho-chủ-dự-án)).

## 2. Mười hai cổng, 100 điểm

Mã máy đọc dùng dạng của open-backend: `PM-01`.

| Cổng | Điểm | Đạt khi có bằng chứng cho **mọi** ý |
|---|---:|---|
| PM-01 Danh tính | 8 | Mã, phiên bản, chủ, tệp khai báo ổn định. Sổ module tìm ra đúng nó. Trùng mã thì bị phát hiện. Biên nhận ghi đúng gói thật |
| PM-02 Ranh giới | 12 | 0 vòng phụ thuộc giữa các module. Mỗi bảng một nơi ghi. Không gọi mã riêng, không ghi bảng của module khác. Có ca cố ý vi phạm bị bắt. Kiểm kê phủ đúng phần mã đang chạy |
| PM-03 Cổng công khai | 10 | Thao tác, đường gọi, menu, hook, sự kiện đều được khai và có phiên bản. Danh sách khai khớp danh sách lúc chạy. Có ca kiểm đăng nhập, đơn vị, phạm vi. Không phụ thuộc ngầm |
| PM-04 Gói bất biến | 8 | Mã băm phủ mọi mã, phụ thuộc, migration. Dựng lại ra cùng gói. Sửa mã nghiệp vụ nằm ngoài gói thì bằng chứng phải mất hiệu lực |
| PM-05 Dựng và thử riêng | 10 | Dựng, thử trên môi trường sạch, không đọc lén cây mã của repo. PostgreSQL thật |
| PM-06 Lắp vào, vòng đời | 8 | Cài, bật, tắt, gỡ mà giữ dữ liệu. Không sửa tay lõi. Cài hai lần, khởi động lại vẫn đúng |
| PM-07 Thiếu phần bắt buộc | 7 | Từ chối rõ ràng, tra được lý do. Không lách cổng đăng nhập hay cổng sổ. Thử thật với phần bắt buộc bị bỏ ra |
| PM-08 Thiếu phần tuỳ chọn | 5 | Tắt Kế toán, CRM, thanh toán, báo cáo thì phần đã hứa vẫn chạy. Hiện trạng thái và cách hồi phục |
| PM-09 Dữ liệu của mình, khôi phục | 10 | Lược đồ riêng, migration có mã băm. Thử migration hỏng và khôi phục trên dữ liệu có sẵn |
| PM-10 Cùng gói, nhiều nơi | 10 | Cùng mã băm cài và chạy thử được ở H1 Kế toán, H2 host tham chiếu, H3 Kiot. Chỉ có H2 thì chưa chứng minh được gì về mang đi |
| PM-11 Tương thích, nâng cấp | 7 | Khai dải phiên bản lõi. Thử trên bản lõi cũ và mới được hỗ trợ. Phiên bản sai bị từ chối |
| PM-12 Chủ, tri thức, bằng chứng | 5 | Rõ người chịu trách nhiệm, ranh giới. Silk nghiệp vụ và Silk tin cậy có lượt chạy thật. Lỗi đã gặp được đóng và dùng lại |
| **Tổng** | **100** | |

### 2.1 So với APR100

Cột giữa là nghĩa **suy ra** ở `APR/63-apr100/pm-projection.md:23-34`.

| Cổng | APR100 | Chênh | Dùng thế nào |
|---|---|---|---|
| PM-01 | Một danh tính; kiểm kê đường dẫn, dữ liệu, API, giao diện | Tệp chủ thêm người chịu trách nhiệm và biên nhận của gói | Lấy cả hai |
| PM-02 | Không nhập mã nội bộ, không ghi bảng ngoài, khai phụ thuộc | Tệp chủ chặt hơn: 0 vòng, một nơi ghi, đồ thị lúc chạy | Theo tệp chủ |
| PM-03 | Chỉ dùng cổng công khai | Tệp chủ thêm so khai báo với lúc chạy, ca đăng nhập và phạm vi | Theo tệp chủ |
| PM-04 | Phiên bản, mã băm, chặn sửa, **cài từ gói** | Tệp chủ không nhắc cài từ gói | Giữ thêm ý cài từ gói |
| PM-05 | Dựng, thử với **PostgreSQL thật** | Tệp chủ không nhắc PostgreSQL | Giữ thêm ý PostgreSQL thật |
| PM-06 | Vòng đời trên **H1 và H2, cùng mã băm** | **Lệch lớn:** tệp chủ không đòi hai nơi | Chạy một nơi thì chỉ được điểm quản trị; cột chứng nhận vẫn `BLOCKED` |
| PM-07 | Hành vi cổng, cả khi thiếu hoặc mất mạng | Tệp chủ chỉ nói phần bắt buộc | Thêm ca mất mạng |
| PM-08 | Phụ thuộc tuỳ chọn và khai báo suy giảm | Khớp | |
| PM-09 | **Nâng N-1 → N**, sao lưu, khôi phục | Tệp chủ đặt trọng tâm vào migration riêng; nâng bản nằm ở PM-11 | Ca nâng bản chạy một lần, gắn cho cả hai cổng bằng hai ca kiểm riêng |
| PM-10 | Cùng mã băm ở H1, H2, H3; **cả npm và pnpm** | Tệp chủ không nhắc npm / pnpm | Giữ cho cột chứng nhận |
| PM-11 | Nâng ở nhiều nơi dùng, biên nhận khoá, **quay lui** | Tệp chủ thêm lõi cũ và mới, từ chối bản sai | Lấy cả hai. Lõi chưa có lệnh quay lui module (LOI-11) |
| PM-12 | Làm song song, bằng chứng, dùng lại qua Open BA | Tệp chủ thêm Silk và sổ lỗi | Lấy cả hai |

Hai điều cần biết thêm:

- `pm-projection.md:26` và `63-APR100-PORTABLE-MODULE.md:43` còn ghi PM-04 bị chặn vì lõi chưa có lệnh đóng gói. Mã đã có từ v0.9.18: `bizcity module pack | verify` (`OB:packages/cli/src/module-pack.mjs`, `OB:CHANGELOG.md:1105`). Với Kiot, PM-04 là **chưa chạy**, không phải bị chặn.
- H1 / H2 / H3 được đặt cho module sinh ra ở **Kế toán** (`pm-projection.md:11-13`). Module của Kiot sinh ra ở H3. Vậy "mang đi được" nghĩa là phải cài được vào H2 và H1. Xem V2-A-4.

## 3. Mười hành trình liên ứng dụng, 100 điểm

Bảng riêng, không cộng với mục 2. Trọng số là đề xuất quản trị, không thuộc APR100. Mỗi mã chỉ đạt khi **mọi** ca bắt buộc đạt ở **cả hai chiều**, trên hai bản cài và hai CSDL thật.

| Mã | Điểm | Phải chứng minh | Ca phải bị từ chối hoặc xử lý đúng |
|---|---:|---|---|
| X01 Tạo, nối cửa hàng: Kế toán → Kiot | 10 | Người có quyền tạo; ánh xạ đúng; có biên nhận; mở thẳng đúng cửa hàng; không nhập lại | Gửi lại, cửa hàng đã có, không có quyền, sai chi nhánh, đầu kia hỏng |
| X02 Tạo, nối cửa hàng: Kiot → Kế toán | 10 | Chạy một mình rồi nối; yêu cầu tới chủ; ánh xạ được xác nhận | Trùng tên, chờ duyệt, tranh thẩm quyền, mất mạng |
| **X03** Người dùng và quyền | 17 | Một người, hai mã cục bộ; quyền và phạm vi đúng ở API cả hai đầu | Sai nơi phát hành, sai đơn vị, quyền cũ hoặc trùng, đổi vai, thu hồi, hết hạn, mất mạng |
| **X04** Cách ly đơn vị, không gian, phạm vi | 10 | Hai nơi, nhiều cửa hàng; đúng cấp cha và đúng sổ | Vượt quyền ngang và dọc, giả mã đơn vị, khoá của cửa hàng khác, đổi chế độ, lệch dữ liệu |
| X05 Mã hàng | 8 | Mã bất biến, có phiên bản và chủ; ánh xạ hai chiều; đơn vị tính, biến thể, mã vạch | Đụng mã, không rõ, chứng từ cũ, đổi tên, gửi lại, chuyển chủ |
| X06 Mã khách, đối tác | 7 | Phân biệt khách, người dùng, đối tác; CRM là tuỳ chọn | Khách vãng lai, trùng số điện thoại, người không phải chủ ghi, xem dữ liệu cá nhân |
| **X07** Nhận chứng từ | 12 | Bán xong → hàng đợi → Kế toán nhận → ACC14 chờ ghi sổ; truy ngược được | Mất phản hồi, gửi lại, khác phiên bản, sai đơn vị, thiếu ánh xạ, huỷ, trả |
| **X08** Ngày cửa hàng, cổng sổ | 16 | Đăng ký phạm vi; đủ dữ liệu ca và ngày; người có quyền đóng; ghi sổ đúng một lần **sau** khi đóng | Lách bằng API hoặc hàng loạt, QR chờ và công nợ, tới muộn, qua nửa đêm, thiếu dữ liệu, ngày hoặc kỳ đã khoá |
| X09 Chạy một mình, nối lại | 5 | Kiot chạy đủ khi không có Kế toán; nối lại giữ dữ liệu | Thiếu phần bắt buộc thì đóng, xoay hoặc thu khoá, xung đột, khởi động lại |
| X10 Màn hình trọn hành trình | 5 | J01–J04 trên hai bản cài; cấu hình một lần; xem được trạng thái và quyền | Gửi lại, bị từ chối, làm dở, lỗi, rỗng; không đụng CSDL hay dòng lệnh |
| **Tổng** | **100** | | |

Chữ **đậm** là cổng cứng. Một cổng cứng trượt, hoặc có một dòng dữ liệu chéo đơn vị, thì **không phát hành chế độ nối Kế toán**, dù tổng là 95.

Nội dung ca: J01–J04 ở [22](../phases/P9-QUAN-TRI-CUA-HANG/22-THAO-TAC-HAI-CHIEU.md); X03–X06 ở [21](../phases/P9-QUAN-TRI-CUA-HANG/21-DINH-DANH-VA-THAM-QUYEN.md); X07–X08 ở [41](../phases/P9-QUAN-TRI-CUA-HANG/41-CHUNG-TU-VA-NGAY-CUA-HANG.md).

| Mã | Ca đạt / tổng ca đóng băng | Lỗi đầu, lỗi gần nhất | Biên nhận | Trạng thái |
|---|---|---|---|---|
| X01 | — / chưa đóng băng | — | — | UNKNOWN |
| X02 | — / chưa đóng băng | — | — | UNKNOWN |
| X03 | — / chưa đóng băng | — | — | UNKNOWN |
| X04 | — / chưa đóng băng | — | — | UNKNOWN |
| X05 | — / chưa đóng băng | — | — | UNKNOWN |
| X06 | — / chưa đóng băng | — | — | UNKNOWN |
| X07 | — / chưa đóng băng | — | — | UNKNOWN |
| X08 | — / chưa đóng băng | — | — | UNKNOWN |
| X09 | — / chưa đóng băng | — | — | UNKNOWN |
| X10 | — / chưa đóng băng | — | — | UNKNOWN |

Hai chỗ dễ nhầm:

- `BP:docs/adr/ADR-0009-configure-once-standalone-connected.md:31` đã duyệt cách chấm khác: UC-01…UC-10, mười trụ mỗi trụ 10 điểm, đặt ở Open BA, "không dựng bảng mới". Bảng X ở đây vì vậy chỉ là góc nhìn của Kiot. Xem V2-A-5.
- open-backend cũng có J01…J08, nhưng là hành trình cài đặt cho lập trình viên (`OB:docs/backend-maturity/journeys.json`). Trong tệp máy đọc phải ghi `kiot:J01`, không ghi `J01` trơ.

## 4. Luật tính điểm

1. Cổng `PASS` và bộ kiểm chấp nhận bằng chứng thì được **trọn** điểm của cổng. Mọi trạng thái khác được **0**. Không có nửa điểm.
2. Tám trạng thái: `PASS`, `FAIL`, `BLOCKED`, `PARTIAL`, `STALE` (bằng chứng cũ), `UNKNOWN` (chưa biết), `NOT_RUN`, `N/A`. Hiện riêng từng loại; không gộp "chưa biết" vào "trượt".
3. Tài liệu, mã đã viết, test chưa chạy, bản giả lập, số tệp, số PR: 0 điểm.
4. `N/A` chỉ khi open-backend cho phép **và** chủ dự án duyệt có dấu vết. Không chia lại trọng số; cột "điểm tối đa" ghi rõ còn bao nhiêu.
5. Điểm module = tổng điểm các cổng đạt. Điểm phase = trung bình cộng của **mọi** module trong nhóm đã đóng băng, kể cả module bị chặn. Luôn viết kèm số module và số cổng đã có kết luận, ví dụ `điểm / 100, N module, đã kết luận a / (12 × N) cổng`.
6. Chạy một nơi hai lần không phải là hai nơi.
7. Bằng chứng của một lát nhỏ không chứng nhận cả module.
8. Đổi mã, lõi, hợp đồng, dữ liệu mẫu hoặc luật của bộ kiểm trong phạm vi một cổng thì cổng đó thành `STALE` cho tới khi chạy lại.
9. Không sửa trọng số để có lợi cho module dễ. Đổi trọng số là mở nhóm đóng băng mới.
10. Điểm cao không bỏ qua được cổng cứng, lỗi bảo mật hay sai tiền. Cùng luật với `BP:docs/standard/BIZCITY-ADOPTION-SCOREBOARD-v1.md` R-SB-3, R-SB-4.

## 5. Đóng băng nhóm module

Đóng băng để điểm không tăng chỉ vì đổi danh sách.

| Bước | Việc |
|---|---|
| 1 | Chốt commit Kiot, bản lõi, commit open-backend dùng làm chuẩn |
| 2 | Xuất đồ thị phụ thuộc và bảng chủ dữ liệu ([51](../phases/P9-QUAN-TRI-CUA-HANG/51-CHIA-MODULE-THEO-NGHIEP-VU.md)) |
| 3 | Ghi danh sách module, phiên bản, mã băm vào tệp nhóm; đặt mã `C0`, `C1`… |
| 4 | Chủ dự án duyệt nhóm. Từ đó chỉ thêm bằng cách mở nhóm mới |
| 5 | Module mới sinh ra giữa chừng ghi "chờ nhóm sau", không vào điểm hiện tại |
| 6 | Tách `kiot`: giữ `kiot` trong nhóm cũ tới khi phần tách được kiểm. Công bố bảng cũ → mới và **cả hai** điểm; không coi chênh lệch do đổi mẫu số là tiến bộ |

Nhóm `C0` đề xuất: **chỉ `kiot`**, vì hôm nay repo chỉ có một module (`K:modules/bizcity.module.json`, bản 0.1.21, khai 263 thao tác, lúc chạy 387; tên V2 ứng với phần nào: [51, mục 3](../phases/P9-QUAN-TRI-CUA-HANG/51-CHIA-MODULE-THEO-NGHIEP-VU.md#3-tên-của-v2-và-tên-đã-duyệt)). Trạng thái: **chưa đóng băng**.

## 6. Sổ module

Bốn tên `chuoi`, `danh-muc`, `mua-hang`, `bao-cao-chuoi` đã duyệt (B6). Các tên ở nửa dưới là gợi ý của tệp chủ, chốt ở trang 51. Chủ / người phụ trách và mã băm của mọi dòng: **UNKNOWN**.

| Module | Nhóm | PM-01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 | Điểm | Chứng nhận APR100 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `kiot` 0.1.21 | đề xuất C0 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| `chuoi` | chờ | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| `danh-muc` | chờ | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| `mua-hang` | chờ | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| `bao-cao-chuoi` | chờ | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |

Gợi ý chưa chốt, chưa vào nhóm nào: `kiot-sales`, `kiot-inventory`, `kiot-cash-shift`, `kiot-catalog-pricing`, `kiot-customer-loyalty`, `kiot-chain-admin`, `kiot-procurement`, `kiot-accounting-connector`, `kiot-reporting`, các bộ nối tuỳ chọn. Mười hai cổng của chúng: UNKNOWN.

Đã biết từ đọc mã, **không phải kết quả chấm**: `kiot` có 21 thư mục trong một cụm vòng và 5 bảng nhiều nơi ghi ([50, mục 2](../phases/P9-QUAN-TRI-CUA-HANG/50-KIEN-TRUC-MODULE.md)). Khi chấm, PM-02 của `kiot` nhiều khả năng là `FAIL`.

## 7. Mẫu báo cáo mỗi ngày và mỗi PR

Cột "trước" và "nay" phải cùng nhóm đóng băng. Khác nhóm thì cột chênh ghi `—`.

| Chỉ số | Trước | Nay | Chênh | Biên nhận | Chặn bởi, ai giữ |
|---|---|---|---|---|---|
| Nhóm module; số module được chứng nhận | UNKNOWN | UNKNOWN | — | | |
| Điểm PM trung bình; số cổng đã kết luận | UNKNOWN | UNKNOWN | — | | |
| P9: đạt trên tổng; đạt trên phần phải làm | UNKNOWN | UNKNOWN | — | | |
| X01–X10; cổng cứng | UNKNOWN | UNKNOWN | — | | |
| Dùng lõi thật, trùng lõi, nợ ([52](../phases/P9-QUAN-TRI-CUA-HANG/52-KE-THUA-LOI.md)) | UNKNOWN | UNKNOWN | — | | |
| Vòng, gọi mã riêng, bảng nhiều nơi ghi | UNKNOWN | UNKNOWN | — | | |
| Nấc tải cao nhất và mục tiêu đã đo | UNKNOWN | UNKNOWN | — | | |
| Silk nghiệp vụ: đã kiểm, đã dùng lại | UNKNOWN | UNKNOWN | — | | |
| Silk tin cậy: đã kiểm, đã dùng lại, lỗi đã đóng | UNKNOWN | UNKNOWN | — | | |
| Token, chi phí, thời gian | UNKNOWN | UNKNOWN | — | | |

Không đếm số trang tài liệu. Silk chỉ tính "dùng lại" khi module khác đã chạy ca kiểm của nó. Không có số token thì ghi UNKNOWN, không đoán phần tiết kiệm.

## 8. Được nói gì khi phát hành

| Nhãn | Điều kiện | Phải ghi kèm |
|---|---|---|
| Xem trước | Không cần đủ cổng | Danh sách cổng chưa kiểm |
| Thử có nối Kế toán | X03, X04, X07, X08 đạt trên hai bản cài thật | Phạm vi cửa hàng được thử |
| Dùng thật | P9 đạt theo phạm vi đã duyệt; mọi cổng bảo mật và tiền đạt; khôi phục đã thử | Nấc tải đã đo thật |
| "Module mang đi được" | open-backend xác nhận đủ 12 cổng | Phiên bản và mã băm |

Chủ dự án có thể chọn ngẫu nhiên một ô `PASS` và yêu cầu chạy lại tại chỗ. Không chạy lại được thì ô đó mất điểm.
