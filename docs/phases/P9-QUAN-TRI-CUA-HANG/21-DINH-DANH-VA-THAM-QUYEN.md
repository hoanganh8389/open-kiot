# 21 · Định danh và thẩm quyền giữa Kiot và Kế toán

<!-- [2027-01-01 12:28 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — bảng định danh từng lớp, ma trận ai được sửa, chuyển chủ theo epoch, tin cậy giữa hai bản cài, mặt hàng và khách -->

Trạng thái: **thiết kế, chưa có dòng mã nào của P9**. Các bước người dùng nhìn thấy nằm ở [22](22-THAO-TAC-HAI-CHIEU.md).

## 1. Kết luận

1. **Mỗi loại dữ liệu có đúng một nơi được sửa.** Nơi kia chỉ xem, hoặc gửi yêu cầu. Không có chuyện "ai sửa sau thì thắng".
2. **Chạy một mình: Kiot giữ hết.** Đã nối và đã giao: Kế toán giữ người dùng, vai, phạm vi, tổ chức. Kiot luôn giữ quầy, ca, đơn bán. Nguyên tắc này đã duyệt ngày 27/12/2026 (PF:`docs/adr/ADR-0009-configure-once-standalone-connected.md:35`).
3. **Nối và giao quyền là hai việc khác nhau.** Nối xong, mọi thứ vẫn do Kiot giữ. Sau đó giao từng loại, mỗi loại một lần bắt tay.
4. **Số điện thoại, email, mã hàng, tên không phải định danh.** Chúng đổi được và trùng được. Máy nối bằng một mã cố định không hiện cho người dùng.
5. **Lõi đã có phần khó**: chữ ký giữa hai bản cài, số phiên bản chủ (epoch), bắt tay chuyển chủ, bảng nối mã. Kiot chưa gắn phần này.
6. **Kế toán chưa có phần gửi sang Kiot**: chưa có lệnh cấp quyền đi, chưa có cách tạo đơn vị khi đang chạy. Vì vậy J01 và J03 chưa chạy trọn được.

## 2. Nguồn

| Viết tắt | Repo và commit |
|---|---|
| KI | open-kiot@9710d21c |
| OB18 | open-backend@61c9c79c, bản v0.9.18 Kiot đang ghim |
| OB | open-backend@cae38095, nhánh chính; phần chỉ có ở đây ghi "chưa phát hành" |
| KT | open-ketoan@b5884113 |
| PF | bizcity-platform@0a8e909a |

Trong đường dẫn, `…/core/` là `packages/platform/src/core/`, `…/migrations/` là `packages/platform/db/migrations/`.

## 3. Bảng định danh từng lớp

### 3.1 Hôm nay mã đang lưu gì

| Lớp | Ở Kiot | Ở Kế toán | Lõi có sẵn |
|---|---|---|---|
| Bản cài | `BIZCITY_INSTANCE`, chưa đặt thì dùng tên thử `open-kiot-dev` (KI:`apps/api/src/catalog.ts:15`) | cùng cơ chế của lõi | mã 2–63 ký tự, chữ thường, số, gạch ngang; không đổi khi đang chạy (OB18:`…/core/instance.ts:21`) |
| Tenant | `tenants.id` số, `tenants.code` | như Kiot. Hai bản cài có thể trùng cả số lẫn mã | như trên |
| Sổ Kế toán đã nối | địa chỉ + mã đơn vị (KI:`db/migrations/0230_kiot_gui_ke_toan.sql:5`) | trả mã đơn vị ở `GET /api/v1/tenant` | — |
| Chi nhánh, kho | mã chữ, kéo về từ Kế toán, khớp bằng mã (KI:`apps/api/src/ke-toan/keo-ve.ts:30`) | có cả mã và `uid` cố định cho chi nhánh, kho, phòng ban (KT:`db/migrations/0121_mst_phien_ban_theo_ngay.sql:30`); đồng bộ chi nhánh đã trả `uid` (KT:`apps/api/src/modules/sync/sync.service.ts:57`) | gói danh mục của lõi có bảng đơn vị riêng; hai mô hình chưa gộp (CO-2) |
| Quầy | `kiot_quay.id` số, mã duy nhất trong cửa hàng (KI:`db/migrations/0201_kiot_quay.sql:5`) | chỉ có ở đề xuất `bizcity_retail_source@1` | — |
| Người | `users.external_sub`; cửa nhận quyền chỉ nhận `wp:<số>` hoặc `biz:<số>` (KI:`apps/api/src/actions/lien-thong.ts:18`) | vé đăng nhập có `sub`, `aud`, sống tối đa 300 giây (KT:`apps/api/src/modules/auth/wp-sso.ts:52`) | `wp:<số>` hoặc `biz:<chữ, số>` tới 64 ký tự, duy nhất trong tenant (OB18:`…/migrations/0003_platform_external_sub.sql:11`) |
| Workspace, ghế | chưa dùng | bàn làm việc (KT:`apps/api/src/modules/access/ban-lam-viec.ts`) | ghế = vai tại một nơi, tính từ quyền đã cấp, không có bảng riêng (OB18:`…/core/workspace/seats.ts:71`) |
| Vai đã nhận từ Kế toán | `kiot_erp_grant`, một dòng mỗi `sub` (KI:`db/migrations/0206_kiot_lien_thong_quyen.sql:5`) | chưa gửi | — |
| Mặt hàng | `item_id` ULID ở hàng, giá, đơn (KI:`db/migrations/0202_kiot_ban_hang.sql:45`) | `item_id` ULID, mã có ngày hiệu lực (KT:`docs/contracts/BIZCITY-ITEM-MASTER-v1.md:21`) | bảng nối `entity_links` (OB18:`…/migrations/0007_platform_danh_muc_co_che.sql:12`) |
| Khách | khoá là **mã**; khách mới tại quầy lấy số điện thoại làm mã (KI:`apps/api/src/actions/khach.ts:33`) | `partner.code`, thường là số điện thoại (KT:`docs/contracts/BIZCITY-MASTER-DATA-v1.md:30`), và `uid` cố định (KT:`db/migrations/0132_doi_tuong_cha_con.sql:9`) | `cc_partners.id` ULID trong gói danh mục |
| Chứng từ | `kiot.sale:<ULID>` cộng `version` (KI:`db/migrations/0202_kiot_ban_hang.sql:16`) | giữ nguyên mã đó làm `docKey` | — |
| Ngày cửa hàng | `business_date` trên đơn | `docDate` | lịch ở phần workspace |

### 3.2 Định danh chuẩn và cách nối

| Lớp | Định danh chuẩn | Không dùng làm định danh | Nối bằng | Khi trùng hoặc mơ hồ |
|---|---|---|---|---|
| Bản cài | mã bản cài, đặt một lần lúc cài | tên miền, địa chỉ IP | khai ở hai đầu lúc ghép | trùng mã: từ chối ghép |
| Tenant | cặp (mã bản cài, mã tenant) | số `tenant_id` | xác nhận ở cả hai đầu | một sổ đã có cửa hàng khác: từ chối ([40, mục 4.5](40-LANE3-KE-TOAN-VA-CHUYEN-DOI.md)) |
| Chuỗi, vùng | mã nhóm do chủ tổ chức phát | tên | mã tenant của văn phòng chuỗi | như trên |
| Cửa hàng | chính là tenant; kèm `uid` của đơn vị tổ chức khi đã nối | tên, mã số của hệ cũ | `entity_links` loại `org_unit` | cùng mã hai nơi: người chọn, không tự gộp |
| Chi nhánh, kho | `uid` do chủ phát | mã, tên | `entity_links`; mã chỉ để gợi ý khớp lần đầu | mã trùng mà tên khác: chờ người |
| Quầy | (tenant, `kiot_quay.id`) ở Kiot, gửi đi kèm mã | tên quầy | quầy gắn `uid` chi nhánh | mã đã dùng không cấp lại cho quầy khác |
| Người | **nơi phát + mã cố định ở nơi phát** | email, số điện thoại | bảng nối có người xác nhận | `wp:73` của hai trang khác nhau là **hai người** |
| Workspace, ghế | `vai@loại:nơi` | tên màn | tính từ quyền đang hiệu lực | nơi không tra được: không mở ghế |
| Phạm vi | loại + `uid` nơi | mã chi nhánh gõ tay | `uid` | không tra được: **không có quyền** |
| Mặt hàng | `item_id` do chủ trục phát | mã hàng, mã vạch, tên | `entity_links` | mục 8 |
| Khách | `id` cố định do chủ trục phát; đối tác Kế toán có `uid` | số điện thoại, email | `entity_links`; mã đối tác đi cùng chứng từ | mục 9 |
| Chứng từ | `<app>.<loại>:<ULID>` và `version` | số phiếu in | chính mã đó | cùng mã, cùng bản, khác nội dung: báo xung đột |
| Ngày cửa hàng | (cửa hàng, ngày kinh doanh, múi giờ, giờ cắt ngày) | giờ máy chủ | lịch cửa hàng có hiệu lực theo ngày | [41](41-CHUNG-TU-VA-NGAY-CUA-HANG.md) giữ luật |

`kiot_quay.id` chỉ có nghĩa bên trong một bản cài. Ra ngoài luôn đi cùng mã bản cài và mã tenant.

### 3.3 Hai chỗ tài liệu cũ cần khớp

| Chỗ | Lệch | Đề xuất |
|---|---|---|
| ADR-0004 mục 4 của Kiot ghi `peer_instance = open-ketoan:<mã tenant>` | mã bản cài của lõi không nhận dấu hai chấm; đơn vị đích đã có ô riêng trong phong bì (OB18:`…/core/sync-wire.ts:55`) | `peer_instance` chỉ ghi mã bản cài. Bảng nối hiện chưa có dòng nào do mã Kiot ghi, nên đổi không phải chuyển dữ liệu |
| Cửa nhận quyền của Kiot nhận `biz:<số>`; lõi nhận `biz:<chữ, số>` | mã chữ bị Kiot từ chối | dùng đúng khuôn của lõi, không khai khuôn riêng |

## 4. Ai được sửa

### 4.1 Ba chế độ

| Chế độ | Nghĩa |
|---|---|
| **Một mình** | chưa nối, hoặc đã nối nhưng trục đó chưa giao. Kiot sửa |
| **Đã giao** | trục đó do bên kia giữ. Kiot chỉ xem và gửi yêu cầu |
| **Đang chuyển** | hai bên cùng tạm dừng sửa trục đó. Quầy vẫn bán với dữ liệu đang có |

Chế độ tính **theo từng loại dữ liệu** của từng cửa hàng, không phải một công tắc cho cả app.

### 4.2 Ma trận

`S` sửa · `X` chỉ xem · `Y` gửi yêu cầu cho chủ · `—` không có.

| Loại dữ liệu | Một mình: Kiot | Đã giao: Kiot | Đã giao: Kế toán | Đang chuyển | Ghi chú |
|---|---|---|---|---|---|
| Cách đăng nhập | S | theo nơi phát | theo nơi phát | giữ cách cũ | Kế toán **không** giữ mật khẩu Kiot |
| Trạng thái tài khoản | S | X, Y | S | tạm dừng; khoá khẩn vẫn được | khoá là lệnh một chiều: bên nào khoá thì bị khoá |
| Vai, phạm vi, cấm, thời hạn | S | X, Y | S | như trên | Kiot vẫn định nghĩa có những quyền nào |
| Workspace, ghế | tính từ vai | tính từ vai | giao qua vai | như trên | không có bảng chủ riêng |
| Chuỗi, vùng, cửa hàng | S | X, Y | S | tạm dừng | câu V2-C-1 về thời điểm |
| Chi nhánh, kho | S | X, Y | S | tạm dừng | |
| Quầy, máy in, giao diện quầy | S | **S** | X | S | không giao |
| Mặt hàng, đơn vị, mã vạch | S | X, Y | S | tạm dừng | |
| Giá, bảng giá | S | X, hoặc S nếu chưa giao | S nếu đã giao | tạm dừng | giao riêng với mặt hàng; đổi giá không đổi `item_id` |
| Thuế | S | X | S | tạm dừng | |
| Bật bán, thứ tự ở quầy, tồn tối thiểu | S | **S** | X | S | trường riêng của cửa hàng (ADR-0005 §4) |
| Khách hàng | S | S hoặc X | X hoặc S | tạm dừng | chưa có quyết định: câu V2-C-2 |
| Nhà cung cấp | S | X, Y | S | tạm dừng | |
| Đơn bán, trả, thu tiền | S | **S** | X | S | Kế toán nhận bản gửi, không sửa đơn |
| Ca, đếm két | S | **S** | X | S | |
| Ngày cửa hàng | S | theo [41](41-CHUNG-TU-VA-NGAY-CUA-HANG.md) | theo 41 | — | |
| Sổ cái, bút toán, kỳ | — | X | **S** | — | chỉ phần ghi sổ của Kế toán ghi |
| Chuỗi giữ danh mục chung | S ở văn phòng chuỗi | văn phòng chuỗi X | S | tạm dừng | cửa hàng chỉ nhận ([30, mục 7](30-LANE2A-DANH-MUC-GIA-DOI-TAC.md#7-thẩm-quyền-theo-trục)) |

### 4.3 Một cơ chế, không hai

Hôm nay Kiot có hai cách ghi "ai là chủ": bảng `data_authority` của lõi cho danh mục, và hai cài đặt riêng cho tài khoản và vai (KI:`apps/api/src/lien-thong/quyen.ts:12`). Cài đặt riêng không có số epoch. ADR-0009 đã chọn mở rộng `data_authority` cho trục quản trị.

Đích: mọi trục đi qua `data_authority`. Hai cài đặt riêng được chuyển một lần rồi bỏ. Một dòng chủ phải trả lời đủ:

| Ô | Ý nghĩa | Lõi hôm nay |
|---|---|---|
| chủ | mã bản cài đang giữ | có |
| epoch | số lần đổi chủ, chỉ tăng | có |
| trạng thái | tự giữ, đang chuyển, chỉ xem | có |
| hiệu lực từ | lúc đổi | có ở lúc kích hoạt |
| lệnh được phép khi không phải chủ | gửi yêu cầu, khoá khẩn | thiếu, khai ở app |
| bản đọc gần nhất | tuổi dữ liệu để màn hiện | thiếu ở trục quản trị |

## 5. Chuyển chủ theo epoch

Dùng nguyên bắt tay của lõi (OB18:`…/core/handover.ts`, quy tắc ở OB:`docs/DINH-DANH-CHU-DU-LIEU.md:49`). Không viết bản thứ hai.

```mermaid
sequenceDiagram
  participant G as Bên đang giữ
  participant N as Bên sẽ giữ
  G->>G: Xem trước: khớp, thiếu, trùng
  G->>G: Đóng băng trục, gửi hết việc đang chờ
  G->>N: Lời mời + danh sách nối đề xuất
  Note over G,N: Mã ghép 4 số đọc cho nhau, hạn 10 phút, sai 5 lần thì huỷ
  N->>G: Nhận, xác nhận danh sách nối
  G->>N: Kích hoạt, epoch tăng 1
  N->>N: Bắt đầu cho sửa
  G->>G: Chỉ xem. Thay đổi mang epoch cũ bị từ chối
```

| Tình huống | Kết quả phải có |
|---|---|
| Còn việc chưa gửi | không kích hoạt (`OUTBOX_NOT_DRAINED`) |
| Mất mạng giữa chừng | trục vẫn ở "đang chuyển"; bấm tiếp hoặc huỷ; không bên nào tự nhận |
| Hai bên cùng sửa lúc đang chuyển | cả hai bị từ chối (`AXIS_TRANSFERRING`) |
| Chủ cũ gửi muộn | từ chối (`STALE_EPOCH`) |
| Bên nhận thấy epoch lớn hơn mình biết | giữ lại, đòi đọc lại trạng thái chủ (`EPOCH_AHEAD`) |
| Lấy lại bản sao lưu cũ | epoch nhỏ hơn: mở ở trạng thái chỉ xem cho tới khi đối chiếu |
| Muốn trở về tự giữ | **lõi chưa có đường về**: bản chỉ xem là trạng thái cuối (`REPLICA_FINAL`). Xem LOI-MOI-C-5 và câu V2-C-5 |

Chuyển chủ là việc rủi ro cao: xác thực lại, có lý do, có nhật ký ở cả hai nơi.

## 6. Mất mạng và thu hồi

| Việc | Kế toán tắt hoặc mất mạng | Khi có lại |
|---|---|---|
| Bán, thu tiền, in | tiếp tục | chứng từ tự gửi |
| Sửa loại dữ liệu đã giao | **vẫn chặn**, không tự trở về Kiot | hết chặn khi chủ trả lời |
| Gửi yêu cầu (thêm hàng, thêm người, mở cửa hàng) | lưu "chờ gửi", người dùng thấy rõ | gửi một lần, cùng khoá chống trùng |
| Đăng nhập bằng tài khoản đã có | theo quyền đã nhận gần nhất, trong thời hạn cho phép | đọc lại quyền mới |
| Người chưa từng được cấp | không có quyền | — |
| Giao quyền, chuyển chủ, xoay khoá, tạo cửa hàng | **đóng**: không làm được | làm lại |

Thu hồi, yêu cầu phải đạt:

1. Chủ thu hồi thì Kiot từ chối ở **yêu cầu kế tiếp** sau khi nhận lệnh. Mục tiêu từ lúc bấm tới lúc có hiệu lực: 95 % trong 60 giây (Q-CO-3 của ADR-0009). Chưa đo.
2. Nhận lệnh thu hồi thì huỷ mọi phiên đang mở của người đó tại cửa hàng đó.
3. Sau thu hồi, đăng nhập lại bằng bất kỳ cách nào cũng không được nhiều quyền hơn bản đã nhận.
4. Lệnh tới sai thứ tự thì bản mới nhất thắng. Cùng số bản mà khác nội dung thì báo lỗi, không đoán.
5. Năm trạng thái phải phân biệt: mong muốn, đang chờ, đang hiệu lực, bị từ chối, đã thu hồi. Màn không ghi "đã thu hồi" khi mới gửi lệnh.

**Quầy mất mạng lâu** là ngoại lệ duy nhất. Quầy không nhận được lệnh thu hồi nên phải có thời hạn và hạn mức: câu V2-C-4. Chỉ áp cho bán hàng, không áp cho quản trị. Đơn bán sau lúc thu hồi vẫn nhận về vì khách đã trả tiền, nhưng vào diện duyệt.

## 7. Tin cậy giữa hai bản cài

### 7.1 Ba loại chìa, không dùng lẫn

| Chìa | Dùng cho | Sống bao lâu | Hôm nay |
|---|---|---|---|
| Vé đăng nhập | một người mở app kia | tối đa 300 giây, dùng một lần | Kế toán nhận vé từ WordPress, dùng một lần; Kiot chưa có |
| Chữ ký giữa hai máy | lệnh, sự kiện | mỗi gói lệch giờ tối đa 300 giây; khoá có hạn và xoay được | lõi có (OB18:`…/core/sync-wire.ts:147`), Kiot chưa gắn |
| Khoá API gửi chứng từ | nộp chứng từ, đọc danh mục | tới khi thu hồi | Kiot đang dùng, lưu ở kho bí mật của lõi |

Khoá gửi chứng từ không được cấp quyền, không được tạo cửa hàng. Chữ ký máy không mở được phiên người dùng.

### 7.2 Yêu cầu

| Điểm | Yêu cầu | Lõi có sẵn |
|---|---|---|
| Đường truyền | HTTPS, kiểm chứng chỉ; ngoại lệ chỉ cho mạng nội bộ | Kiot đã chặn (KI:`apps/api/src/ke-toan/ket-noi.ts:34`) |
| Ai gửi | nguồn trong gói phải trùng bản cài đã ký | có (OB18:`…/core/sync-inbound.ts:115`) |
| Gửi cho ai | đích = đúng bản cài này và đúng tenant được phép | có; danh sách tenant được phép **phải khai** (`tenants`) |
| Vé người dùng | `aud` = đúng app, đúng bản cài; `iss` nằm trong danh sách tin | `aud` có ở Kế toán; `iss` thiếu |
| Gửi lại gói cũ | mã sự kiện đã nhận thì trả kết quả cũ, không chạy lần hai | có sổ nhận |
| Xoay khoá | khoá mới và cũ cùng dùng trong thời gian gối, rồi khoá cũ tắt | có (nhiều `Key-Id`) |
| Thu hồi khoá | tắt ngay, gói sau bị từ chối | có (`SYNC_KEY_REVOKED`) |
| Phạm vi khoá | một cặp cửa hàng ↔ sổ; khoá chuỗi chỉ cho cửa hàng thuộc chuỗi, kèm số lần nối | chờ L3-U03, L3-U04 |
| Không được | dùng chung CSDL, gửi mật khẩu, để khoá ở địa chỉ web hoặc nhật ký, dùng khoá quản trị cho việc tự động | luật |
| Kiểm quyền | **cả hai đầu** cùng kiểm. Đầu gửi cho phép không có nghĩa đầu nhận phải cho phép | luật |

### 7.3 Ca từ chối bắt buộc

Mỗi ca chạy với hai máy chủ, hai CSDL. Kết quả "không đổi gì" phải kiểm bằng cách đếm dòng ở CSDL, không chỉ nhìn mã trả lời.

| Ca | Làm | Phải nhận |
|---|---|---|
| TC-01 | chữ ký sai một byte | 401, không đổi gì |
| TC-02 | gói cũ quá 300 giây | 401 |
| TC-03 | khoá đã thu hồi | 401 |
| TC-04 | xoay khoá: gói ký khoá cũ trong lúc gối, rồi sau lúc gối | được, rồi 401 |
| TC-05 | nguồn trong gói khác bản cài đã ký | 403 |
| TC-06 | đích là bản cài khác | 404, không lộ tenant nào có thật |
| TC-07 | khoá cửa hàng A gửi cho tenant B | từ chối; B không đổi |
| TC-08 | vé có `aud` của app khác | 401 |
| TC-09 | vé hết hạn; vé dùng lần hai | 401 cả hai |
| TC-10 | `wp:73` từ nơi phát khác | không nhận là người cũ |
| TC-11 | cấp quyền bản 5 rồi bản 4 | giữ bản 5 |
| TC-12 | bản 5 gửi hai lần; bản 5 khác nội dung | một lần có hiệu lực; 409 |
| TC-13 | cấp vai của app khác, vai không có | từ chối cả lệnh, không cấp một phần |
| TC-14 | phạm vi trỏ tới nơi không tra được | không có quyền |
| TC-15 | thu hồi khi phiên đang mở, rồi đăng nhập lại bằng từng cách | yêu cầu kế tiếp 401 hoặc 403; đăng nhập lại không có quyền |
| TC-16 | vừa có vai vừa bị cấm | cấm thắng |
| TC-17 | quyền hết hạn đúng lúc đang thao tác | yêu cầu sau mốc bị từ chối |
| TC-18 | cấp quyền người cấp không có | từ chối ở nơi cấp |
| TC-19 | sửa trục đã giao, lúc nối và lúc mất mạng | 409 cả hai |
| TC-20 | chủ cũ gửi sau khi chuyển | từ chối, `STALE_EPOCH` |
| TC-21 | khôi phục bản sao cũ rồi bật gửi | dừng chờ người xác nhận |
| TC-22 | gói hơn 256 KB, không phải JSON | từ chối, máy chủ vẫn chạy |

Mỗi ca có một **đối chứng**: bỏ bước kiểm tương ứng thì ca phải đỏ.

## 8. Mặt hàng

| Điểm | Quyết định |
|---|---|
| Ai phát `item_id` | chủ trục mặt hàng. Chạy một mình: Kiot. Đã giao: Kế toán (KT:`docs/adr/ADR-0017-dinh-danh-hang-hoa-bat-bien.md:46`) |
| Mặt hàng có sẵn ở Kiot khi giao | **giữ nguyên** `item_id` cũ của Kiot trong đơn, giá, lô. Thêm một dòng nối tới `item_id` của Kế toán. Không đổi khoá, không ghi lại đơn cũ |
| Đã nối rồi | nhập lại tệp không được sinh `item_id` mới |
| Mã hàng, mã vạch | là bí danh, có ngày bắt đầu và ngày hết. Mã cũ vẫn tra được cho chứng từ cũ |
| Khớp lần đầu | máy chỉ **gợi ý** theo mã hàng và mã vạch. Khớp đúng một và cùng đơn vị gốc thì cho duyệt cả lô. Còn lại người chọn |
| Thiếu nối hoặc mơ hồ | mặt hàng vào danh sách "Cần ghép"; quầy vẫn bán; chứng từ của nó chờ ở trạng thái cần sửa. Không tự tạo mặt hàng ở Kế toán (ADR-0017 D-5) |
| Chứng từ gửi đi | thêm `itemId` bên cạnh `sku`. Kế toán đã nhận cả hai và từ chối khi hai cái chỉ hai hàng khác nhau (KT:`docs/contracts/BIZCITY-LEDGER-INTAKE-v1.md:87`). Kiot hôm nay mới gửi `sku` (KI:`apps/api/src/ke-toan/chung-tu.ts:100`) |
| Giá | trục riêng. Kiot có thể giữ giá khi Kế toán giữ mặt hàng |
| Chuỗi | mỗi cửa hàng có `item_id` riêng nối tới `item_id` của văn phòng chuỗi, hoặc lõi đổi khoá theo tenant (LOI-9). Trang [30, mục 6.4](30-LANE2A-DANH-MUC-GIA-DOI-TAC.md#64-vì-sao-cần-adr-mới) giữ phần này |

| Ca | Làm | Phải đạt |
|---|---|---|
| MH-01 | tạo ở Kế toán | hiện ở Kiot đúng một, có dòng nối |
| MH-02 | trục đã giao, quầy cần hàng mới | tạo yêu cầu; duyệt xong hiện ở quầy; không có hai hàng |
| MH-03 | đổi mã hàng, đổi tên | `item_id` không đổi; đơn cũ tra đúng |
| MH-04 | biến thể, đơn vị quy đổi | mỗi biến thể một `item_id`; đơn vị không sinh hàng mới |
| MH-05 | hai hàng cùng mã vạch | quầy hỏi chọn; không tự lấy cái đầu |
| MH-06 | mất mạng rồi nối lại, gửi lại cùng trang | không thêm dòng |
| MH-07 | chuyển chủ khi còn 1 hàng chưa ghép | báo rõ hàng nào, không kích hoạt |
| MH-08 | đơn lập trước khi đổi mã, gửi sau | vào đúng mặt hàng theo ngày chứng từ |
| MH-09 | nhập lại tệp cũ | 0 mặt hàng mới |

## 9. Khách hàng và đối tác

| Điểm | Quyết định hoặc đề xuất |
|---|---|
| Khách ≠ người dùng | người đăng nhập và người mua hàng là hai bảng, không nối với nhau vì cùng số điện thoại |
| Định danh | mỗi khách một `id` cố định. Số điện thoại là thông tin liên hệ và ô tìm |
| Khách đang có ở Kiot | thêm `id`, **giữ nguyên `code`** đang là số điện thoại vì đơn và công nợ trỏ vào. Khách mới: `code` vẫn có thể là số điện thoại lúc tạo; sau này đổi số thì đổi ô điện thoại, `code` đứng yên |
| Hai người dùng chung số | được phép khi người dùng xác nhận "là người khác". Hôm nay quầy luôn mở khách cũ; giữ làm mặc định |
| Gộp khách | chỉ người có quyền làm, xem trước công nợ và điểm, có đường nối từ khách cũ. Không tự gộp theo số, email, tên |
| Ai giữ | có Open Cake thì Cake giữ `contact_id` (PF:`docs/standard/BIZCITY-SPINE-v1.md:37`). Không có Cake: V2-C-2. CRM không bắt buộc |
| Sang Kế toán | đi bằng `partner.code` và ảnh chụp tên lúc bán. Kế toán đang tạo hoặc cập nhật đối tác theo mã khi nhận chứng từ (KT:`docs/contracts/BIZCITY-LEDGER-INTAKE-v1.md:53`), nên phải chốt chứng từ có được ghi đè hồ sơ hay không: KT-MOI-C-5 |
| Khách lẻ | `KHACH-LE` là cách ghi "không biết ai mua", không phải một khách. Không tạo hồ sơ, không cộng điểm |
| Dữ liệu cá nhân | chỉ gửi ô cần cho chứng từ. Không để số điện thoại trong nhật ký, tên tệp, địa chỉ web |

| Ca | Phải đạt |
|---|---|
| KH-01 đổi số điện thoại | `id`, `code`, công nợ, điểm giữ nguyên |
| KH-02 hai khách cùng số, người dùng xác nhận khác nhau | hai hồ sơ, công nợ tách |
| KH-03 đơn khách lẻ | không thêm hồ sơ ở cả hai nơi |
| KH-04 trục khách do nơi khác giữ, chứng từ mang tên cũ | hồ sơ ở chủ không bị ghi đè |
| KH-05 khách trùng số với một nhân viên | nhân viên không thêm quyền, khách không đăng nhập được |

## 10. Việc phải làm

| Mã | Việc | Ở đâu | Cần cho |
|---|---|---|---|
| LOI-MOI-C-1 | Danh tính = nơi phát + mã cố định; người từ hai nơi phát không lẫn nhau. Gộp vào LOI-2 | open-backend | J03, TC-10 |
| LOI-MOI-C-2 | Trục quản trị trong `data_authority`; bộ nhận quyền mang `sub`, số bản, phạm vi, cấm, hạn; biên nhận. Là CO-3 của ADR-0009 | open-backend | J03, mục 4.3 |
| LOI-MOI-C-3 | Đăng nhập một lần dùng chung; quyền phiên = phần chung của vé và quyền đã nhận (CO-1) | open-backend | J03 |
| LOI-MOI-C-4 | Khuôn nối cho cửa hàng, chi nhánh, kho (CO-2) | open-backend | J01, J02 |
| LOI-MOI-C-5 | Đường trả chủ về, vẫn tăng epoch | open-backend | gỡ nối |
| KT-MOI-C-1 | Lệnh mở cửa hàng: gộp L3-U06 (tạo đơn vị), L3-U05 (nối), trả biên nhận có `uid` | open-ketoan | J01, J02 |
| KT-MOI-C-2 | Danh mục quyền của app ngoài và bên gửi lệnh cấp quyền (CO-4) | open-ketoan | J03 |
| KT-MOI-C-3 | Hộp yêu cầu từ Kiot: cửa hàng, người, mặt hàng | open-ketoan | J02, J03, MH-02 |
| KT-MOI-C-4 | Trung tâm kết nối, đường mở đúng chỗ | open-ketoan | J04 |
| KT-MOI-C-5 | Chính sách: chứng từ có được tạo hoặc ghi đè đối tác không, theo chủ trục | open-ketoan | KH-04 |
| P9-C-01 | Cố định mã bản cài; chưa đặt thì bản thật không khởi động | Kiot, không chờ | mọi nối |
| P9-C-02 | `id` cố định cho khách; đổi số điện thoại không đổi mã | Kiot, không chờ | mục 9 |
| P9-C-03 | Ghi `entity_links` cho chi nhánh, kho, mặt hàng; màn "Cần ghép"; gửi `itemId` | Kiot, không chờ phần khớp; gửi cần Kế toán thật để thử | mục 8 |
| P9-C-04 | Gắn nhận, gửi giữa hai bản cài của lõi; ca TC-01…TC-07, TC-22 | Kiot, lõi v0.9.18 đã có | J01–J04 |
| P9-C-05 | Chuyển hai cài đặt chủ quyền sang `data_authority`, bỏ bản riêng | Kiot, chờ LOI-MOI-C-2 | mục 4.3 |

**Cổng:** chưa đạt TC-08…TC-18 thì không giao trục tài khoản và vai cho Kế toán ở cửa hàng thật.

## 11. Câu hỏi cho chủ dự án

| Mã | Câu hỏi | Repo đã có gì | Đề xuất | Nếu chọn khác | Chặn |
|---|---|---|---|---|---|
| V2-C-1 | Chuỗi đã nối: **từ lúc nào** Kế toán giữ danh sách cửa hàng? | ADR-0009 đã chọn Kế toán giữ khi nối. Trang 20 từng ghi giai đoạn đầu Kiot giữ. Kế toán chưa tạo được đơn vị khi đang chạy | Kiot giữ tới khi KT-MOI-C-1 chạy thật, rồi chuyển chủ một lần theo mục 5 | Giao ngay: chuỗi không mở được cửa hàng mới cho tới khi Kế toán làm xong | J01, J02 chiều Kế toán |
| V2-C-2 | Đã nối nhưng không có Open Cake: ai giữ hồ sơ khách? | Spine: Kế toán giữ đối tác công nợ, Cake giữ hồ sơ tiếp xúc (PF:`docs/standard/BIZCITY-SPINE-v1.md:36`, `:37`). Không có Cake thì chưa ai được giao | Kiot giữ hồ sơ; Kế toán chỉ giữ đối tác phục vụ sổ, không ghi ngược | Kế toán giữ: thêm khách ở quầy phải chờ Kế toán, mất mạng thì kẹt | P9-C-02, KT-MOI-C-5 |
| V2-C-3 | Cửa hàng không dùng WordPress thì ai cấp danh tính khi nối? | ADR-0009 giả định WordPress, có chừa chỗ cho nhà cấp khác. Spine có khuôn `biz:` nhưng mới duyệt cho tài khoản máy (PF:`docs/standard/BIZCITY-SPINE-v1.md:189`) | Kế toán làm nơi phát cho những nơi này, cùng khuôn vé | Bắt buộc có WordPress: cửa hàng nhỏ phải cài thêm một hệ | J03 ngoài WordPress |
| V2-C-4 | Quầy mất mạng được bán tiếp bao lâu với người có thể đã bị thu hồi? | Chưa có số | 12 giờ kể từ lần kiểm quyền gần nhất, chỉ bán và thu tiền, không trả hàng, không sửa giá | Dài hơn: rủi ro hơn. Ngắn hơn: mất mạng qua ngày thì quầy đóng | Ca mất mạng của J03 |
| V2-C-5 | Gỡ nối hẳn thì Kiot có được giữ lại danh mục và quyền để tự quản không? | Lõi không có đường về | Có, bằng một lần chuyển chủ về, cả hai bên duyệt, giữ dòng nối cũ | Không: gỡ nối xong Kiot không sửa được hàng | LOI-MOI-C-5 |

## 12. Chưa biết

- Cửa hàng là một tenant ở Kế toán; tenant chưa có `uid` như chi nhánh. Lấy `uid` nào đại diện cửa hàng: `TBD—SOURCE`, chốt ở LOI-MOI-C-4. Đồng bộ chi nhánh hiện dùng số `id` làm khoá dòng, `uid` nằm trong dữ liệu (KT:`docs/contracts/BIZCITY-MASTER-DATA-v1.md:55`).
- Số khách đang dùng chung số điện thoại và số mặt hàng trùng mã vạch ở dữ liệu thật: `UNKNOWN`, đếm trước P9-C-02 và P9-C-03.
- Thời gian thu hồi thật: chưa đo.
