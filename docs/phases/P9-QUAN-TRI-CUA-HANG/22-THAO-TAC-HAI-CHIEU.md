# 22 · Thao tác hai chiều giữa Kiot và Kế toán (J01–J04)

<!-- [2027-01-01 12:30 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — từng bước người dùng, trạng thái dùng chung, trung tâm kết nối, ca nghiệm thu hai máy chủ, cách đo -->

Trạng thái: **thiết kế, chưa có dòng mã nào của P9**. Ai giữ dữ liệu gì và luật từ chối nằm ở [21](21-DINH-DANH-VA-THAM-QUYEN.md). Trạng thái liên kết và nối hàng loạt nằm ở [40, mục 4](40-LANE3-KE-TOAN-VA-CHUYEN-DOI.md#4-thiết-kế-nối-10000-cửa-hàng).

## 1. Kết luận

1. **Khai một lần.** Cửa hàng, người, vai khai ở nơi đang giữ. Nơi kia nhận lấy, không mở form nhập lại.
2. **Người dùng không bao giờ gõ** mã bản cài, số tenant, `uid`, mã người, khoá máy. Màn chỉ hiện tên, mã cửa hàng và kết quả.
3. **Hôm nay chạy được trọn một phần rất nhỏ**: nối một cửa hàng bằng cách gõ địa chỉ, mã đơn vị, khoá; xem và gửi lại chứng từ. J01, J02 chiều nối và J03 chưa chạy trọn.
4. **Làm trước được, không chờ ai**: màn trung tâm kết nối ở Kiot, tách trạng thái thành năm dòng, nút "Sửa chỗ này", bộ ca hai máy chủ cho phần đã có.
5. Kế toán tắt thì quầy vẫn bán. Việc quản trị cần hai bên thì nằm ở "Chờ gửi" hoặc bị chặn có lời giải thích.

## 2. Bức tranh chung

| Hành trình | Bắt đầu ở | Ai cần | Kết quả | Chạy trọn được khi |
|---|---|---|---|---|
| J01 Trụ sở mở cửa hàng | Kế toán | quản chuỗi ở trụ sở | cửa hàng có ở cả hai nơi, đã nối | LOI-3, LOI-MOI-C-4, KT-MOI-C-1 |
| J02 Mở cửa hàng từ Kiot | Kiot | chủ cửa hàng hoặc quản chuỗi | một mình: dùng ngay. Đã nối: yêu cầu được duyệt | một mình: LOI-3. Nối: như J01, thêm KT-MOI-C-3 |
| J03 Giao người, vai, nơi làm | Kế toán | người có quyền giao | người đó đăng nhập, vào đúng cửa hàng, đúng màn | LOI-MOI-C-1…C-3, KT-MOI-C-2 |
| J04 Trung tâm kết nối | cả hai | quản lý, người hỗ trợ | biết chỗ nào hỏng và bấm sửa được | phần Kiot: không chờ. Phần Kế toán: KT-MOI-C-4 |

Ký hiệu cột "Hôm nay" ở các bảng dưới:

| Ghi | Nghĩa |
|---|---|
| **Có** | đã có mã, kèm nguồn |
| **Kiot** | chưa có, Kiot làm được ngay |
| **Lõi** | chờ open-backend |
| **KT** | chờ Kế toán |

Nguồn viết tắt như trang [21, mục 2](21-DINH-DANH-VA-THAM-QUYEN.md#2-nguồn).

## 3. J01: trụ sở mở cửa hàng từ Kế toán

Ví dụ: chị Hà ở trụ sở mở cửa hàng thứ 12.

| # | Người dùng thấy | Hỏi gì | Không hỏi lại | Hôm nay |
|---|---|---|---|---|
| 1 | Kế toán, màn **Cửa hàng**, nút *Mở cửa hàng* | chuỗi, vùng (đã chọn sẵn nếu chỉ có một) | — | KT |
| 2 | Form một trang | tên, mã, địa chỉ, múi giờ và giờ cắt ngày (có sẵn mặc định của chuỗi), kho chính, số quầy, mẫu cửa hàng | địa chỉ Kiot, khoá, mã đơn vị | KT |
| 3 | Ô *Dùng Kiot ở cửa hàng này* (mặc định bật nếu chuỗi đã nối Kiot) | chỉ khi chuỗi có nhiều bản Kiot: chọn bản nào | — | KT |
| 4 | **Xem trước**: sẽ tạo gì ở Kế toán, gì ở Kiot; cảnh báo trùng mã, trùng tên, trùng mã số thuế | nếu trùng: *Dùng cửa hàng đã có* hoặc *Đây là cửa hàng khác*, có lý do | — | KT |
| 5 | Bấm *Mở cửa hàng*. Kế toán tạo đơn vị, kho | xác thực lại | — | KT (L3-U06) |
| 6 | Dòng tiến độ: *Kế toán xong · Kiot đang tạo* | — | — | KT gửi, Kiot nhận |
| 7 | Kiot tạo tenant, chi nhánh, kho, quầy đầu, cài đặt theo mẫu; trả biên nhận gồm mã nối của từng thứ | — | — | Lõi (LOI-3), rồi Kiot |
| 8 | Nối cửa hàng với sổ, hỏi lại đúng đơn vị rồi mới ghi *Đã nối* | — | — | phần kiểm đơn vị: Có (KI:`apps/api/src/actions/ke-toan.ts:66`); phần không cần gõ khoá: KT (L3-U03) |
| 9 | Hỏi *Ai làm ở cửa hàng này?* Mở thẳng J03 đã chọn sẵn cửa hàng | người, vai | tên cửa hàng | KT |
| 10 | Nút *Mở Kiot* vào đúng cửa hàng vừa tạo | — | mã cửa hàng | Lõi (LOI-MOI-C-3) |

**Không tự cấp quyền cho ai**, kể cả người tạo. Người tạo chỉ thấy tình trạng cửa hàng cho tới khi được giao vai.

```mermaid
stateDiagram-v2
  [*] --> XemTruoc
  XemTruoc --> DangTao: xác nhận
  DangTao --> DaNoi: đủ biên nhận
  DangTao --> CanXuLy: một phần lỗi
  CanXuLy --> DangTao: làm lại phần thiếu
  CanXuLy --> DaHuy: huỷ
  DaNoi --> [*]
  DaHuy --> [*]
```

| Lỗi | Người dùng thấy | Nút |
|---|---|---|
| Kiot không trả lời | "Kế toán đã tạo xong. Kiot chưa trả lời, sẽ tự thử lại." | *Thử lại ngay* |
| Mã đã có ở Kiot | "Kiot đã có cửa hàng mã này." Kèm tên, địa chỉ để so | *Dùng cửa hàng đó*, *Đổi mã* |
| Kiot tạo xong nhưng mất trả lời | lần sau trả lại đúng kết quả cũ, không có cửa hàng thứ hai | tự động |
| Thiếu quầy hoặc kho | "Cửa hàng đã có, còn thiếu quầy." | *Làm tiếp phần thiếu* |
| Huỷ khi đã tạo một phần | phần đã tạo chuyển sang lưu trữ, không xoá | *Huỷ phần còn lại* |
| Một sổ đã nối cửa hàng khác | trạng thái `MISMATCH` của trang 40 | *Chọn sổ khác* |

Khoá chống trùng là mã của **một lần mở cửa hàng**, đi cùng mọi bước. Bấm hai lần, tải lại trang, hai người cùng bấm đều ra một cửa hàng.

## 4. J02: mở cửa hàng từ Kiot

### 4.1 Kiot chạy một mình

| # | Người dùng thấy | Hỏi gì | Hôm nay |
|---|---|---|---|
| 1 | Màn **Thêm cửa hàng** (CH03 của [20](20-LANE1-CUA-HANG-VA-CHUOI.md#51-màn)) | tên, mã, địa chỉ, mẫu | Lõi (LOI-3) |
| 2 | Xem trước, bấm *Tạo* | — | Lõi |
| 3 | Vào bán được ngay. Không nhắc tới Kế toán như một lỗi | — | luật bán khi chưa nối: Có (trạng thái `NOT_LINKED`) |

### 4.2 Nối cửa hàng đã chạy một thời gian

| # | Người dùng thấy | Hỏi gì | Không hỏi lại | Hôm nay |
|---|---|---|---|---|
| 1 | **Trung tâm kết nối**, nút *Nối Kế toán* | bản Kế toán nào | — | Có, dạng form gõ địa chỉ, mã, khoá (KI:`apps/web/src/view/ledger/LedgerConnectForm.tsx:26`) |
| 2 | Mở Kế toán, người giữ sổ bấm *Nhận cửa hàng này* | sổ nào | địa chỉ, khoá | KT (L3-U03); mẫu đã có cho trang WordPress (KT:`docs/adr/ADR-0037-khoa-cai-dat-open-pos-moi-blog-mot-tenant.md`) |
| 3 | **Kiểm trước khi nối**: đúng đơn vị; kho, chi nhánh khớp; hàng khớp bao nhiêu; khách; đơn chờ | — | — | một phần: so đơn vị, tự kiểm mã kho (KI:`apps/api/src/ke-toan/tu-kiem-danh-muc.ts:16`) |
| 4 | Danh sách **Cần ghép**: máy gợi ý, người chọn | dòng nào không chắc | dòng đã khớp | Kiot (P9-C-03) |
| 5 | Chọn ngày bắt đầu gửi chứng từ | ngày | — | Kiot (L3-K02) |
| 6 | *Đã nối*. Mọi thứ **vẫn do Kiot giữ** | — | — | Có |
| 7 | Riêng từng loại: *Giao cho Kế toán giữ* (hàng, thuế, người dùng…) | mã ghép 4 số | danh sách đã ghép | lõi có phần bắt tay; Kiot chưa gắn; KT chưa gắn |

### 4.3 Kế toán đang giữ tổ chức

| # | Người dùng thấy | Hôm nay |
|---|---|---|
| 1 | Nút đổi tên thành **Yêu cầu mở cửa hàng**. Form như 4.1 | Kiot |
| 2 | *Chờ gửi* rồi *Chờ trụ sở duyệt*. Cửa hàng **chưa có** trong danh sách bán, chưa vào được | KT (KT-MOI-C-3) |
| 3 | Trụ sở duyệt ở Kế toán: chạy từ bước 4 của J01, thông tin điền sẵn | KT |
| 4 | Người yêu cầu thấy *Đã mở* kèm nút vào, hoặc *Bị từ chối* kèm lý do và nút *Sửa và gửi lại* | KT, Kiot |

| Tình huống | Phải làm |
|---|---|
| Kế toán tắt | giữ *Chờ gửi*, cho *Huỷ yêu cầu*; không tạo cửa hàng tạm |
| Hai nơi cùng tạo một cửa hàng | màn so hai bên cạnh nhau; người chọn *Là một* hoặc *Là hai*; không gộp vì cùng tên |
| Lệnh tự động | chạy bằng quyền riêng của việc mở cửa hàng, ghi tên người yêu cầu; **không** dùng khoá có mọi quyền |

## 5. J03: giao người, vai, nơi làm

Ví dụ: chị Hà giao anh Nam làm thu ngân ở Long Biên tới hết tháng 3.

| # | Người dùng thấy (ở Kế toán) | Hỏi gì | Không hỏi lại | Hôm nay |
|---|---|---|---|---|
| 1 | Màn **Người dùng**: tìm người, hoặc *Thêm người* | tên, cách đăng nhập | nếu đã có ở chuỗi: không tạo lại | Có trong Kế toán (KT:`apps/api/src/modules/access/access.routes.ts:163`) |
| 2 | Chọn **nơi làm**: cửa hàng, vùng hoặc cả chuỗi | nơi | — | một phần; nơi ở Kiot: KT |
| 3 | Chọn **ứng dụng và vai**: Kiot → Thu ngân, Quản lý… | vai | — | KT (KT-MOI-C-2). Vai lấy từ danh sách Kiot khai |
| 4 | Tuỳ chọn: **cấm** việc nào, **hạn** tới ngày | — | — | lõi có hạn và cấm; gửi sang Kiot: KT |
| 5 | **Xem trước**: trước và sau. "Nam **được** bán, thu tiền ở Long Biên. **Không được** sửa giá. Hết hạn 31/03." | — | — | xem quyền hiệu lực trong Kế toán: Có (KT:`apps/api/src/modules/access/access.routes.ts:88`); phần của Kiot và so trước, sau: KT |
| 6 | Bấm *Giao* | xác thực lại khi vai rủi ro cao | — | KT |
| 7 | Dòng kết quả theo từng ứng dụng: *Chờ gửi → Đã gửi → Đang hiệu lực* | — | — | Kiot có cửa nhận tạm, trả kết quả áp, trùng, cũ (KI:`apps/api/src/actions/lien-thong.ts:66`); thiếu phạm vi, hạn, cấm |
| 8 | Nam bấm *Mở Kiot*: vào đúng Long Biên, đúng màn bán hàng | nhiều nơi thì chọn một lần | mật khẩu thứ hai, mã cửa hàng | Lõi (LOI-MOI-C-3), LOI-2 |
| 9 | Ở Kiot, màn **Quyền của tôi**: vai, nơi, hạn, ai giao, bản số mấy | — | — | Kiot |

```mermaid
sequenceDiagram
  participant H as Chị Hà (Kế toán)
  participant T as Kế toán
  participant K as Kiot
  participant N as Anh Nam
  H->>T: Giao vai Thu ngân ở Long Biên
  T->>T: Chị Hà có quyền giao vai này không
  T->>K: Lệnh cấp quyền, bản số 5, có chữ ký
  K->>K: Kiểm chữ ký, cửa hàng, vai, nơi
  K-->>T: Biên nhận: đang hiệu lực, bản 5
  T-->>H: Kiot: đang hiệu lực
  N->>K: Mở Kiot
  K-->>N: Màn bán hàng, Long Biên
  H->>T: Thu hồi
  T->>K: Bản số 6: đã thu hồi
  K->>K: Huỷ phiên đang mở
  N->>K: Bấm thanh toán
  K-->>N: Phiên đã hết. Liên hệ quản lý
```

| Trạng thái quyền | Ý nghĩa | Màn ghi |
|---|---|---|
| mong muốn | đã lưu ở Kế toán, chưa gửi | *Chờ gửi* |
| đang chờ | đã gửi, chưa có biên nhận | *Đã gửi, chờ Kiot xác nhận* |
| đang hiệu lực | có biên nhận đúng số bản | *Đang hiệu lực* |
| bị từ chối | Kiot không nhận, có lý do | *Kiot từ chối: không có vai này* |
| đã thu hồi | có biên nhận thu hồi | *Đã thu hồi lúc …* |

Thu hồi khi Kiot tắt: màn ghi *Chờ gửi lệnh thu hồi* màu cảnh báo, **không** ghi "đã thu hồi". Giỏ hàng đang dở của người bị thu hồi được giữ cho người khác nhận ca; không mất.

Thêm người từ Kiot khi Kế toán đang giữ: nút là **Yêu cầu thêm người**, đi như 4.3. Hôm nay Kiot chặn sửa và báo "Đổi ở Open Kế toán" (KI:`apps/api/src/server.ts:40`); cần thêm nút mở đúng người ở Kế toán.

## 6. J04: trung tâm kết nối

Có ở cả hai app, cùng tên gọi, cùng trạng thái. Kiot chạy một mình thì màn chỉ có một câu "Cửa hàng đang tự quản" và nút *Nối Kế toán*, không có cảnh báo đỏ.

### 6.1 Năm dòng, không gộp thành một đèn xanh

| Dòng | Trả lời câu | Trạng thái |
|---|---|---|
| Cửa hàng | cửa hàng có mở không | Đang tạo · Đang mở · Đình chỉ · Lưu trữ · Cần xử lý |
| Kết nối | hai máy có nói chuyện được không | theo [40, mục 4.3](40-LANE3-KE-TOAN-VA-CHUYEN-DOI.md#43-máy-trạng-thái-liên-kết): Chưa nối · Chờ xác nhận · Đang kiểm · Đã nối · Sai đơn vị · Tạm dừng · Đã gỡ. Kèm "Kế toán đang không trả lời" nếu ngắt mạch |
| Người và quyền | quyền đã tới nơi chưa | Tự quản · Chờ gửi · Đủ · Có người bị từ chối · Cũ hơn 24 giờ |
| Chứng từ | đơn đã vào sổ chưa | số đang chờ, cần sửa, chờ duyệt, cái cũ nhất bao lâu |
| Ngày cửa hàng | ngày đã khớp chưa | theo [41](41-CHUNG-TU-VA-NGAY-CUA-HANG.md) |

Đèn tổng lấy **dòng xấu nhất**. Dòng chưa có số thì ghi "Chưa có số", không ghi xanh.

### 6.2 Các ô trên màn

| Ô | Nội dung | Hôm nay |
|---|---|---|
| Đang nối với | tên đơn vị, bản cài, lần gọi được gần nhất | Có phần lớn (KI:`apps/api/src/ke-toan/man-hinh.ts:55`) |
| Ai đang giữ gì | mỗi loại một dòng: hàng, giá, thuế, người, vai, cửa hàng; số lần đổi chủ; từ ngày nào | màn của lõi có cho danh mục (OB18:`packages/web-shell/src/authority-handover.tsx`); Kiot chưa gắn |
| Đã ghép | 1.240 / 1.251 mặt hàng; 2 / 2 kho; 11 cần ghép | Kiot (P9-C-03) |
| Lệch nhau | bên nào khác, ô nào, từ lúc nào | Kiot; lõi và Kế toán có đường so băm (KT:`docs/contracts/BIZCITY-MASTER-DATA-v1.md:54`) |
| Đang chờ | lệnh đi, lệnh đến, tuổi biên nhận | chứng từ: Có; lệnh khác: Kiot |
| Lỗi gần nhất | một câu dễ hiểu, mã lỗi thu gọn | chứng từ: Có; lệnh khác: Kiot |
| Việc bấm được | *Thử kết nối*, *Gửi lại*, *Đối soát*, *Tạm dừng*, *Ghép*, *Xoay khoá* | tạm dừng, tiếp tục, tự kiểm, đối soát: Có (KI:`apps/api/src/actions/ke-toan.ts:102`) |
| Nhật ký | ai, làm gì, lúc nào, kết quả ở cả hai nơi | Kiot |

Mở màn **không** gọi sang app kia; màn đọc số đã lưu. Chỉ *Thử kết nối* mới gọi.

### 6.3 Nút mở đúng chỗ ở app kia

| Từ | Mở | Mang theo |
|---|---|---|
| Kiot, đơn "Cần sửa" | chứng từ đó ở Kế toán | mã chứng từ |
| Kiot, hàng do Kế toán giữ | mặt hàng đó | `item_id` |
| Kiot, người do Kế toán giữ | trang người đó | mã người ở Kế toán |
| Kế toán, cửa hàng | tổng quan cửa hàng đó ở Kiot | mã bản cài, mã tenant |
| Kế toán, chứng từ từ Kiot | đơn gốc | mã chứng từ |

Địa chỉ lấy từ bản cài đã nối, không lấy từ tham số trên trang. Không mang khoá, tên khách, số điện thoại. Chưa đăng nhập thì đăng nhập xong tới đúng chỗ. Không có quyền thì nói rõ "Bạn chưa có quyền xem đơn này", không về trang chủ.

### 6.4 Cùng một cách nói

| Chữ dùng | Không dùng |
|---|---|
| Chờ gửi | pending, queue |
| Đang hiệu lực | synced |
| Cần xử lý | error 409 |
| Do Kế toán giữ | read-only, replica |
| Sai đơn vị | tenant mismatch |

## 7. Ca nghiệm thu

### 7.1 Môi trường

- Hai máy chủ, hai CSDL, hai tên miền: một Kiot, một Kế toán thật. Không dùng bản giả cho kết luận đạt.
- Hai cửa hàng, hai vai (thu ngân, quản lý), một cửa hàng thứ ba mà người thử không có quyền.
- Chạy hai lượt: cài mới, và nâng từ dữ liệu cũ.
- Trình duyệt thật. Ảnh và video đã che tên, số điện thoại, khoá.
- 10.000 cửa hàng là bài riêng ở [60, mục 3](60-NGHIEM-THU-VA-TAI.md#3-kế-hoạch-tải), không tính vào đây.

### 7.2 Ca đi được

| Ca | Làm | Đạt khi |
|---|---|---|
| J01-1 | mở cửa hàng từ Kế toán | hai nơi cùng có một cửa hàng; nhập lại 0 ô; vào Kiot đúng chỗ |
| J01-2 | ngắt Kiot sau khi Kế toán tạo xong, rồi bật | tự nối tiếp, vẫn một cửa hàng |
| J01-3 | ngắt giữa lúc Kiot tạo; gửi lại 20 lần | một cửa hàng, đủ quầy |
| J02-1 | Kiot một mình tạo rồi bán một đơn | bán được, không có cảnh báo Kế toán |
| J02-2 | nối cửa hàng có sẵn hàng và đơn | đơn cũ giữ nguyên; chỉ hỏi dòng chưa chắc |
| J02-3 | Kế toán giữ tổ chức, gửi yêu cầu, duyệt | một cửa hàng; người yêu cầu thấy kết quả |
| J03-1 | giao thu ngân, mở Kiot | vào đúng cửa hàng, đúng màn, không nhập mật khẩu lần hai |
| J03-2 | thu hồi khi đang bán | yêu cầu kế tiếp bị từ chối; giỏ còn cho người khác |
| J03-3 | đổi từ thu ngân sang quản lý | quyền mới hiện sau khi có biên nhận; không phải tạo lại người |
| J04-1 | tắt Kế toán 30 phút, bán 20 đơn, bật lại | dòng *Kết nối* báo đúng; 20 đơn tới sổ đúng một lần |
| J04-2 | tạo lỗi ghép kho, sửa từ nút trên màn | sửa xong tự chạy tiếp, không cần mở nhật ký máy chủ |

### 7.3 Ca bị từ chối

| Ca | Làm | Đạt khi |
|---|---|---|
| J01-X1 | người không có quyền mở cửa hàng gọi thẳng API | 403; hai CSDL không đổi |
| J01-X2 | trỏ vào sổ đã có cửa hàng khác | từ chối, `MISMATCH`, không gửi chứng từ |
| J02-X1 | Kế toán giữ tổ chức, gọi thẳng lệnh tạo ở Kiot | 409, không có cửa hàng ma |
| J02-X2 | khoá gửi chứng từ dùng để tạo cửa hàng | 403 |
| J03-X1 | người của Long Biên gọi API cửa hàng thứ ba | 403 hoặc 404, không lộ tên |
| J03-X2 | giao vai người giao không có | từ chối ở Kế toán, không gửi sang Kiot |
| J03-X3 | vai bị cấm một việc, làm đúng việc đó | 403 dù vai khác cho phép |
| J03-X4 | hết hạn lúc 0 giờ ngày 1/4 | yêu cầu đầu tiên sau mốc bị từ chối |
| J04-X1 | người không có quyền mở đường dẫn sâu | báo thiếu quyền, không lộ nội dung |
| J04-X2 | sửa địa chỉ trên nút mở sang app kia | không chuyển tới máy chủ lạ |

Cộng với TC-01…TC-22 ở [21, mục 7.3](21-DINH-DANH-VA-THAM-QUYEN.md#73-ca-từ-chối-bắt-buộc). Đơn, ngày cửa hàng (X07, X08) do trang 41 giữ; bảng X01–X10 do trang [60](60-NGHIEM-THU-VA-TAI.md) và trang 61 giữ.

### 7.4 Màn phải thử đủ

Mỗi màn J01–J04: chưa có gì, đang tải, xong một phần, lỗi, đang thử lại, không có quyền. Điện thoại 360 px. Dùng được bằng bàn phím, đọc được bằng trình đọc màn hình, trạng thái không chỉ phân biệt bằng màu.

## 8. Đo trải nghiệm

Đo bằng cùng dữ liệu, cùng người, **trước** khi sửa rồi **sau** khi sửa. Chưa có số nào được đo. Cột đích là đề xuất, chốt sau khi có số trước.

| Số đo | Cách đo | Đích đề xuất |
|---|---|---|
| Ô phải nhập lại ở app thứ hai | đếm ô người dùng gõ lại thứ app kia đã có | 0 |
| Mã kỹ thuật người dùng phải gõ | địa chỉ, khoá, mã đơn vị, mã người | 0 cho chuỗi; 1 mã ghép khi chuyển chủ |
| Số màn để xong J01, J02, J03 | đếm màn khác nhau từ lúc bắt đầu tới lúc dùng được | J01 ≤ 4, J02 ≤ 3, J03 ≤ 3 |
| Số lần bấm | ghi bằng trình duyệt tự động | lấy số trước rồi mới đặt |
| Làm xong không cần hỏi | tỷ lệ người thử tự xong, ít nhất 5 người | ≥ 90 % |
| Từ bấm tới có cửa hàng dùng được | giữa và chậm nhất 5 % | 95 % dưới 2 phút |
| Từ bấm giao tới vào được; từ thu hồi tới bị chặn | như trên | 95 % dưới 60 giây |
| Lỗi sửa xong ngay từ màn | số lỗi sửa được không cần người kỹ thuật | ≥ 80 % |

**Số trước hôm nay có thể đếm từ mã**: nối một cửa hàng cần gõ 3 ô (địa chỉ, mã đơn vị, khoá) ở một màn Kiot, chưa kể việc tạo đơn vị và khoá bên Kế toán. Thời gian và tỷ lệ tự xong: chưa đo.

## 9. Thứ tự làm

| Bước | Việc | Chờ |
|---|---|---|
| 1 | Trung tâm kết nối ở Kiot với dữ liệu đang có; năm dòng; "Quyền của tôi" (P9-C-06) | không |
| 2 | Bộ thử hai máy chủ cho phần đã có: J02-1, J04-1, J04-2, J01-X2 | L3-K01, L3-K03 |
| 3 | Mã bản cài, bảng nối, "Cần ghép" (P9-C-01, 03), gắn nhận và gửi của lõi (P9-C-04) | không |
| 4 | Nối không gõ khoá; mở cửa hàng hai chiều (P9-C-07) | LOI-3, LOI-MOI-C-4, KT-MOI-C-1, L3-U03 |
| 5 | Giao người và vai, mở thẳng Kiot (P9-C-08) | LOI-2, LOI-MOI-C-1…C-3, KT-MOI-C-2 |
| 6 | Yêu cầu từ Kiot, trung tâm kết nối ở Kế toán (P9-C-09) | KT-MOI-C-3, C-4 |

Câu hỏi cho chủ dự án nằm một chỗ ở [21, mục 11](21-DINH-DANH-VA-THAM-QUYEN.md#11-câu-hỏi-cho-chủ-dự-án).
