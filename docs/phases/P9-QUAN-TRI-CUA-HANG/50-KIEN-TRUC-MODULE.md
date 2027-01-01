# P9: kiến trúc module và phần kế thừa từ lõi

<!-- [2027-01-01 11:12 AM Johnny Chu - Chu Hoàng Anh] P9-0 — hiện trạng module, bản đồ đích, phần lõi có / thiếu, luật phối hợp -->
<!-- [2027-01-01 12:36 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — đo lại theo commit mới; số thao tác thật 387; tách chi tiết chia khoang sang 51, kế thừa lõi sang 52 -->

Trang này trả lời bốn câu: chuẩn module nào là thật, mã Kiot hôm nay dính nhau ra sao, P9 chia thành mấy module, và lõi còn thiếu gì. **P9 chưa có mã nào chạy.**

Tóm tắt:

- Kiot hôm nay là **một module duy nhất** (`kiot`). Tệp khai báo ghi 263 action; lúc chạy có **387**, vì lõi sinh thêm 124. 21 thư mục nghiệp vụ phụ thuộc vòng vào nhau. Không tắt được phần nào.
- P9 thêm **4 module mới**: `chuoi`, `danh-muc`, `mua-hang`, `bao-cao-chuoi`. Mã bán hàng đang chạy ở nguyên trong `kiot`, xếp lại thành mười khoang, mỗi bảng một chủ: [51](51-CHIA-MODULE-THEO-NGHIEP-VU.md).
- Lõi đã có phần lớn cơ chế cần dùng. Thiếu nhất là phần **nhiều cửa hàng**: tạo cửa hàng bằng job, một người dùng nhiều cửa hàng, quyền theo chuỗi / vùng, đọc gộp theo phạm vi được cấp.
- Chỗ Kiot dùng lõi thật, chỗ tự làm trùng: [52](52-KE-THUA-LOI.md).
- "Phase-049" không có. Dùng chuẩn module `bizcity_module@1` và bảng cổng APR100 thay.

Cách đọc nguồn. Mỗi trích dẫn có dạng `viết tắt:đường/dẫn:dòng`.

| Viết tắt | Nguồn |
|---|---|
| `K` | `open-kiot@9710d21c` |
| `B918` | `open-backend@61c9c79c` (thẻ v0.9.18, bản Kiot đang ghim); đường dẫn tính từ `packages/` |
| `Bm` | `open-backend@cae38095` (main, **chưa phát hành**); đường dẫn tính từ `packages/`, trừ khi bắt đầu bằng `docs/`, `templates/` |
| `T` | `open-ketoan@b5884113` |
| `P` | `bizcity-platform@0a8e909a` |

## 1. Chuẩn module: cái gì là thật

### 1.1 APR100

APR100 là tên gọi của mục tiêu **"module nghiệp vụ mang đi được"**: đóng gói một lần, cài cùng một gói (cùng mã băm) vào ứng dụng khác chạy Open Backend, không chép mã, không kéo theo cả hệ thống. Nó không phải một bộ luật riêng hay một con số điểm.

- Nguồn: `Bm:docs/phases/PHASE-009-UNIVERSAL-INHERITANCE-UPGRADE/63-APR100-PORTABLE-MODULE.md` và thư mục `63-apr100/`. Tài liệu tự ghi: mới kiểm kê và lập kế hoạch, chưa cổng nào đạt, chưa module nào được xác minh ở mức P1 trở lên.
- Ba nơi cài thử: H1 open-ketoan, H2 ứng dụng mẫu của lõi, **H3 là open-kiot**.
- Cách chấm: 12 cổng PM-01…PM-12, mỗi cổng PASS / FAIL / BLOCKED / NOT RUN kèm bằng chứng. Mức P0–P5 suy ra từ các cổng. Tên đầy đủ của các cổng trong `63-apr100/pm-projection.md` còn ghi là suy đoán, chờ chủ dự án xác nhận.

| Cổng | Ý nghĩa | Chạy được bằng lệnh ở v0.9.18 | Kiot hôm nay |
|---|---|---|---|
| PM-01 | Danh tính, kiểm kê | `bizcity module check` (kiểm manifest và thư mục) | Có 1 manifest gộp |
| PM-02 | Ranh giới: không import nội bộ, không ghi bảng module khác | Một phần: lõi chặn mã thoát khỏi thư mục và migration ngoài schema module. Kiểm import chéo **chưa có** | Không đạt, xem mục 2 |
| PM-03 | Chỉ dùng cổng công khai, phụ thuộc phải khai | Kế hoạch phụ thuộc module có; `requires.capabilities` **chưa** được kiểm | Không khai phụ thuộc nào |
| PM-04 | Gói bất biến, có phiên bản và mã băm | `bizcity module pack`, `module verify` | NOT RUN với mã Kiot |
| PM-05 | Dựng và test riêng trên PostgreSQL thật | Chưa có lệnh chung cho một module | NOT RUN |
| PM-06 | Vòng đời trên CSDL sạch | Có test của lõi trên ứng dụng mẫu | NOT RUN |
| PM-07, 08 | Thiếu nhà cung cấp, phụ thuộc tuỳ chọn | Cổng của module đang tắt trả `MODULE_DISABLED`; manifest có chỗ khai `degradation` | NOT RUN |
| PM-09, 11 | Nâng N-1 → N, khôi phục | Nâng: có. Quay lui: **không có lệnh**, chỉ khôi phục bản sao lưu | NOT RUN |
| PM-10 | Ba nơi cài cùng một mã băm | Cần cả ba repo | BLOCKED: chưa có module để đem đi |
| PM-12 | Chủ sở hữu, bằng chứng | Kiểm tay | Chưa có |

**Chênh giữa tài liệu và mã:** `pm-projection.md` còn ghi PM-04 bị chặn vì lõi chưa có lệnh đóng gói. Mã thì đã có ở v0.9.18 (`B918:cli/src/module-pack.mjs:158`). Tin mã.

### 1.2 "Phase-049": NOT_FOUND

Brief nhắc "APR100 / Phase-049". Đã tìm trong lịch sử mọi nhánh của open-ketoan, open-backend, bizcity-platform: không có phase nào số 049. Phase cuối của open-ketoan là PHASE-048. Chữ "PHASE-049" chỉ xuất hiện trong dữ liệu mẫu của bộ kiểm (`T:tests/conformance/fixtures/flow-scoreboard/docs/phases/PHASE-049-MOI`).

**Đề xuất dùng thay:** `P:docs/standard/BIZCITY-MODULE-v1.md` (luật manifest và vòng đời) cộng bảng cổng PM-01…PM-12 của APR100. Trọng số 100 điểm chủ dự án giao ngày 01/01/2027 dùng làm điểm quản trị của Kiot, không thay chứng nhận của lõi: [bảng điểm module](../../nghiem-thu/PORTABLE-MODULE-SCOREBOARD.md). <!-- [2027-01-01 12:36 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — trỏ về bảng điểm module -->

### 1.3 Chuẩn manifest

| Văn bản | Bản | Lưu ý |
|---|---|---|
| `P:docs/standard/BIZCITY-MODULE-v1.md` | 1.8.0-draft, trạng thái "Đề xuất" | Mỗi module có **một** `bizcity.module.json` ở gốc thư mục; khoá trùng tên thư mục; không import module khác; quyền có tiền tố `<khoá>:`; có migration thì nâng version |
| `T:docs/contracts/BIZCITY-MODULE-v1.schema.json:3` | 1.6.0 | Schema máy đọc được. Chưa có các trường `artifact`, `owns`, `requires.core` mà văn bản 1.8.0 nhắc tới. Dùng ba trường đó trong manifest sẽ bị schema từ chối |
| `B918:module-sdk/src/discover.ts` | theo mã | Bộ kiểm thật lúc cài. Giới hạn 500 tệp / 10 MB; không `node_modules`; không liên kết tượng trưng; tệp vào là `module.mjs` |

### 1.4 Vòng đời: cái nào có thật ở v0.9.18

| Việc | Có không | Nguồn | Giới hạn |
|---|---|---|---|
| Cài | Có mã, có test của lõi | `B918:platform/src/core/module-lifecycle.ts:140` | Chạy bằng vai migration |
| Cài từ gói `.tgz` | Có mã, có test của lõi | `B918:cli/src/module-install-artifact.mjs:3` | Kiot chưa nạp gói; `K:apps/api/src/modules.ts` dùng danh sách viết sẵn |
| Bật / tắt theo cửa hàng | Có mã, có test của lõi | `B918:platform/src/core/module-lifecycle.ts:299` | Không tắt được module `required` hoặc module đang có module khác cần. Cửa hàng chưa có dòng cấu hình thì module **mặc định bật** |
| Nâng phiên bản | Có mã, có test của lõi | cùng tệp `:124` | Cùng phiên bản mà mã khác thì bản thật từ chối |
| Gỡ | Có, gỡ mềm, giữ dữ liệu | cùng tệp `:253` | |
| Hạ phiên bản / quay lui | **Không có** | `B918:cli/src/module-install-artifact.mjs:55` từ chối `MODULE_DOWNGRADE` | Cách duy nhất: khôi phục bản sao lưu |
| Thả thư mục vào là chạy | Chỉ khi phát triển | `B918:module-sdk/src/dev-loader.ts` chặn khi `NODE_ENV=production` | Bản thật dùng cài từ gói |
| Đóng gói, kiểm gói | Có | `B918:cli/src/module-pack.mjs:158`, `:216` | Không ký gói |

"Có test của lõi" nghĩa là lõi có ca kiểm với module mẫu. Chưa ai chạy vòng đời này với module của Kiot.

## 2. Hiện trạng module Kiot

### 2.1 Một manifest cho tất cả

- `K:modules/bizcity.module.json`: id `open-kiot.kiot`, khoá `kiot`, version 0.1.21, 263 action viết tay. 124 action do lõi sinh từ 12 thực thể không nằm trong tệp này; lõi 0.9.18 cho phép (`B918:module-sdk/src/index.ts:215-217`). Không khai quyền, bảng, sự kiện, cài đặt hay phụ thuộc.
- `modules/quay` và `modules/ban-hang` chỉ chứa khai báo thực thể và màn. Không có manifest riêng. Nghiệp vụ nằm ở `apps/api/src`.
- Module khai `required: true` và lấy cả thư mục `modules/` làm phạm vi băm (`K:apps/api/src/modules.ts:183-184`).

Ba hệ quả phải xử lý **trước** khi thêm module đầu tiên:

1. Thêm `modules/chuoi/` là đổi mã băm của `kiot`, nên bản thật đòi nâng version `kiot` dù `kiot` không đổi gì.
2. Mã nghiệp vụ ở `apps/api/src` (229 tệp), migration và `packages/retail-kernel` nằm **ngoài** phạm vi băm. Sửa nghiệp vụ mà lõi không nhận ra.
3. Không tắt được phần nào của Kiot theo cửa hàng.

Ghi chú đầu tệp `modules.ts:5` đã nói rõ: tách khoá cho phần quầy / bán hàng sẽ đổi mã API và quyền, là việc chủ dự án quyết.

### 2.2 Đồ thị phụ thuộc thật của `apps/api/src`

Đo ngày 2027-01-01, đo lại cùng ngày ở `9710d21c`: các số không đổi. Cách đo: đọc mọi lệnh import của 229 tệp `.ts`, 31 thư mục cộng nhóm tệp gốc.

| Chỉ số | Kết quả |
|---|---:|
| Import từ thư mục này sang thư mục khác | 606 (492 nếu bỏ tệp gốc; 363 nếu bỏ tiếp import chỉ lấy kiểu) |
| Thư mục nằm trong **một** cụm phụ thuộc vòng (không tính import chỉ lấy kiểu, tệp gốc, `actions`) | **21** |
| Cặp thư mục phụ thuộc hai chiều (cùng cách tính) | 21 |
| Vòng ở mức tệp | 4 |
| Bảng bị nhiều hơn một thư mục ghi | **5** |

21 thư mục trong cụm vòng: `ban-hang`, `ban-mat-mang`, `bao-zalo`, `chuyen-kho`, `cua-hang`, `diem`, `dinh-muc`, `doi-chieu-ton`, `don-ke-toan`, `don-online`, `hoa-don`, `ke-toan`, `kho-qua`, `khung-gio`, `khuyen-mai`, `quy`, `ton-hoa-don`, `ton-kho`, `tra-hang`, `voucher`, `xuat-dieu-chinh`.

Ngoài cụm: `bao-cao`, `dao-tao`, `de-nghi-chuyen`, `duyet-nhom`, `khoa-so`, `lien-thong`, `ma-phieu`, `nhat-ky`, `qr`. Thư mục `actions` là lớp cửa vào, tính riêng; kể cả nó thì cụm vòng là 22. Tính cả import chỉ lấy kiểu thì thêm `khoa-so` và `ma-phieu`.

Nhận xét: vòng ở mức tệp chỉ có 4. Phần lớn vòng thư mục là do **đồ dùng chung đặt nhầm chỗ**, không phải do nghiệp vụ rối. Gỡ được mà không viết lại: mô phỏng ở [51](51-CHIA-MODULE-THEO-NGHIEP-VU.md) cho thấy dời 53 mục và đảo một chỗ gọi là hết vòng import giữa các khoang. Phần đọc thẳng bảng của nhau thì vẫn còn.

| Tệp bị thư mục khác import nhiều nhất | Số lần | Từ số thư mục |
|---|---:|---:|
| `ban-hang/nap.ts` (kiểu giao dịch, hàm nền) | 160 | 30 |
| `ban-hang/doc.ts` | 37 | 15 |
| `ban-hang/cai-dat.ts` | 26 | 11 |
| `chuyen-kho/nap.ts` | 18 | 8 |
| `quy/nap.ts` | 17 | 7 |

Bảng theo thư mục. Cột "ra" và "vào" ghi `số thư mục / số lần import`.

| Thư mục | Tệp | Dòng | Ra | Vào |
|---|---:|---:|---:|---:|
| (tệp gốc) | 10 | 527 | 30 / 106 | 6 / 8 |
| actions | 23 | 1.929 | 14 / 96 | 8 / 39 |
| ban-hang | 22 | 1.700 | 16 / 46 | 30 / 285 |
| ban-mat-mang | 16 | 867 | 11 / 60 | 6 / 19 |
| bao-cao | 7 | 322 | 4 / 16 | 2 / 5 |
| bao-zalo | 4 | 186 | 3 / 11 | 2 / 4 |
| chuyen-kho | 9 | 730 | 3 / 22 | 9 / 28 |
| cua-hang | 5 | 295 | 3 / 8 | 4 / 9 |
| dao-tao | 1 | 69 | 1 / 1 | 1 / 1 |
| de-nghi-chuyen | 3 | 284 | 5 / 17 | 1 / 2 |
| diem | 5 | 448 | 4 / 10 | 3 / 12 |
| dinh-muc | 4 | 374 | 4 / 10 | 4 / 9 |
| doi-chieu-ton | 2 | 173 | 3 / 7 | 3 / 3 |
| don-ke-toan | 3 | 233 | 3 / 8 | 2 / 3 |
| don-online | 6 | 569 | 1 / 7 | 4 / 6 |
| duyet-nhom | 2 | 126 | 3 / 5 | 1 / 1 |
| hoa-don | 15 | 1.152 | 6 / 35 | 5 / 17 |
| ke-toan | 30 | 2.364 | 7 / 34 | 5 / 20 |
| kho-qua | 4 | 138 | 4 / 9 | 5 / 12 |
| khoa-so | 2 | 91 | 1 / 2 | 4 / 10 |
| khung-gio | 5 | 206 | 2 / 5 | 4 / 12 |
| khuyen-mai | 4 | 302 | 3 / 6 | 6 / 13 |
| lien-thong | 1 | 61 | 1 / 1 | 3 / 3 |
| ma-phieu | 2 | 93 | 1 / 2 | 3 / 5 |
| nhat-ky | 3 | 174 | 1 / 2 | 1 / 1 |
| qr | 4 | 356 | 2 / 7 | 1 / 2 |
| quy | 8 | 658 | 1 / 9 | 10 / 25 |
| ton-hoa-don | 5 | 282 | 4 / 10 | 4 / 4 |
| ton-kho | 12 | 577 | 4 / 23 | 6 / 21 |
| tra-hang | 5 | 324 | 2 / 11 | 4 / 10 |
| voucher | 4 | 484 | 2 / 8 | 4 / 14 |
| xuat-dieu-chinh | 3 | 190 | 4 / 12 | 2 / 3 |

### 2.3 Bảng bị nhiều thư mục ghi

Đường dẫn tính từ `K:apps/api/src/`.

| Bảng | Nơi ghi | Khoang chủ (51, mục 2.2) |
|---|---|---|
| `kiot_sale` | `ban-hang/ghi.ts:79`, `ban-hang/lap-phieu-tra.ts:101`, `ban-hang/nguon-ban.ts:48`, `actions/cho-tien.ts:50,69,104,128`, `ban-mat-mang/don.ts:33`, `ke-toan/hang-doi.ts:39` | `ban-hang` |
| `kiot_sale_payment` | `ban-hang/ghi.ts:100`, `actions/cho-tien.ts:67` | `ban-hang` |
| `kiot_sale_voucher` | `diem/ghi-doi-diem.ts:37`, `voucher/giay.ts:35`, `voucher/tren-don.ts:136` | `khach` |
| `kiot_stock_balance` | `ban-hang/ghi.ts:17,25,35,51`, `ban-hang/kiem-ke.ts:37,56`, `ban-hang/lap-phieu-tra.ts:95`, `chuyen-kho/ghi.ts:30,50` | `ton-kho` |
| `kiot_stock_move` | `ban-hang/ghi.ts:47,94`, `ban-hang/kiem-ke.ts:53`, `ban-hang/lap-phieu-tra.ts:81`, `chuyen-kho/ghi.ts:36` | `ton-kho` |

Hai bảng tồn kho là điểm chặn của P9: nhận hàng mua sẽ là nơi ghi thứ ba. Phải gom về **một hàm ghi tồn** trước khi viết module mua hàng.

Bảng được đọc chéo nhiều nhất: `kiot_quay` (26 thư mục), `kiot_sale` (20), `kiot_return` (13), `kiot_stock_balance` (11). Một bảng của lõi được Kiot cập nhật trực tiếp: `users` (`K:apps/api/src/actions/lien-thong.ts:101`).

Giới hạn phép đo: chỉ thấy câu SQL viết chữ và lệnh ghi có tên bảng. Tên bảng ghép động thì không thấy. Công cụ đo là bản nháp, chưa nằm trong repo (xem việc KT-0.4). Chủ của cả 102 bảng và từng thao tác: [51, mục 2.2](51-CHIA-MODULE-THEO-NGHIEP-VU.md#22-mười-khoang-trong-kiot).

## 3. Bản đồ module đích

### 3.1 Năm module là đủ

Nguyên tắc: tách khi phần đó **có lý do sống riêng** (chủ khác, tắt được, hoặc chỉ văn phòng chuỗi dùng). Không tách cho đẹp.

| | `kiot` (đã có) | `chuoi` (mới) | `danh-muc` (mới) | `mua-hang` (mới) | `bao-cao-chuoi` (mới) |
|---|---|---|---|---|---|
| Việc | Mọi việc trong **một** cửa hàng: quầy, ca, bán, trả, tồn, chuyển kho, quỹ, khách, điểm, hoá đơn, gửi Kế toán | Hồ sơ bán lẻ của cửa hàng, mẫu cửa hàng; tạo hàng loạt; màn khoá / mở, màn cấp quyền theo chuỗi; theo dõi kết nối. Bảng nhóm, vùng, quyền theo nhóm ở lõi (tệp 20, mục 4.1) | Bản gốc của chuỗi: hàng, nhóm, đơn vị tính, thuế, bảng giá, nhà cung cấp, chương trình khuyến mại; phát xuống cửa hàng | Nhận hàng, trả nhà cung cấp. Đơn mua và công nợ ở Kế toán (Q-L2B-1, Q-L2B-2) | Số tổng hợp nhiều cửa hàng |
| Lane giữ | L1 / L2B theo thư mục | L1 | L2A | L2B | L2B |
| Chạy ở đâu | Cửa hàng | Văn phòng chuỗi | Văn phòng chuỗi; cửa hàng lẻ cũng dùng được | Cửa hàng hoặc kho tổng | Văn phòng chuỗi |
| Bảng sở hữu | Mọi bảng `kiot_*` hiện có | Schema `mod_chuoi`: hồ sơ cửa hàng, mẫu, đợt tạo, tình trạng kết nối | Schema `mod_danh_muc`: bản gốc, phiên bản, đợt phát | Schema `mod_mua_hang`: phiếu nhận, phiếu trả và dòng của chúng | Schema `mod_bao_cao_chuoi`: số tổng hợp theo ngày |
| Tiền tố action | `kiot.` (giữ nguyên) | `chuoi.` | `danh-muc.` | `mua-hang.` | `bao-cao-chuoi.` |
| Cần bắt buộc | Lõi | Lõi; `kiot`. Lát đầu "mẫu cửa hàng" chỉ cần lõi | Lõi; `kiot` | `kiot` (cổng ghi tồn), `danh-muc` | `chuoi` |
| Cần tuỳ chọn | `danh-muc`, `chuoi` qua cổng; Kế toán qua mạng | `danh-muc` | `chuoi` (để phát nhiều cửa hàng) | Kế toán (gửi phiếu mua) | `danh-muc`, `mua-hang` |
| Tắt được | **Không** | Có | Có; cửa hàng giữ bản đã nhận và bán tiếp | Có | Có |

Luật quan trọng nhất: **thanh toán tại quầy không được gọi bốn module mới.** Tắt cả bốn, quầy vẫn bán. `kiot` không bao giờ phụ thuộc ngược vào chúng.

Các thành phần không nằm trong danh sách:

- `noi-ke-toan` (gồm `ke-toan`, `don-ke-toan`, `lien-thong`) rồi `hoa-don` (gồm Zalo): hai ứng viên tách sau P9. Trong P9 là khoang của `kiot`. Câu hỏi V2-B-2 ở trang 51. Mã theo dõi kết nối cho 10.000 cửa hàng nằm ở `chuoi`, chỉ đọc tình trạng qua cổng.
- `kho` riêng: chỉ xét khi có bản cài cần quản kho mà không bán hàng. Hôm nay chưa có.

### 3.2 Nhóm năng lực rơi vào module nào

| Nhóm năng lực | Module chủ | Mã đã có ở Kiot dùng lại |
|---|---|---|
| Chuỗi cửa hàng, tạo hàng loạt | `chuoi`; bảng nhóm và vùng ở lõi | `cua-hang` (thông tin in, người đứng quầy) vẫn ở `kiot` |
| Người dùng, quyền | Lõi; `chuoi` chỉ thêm phần nhiều cửa hàng | `authz.ts` |
| Danh mục, đơn vị tính, thuế, giá | `danh-muc` giữ bản gốc; `kiot` giữ bản đang bán (`kiot_hang_ban`, `kiot_gia`) | `modules/ban-hang/module.ts` |
| Nhà cung cấp | `danh-muc` | chưa có |
| Khách hàng, điểm | `kiot`, khoang `khach` (quầy cần khi mất mạng) | `ban-hang`, `diem` |
| Khuyến mại | `kiot`, khoang `khach`, tính và áp; `danh-muc` giữ bản chung của chuỗi và phát xuống | `khuyen-mai`, `voucher` |
| Mua và nhận hàng | `mua-hang` | ghi tồn qua cổng của `kiot` |
| Kho, chuyển kho, kiểm kê, lô | `kiot` | `ton-kho`, `chuyen-kho`, `dinh-muc`, `doi-chieu-ton`, `de-nghi-chuyen`, `xuat-dieu-chinh` |
| Thu chi, quỹ | `kiot` | `quy` |
| Báo cáo một cửa hàng | `kiot` | `bao-cao` |
| Báo cáo chuỗi | `bao-cao-chuoi` | chưa có |
| Nối Kế toán, hoá đơn, khoá sổ | `kiot`; màn theo dõi toàn chuỗi ở `chuoi` | `ke-toan`, `don-ke-toan`, `hoa-don`, `khoa-so` |
| Chuyển đổi từ hệ thống cũ | Công cụ chạy một lần, không phải module | chưa có |
| Vận hành, giám sát | Lõi cộng màn ở `chuoi` | |

Mã việc gửi lên lõi dùng chung: [00, mục 4](00-KE-HOACH.md#4-việc-phải-gửi-lên-lõi).

Danh sách năng lực (`kiem-ke/nang-luc-*.jsonl`) có chỗ ghi tên thư mục thay cho module. Quy đổi: `quay`, `ban-hang`, `quy`, `ton-kho`, `khoa-so`, `ma-phieu`, `bao-zalo`, `bao-cao`, `ke-toan`, `hoa-don` → `kiot`; `doi-tac` → `danh-muc`; `chuyen-doi` → công cụ; `web` → vỏ giao diện. Riêng nhóm "Khách hàng" và phần tính khuyến mại đang ghi `danh-muc` thì theo bảng trên.

### 3.3 Dữ liệu chuỗi đặt ở đâu

Chuỗi gồm nhiều tenant, còn lõi bắt **mọi** bảng của module phải có `tenant_id` và luật cách ly (`B918:platform/src/db/module-db.ts:171`). Một bảng "chuỗi" đứng ngoài tenant sẽ không cài được.

Đề xuất: **văn phòng chuỗi là một tenant riêng**, không bán hàng, không nối sổ. Nhóm và vùng (bảng của lõi), hồ sơ cửa hàng, bản gốc danh mục, số tổng hợp nằm ở tenant đó. Mỗi cửa hàng vẫn là một tenant như đã chốt.

- Văn phòng chuỗi muốn đổi dữ liệu một cửa hàng thì giao việc; việc chạy trong ngữ cảnh đúng cửa hàng đó. Một giao dịch chỉ ghi một cửa hàng.
- Báo cáo chuỗi đọc số đã tổng hợp, không quét trực tiếp bảng bán của 10.000 cửa hàng.
- Đường chuyển dữ liệu từ cửa hàng về văn phòng cần lõi bổ sung (mục 4, U-3 và U-4).

Đã duyệt (B2). <!-- [2027-01-01 12:36 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — ghi quyết định B2 -->

### 3.4 Module gọi nhau thế nào

| Nhu cầu | Cách đúng | Cấm |
|---|---|---|
| Lấy kết quả ngay | Cổng: `definePort` / `providePort` (`B918:platform/src/core/ports.ts:85`, `:98`) | Import tệp của module khác |
| Báo đã xảy ra | Sự kiện ghi cùng giao dịch (`emitEvent`). Module chỉ phát sự kiện mang tiền tố của mình | Gọi thẳng hàm của module nhận |
| Đọc dữ liệu module khác | View `bizcity_read.*` khai ở `data.reads`; Kiot **chưa có** schema này, phải tạo | `SELECT` thẳng bảng của module khác |
| Ghi dữ liệu module khác | Gọi action hoặc cổng của chủ bảng. Cổng nhận cùng giao dịch đang mở (`B918:platform/src/core/ports.ts:63`) | `INSERT` / `UPDATE` chéo |
| Hàm tính thuần (tiền, thuế) | `packages/retail-kernel` | Chép lại công thức |

Bốn cổng `kiot` cần mở cho P9: ghi tồn (`kiot.ton`), nhận bản hàng và giá (`kiot.danh-muc`), tình trạng kết nối Kế toán (`kiot.noi-ke-toan`), số ngày của cửa hàng (`kiot.so-ngay`). Tên là đề xuất.

### 3.5 Manifest mẫu

Mẫu tối thiểu, đúng schema 1.6.0. Thực thể "vùng" chỉ là ví dụ để kiểm khuôn: bảng vùng thật thuộc lõi, nên lát đầu của `chuoi` dùng "mẫu cửa hàng". Bộ quyền đầy đủ ở tệp 20, mục 5.

```json
{
  "contract": "bizcity_module@1",
  "id": "open-kiot.chuoi",
  "key": "chuoi",
  "kind": "module",
  "version": "0.1.0",
  "label": "Chuỗi cửa hàng",
  "description": "Vùng, nhóm và hồ sơ cửa hàng của chuỗi; đợt tạo cửa hàng. Không giữ tồn, tiền hay sổ.",
  "owners": ["@hoanganh8389"],
  "standard": "^1.0",
  "requires": { "capabilities": ["platform.entities", "platform.jobs"] },
  "permissions": [
    { "key": "chuoi:read", "label": "Xem chuỗi cửa hàng", "operation": "read", "risk": "low" },
    { "key": "chuoi:manage", "label": "Sửa vùng, nhóm, hồ sơ cửa hàng", "operation": "manage", "risk": "high" }
  ],
  "data": { "schema": "mod_chuoi", "tables": ["vung"] },
  "actions": [
    "chuoi.vung.list", "chuoi.vung.export", "chuoi.vung.export-start", "chuoi.vung.get",
    "chuoi.vung.activities", "chuoi.vung.note", "chuoi.vung.create", "chuoi.vung.update",
    "chuoi.vung.archive", "chuoi.vung.import", "chuoi.vung.import-start", "chuoi.vung.import-template"
  ]
}
```

Đã kiểm ngày 2027-01-01 trên một thư mục nháp (manifest, `module.mjs`, một migration, README) bằng công cụ lõi 0.9.18:

| Phép kiểm | Kết quả |
|---|---|
| Schema 1.6.0 của open-ketoan | PASS |
| `bizcity module check` | PASS, có cảnh báo không nạp được danh sách module của ứng dụng (thư mục nháp không phải ứng dụng) |
| `bizcity module pack` rồi `module verify` | PASS, 4 tệp |
| Chạy migration, cài, bật / tắt trên CSDL | **NOT RUN** |

Tên năng lực trong `requires.capabilities` mới chỉ đúng mẫu chữ. Lõi 0.9.18 chưa đối chiếu chúng với danh sách nào, nên bước kiểm không bắt được tên sai.

### 3.6 Xung đột phải giải

| Xung đột | Cách giải đề xuất |
|---|---|
| Manifest `kiot` bao cả `modules/`, chuẩn đòi mỗi module một thư mục, khoá trùng tên thư mục | Dời manifest và hai thư mục `quay`, `ban-hang` vào `modules/kiot/`. **Không đổi** khoá, mã action, quyền |
| Mã nghiệp vụ `kiot` nằm ngoài phạm vi băm | Chấp nhận với mã cũ, ghi thành nợ. Module mới đặt **toàn bộ** mã trong thư mục của nó |
| Module lõi nhận là `module.mjs`, không `node_modules`; Kiot viết TypeScript trong workspace pnpm | Module mới biên dịch thành `.mjs` trong thư mục trước khi kiểm và đóng gói. Cách dựng cụ thể: `TBD—SOURCE`, phải chốt ở lát đầu của S1 |
| Bộ luật của Kiot (`K:tests/conformance/luat-ma.mjs`) chỉ quét `db/migrations`, `apps/api/src` và một manifest | Mở rộng trước khi có module mới. Không mở thì mã mới thoát mọi luật cách ly, sổ chỉ thêm, tiền không dùng số thực |
| Action sinh từ thực thể: lõi không bắt ghi trong manifest (`B918:module-sdk/src/index.ts:215-217`), nhưng tệp V2 đòi kiểm kê đủ | Module mới ghi cả action sinh, lấy danh sách từ mã, không gõ tay. `kiot` cũ: kiểm kê ở `kiem-ke/thao-tac-chu-so-huu.jsonl` <!-- [2027-01-01 12:36 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — sửa: không phải luật bắt buộc của lõi --> |

## 4. Lõi đã có gì, thiếu gì

Bảng này liệt kê cơ chế lõi cho P9. Chỗ Kiot đang gọi thật và cách xử từng nhóm: [52](52-KE-THUA-LOI.md). Bản phát hành mới nhất của lõi ngày 01/01/2027 vẫn là v0.9.18; main ghi 0.9.19 nhưng chưa có thẻ. <!-- [2027-01-01 12:36 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — dẫn sang 52, trạng thái bản phát hành -->

"Có" nghĩa là có mã trong lõi. Việc nó chạy tốt ở 10.000 cửa hàng thì chưa ai đo.

| Cơ chế | v0.9.18 | main | Dùng cho P9 |
|---|---|---|---|
| Thực thể | `B918:platform/src/entity/entity.ts:322` | `Bm:platform/src/entity/entity.ts:437` | Dùng ngay |
| Màn từ khai báo | `B918:platform/src/entity/screen.ts:135` | có | Dùng ngay |
| Danh sách, lọc, con trỏ trang, xuất tệp | `B918:platform/src/core/list.ts:443`; xuất tại chỗ 10.000 dòng, chạy nền 200.000 | có | Dùng ngay. Không đếm tổng ở danh sách lớn nếu chưa đo |
| Thao tác hàng loạt | `B918:platform/src/entity/bulk.ts:91`; tối đa 500 mục, 2 luồng | có | Khoá 10.000 cửa hàng phải dùng job, không dùng nút hàng loạt |
| Báo cáo | `B918:platform/src/core/report.ts:178` | có | Dùng trong một tenant |
| Bộ chạy ứng dụng, menu, trình soi | `B918:server/src/index.ts`, `B918:platform/src/inspect/collector.ts:247` | có | Dùng ngay |
| Quyền, vai, phạm vi trong một cửa hàng | `B918:platform/src/core/authz/` | thêm cấm theo nơi, cây đơn vị (`Bm:catalog/src/org-scopes.ts`) | Dùng trong cửa hàng. Quyền nhiều cửa hàng: **thiếu** |
| Bàn làm việc | `B918:platform/src/core/workspace/registry.ts:99`, `seats.ts:124` | có | Chỉ trong một tenant |
| Việc nền | `B918:platform/src/core/jobs.ts:148`, `:175` | thêm lịch cron (`Bm:platform/src/core/jobs-cron.ts:64`) | Dùng ngay. Công bằng giữa cửa hàng: **thiếu** |
| Nhập Excel / CSV | `B918:platform/src/entity/import-jobs.ts:146` (200.000 dòng), `core/sheet-read.ts:180` (50 MB) | có | Dùng ngay, kể cả nhập 10.000 cửa hàng |
| Trục chứng từ | `B918:platform/src/core/document-spine.ts:51` | có | Đơn mua, phiếu nhận |
| Đồng bộ với hệ khác | `B918:platform/src/core/sync/pull.ts:426`, `peer-delivery.ts:181` | có | Kiot đang có vòng gửi riêng ở `ke-toan`; không thay trong P9 nếu không có lý do đo được |
| Nhật ký | `B918:platform/src/core/audit.ts:90` | có | Dùng ngay |
| Cài đặt | `B918:platform/src/core/settings.ts:392` | có | Dùng ngay. Kế thừa chuỗi → vùng → cửa hàng: **thiếu** |
| Bí mật | `B918:platform/src/core/secrets.ts:225` | có | Khoá nối Kế toán của từng cửa hàng |
| Sổ site | `B918:platform/src/db/site-registry.ts`, `core/sites/provisioning.ts:217` | có | Một site là một CSDL. **Không** dùng để tạo cửa hàng |
| Tạo tenant đầu tiên | `B918:platform/src/core/first-owner.ts:99` | có | Đã dùng khi cài |
| Tạo tenant thứ hai trở đi | **Không có** | `addTenant`, `Bm:platform/src/core/first-owner.ts:172`; lệnh `tenant add` ở `Bm:templates/tarball-app/ops.mjs:7` | Main chỉ cho chạy lúc triển khai, từng cái một, không phải action |
| Vòng đời module | mục 1.4 | có | Quay lui: thiếu |

### Việc phải gửi lên lõi

| Mã | Thiếu gì | Chặn | Đề xuất cho lõi | Làm tạm ở Kiot |
|---|---|---|---|---|
| U-1 | Tạo cửa hàng từ trong ứng dụng, chạy bằng job, chạy lại không trùng; khoá / mở cửa hàng | S1, B03 | Nâng `addTenant` thành cổng có khoá chống trùng và quyền riêng | Dùng lệnh triển khai để tạo 1–2 cửa hàng thử. Không tự `INSERT` bảng `tenants` |
| U-2 | Một người dùng thuộc nhiều cửa hàng, chuyển cửa hàng. Nay `users.tenant_id` bắt buộc và chỉ có một | S2, B05 | Bảng thành viên và lệnh chuyển ngữ cảnh do máy chủ cấp | Không có cách tạm đúng. Không dựng bảng quyền riêng |
| U-3 | Quyền theo chuỗi / vùng và đọc gộp theo danh sách cửa hàng được cấp. Nay phạm vi hệ thống là đọc **tất cả** (`Bm:platform/src/core/security/system-scope.ts:93`) | S3, B04, B05 | Phạm vi nhiều tenant có danh sách, có nhật ký | Báo cáo chuỗi chờ U-3 hoặc U-4 |
| U-4 | Chuyển sự kiện từ cửa hàng sang tenant văn phòng trong cùng bản cài | S3 | Giao sự kiện chéo tenant có khai báo | Không có |
| U-5 | Chia lượt công bằng giữa cửa hàng. Nay lấy 100 việc cũ nhất chung cho mọi cửa hàng (`B918:platform/src/core/events.ts:309-310`) | S3, B11 | Giới hạn việc mỗi tenant trong một lượt | Gọi theo từng tenant bằng tham số `tenantId` có sẵn |
| U-6 | Đồng hồ giờ / ngày phát cho mọi tenant trong một giao dịch (`B918:platform/src/core/events.ts:496-511`) | mốc 10.000 | Chia lô | Không có |
| U-7 | Chỉnh số kết nối CSDL. Nay cố định 10 (`B918:platform/src/db/client.ts:40`; main vẫn 10) | S3, B11 | Biến cấu hình có trần | Không sửa gói lõi |
| U-8 | Quay lui module | B18 | Lệnh hoặc quy trình khôi phục có kiểm chứng | Sao lưu trước khi nâng |
| U-9 | Kiểm `requires.capabilities` trong `module check`; kiểm import chéo module | B17 | Thêm vào bộ kiểm | Luật riêng trong `luat-ma.mjs` |

U-1 và U-2 quyết định P9 có bắt đầu được phần quản trị chuỗi hay không. Phần danh mục, mua hàng, kho trong một cửa hàng **không** phải chờ.

Lên lõi sau 0.9.18 cần một đợt riêng. Bản main có thay đổi phá vỡ (`Bm:docs/UPGRADING-AFTER-0.9.18.md`), nên không trộn việc nâng lõi với việc thêm tính năng.

## 5. Đi từ hiện trạng tới đích

Không viết lại lớn. Mỗi bước là một PR nhỏ, test cũ phải xanh trước và sau.

| Bước | Việc | Xong khi |
|---|---|---|
| KT-0.1 | Dời manifest `kiot` vào `modules/kiot/`, thu hẹp phạm vi băm, nâng version | 387 action và mã quyền không đổi; test cũ xanh |
| KT-0.2 | Đưa phần nền của `ban-hang/nap.ts`, `cai-dat.ts` ra một thư mục dùng chung | `ban-hang/nap.ts` không còn bị 30 thư mục import |
| KT-0.3 | Gom mọi lệnh ghi 5 bảng ở mục 2.3 về đúng một chủ. Hai bảng tồn làm trước (trùng KHO-2b) | Mỗi bảng còn một khoang ghi |
| KT-0.4 | Đưa phép đo đồ thị vào `tests/conformance`, khoá ở mức hôm nay: số vòng và import chéo chỉ được giảm | Thêm một vòng mới thì bộ kiểm đỏ |
| KT-0.5 | Mở rộng luật `RLS-1`, `SO-1`, `ACT-1`, `DAI-1`, `TIEN-1` sang `modules/*` | Một module mẫu sai bị bắt |
| KT-1 | Module thử đầu tiên: lát "mẫu cửa hàng" của `chuoi`, cài, tắt, bật, nâng trên CSDL sạch | Cổng PM-01…PM-06 có lượt chạy |
| KT-2 | `danh-muc`, rồi `mua-hang` (sau KT-0.3) | Theo cổng S3 ở tệp 60 |
| KT-3 | `bao-cao-chuoi` | Sau U-3 hoặc U-4 |
| KT-4 | Sau P9: xét tách `noi-ke-toan`, rồi `hoa-don` | Chỉ khi không còn đọc thẳng bảng khoang khác |

Thứ tự làm: **KT-0.4 trước tiên**, để mọi bước sau có mốc so. Chia PR, nợ được giữ, lối lui: [51, mục 6–8](51-CHIA-MODULE-THEO-NGHIEP-VU.md#6-thứ-tự-cắt). <!-- [2027-01-01 12:36 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — thứ tự và chi tiết PR -->

Luật cho mã mới từ ngày bắt đầu P9:

1. Module mới đúng chuẩn ngay từ PR đầu: manifest, quyền, bảng, migration, test trong thư mục của nó.
2. Mã cũ chỉ tách khi có việc thật chạm tới. Không mở PR "dọn cho gọn" ngoài các bước KT-0.
3. Không thêm thư mục nghiệp vụ mới vào `apps/api/src`, trừ phần thuộc `kiot`.

KT-0.1, KT-0.3, KT-0.4 và KT-0.5 là điều kiện trước module mới đầu tiên. KT-0.2 làm song song được.

## 6. Phối hợp giữa các lane

### 6.1 Ai sửa tệp nào

| Phạm vi | Chủ |
|---|---|
| `modules/chuoi/**`, `apps/api/src/cua-hang/**` | L1 |
| `modules/danh-muc/**`, `modules/kiot/ban-hang/**`, `apps/api/src/{khuyen-mai,voucher,diem}/**` | L2A |
| `modules/mua-hang/**`, `modules/bao-cao-chuoi/**`, `apps/api/src/{bao-cao,ton-kho,chuyen-kho,dinh-muc,doi-chieu-ton,de-nghi-chuyen,xuat-dieu-chinh,quy}/**` | L2B |
| `apps/api/src/{ke-toan,don-ke-toan,hoa-don,ton-hoa-don,lien-thong,khoa-so,ma-phieu}/**` | L3 |
| Bán tại quầy: `ban-hang`, `ban-mat-mang`, `tra-hang`, `actions` | Lane bán hàng đang có. Lane P9 muốn sửa phải xin |
| Tệp dùng chung: `modules.ts`, `authz.ts`, `server.ts`, `migrate.ts`, manifest `kiot`, `tests/conformance/**`, `CHANGELOG`, `BACKLOG`, `CLAIMS`, `CAPABILITY-MAP`, `docs/silk/index.json`, bảng điểm, ghim lõi | Điều phối, sửa tuần tự |

Giữ cách làm đang có ở `docs/phases/CLAIMS.md`: nhận việc trước khi sửa, một phạm vi một người, trả trong cùng PR.

### 6.2 Số migration

Kiểm ngày 2027-01-01:

- Main có tới **0312**. Trống ở giữa: 0249, 0272–0279, 0285, 0293–0299, 0307–0309. Các số này không dùng lại, vì 0285 và 0307 từng có nhánh giữ.
- `TAM-DUNG-2026-12-28.md:81` ghi số kế tiếp là 0313. **Đã cũ:** nhánh `feat/lane1-cach-bay-man-ban` giữ 0313 và `feat/lane1-giao-dien-cua-hang` giữ 0314, cả hai chưa gộp. Số trống kế tiếp là **0315**.
- `node tools/so-migration.mjs` đang báo lỗi và thoát 1, vì chỉ chấp nhận dải 0200–0299. Phải sửa trước khi P9 xin số.

Đề xuất:

| Loại thay đổi | Số |
|---|---|
| Bảng của module mới | Dãy riêng từng module, bắt đầu `0001`, trong `modules/<khoá>/migrations/`. Không tranh số với ai |
| P9 sửa bảng `kiot_*` | Khối **0400–0499**: L1 0400–0419, L2A 0420–0449, L2B 0450–0479, L3 0480–0499 |
| Việc bán hàng ngoài P9 | Tiếp tục từ 0315 |

Dải 01xx là của open-cake, 09xx của danh mục lõi. Khối 04xx không đụng dải nào đang dùng.

### 6.3 Hợp đồng phải khoá trước khi chạy song song

1. Mã cửa hàng, cách nối cửa hàng ↔ tenant ↔ tenant Kế toán (L1 với L3).
2. Cổng ghi tồn (L2B với lane bán hàng).
3. Gói hàng và giá phát xuống cửa hàng: khoá, phiên bản, ai thắng khi lệch (L2A với lane bán hàng và L3).
4. Bộ sự kiện và mã lỗi dùng chung.
5. Danh sách quyền mới.

Khoá nghĩa là: kiểu dữ liệu và ca kiểm đã gộp vào main. Đổi sau đó phải tăng phiên bản và báo các lane dùng.

## 7. Câu hỏi cho chủ dự án

<!-- [2027-01-01 12:36 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — bỏ câu đã có đáp án -->

Đã có đáp án: Q-KT-2 theo B2; Q-KT-3 và Q-KT-4 theo B6; Q-KT-5 theo B1 ([70](70-CAU-HOI-CHU-DU-AN.md)). Q-KT-1 chuyển thành V2-A-1 ở [61](61-BANG-CHUNG-VA-BO-KIEM.md).

| Mã | Câu hỏi | Đề xuất | Hệ quả | Chặn gì |
|---|---|---|---|---|
| Q-KT-6 | Khối migration 0400–0499 cho P9? | Đồng ý | Tránh tranh số với lane bán hàng đang chạy | Chặn migration `kiot_*` đầu tiên |
| Q-KT-7 | Nâng lõi lên bản sau 0.9.18 trước hay trong P9? | Một đợt riêng, trước S1, khi có bản chính thức | U-1 cần mã chỉ có ở main. Làm lẫn với tính năng thì khó biết lỗi do đâu | Chặn U-1 |

Câu hỏi về mục tiêu tải và máy đo nằm ở cuối [60-NGHIEM-THU-VA-TAI.md](60-NGHIEM-THU-VA-TAI.md).
