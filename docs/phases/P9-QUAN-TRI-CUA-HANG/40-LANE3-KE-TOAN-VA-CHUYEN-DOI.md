# 40 · Lane 3: nối Kế toán theo cửa hàng, đối soát, chuyển đổi từ hệ cũ
<!-- [2027-01-01 11:11 AM Johnny Chu - Chu Hoàng Anh] P9-0 — hiện trạng nối Kế toán, thiết kế cho 10.000 cửa hàng, chuyển đổi từ hệ cũ; chờ duyệt, chưa viết mã -->
<!-- [2027-01-01 12:35 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — đổi mốc nguồn sang commit mới, nói rõ cổng ngày đang cho qua, trỏ sang trang 41 -->

> **Trạng thái:** quyết định nền (nhóm B) đã duyệt 01/01/2027. P9 chưa có gì chạy. "Có mã" không có nghĩa là đã chạy hay đã nghiệm thu.
> **Kiểm kê:** [nang-luc-L3.jsonl](kiem-ke/nang-luc-L3.jsonl) (40 năng lực).

## 1. Tóm tắt

1. **Gửi chứng từ sang Kế toán đã có mã và chắc ở mức một cửa hàng.** Có hàng đợi, khoá, ngắt mạch, thử lại, tự kiểm, đối soát một ngày. Kế toán tắt thì quầy vẫn bán.
2. **Đã thử với Kế toán thật, nhưng ít.** Kho mã có bộ 10 ca chạy với Kế toán thật, một cửa hàng. Sổ việc ghi đã chạy tay 7/7 rồi 8/8 ca trên máy phát triển, không có mã lượt chạy. Chưa thử hai cửa hàng, chưa thử trên máy chủ.
3. **Vòng gửi hiện không chịu nổi 10.000 cửa hàng.** Mỗi 3 giây chỉ phục vụ tối đa 5 cửa hàng. Nếu tất cả cùng có việc, một vòng mất khoảng 100 phút.
4. **Hỏi trạng thái còn nặng hơn gửi.** Chứng từ chờ duyệt bị hỏi lại từng cái một. Kế toán cần một đường hỏi theo lô.
5. **Nối 10.000 cửa hàng:** đề xuất một khoá cho mỗi chuỗi, mỗi cửa hàng nối riêng vào một sổ đã được xác nhận. Cửa hàng lẻ và đợt thử đầu vẫn dùng khoá riêng như hiện nay. Việc này cần sửa ở Kế toán và sửa ADR-0008.
6. **Kế toán chưa có API tạo đơn vị.** Chưa có nó thì không mở được hàng nghìn sổ một cách tự động.
7. **Store Day và `bizcity_retail_source@1` chưa dùng được cho Kiot.** Cổng Store Day có mã nhưng chưa bật; chưa bật nghĩa là **cho qua**. Chứng từ của Kiot đang chờ là nhờ chế độ duyệt. Phần nhận ca, quầy, ngày mới là bản nháp. Chi tiết: [trang 41](41-CHUNG-TU-VA-NGAY-CUA-HANG.md).
8. **Chuyển từ hệ cũ:** Kiot đã có máy trạng thái cắt chuyển. Còn thiếu bộ nhập, báo cáo chạy bóng, và chốt "một người ghi" ở phía Kế toán.

Ký hiệu nguồn, dùng thay phần `repo@commit8:` ở đầu đường dẫn:

| Ký hiệu | Nguồn |
|---|---|
| `KI:` | open-kiot@9710d21c. Mã ứng dụng không đổi so với `ee2f480e` của bản trước |
| `KT:` | open-ketoan@b5884113. Các tệp dẫn ở trang này không đổi so với `ba72e998` của bản trước |
| `OB:` | open-backend@61c9c79c (v0.9.18), bản Kiot đang ghim |
| `TSM:` | open-pos-backend@1a5050ff |
| `BR:` | open-ketoan-bridge@0e2badb0 |

## 2. Hiện trạng ở Kiot

### 2.1 Một đơn đi thế nào

| Bước | Cách làm hiện nay | Nguồn |
|---|---|---|
| Bán xong | Đơn và sự kiện `kiot.sale.confirmed` ghi cùng một giao dịch | `KI:apps/api/src/ban-hang/ghi-don.ts:74` |
| Xếp hàng | Bộ nghe `kiot.accounting-queue` thêm một dòng. Cùng mã, cùng phiên bản chỉ có một dòng | `KI:apps/api/src/ke-toan/su-kien.ts:116` · `KI:db/migrations/0230_kiot_gui_ke_toan.sql:54` |
| Nhận việc | Nhiều tiến trình không lấy trùng dòng. Mỗi dòng có thẻ giữ việc 330 giây | `KI:apps/api/src/ke-toan/hang-doi.ts:12`, `:54`, `:62` |
| Gửi | Lô tối đa 100 chứng từ. Nội dung bị khoá trước khi ra mạng nên gửi lại luôn là đúng bản đó | `KI:apps/api/src/ke-toan/gui.ts:22` · `KI:db/migrations/0230_kiot_gui_ke_toan.sql:60` |
| Mất trả lời | Ghi `unknown_timeout`, gửi lại cùng mã và phiên bản | `KI:apps/api/src/ke-toan/hang-doi.ts:97` |
| Chờ duyệt | `pending` thì hỏi lại sau 5 phút | `KI:apps/api/src/ke-toan/hang-doi.ts:13` |
| Chép trạng thái | Đưa về cột `accounting_status` của đơn; `sale_status` không đổi | `KI:apps/api/src/ke-toan/hang-doi.ts:36` · `KI:db/migrations/0202_kiot_ban_hang.sql:22` |

### 2.2 Khi có lỗi

| Việc | Cách làm | Nguồn |
|---|---|---|
| Lỗi mạng, 5xx, 408, 425, 429 | Thử lại sau 2, 4, 8, 15 phút, rải ngẫu nhiên | `KI:apps/api/src/ke-toan/trang-thai.ts:41`, `:93` |
| 401, 403, 404, 405, 3xx khi gửi | Tạm dừng cả cửa hàng, giữ hàng đợi | `KI:apps/api/src/ke-toan/trang-thai.ts:40`, `:61` |
| Một chứng từ bị từ chối | Tách lô, chỉ chứng từ đó dừng chờ người | `KI:apps/api/src/ke-toan/trang-thai.ts:90`, `:102` |
| Ngắt mạch | 3 lỗi liên tiếp thì cửa hàng đó nghỉ; cửa hàng khác vẫn gửi | `KI:apps/api/src/ke-toan/ket-noi.ts:16`, `:65` |
| Kế toán báo "chờ lâu hơn" (`Retry-After`) | **Chưa đọc** | `KI:apps/api/src/ke-toan/http.ts:125-145` |
| Tự kiểm | Khoá, đúng đơn vị, chi nhánh, 5 đơn mẫu, tuổi hàng đợi. Chạy khi người bấm hoặc bằng lệnh | `KI:apps/api/src/ke-toan/tu-kiem.ts:28-71` · `KI:apps/api/src/ke-toan/lenh-tu-kiem.ts` |
| Đối soát | Một ngày, một cửa hàng, 12 loại kết quả, chạy khi người bấm | `KI:apps/api/src/ke-toan/doi-soat.ts:14`, `:83` |

### 2.3 Một vòng nền phục vụ mọi cửa hàng

| Câu hỏi | Trả lời | Nguồn |
|---|---|---|
| Mỗi lượt được bao nhiêu? | Tìm tối đa 50 cửa hàng có việc, **chỉ chạy 5**, mỗi 3 giây | `KI:apps/api/src/ke-toan/gui.ts:125-132` · `KI:apps/api/src/ke-toan/hang-doi.ts:44` |
| Có công bằng không? | Gần công bằng: cửa hàng lâu chưa gửi được thì đứng trước. Cửa hàng chưa từng gửi được luôn đứng đầu tới khi bị ngắt mạch | `KI:apps/api/src/ke-toan/hang-doi.ts:49` |
| Một cửa hàng hỏng có chặn cửa hàng khác? | Lỗi không lan. **Nhưng cửa hàng chậm vẫn giữ cả lượt**: lượt sau chỉ chạy khi cả 5 xong | `KI:apps/api/src/ke-toan/gui.ts:132` · `OB:packages/platform/src/core/events.ts:640-648` |
| Mỗi cửa hàng bao nhiêu câu? | Gửi: 1 câu cho tối đa 100 chứng từ. Huỷ: tối đa 20 câu. Hỏi trạng thái: tối đa **50 câu, lần lượt từng câu** | `KI:apps/api/src/ke-toan/gui.ts:22-24` · `KI:apps/api/src/ke-toan/http.ts:68` |
| Vòng kéo danh mục, kéo đơn | Mỗi phút duyệt **tất cả** cửa hàng đã nối, từng nhóm 5 | `KI:apps/api/src/ke-toan/keo-ve.ts:102-108` · `KI:apps/api/src/don-ke-toan/keo.ts:103-109` |
| Thêm tiến trình có nhanh hơn? | Có, nhưng không tăng đều vì mọi tiến trình cùng nhắm vào các cửa hàng đầu danh sách. Chưa đo | `KI:apps/api/src/ke-toan/hang-doi.ts:44-49` |

### 2.4 Bốn chỗ hở cần biết trước khi mở rộng

| Chỗ hở | Hậu quả | Nguồn |
|---|---|---|
| Đơn bán **trước khi nối** không vào hàng đợi và không được gửi bù | Nối xong thiếu doanh thu những ngày trước. Khác với luồng brief mong muốn | `KI:apps/api/src/ke-toan/su-kien.ts:82` · `KI:apps/api/test/ke-toan-giao.test.ts:34` |
| Chưa chặn hai cửa hàng nối vào cùng một sổ | Trộn sổ. ADR-0004 đòi trùng hoặc sai thì dừng gửi | `KI:db/migrations/0230_kiot_gui_ke_toan.sql:5-18` · `KI:docs/adr/ADR-0004-mo-hinh-trien-khai.md:21` |
| Điều kiện cắt chuyển do người khai, máy chưa kiểm | Có thể chuyển khi hệ cũ còn đơn chờ | `KI:packages/retail-kernel/src/cutover.ts:36` · `KI:apps/api/src/actions/cat-chuyen.ts:65-81` |
| Chưa thấy lịch dọn bảng hàng đợi | Bảng phình theo số đơn (§6.1) | `KI:db/migrations/0230_kiot_gui_ke_toan.sql` |

### 2.5 Đã thử đến đâu

| Bằng chứng | Nội dung |
|---|---|
| Bộ thử thường | Dùng Kế toán giả lập: `KI:apps/api/test/ke-toan-*.test.ts` |
| Bộ thử với Kế toán thật | 10 ca, một cửa hàng, có ca cắt trả lời giữa chừng: `KI:apps/api/tich-hop/ke-toan-that.it.ts:28-166` |
| Lần chạy có ghi | 7/7 và 8/8, chạy tay ở máy phát triển, không có mã lượt chạy: `KI:docs/phases/BACKLOG.md:85`, `:87` |
| Tài liệu nói khác nhau | Lộ trình và TD-7 ghi "chưa thử với Kế toán thật": `KI:docs/phases/ROADMAP.md:17`, `KI:docs/phases/BACKLOG.md:169`. Nên sửa thành "đã thử một phần ở máy phát triển" |

Lượt viết tài liệu này **không chạy lại** bộ nào.

## 3. Hiện trạng ở Kế toán

### 3.1 Đường gọi thật

| Việc | Đường gọi | Nguồn |
|---|---|---|
| Nạp một / nhiều chứng từ | `POST /api/v1/documents` · `POST /api/v1/documents/batch` | `KT:packages/kernel/src/modules/documents/document.routes.ts:83`, `:102` |
| Xem, tìm chứng từ | `GET /api/v1/documents`; **không** lọc theo nhiều mã một lần | `KT:packages/kernel/src/modules/documents/document.routes.ts:113` |
| Xác nhận nhận tiền theo nhiều mã | `GET /api/v1/documents/receipt-confirmations`, tối đa 500 mã | `KT:packages/kernel/src/modules/documents/document.routes.ts:198` |
| Xin huỷ | `POST /api/v1/documents/cancel`; gọi bằng khoá API thì thành đề nghị huỷ | `KT:packages/kernel/src/modules/documents/document.routes.ts:245` |
| Kiểm thử trước khi gửi | `POST /api/v1/intake/preflight` | `KT:packages/kernel/src/modules/intake/intake.routes.ts:115` |
| Hỏi khoá thuộc đơn vị nào | `GET /api/v1/tenant` | `KT:apps/api/src/modules/system/system.routes.ts:117` |
| Chi nhánh · kho | `GET /api/v1/branches` · `GET /api/v1/warehouses` | `KT:apps/api/src/modules/branches/branch.routes.ts:25` · `KT:apps/api/src/modules/warehouses/warehouse.routes.ts:209` |
| Tài khoản thu · lý do | `GET /api/v1/bank-accounts` · `GET /api/v1/posting/reasons` | `KT:apps/api/src/modules/bank-accounts/bank-account.routes.ts:30` · `KT:packages/kernel/src/modules/posting-config/posting-config.routes.ts:48` |
| Thay đổi danh mục | `GET /api/v1/sync/:axis` và `/digest`, với hàng hoá, đối tác, chi nhánh | `KT:apps/api/src/modules/sync/sync.routes.ts:24`, `:36` |
| Thay đổi giá | `GET /api/v1/catalog/feed/meta`, `/products`, `/prices` | `KT:apps/api/src/modules/catalog/catalog.routes.ts:197`, `:203`, `:209` |
| Store Day | `GET /api/v1/ke-toan/store-day`; `POST …/close`, `/reopen`, `/transfer` | `KT:apps/api/src/phan-he/ke-toan/dong-ngay/routes.ts:151-178` |

### 3.2 Chống ghi trùng

| Gửi gì | Kế toán trả gì |
|---|---|
| Cùng mã, cùng phiên bản, cùng nội dung | `unchanged`, không thêm gì |
| Cùng mã, cùng phiên bản, **khác nội dung** | Từ chối, `IN-BIZ-005` |
| Phiên bản thấp hơn bản đã có | Từ chối |
| Một chứng từ trong lô lỗi | Chỉ chứng từ đó lỗi, mỗi chứng từ một giao dịch |

Nguồn: `KT:packages/kernel/src/modules/documents/document.service.ts:502-521`, `:755-769`.

### 3.3 Khoá và cách nối

| Loại khoá | Dùng cho | Hợp với Kiot? | Nguồn |
|---|---|---|---|
| Khoá của đơn vị `kt_` | Một khoá, một sổ | Có. Kiot đang dùng | `KI:docs/adr/ADR-0008-cong-ke-toan.md:17` |
| Khoá cài đặt `okti_` + `X-OKT-Blog` | Một khoá cho cả mạng WordPress. Mỗi blog nối một sổ bằng mã dùng một lần, 8 ký tự, hạn 24 giờ | Chưa. Mã cửa hàng phải là **số** blog | `KT:db/migrations/0180_khoa_cai_dat_open_pos.sql:35-57` · `KT:packages/ketoan-legacy/src/pos-installation-auth.ts:17`, `:35` |
| Khoá ứng dụng | Một khoá cho mỗi ứng dụng, mỗi đơn vị; có nhận sự kiện về | Chưa. Mã chứng từ phải bắt đầu `kiot:`, còn Kiot dùng `kiot.sale:`. Lõi đã nhận `<app>.<loại>:` ở bản thử 0.9.19 (`open-backend@cae38095:CHANGELOG.md:50-59`); cả hai app còn ghim 0.9.18 nên chưa dùng được | `KT:docs/api/ung-dung.md:59` · `KT:docs/framework/06-NGUON-BAN-HANG.md:3`, `:52` |

Mẫu khoá cài đặt đáng dùng lại vì người của sổ đích phải tự nhận cửa hàng, và một sổ chỉ nhận một cửa hàng (`KT:db/migrations/0180_khoa_cai_dat_open_pos.sql:56`). Các phần chưa có mã: gỡ một cửa hàng, nối lại, xoay khoá có thời gian gối, nối theo lô. Đường hiện có chỉ là tạo, thu hồi cả khoá, nhận từng mã (`KT:apps/api/src/modules/connections/pos-installation.routes.ts:88-104`). Tìm chữ `pos-installations` trong `apps`, `modules`, `packages` chỉ ra tệp đường gọi và tệp thử, nên **chưa thấy màn "Nhận cửa hàng"** mà ADR-0037 mô tả.

### 3.4 Tạo sổ cho cửa hàng mới

- `BIZCITY-SITE-PROVISIONING` có mã, nhưng tạo **một site có CSDL riêng**, không phải một đơn vị (`KT:apps/api/src/modules/sites/provisioning.routes.ts:7`).
- **Chưa có API tạo đơn vị.** Đơn vị chỉ sinh ra từ lệnh cài đặt (`KT:packages/kernel/src/db/seed.ts:251`, `KT:apps/api/src/db/setup.ts:145`).
- Không dùng việc tạo site để tạo mỗi cửa hàng một CSDL.

### 3.5 Store Day và nguồn bán lẻ

<!-- [2027-01-01 12:35 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — cổng chưa đăng ký thì cho qua -->

| Phần | Trạng thái | Nguồn |
|---|---|---|
| Hàng chờ duyệt ACC14 | **Có mã.** Chế độ duyệt thì chứng từ về `pending` | `KT:packages/kernel/src/modules/documents/document.service.ts:572-575` |
| Cổng Store Day | **Có mã, chưa bật, đang cho qua.** Chỗ đăng ký phạm vi chưa được gọi ngoài bộ thử; bản khai có sẵn chỉ nhận mã `pos:` | `KT:apps/api/src/phan-he/ke-toan/dong-ngay/pham-vi.ts:8`, `:22` · `KT:packages/kernel/src/modules/store-day/gate.ts:29`, `:66` |
| Nguồn số liệu để đóng ngày | **Chưa ai đăng ký** nên chưa đóng được ngày theo đường mới | `KT:apps/api/src/phan-he/ke-toan/dong-ngay/nguon.ts:5-8` |
| `bizcity_retail_source@1` | **Bản nháp.** Tìm `retail/facts`, `retail/sources`, `retail/days` trong mã: 0 kết quả | `KT:docs/contracts/BIZCITY-RETAIL-SOURCE-v1.md:4`, `:64`, `:149-151` |
| Quầy, ca, kênh kèm chứng từ | Kiot **đã gửi** ở `extra.retail` cho đơn bán và phiếu trả, còn thiếu dấu `offline`; Kế toán chưa đọc | `KI:apps/api/src/ke-toan/ngu-canh.ts:3`, `:21` |

**Một điểm phải xử lý khi bật Store Day cho Kiot.** Cổng coi đơn có tiền thu nhỏ hơn tổng là bán nợ và cho ghi sổ ngay (`KT:packages/kernel/src/modules/store-day/gate.ts:54-59`). Đơn chờ tiền QR và đơn đổi hàng của Kiot cũng có dạng đó, nên sẽ lọt qua cổng. Còn bốn việc khác phải làm cùng lúc: [trang 41, mục 3.4](41-CHUNG-TU-VA-NGAY-CUA-HANG.md#34-năm-việc-phải-đi-cùng-nhau-khi-bật-cho-kiot).

## 4. Thiết kế nối 10.000 cửa hàng

### 4.1 So hai cách

| | (a) Mỗi cửa hàng một khoá | (b) Một khoá cho mỗi chuỗi, mỗi cửa hàng nối riêng |
|---|---|---|
| Làm được ngay | Có | Không, cần sửa Kế toán |
| Số khoá phải giữ | 10.000 | Vài chục, theo số chuỗi |
| Xoay khoá | 10.000 lần | Một lần mỗi chuỗi |
| Lộ một khoá | Ảnh hưởng một cửa hàng | Ảnh hưởng cả chuỗi; giảm bằng giới hạn loại việc, chỉ mã `kiot.`, tách khoá theo chuỗi |
| Chống nối nhầm | Gõ mã đơn vị rồi so với `GET /tenant` | Người của sổ đích tự nhận; một sổ chỉ nhận một cửa hàng |
| Ngừng một cửa hàng | Thu hồi khoá của nó | Gỡ một dòng nối |

**Đề xuất: (b) cho chuỗi, giữ (a) cho cửa hàng lẻ và đợt thử đầu.** Cả hai đi qua cùng một máy trạng thái ở Kiot. (b) cần sửa câu "không dùng `okti_`" ở ADR-0008 và mở ngoại lệ khoá nhiều đơn vị ở Kế toán (`KT:docs/rules/RULE-TENANT-SECURITY.md`, R-TEN-4).

Nguyên tắc giữ nguyên: Kiot gửi **mã cửa hàng**, không gửi mã đơn vị để tự chọn sổ. Kế toán tra dòng nối đã được xác nhận rồi mới biết sổ nào.

### 4.2 Các bước nối

```mermaid
sequenceDiagram
  participant Q as Quản trị chuỗi (Kiot)
  participant K as Kiot
  participant T as Kế toán
  participant N as Người của sổ đích
  Q->>K: Khai cửa hàng cần nối, sổ dự kiến
  K->>T: Đăng ký mã cửa hàng (khoá của chuỗi)
  T-->>K: Mã nối một lần, hoặc chờ duyệt lô
  N->>T: Nhận cửa hàng vào sổ của mình
  K->>T: GET /api/v1/tenant kèm mã cửa hàng
  T-->>K: Mã, tên đơn vị
  K->>K: So với sổ dự kiến, tự kiểm, ghi nhật ký
  Q->>K: Chọn ngày bắt đầu gửi
  K->>T: Gửi chứng từ từ ngày đó
```

### 4.3 Máy trạng thái liên kết

```mermaid
stateDiagram-v2
  [*] --> NOT_LINKED
  NOT_LINKED --> PENDING_CONFIRM: gửi đề nghị nối
  PENDING_CONFIRM --> NOT_LINKED: hết hạn hoặc huỷ
  PENDING_CONFIRM --> VERIFYING: sổ đích đã nhận
  NOT_LINKED --> VERIFYING: nhập khoá riêng (cách a)
  VERIFYING --> LINKED: đúng đơn vị, tự kiểm đạt
  VERIFYING --> MISMATCH: sai hoặc trùng đơn vị
  MISMATCH --> NOT_LINKED: người sửa
  LINKED --> PAUSED: người dừng, hoặc khoá bị từ chối
  PAUSED --> VERIFYING: tiếp tục
  LINKED --> MISMATCH: tự kiểm thấy đổi đơn vị
  LINKED --> REVOKED: gỡ nối
  PAUSED --> REVOKED: gỡ nối
  REVOKED --> VERIFYING: nối lại đúng sổ cũ
```

"Kế toán tạm thời không trả lời" **không** phải một trạng thái liên kết. Đó là ngắt mạch, tự hết.

| Trạng thái | Quầy | Đơn mới | Hàng đợi | Người làm gì |
|---|---|---|---|---|
| `NOT_LINKED` | Bán | Lưu đủ ở Kiot, đánh dấu chưa nối | Chưa có dòng gửi | Nối khi cần |
| `PENDING_CONFIRM`, `VERIFYING` | Bán | Như trên | Chưa gửi | Chờ sổ đích nhận |
| `LINKED` | Bán | Xếp hàng | Gửi | Xem cảnh báo |
| `LINKED`, đang ngắt mạch | Bán | Xếp hàng | Giữ, tự thử lại | Không cần |
| `PAUSED` | Bán | Xếp hàng | Giữ nguyên, không gửi | Sửa khoá rồi tiếp tục |
| `MISMATCH` | Bán | Xếp hàng | **Khoá gửi**, không tự mở | Kiểm sổ đích, có ghi lý do |
| `REVOKED` | Bán | Lưu đủ ở Kiot, đánh dấu chưa nối | Dòng chưa gửi giữ lại; dòng đã gửi chưa rõ kết quả phải hỏi cho rõ trước khi gỡ | Nối lại, hoặc chốt danh sách chưa gửi |

### 4.4 Đơn bán trước khi nối

Kiot lưu đủ đơn nên không mất gì. Vấn đề là gửi bù thế nào.

- Lúc nối, người có quyền chọn **ngày bắt đầu gửi**. Mặc định là lúc nối.
- Chọn ngày lùi lại thì Kiot hiện số đơn, tổng tiền, rồi mới xếp hàng từ **bảng đơn**. Không dựng lại từ sự kiện vì lõi chỉ giữ sự kiện 90 ngày (`OB:packages/platform/src/core/events.ts:165`).
- Cửa hàng từng chạy hệ cũ: không lùi quá lúc cắt chuyển.
- Kỳ Kế toán đã khoá thì dừng ở ngày đầu kỳ còn mở.

### 4.5 Chống nhầm, trùng, xoay và thu hồi

| Tình huống | Cách chặn |
|---|---|
| Hai cửa hàng vào một sổ | Ràng buộc duy nhất ở CSDL Kiot **và** ở Kế toán |
| Sổ đúng mã nhưng khác máy chủ | So cả địa chỉ máy chủ và mã bản cài, không chỉ mã đơn vị |
| Đổi sang sổ khác sau khi đã gửi | Từ chối. Kiot đã làm: `KI:apps/api/src/actions/ke-toan.ts:61-64` |
| Khoá bị cấp lại cho đơn vị khác | Tự kiểm hằng đêm; lệch thì sang `MISMATCH` |
| Xoay khoá | Khoá mới và cũ cùng dùng được trong thời gian gối, rồi khoá cũ hết hiệu lực. Hàng đợi không đổi |
| Nối lại | Tăng **số lần nối**. Yêu cầu mang số cũ bị từ chối |
| Khôi phục CSDL Kiot từ bản sao | Bản khôi phục mở ra ở trạng thái dừng gửi cho tới khi người xác nhận đây là bản đang dùng. Tránh hai bản cùng gửi |

### 4.6 Nối hàng loạt

Nhập tay 10.000 mã **không khả thi**. Nếu mỗi mã mất 1 phút (giả định) thì cần khoảng 167 giờ, trong khi mã chỉ sống 24 giờ. Ngoài ra chưa chắc một người đã có quyền ở 10.000 sổ.

Đề xuất nối theo danh sách có duyệt:

1. Xuất danh sách: mã cửa hàng, tên, mã số thuế, sổ dự kiến.
2. **Chạy thử ở cả hai bên**, không đổi gì. Báo từng dòng: thiếu sổ, sổ đã có cửa hàng khác, tên hoặc mã số thuế lệch.
3. Người có quyền trên các sổ đích duyệt lô. Lô được khoá nội dung; sửa một dòng là lô mới.
4. Chạy từng phần, mỗi dòng một biên nhận. Ngắt giữa chừng thì chạy tiếp. Gửi lại không nối thêm.
5. Mỗi cửa hàng vẫn phải qua bước hỏi lại `GET /tenant` rồi mới `LINKED`.
6. Mở theo nấc: 2 → 20 → 200 → 2.000 → hết. Nấc sau chỉ mở khi đối soát nấc trước sạch.

Ai được duyệt nối thay cho nhiều sổ là câu **Q-L3-2**.

## 5. Từ đơn bán tới sổ cái

```mermaid
flowchart LR
  B[Bán ở quầy] --> S[(Đơn + sự kiện Kiot)]
  S --> Q[Hàng đợi của cửa hàng]
  Q --> N[Cửa nạp Kế toán]
  N --> A[ACC14 chờ duyệt]
  N -. chưa bật cho Kiot .-> D[Chờ đóng ngày]
  A --> L[Ghi sổ cái]
  D -. chưa bật .-> L
  L --> R[Trạng thái về Kiot]
```

| Chặng | Kiot thấy | Có mã? |
|---|---|---|
| Đơn đã bán | `sale_status` = `confirmed` | Có |
| Chờ gửi, đang gửi, chưa rõ | `queued`, `sending`, `unknown_timeout` | Có |
| Kế toán đã nhận, chờ duyệt | `pending` | Có |
| Chờ đóng ngày | `pending` kèm mã `SD-HOLD` | Kiot nhận ra (`KI:apps/api/src/ke-toan/trang-thai.ts:38`); Kế toán chưa bật |
| Đã ghi sổ | `posted` | Có |
| Nhận nhưng lỗi định khoản | `accepted_error`, người ở Kế toán sửa | Có |
| Bị từ chối | `rejected_blocked`, người ở Kiot sửa | Có |
| Ngày của cửa hàng đã đóng, mở lại | — | **Chưa.** Cần sự kiện ngày trong hợp đồng nháp |

**Hai trạng thái luôn tách nhau.** `sale_status` nói việc bán: đã bán, đã huỷ, đã trả. `accounting_status` nói việc sổ. Sổ lỗi không làm đơn thành chưa bán. Màn hình không được viết "chưa thanh toán" khi chỉ là chưa ghi sổ.

Chỉ Kế toán ghi sổ và đóng ngày. Kiot không gọi lệnh ghi sổ, không có nút đóng ngày kế toán. "Khoá sổ" ở Kiot chỉ chặn sửa phiếu cũ tại cửa hàng. Đóng ca khác chốt ngày: [trang 41, mục 5](41-CHUNG-TU-VA-NGAY-CUA-HANG.md#5-đóng-ca-khác-chốt-ngày).

### Đối soát theo cửa hàng

| Lớp | So gì | Khi nào | Trạng thái |
|---|---|---|---|
| 1. Trong Kiot | Đơn có mà hàng đợi không có | Mỗi giờ | Cần thêm |
| 2. Theo ngày | Số chứng từ, tổng bán, tổng trả, từng mã | Mỗi đêm cho hôm qua, rà lại 7 ngày | Phép so đã có, thiếu lịch chạy |
| 3. Theo tiền | Thuế, từng hình thức trả, tiền QR về sau | Như trên | Cần thêm |
| 4. Theo chuỗi | Cửa hàng nào lệch, lệch bao nhiêu, bao lâu | Đọc kết quả đã lưu | Cần thêm, cùng L1 |

Mỗi khoản tiền chỉ đi một đường: nằm trong đơn bán, hoặc là phiếu thu riêng. Lớp 3 bắt trường hợp đi hai đường.

## 6. Vòng gửi cho 10.000 cửa hàng

### 6.1 Ước lượng

Các số ở cột "Giả định" **chưa đo**. Công thức giữ nguyên khi thay số.

| Ký hiệu | Nghĩa | Giả định |
|---|---|---|
| N | Số cửa hàng | 10.000 |
| D | Đơn mỗi ngày mỗi cửa hàng | 200 |
| k | Chứng từ trên mỗi đơn (trả, thu sau) | 1,1 |
| H | Giờ bán mỗi ngày | 10 |
| f | Giờ cao điểm gấp trung bình | 3 |
| b | Dung lượng một dòng hàng đợi | 3 KB |
| w | Ngày chờ duyệt ở Kế toán | 1 |

| Cần tính | Công thức | Kết quả | So với hiện nay |
|---|---|---|---|
| Chứng từ cao điểm | N·D·k·f ÷ (H·3600) | ≈ 183 mỗi giây | |
| Sự kiện bán cao điểm | N·D·f ÷ (H·3600) | ≈ 167 mỗi giây | Bộ giao của lõi lấy tối đa 100 việc mỗi giây, làm lần lượt, cho **mọi** bộ nghe cộng lại (`OB:packages/platform/src/core/events.ts:293-320`, `:631`) |
| Đi hết một vòng cửa hàng | N ÷ (5 ÷ 3 giây) | 6.000 giây ≈ 100 phút | Một tiến trình |
| Chứng từ đang chờ duyệt | N·D·k·w | 2,2 triệu | |
| Câu hỏi trạng thái, đúng nhịp 5 phút | chờ ÷ 300 | ≈ 7.300 câu mỗi giây | Không chạy được. Với giới hạn 50 câu mỗi lượt, hỏi hết một vòng mất khoảng 7 giờ |
| Cũng việc đó, hỏi lô 200 mã | chờ ÷ 300 ÷ 200 | ≈ 37 câu mỗi giây | Cần đường mới ở Kế toán |
| Hàng đợi tăng | N·D·k·b | ≈ 6,6 GB mỗi ngày | Cần lịch dọn |

### 6.2 Thiết kế

Giữ hàng đợi hiện có của Kiot. Kênh giao của lõi 0.9.18 chưa gửi theo lô và ngắt mạch theo kênh, không theo cửa hàng (`OB:packages/platform/src/core/peer-delivery.ts:40-41`, `:511`). ADR-0008 cũng đã chốt: lõi đủ thì đổi phần vận chuyển, không đổi nghiệp vụ.

| Phần | Thiết kế | Dùng gì của lõi |
|---|---|---|
| Tìm việc | Mỗi cửa hàng một dòng "đến hạn lúc nào", cập nhật cùng giao dịch với hàng đợi. Không quét mọi cửa hàng | Giao dịch, RLS |
| Chia phần | Băm cửa hàng vào 64 phần. Mỗi phần một tiến trình giữ tại một lúc | `leased` / `withLease` (`OB:packages/server/src/lease.ts:34`, `:68`) |
| Lưu ý khi chia phần | Mỗi khoá giữ một kết nối CSDL, mà lõi chỉ mở 10 kết nối (`OB:packages/platform/src/db/client.ts:40`). Mỗi tiến trình giữ tối đa 2–4 phần, hoặc xin lõi kiểu giữ phần bằng dòng | Việc C03 |
| Công bằng | Xếp theo giờ đến hạn. Mỗi lượt một cửa hàng tối đa 100 chứng từ hoặc 20 giây rồi về cuối hàng | |
| Không giữ chỗ nhau | Xong cửa hàng nào lấy cửa hàng khác, không đợi cả nhóm 5 | |
| Cửa hàng vừa phục hồi | Đi làn riêng, số suất giới hạn, để không lấn cửa hàng đang chạy tốt | |
| Chờ thử lại | Giữ 2, 4, 8, 15 phút có rải ngẫu nhiên. Thêm: nghe `Retry-After`; 401 và 403 thì dừng, không thử mãi | |
| Cách ly | Chứng từ bị chặn đứng riêng, có mã lỗi và người xử lý. Chứng từ phụ thuộc nó chờ theo; chứng từ khác đi tiếp | Cơ chế đang có |
| Hỏi trạng thái | Theo lô, hoặc nhận sự kiện rồi chỉ rà lại mỗi ngày | Hộp nhận của lõi (`OB:packages/platform/src/core/sync-inbox.ts:88`) |
| Kéo danh mục | Theo giờ đến hạn, lệch nhau ngẫu nhiên, chỉ kéo phần thay đổi | `syncReceiver`, `reconcileAxis` |
| Dọn | Dòng đã ghi sổ quá hạn thì bỏ nội dung, giữ mã, phiên bản, băm | |

### 6.3 Cảnh báo và số đo cần chốt

| Số đo | Đề xuất | Hiện có |
|---|---|---|
| Từ lúc bán tới lúc Kế toán nhận, lúc bình thường | 95% cửa hàng dưới 5 phút (chung với 60, mục 3.3) | Chưa đo |
| Cửa hàng chờ lâu nhất khi mọi thứ bình thường | Dưới 5 phút | Chưa đo |
| Báo cửa hàng chậm | Chứng từ chờ quá 15 phút | Tự kiểm có ngưỡng này, chỉ khi bấm |
| Báo dồn việc | Hàng đợi chung tăng liên tục 10 phút | Chưa |
| Hết dồn sau khi Kế toán tắt 1 giờ | Trong 1 giờ | Chưa đo |
| Báo chờ duyệt | Quá 24 giờ | Có trong tự kiểm |

Phải đo thật trước khi chốt: D và giờ cao điểm của chuỗi thật, thời gian một lô 100 chứng từ, số câu mỗi giây một máy Kế toán chịu được, số kết nối CSDL.

## 7. Hợp đồng hai bên

| Hợp đồng | Trạng thái | Kiot cần |
|---|---|---|
| Cửa nạp sổ `bizcity_ledger_intake@1` | **Có mã** | Dùng như hiện nay |
| Khoá `kt_` của đơn vị | **Có mã** | Dùng cho cửa hàng lẻ, đợt thử |
| `GET /api/v1/tenant` | **Có mã** | Xác minh sổ |
| Feed danh mục `bizcity_sync@1`, feed giá | **Có mã** ở Kế toán, Kiot chưa nhận | Chế độ lấy danh mục từ Kế toán |
| Khoá cài đặt (ADR-0037) | **Có mã**, chỉ WordPress | Mở cho mã cửa hàng dạng chữ |
| Khoá ứng dụng, nhận sự kiện | **Có mã**, chưa nhận `kiot.sale:` | Kế toán nâng lõi lên bản có `<app>.<loại>:` |
| Store Day | **Có mã, chưa bật, đang cho qua** | Phạm vi theo nguồn và loại chứng từ |
| `bizcity_retail_source@1` | **Nháp** | Ca, quầy, trạng thái ngày |
| Trạng thái theo lô | **Cần thêm** | Hỏi tối đa 200–500 mã một câu |
| Gỡ, nối lại, xoay khoá, nối theo lô | **Cần thêm** | §4 |
| Tạo đơn vị | **Cần thêm** | Quyền riêng, chạy lại không tạo trùng, chạy nền |
| Một người ghi cho mỗi chi nhánh | **Cần thêm** | §8 |
| Giới hạn tần suất, `Retry-After` | **Cần thêm**; chưa thấy giới hạn chung trong mã | Tự giảm tốc |

Phác phần nối cho nguồn không phải WordPress, tên tạm `bizcity_store_link@0-nhap`:

| Trường / đường | Nghĩa |
|---|---|
| `sourceKind` | `wordpress` hoặc `kiot` |
| `storeRef` | Mã cửa hàng cố định, dạng chữ. Không dùng mã người đặt vì có thể đổi |
| Header mã cửa hàng | Thay `X-OKT-Blog` với nguồn mới. Cầu nối WordPress cũ chạy như cũ |
| `linkGeneration` | Số lần nối, chặn yêu cầu của lần nối cũ |
| Đăng ký cửa hàng | Tối đa 500 mỗi câu, như đường blog hiện nay |
| Nhận, gỡ, nối lại | Người của sổ đích; có nhật ký hai phía |
| Xoay khoá | Khoá mới, hạn gối, khoá cũ tự hết |
| Lô nối | Chạy thử, duyệt, chạy, biên nhận từng dòng |
| Giới hạn | Chỉ ghi chứng từ mã `kiot.`; không đọc sổ của nguồn khác |

## 8. Chuyển đổi từ hệ cũ

### 8.1 Hệ cũ sang Kiot là gì

| Hệ cũ | Ý nghĩa | Ở Kiot |
|---|---|---|
| Số blog | Định danh cửa hàng | Một dòng `entity_links`, `peer_instance = wp:<bản cài>:blog:<số>`. Không dùng làm mã đơn vị |
| Id mặt hàng, khách, phiếu | Khoá cũ | `entity_links`, chỉ để tra cứu |
| `tgs_catalog_store` | Đọc bảng chung hay bảng riêng | Không mang sang. Cửa hàng luôn đọc dữ liệu của mình |
| `tgs_catalog_source` | Ai là gốc danh mục | `data_authority` từng trục, `local` hoặc `ketoan`. Giữ nguyên lựa chọn đang có |
| `tgs_data_mode` | Đọc api, local hay global | Không mang sang. Cả ba thành bản sao của cửa hàng |
| `tgs_okt_map` | Mã hình thức trả, lý do, thuế | `entity_links` theo sổ đích. Dòng người đã xác nhận giữ nguyên, dòng máy gợi ý tính lại |
| Mã phiếu kế thừa | Số chạy tiếp | `kiot.doc-code.set`, nạp số cuối đúng lúc cắt chuyển |
| Mốc khoá sổ | Đóng băng phiếu cũ | `kiot.book-close.set`. Chỉ có nghĩa với phiếu bán ở Kiot; phiếu hệ cũ chỉ đọc |
| Khoá chứng từ `btsoft:<blog>:…` | Chứng từ đã gửi | Không bao giờ gửi lại từ Kiot (`BR:includes/class-tgs-acc-mapper.php:221`) |
| Sổ Kế toán đang nối | Nơi chứa sổ | **Giữ nguyên.** Kiot nối vào đúng sổ đó |

`entity_links` của lõi chỉ thêm, không sửa, và chặn hai dòng mở trùng nhau (`OB:packages/platform/db/migrations/0007_platform_danh_muc_co_che.sql:12-33`). Kiot chưa có mã nào dùng bảng này.

### 8.2 Máy trạng thái đang có

`KI:packages/retail-kernel/src/cutover.ts:9-50`:

| Trạng thái | Kiot bán | Kiot gửi sổ | Ai là người ghi |
|---|---|---|---|
| `native` | Có | Có | Kiot, cửa hàng chưa từng dùng hệ cũ |
| `legacy` | Không | Không | Hệ cũ |
| `shadow` | Có, chạy thử | Không | Hệ cũ |
| `frozen` | Không | Không | Không ai |
| `kiot` | Có | Có | Kiot |
| `rollback` | Không | Không | Hệ cũ |

Kiot kiểm trạng thái **lúc gửi**, không chỉ lúc bán (`KI:apps/api/src/ke-toan/gui.ts:40`). Chạy bóng phải dùng dữ liệu thử, không cho thu ngân bán thật trên cả hai máy.

### 8.3 Các bước cho một cửa hàng

| Bước | Làm gì | Qua được khi |
|---|---|---|
| 1. Chuẩn bị | Tạo cửa hàng, nhập danh mục, khách, kho; ghi ánh xạ id | Nhập lại lần hai không đổi dòng nào; không còn xung đột |
| 2. Nối sổ | Nối vào sổ đang dùng, chưa gửi | Tự kiểm đạt, đúng đơn vị |
| 3. Chạy bóng | So bán, thuế, hình thức trả, trả hàng, tồn mỗi ngày | 7 ngày liền lệch bằng 0 (số ngày: Q-L3-6) |
| 4. Đóng băng | Chọn giờ vắng. Hệ cũ ngừng bán, đóng ca | Hệ cũ không tạo đơn mới |
| 5. Rút hàng đợi | Gửi hết hàng chờ của hệ cũ | Chờ gửi = 0, chờ ghi sổ = 0, **máy đọc được** hai số này |
| 6. Chốt số | Nhập tồn, nợ, điểm, số phiếu cuối; đối chiếu lần cuối | Bằng nhau từng dòng |
| 7. Chuyển | Kế toán đổi người ghi của chi nhánh sang Kiot, rồi Kiot sang `kiot` | Hệ cũ gửi thêm thì bị giữ lại |
| 8. Theo dõi | Đối soát mỗi ngày | 14 ngày sạch |

Tắt cầu nối cũ bằng nút tạm dừng thì **hàng chờ vẫn giữ** nhưng có hạn 90 ngày (`BR:includes/class-tgs-acc-events.php:53`). Vì thế bước 5 phải gửi hết, không để đó.

### 8.4 Quay lui

- **Trước bước 7:** quay về `legacy`, không mất gì.
- **Sau bước 7:** chuyển `rollback`. Đơn Kiot đã gửi vẫn là của Kiot, hệ cũ không gửi lại.
- Đơn Kiot chưa gửi: lập danh sách, người quyết từng nhóm. Mã hiện giữ các đơn này, không tự gửi bù khi quay lại (`KI:apps/api/test/ke-toan-giao-cua-hang.test.ts:86`).
- Tồn, nợ khách, điểm phát sinh ở Kiot phải nhập tay về hệ cũ theo biên bản. Chưa có công cụ tự động, nên càng để lâu càng khó lui. Đề xuất hạn quay lui là 7 ngày.
- Trước bước 6 và 7 đều chụp CSDL và thử khôi phục trên máy khác.

### 8.5 Còn thiếu ở Kế toán

ADR-0010 đã giao hai việc cho open-ketoan: mô-đun `pos` từ chối ghi cho cửa hàng đã chuyển (K1), và cửa nạp chỉ nhận đúng nguồn được gán cho chi nhánh (K2) (`KI:docs/adr/ADR-0010-chuyen-doi-tung-shop.md`, Bổ sung 26/12). Lượt này chưa thấy đường nào của K1, K2 trong `b5884113`. **Chưa có K1 và K2 thì không cắt chuyển cửa hàng thật.**

## 9. Danh sách PR

Mỗi dòng là một PR nhỏ. Thứ tự từ trên xuống, trừ khi cột "Cần trước" ghi khác.

### 9.1 Ở Kiot

| Mã | Việc | Cần trước | Xong khi | Ca kiểm |
|---|---|---|---|---|
| L3-K01 | Một sổ chỉ nối một cửa hàng | — | Nối trùng bị từ chối ở CSDL | Hai cửa hàng nối cùng lúc vào một sổ: đúng một được |
| L3-K02 | Ngày bắt đầu gửi và gửi bù đơn cũ | Q-L3-3 | Xem trước số đơn, tổng tiền; bấm hai lần không thêm dòng | 30 đơn trước khi nối: chọn lùi thì đủ 30, không lùi thì 0 |
| L3-K03 | Bộ thử với Kế toán thật: hai cửa hàng, hai sổ, có mã lượt chạy | Môi trường §10 | 10 ca cũ và các ca B07, B08 đạt, lưu biên nhận | Gửi lặp 100 lần, cắt trả lời, tắt bật |
| L3-K04 | Bảng trạng thái liên kết, lịch sử nối | K01 | Đủ trạng thái §4.3, không đi tắt | Mỗi mũi tên một ca, mỗi đường cấm một ca |
| L3-K05 | Vòng gửi theo giờ đến hạn, chia phần, công bằng | K04 | 1 cửa hàng chậm 60 giây không làm cửa hàng khác trễ quá 5 giây | 1.000 cửa hàng, 2 tiến trình, tắt ngang một tiến trình |
| L3-K06 | Hỏi trạng thái theo lô | U02 | 200 chứng từ một câu | 1.000 chứng từ chờ: tối đa 5 câu |
| L3-K07 | Tự kiểm và đối soát mỗi đêm, tự dừng khi sai sổ, cảnh báo | K04 | Có kết quả lưu theo cửa hàng, ngày | Cố ý thiếu một chứng từ, đổi đơn vị của khoá |
| L3-K08 | Vòng kéo theo giờ đến hạn | K05 | Mỗi phút chỉ đụng cửa hàng đến hạn | 10.000 cửa hàng, đếm số câu |
| L3-K09 | Ánh xạ hình thức, lý do, thuế | K04 | Năng lực 023, 024 | Bộ mẫu của hệ cũ |
| L3-K10 | Dọn hàng đợi đã xong | Q-L3-7 | Bỏ nội dung, giữ mã và băm; đối soát vẫn chạy | Gửi lại chứng từ đã dọn: Kế toán trả `unchanged` |
| L3-K11 | Nhận danh mục từ Kế toán, chuyển nguồn | L2A, K04 | Năng lực 011–014, 021, 022 | Lệch một giá thì không đổi nguồn |
| L3-K12 | Nối bằng khoá của chuỗi | U03, U04 | Dùng chung máy trạng thái với khoá riêng | Mã cửa hàng lạ, đã gỡ, sai lần nối |
| L3-K13 | Nối theo danh sách | U05, L1 khung việc theo lô | Ngắt giữa chừng chạy tiếp đủ đúng số dòng | 1.000 dòng, 10 dòng sai |
| L3-K14 | Màn theo dõi kết nối của chuỗi | L1, K07 | Năng lực 015 | Mở trang không gọi Kế toán |
| L3-K15 | Nhập danh mục và ánh xạ id từ hệ cũ | L2A | Năng lực 017–019 | Nhập hai lần; xung đột SKU |
| L3-K16 | Báo cáo chạy bóng | K15 | Năng lực 027 | Lệch một đồng báo đúng đơn |
| L3-K17 | Cắt chuyển: máy tự kiểm điều kiện, làm theo đợt | U08, K16 | Năng lực 028; không còn ô người tự khai | Hệ cũ còn 1 đơn chờ: không cho chuyển |
| L3-K18 | Hiện trạng thái ngày của Kế toán; việc kèm theo D-K02…D-K06 ở [trang 41](41-CHUNG-TU-VA-NGAY-CUA-HANG.md#9-việc-ở-từng-repo) | U07, U09 | Chỉ đọc, không có nút đóng ngày | Đóng, mở lại, đơn tới muộn |
| L3-K19 | Khoá sổ: báo khi đổi, đặt nhiều cửa hàng; bảng mã phiếu | L1 | Năng lực 002, 003, 007 | Theo kiểm kê |
| L3-K20 | Thử tải 10.000 cửa hàng | K05–K08 | Có báo cáo số đo §6.3 và cấu hình máy | Tải hỗn hợp, 5% cửa hàng hỏng |

### 9.2 Ở open-ketoan

| Mã | Việc | Xong khi | Ca kiểm |
|---|---|---|---|
| L3-U01 | Nâng lõi để khoá ứng dụng nhận `<app>.<loại>:` (lõi đã có mã ở 0.9.19 thử) | Kiot dùng được khoá ứng dụng | `kiot.sale:` được, `kiotx.sale:` bị từ chối |
| L3-U02 | Hỏi trạng thái theo lô mã chứng từ; trả `Retry-After` khi quá tải | Tối đa 200–500 mã, chỉ trong đơn vị của khoá | Mã của đơn vị khác: trả như không có |
| L3-U03 | ADR và mã: khoá cài đặt cho nguồn không phải WordPress | Cầu nối WordPress cũ chạy nguyên bộ thử cũ | Mã cửa hàng lạ, khoá thu hồi, sai tiền tố chứng từ |
| L3-U04 | Gỡ, nối lại một cửa hàng; xoay khoá có gối | Cửa hàng khác không bị ảnh hưởng | Yêu cầu của lần nối cũ bị từ chối |
| L3-U05 | Nối theo lô có duyệt, và màn nhận cửa hàng | Biên nhận từng dòng | Chạy lại không nối thêm; thiếu quyền một sổ thì dòng đó lỗi |
| L3-U06 | API tạo đơn vị: quyền riêng, chạy nền, chống trùng | Đơn vị mới có đủ tài khoản, chi nhánh mặc định | Tạo 1.000, ngắt giữa chừng, chạy lại đủ đúng 1.000 |
| L3-U07 | Store Day theo nguồn và loại chứng từ; xử lý đơn chờ QR. Chia nhỏ thành KT-MOI-D-1…4 ở [trang 41](41-CHUNG-TU-VA-NGAY-CUA-HANG.md#9-việc-ở-từng-repo) | Kiot bật được theo từng cửa hàng | Đơn QR chờ tiền không lọt cổng; phiếu kho không bị giữ |
| L3-U08 | Một người ghi (K1, K2) và đường đọc số đơn chờ của cửa hàng | Nguồn không được gán thì giữ chờ | Hệ cũ gửi muộn sau khi chuyển |
| L3-U09 | `bizcity_retail_source@1`: nhận ca, quầy, trạng thái ngày. Chia nhỏ thành KT-MOI-D-5…7 | Hợp đồng được duyệt rồi mới làm | Theo khuôn của hợp đồng |

### 9.3 Ở open-backend (lõi)

| Mã | Việc | Vì sao |
|---|---|---|
| L3-C01 | Bộ giao sự kiện chạy song song, chia đều giữa các đơn vị | Trần khoảng 100 việc mỗi giây, xếp theo thứ tự chung (`OB:packages/platform/src/core/events.ts:309-310`) |
| L3-C02 | Kênh giao ra ngoài gửi theo lô, ngắt mạch theo đích | Có rồi thì Kiot bỏ được phần vận chuyển riêng |
| L3-C03 | Giữ phần việc không tốn kết nối CSDL | §6.2 |

Đường ngắn nhất tới lần thử thật đầu tiên: **K01 → K02 → K03**. Cả ba không cần sửa Kế toán.

## 10. Ca kiểm

### 10.1 Môi trường

| Cần | Ai cấp | Ghi chú |
|---|---|---|
| Một bản Kế toán ở `b5884113` trở lên, dựng riêng | Đội open-ketoan hoặc chủ dự án | Không dùng bản thật. Bộ thử hiện chỉ nhận `127.0.0.1` |
| Hai đơn vị trong bản đó, mỗi đơn vị một khoá | Người quản trị Kế toán tạo bằng lệnh cài đặt | Chưa có API tạo |
| Kiot nối CSDL bằng vai không phải quản trị | Lane L3 | Để kiểm RLS thật |
| Cầu mạng cắt được trả lời | Có sẵn | `KI:apps/api/tich-hop/khung-that.ts` |
| Bản sao hệ cũ với dữ liệu giả | Chủ dự án | Cho B12 |
| Máy thử tải | Chủ dự án | Cấu hình phải ghi trong báo cáo |

### 10.2 Ma trận

Ca chi tiết cho B07 (chứng từ) và B09 (chốt ngày), có số chứng từ và số bút toán phải ra: [trang 41, mục 7 và 8](41-CHUNG-TU-VA-NGAY-CUA-HANG.md#7-ca-thử-x07-chứng-từ-tới-sổ-đúng-một-lần).

| Mã | Ca | Mong đợi | Chạy được ngay? |
|---|---|---|---|
| B06.1 | Nối A vào sổ 1, B vào sổ 2 | Chứng từ A chỉ ở sổ 1, B chỉ ở sổ 2 | Có |
| B06.2 | Nối B vào sổ 1 khi A đang giữ | Từ chối | Sau K01 |
| B06.3 | Khoá của sổ 2, khai mã sổ 1 | `REMOTE_TENANT_MISMATCH`, không lưu | Có |
| B06.4 | Gỡ A, gửi bằng thông tin cũ | Bị từ chối, hàng đợi còn nguyên | Một phần (khoá riêng); đủ sau U04 |
| B06.5 | Nối lại A vào sổ khác sau khi đã gửi | Từ chối | Có |
| B06.6 | Xoay khoá khi còn 500 chứng từ chờ | Gửi đủ 500, không trùng | Một phần; có gối sau U04 |
| B06.7 | Chưa nối mà bán 30 đơn | Đủ 30 đơn ở Kiot, không đơn nào sang Kế toán | Có |
| B06.8 | Cửa hàng từ hệ cũ | Vẫn đúng sổ cũ, không có sổ mới | Sau K15 |
| B07.1 | Gửi cùng chứng từ 100 lần, rồi 100 lần song song | 1 chứng từ, số bút toán và tiền không đổi | Sau K03 |
| B07.2 | Cùng phiên bản, đổi một đồng | 409 `IN-BIZ-005` | Sau K03 |
| B07.3 | Cắt trả lời sau khi Kế toán nhận | Tự hỏi lại, 1 chứng từ | Có ca cho một cửa hàng |
| B07.4 | Tắt ngang Kiot giữa lúc gửi lô 100 | Khởi động lại gửi đủ, không trùng | Sau K03 |
| B07.5 | Phiếu thu QR gửi lặp | Tiền thu đúng một lần | Sau K03 |
| B08.1 | Tắt Kế toán, hai cửa hàng bán 200 đơn | 200 đơn xong tại quầy, 200 việc chờ | Sau K03 |
| B08.2 | Bật lại | Đủ 200, tổng tiền khớp từng cửa hàng | Sau K03 |
| B08.3 | Khoá của A hỏng | A dừng, B gửi bình thường | Sau K03 |
| B08.4 | A trả lời chậm 60 giây | B không trễ quá 5 giây | Sau K05 |
| B08.5 | Một chứng từ của A bị chặn | Chứng từ khác của A vẫn đi | Sau K03 |
| B09.1 | Kế toán ở chế độ duyệt | `pending` cho tới khi người duyệt | Có ca cho một cửa hàng |
| B09.2 | Bật Store Day cho Kiot, chưa đóng ngày | Không có bút toán | **Chặn:** U07 |
| B09.3 | Đơn chờ tiền QR trước khi đóng ngày | Không lọt cổng | **Chặn:** U07 |
| B09.4 | Đơn tới muộn, mở lại ngày | Theo luật Kế toán, Kiot chỉ hiện | **Chặn:** U07, U09 |
| B09.5 | Màn hình và tài liệu | Không nói đã có mức nháp | Có |
| B12.1 | Nâng CSDL từ bản trước, hàng đợi đang có việc | Không mất dòng, gửi tiếp | Có |
| B12.2 | Chụp, khôi phục ở máy khác | Bản khôi phục không tự gửi | Sau K04 |
| B12.3 | Chạy bóng 7 ngày dữ liệu giả | Lệch 0; cố ý lệch thì báo | Sau K16 |
| B12.4 | Cắt chuyển khi hệ cũ còn 1 đơn chờ | Từ chối | Sau K17 |
| B12.5 | Hệ cũ gửi sau khi đã chuyển | Kế toán giữ lại, không ghi | **Chặn:** U08 |
| B12.6 | Quay lui sau 50 đơn | 50 đơn còn nguyên, không gửi hai lần, có danh sách | Sau K17 |

## 11. Rủi ro

| Rủi ro | Mức | Giảm bằng |
|---|---|---|
| Nối nhầm sổ hàng loạt | Cao | Chạy thử hai bên, duyệt lô, hỏi lại `GET /tenant`, mở theo nấc |
| Hai hệ cùng ghi một cửa hàng | Cao | Không cắt chuyển thật trước U08 |
| Hỏi trạng thái làm nghẽn Kế toán | Cao khi đông | U02 trước khi vượt vài trăm cửa hàng |
| Dồn việc sau khi Kế toán tắt lâu | Vừa | Làn phục hồi, giới hạn suất |
| Bộ giao sự kiện của lõi thành nút cổ chai | Vừa | Đo sớm ở K05, C01 |
| Khoá của chuỗi ảnh hưởng nhiều cửa hàng | Vừa | Tách khoá theo chuỗi, giới hạn quyền, xoay định kỳ |
| Bản sao CSDL cũng gửi | Vừa | Khôi phục thì dừng gửi |
| Đơn QR lọt cổng Store Day | Vừa | U07 xử lý trước khi bật |
| Bảng hàng đợi phình | Vừa | K10 |
| Trả hàng cho đơn của hệ cũ sau khi chuyển | Vừa | Q-L3-5 |

## 12. Chỗ tài liệu lệch mã

| Tài liệu nói | Mã |
|---|---|
| Lộ trình, TD-7: chưa thử với Kế toán thật | Có bộ 10 ca và lần chạy tay (§2.5) |
| ADR-0010: bảng `kiot_cutover` | Dùng cài đặt của lõi `bizcity.kiot.cutover`, có cả mức quầy |
| ADR-0010: `kiot_external_ref` | ADR-0004 đã thay bằng `entity_links` |
| ADR-0008: `kiot.sale_return:` | Mã thật là `kiot.return:` |
| ADR-0037: nhận cửa hàng bằng quyền `pos-installation:link` | Đường gọi dùng quyền `settings:write` (`KT:apps/api/src/modules/connections/pos-installation.routes.ts:100-104`) |
| ADR-0004: trùng hoặc sai sổ thì dừng gửi | Chỉ chặn sai sổ lúc nối; tự kiểm báo, không dừng |

## 13. Năng lực đã kiểm kê

| Cách xử lý | Số | Mã |
|---|---|---|
| Kiot đã có, giữ | 6 | 001, 004, 005, 006, 025, 026 |
| Viết ở Kiot theo luật cũ | 15 | 002, 003, 007–010, 013, 015, 017–019, 024, 027–029 |
| Dùng khung của lõi | 6 | 011, 012, 014, 021–023 |
| Đề nghị không mang sang | 9 | 016, 020, 030–034, 039, 040 |
| Thiếu nguồn, chưa kết luận được | 4 | 035–038, đều là phần HTSoft và số tổng hợp |

Năng lực 008–010 (chép danh mục về cửa hàng) làm chung PR với danh mục chuẩn của L2A. Năng lực 029 (cửa hàng xuất hoá đơn thuế) làm cùng hồ sơ cửa hàng của L1.

## 14. Câu hỏi cho chủ dự án

| Mã | Câu hỏi | Đề xuất | Nếu chọn khác | Chặn |
|---|---|---|---|---|
| **Q-L3-1** | Cho phép khoá chung theo chuỗi, sửa ADR-0008 và mở ADR-0037 cho Kiot? | Đồng ý. Giữ khoá riêng cho cửa hàng lẻ | Chỉ dùng khoá riêng: phải cấp và xoay 10.000 khoá | U03–U05, K12, K13 |
| **Q-L3-2** | Ai được duyệt nối thay cho nhiều sổ? | Một quyền riêng ở Kế toán, hai người: người lập và người duyệt | Mỗi kế toán tự nhận: an toàn, nhưng 10.000 lượt nhập tay | U05, K13 |
| **Q-L3-3** | Đơn bán trước ngày nối có gửi sang Kế toán không? | Mặc định không. Người có quyền chọn ngày lùi, trong kỳ còn mở | Luôn gửi hết: dễ trùng với sổ đã nhập tay | K02 |
| **Q-L3-4** | Tạo cửa hàng mới có tự tạo sổ Kế toán không? | Không tự. Đề nghị riêng, Kế toán duyệt | Tự tạo: nhanh, nhưng sinh sổ thừa | U06 |
| **Q-L3-5** | Khách trả hàng mua ở hệ cũ sau khi đã chuyển thì làm ở đâu? ADR-0010 hiện chỉ cho app đang ghi được trả hàng | Kiot nhận trả, trỏ về chứng từ cũ ở Kế toán, kiểm số đã trả | Không cho: cửa hàng phải làm tay với khách | K17 |
| **Q-L3-6** | Chạy bóng bao lâu, được quay lui trong bao lâu? | Bóng 7 ngày sạch; quay lui trong 7 ngày | Dài hơn: an toàn hơn, nhưng lui càng khó | K16, K17 |
| **Q-L3-7** | Giữ nội dung chứng từ đã ghi sổ bao lâu ở Kiot? | 90 ngày, sau đó giữ mã và băm | Giữ mãi: khoảng 6,6 GB mỗi ngày theo giả định §6.1 | K10 |
| **Q-L3-8** | Số đơn mỗi ngày và giờ cao điểm của chuỗi thật? Mục tiêu 5 phút có phù hợp? | Lấy số 30 ngày của hệ cũ rồi chốt | Chưa có số thì thử tải không kết luận được | K20 |
| **Q-L3-9** | Ai cấp bản Kế toán thử với hai đơn vị? | Dựng riêng ở máy thử, dữ liệu giả | Chưa có thì B06–B09 chỉ dừng ở giả lập | K03 |
| **Q-L3-10** | Bốn mục HTSoft và số tổng hợp thiếu mã nguồn: bỏ hay tìm? | Bỏ phần HTSoft nếu chuỗi không còn dùng; số tổng hợp xin plugin báo cáo | Giữ thì phải cấp mã nguồn | Năng lực 035–038 |
| **Q-L3-11** | Tự sửa hàng loạt có được đặt thuế mặc định cho mã chưa khai thuế không? | Chỉ gợi ý, người bấm xác nhận từng lô | Tự đặt: nhanh, dễ sai thuế | Năng lực 019 |
