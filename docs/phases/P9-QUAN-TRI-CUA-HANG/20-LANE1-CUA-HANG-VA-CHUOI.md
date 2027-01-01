# P9 · Lane 1: Cửa hàng, chuỗi, người dùng, hệ thống

<!-- [2027-01-01 11:13 AM Johnny Chu - Chu Hoàng Anh] P9-0 — khảo sát và thiết kế lane 1: cửa hàng trong chuỗi, danh tính xuyên cửa hàng, tạo hàng loạt, vòng đời; BẢN NHÁP chờ duyệt -->

Trạng thái: **quyết định nền (nhóm B) đã duyệt 01/01/2027**; câu nhóm C, D còn mở. Chưa có dòng mã nào của P9. Đặc tả nghiệp vụ: [QUAN-TRI-CUA-HANG.md](../../dac-ta-nghiep-vu/QUAN-TRI-CUA-HANG.md). Danh sách năng lực: [nang-luc-L1.jsonl](kiem-ke/nang-luc-L1.jsonl) (58 dòng).

<!-- [2027-01-01 12:31 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — kiểm lại nguồn ở commit mới; định danh, thẩm quyền và thao tác hai chiều dời sang trang 21, 22 -->

Ai giữ dữ liệu gì, nối người và cửa hàng giữa hai bản cài: [21](21-DINH-DANH-VA-THAM-QUYEN.md). Các bước người dùng mở cửa hàng, giao quyền từ hai phía: [22](22-THAO-TAC-HAI-CHIEU.md). Trang này giữ phần **trong một bản cài Kiot**.

Viết tắt nguồn:

| Viết tắt | Repo và commit |
|---|---|
| KI | open-kiot@9710d21c (mã giống ee2f480e đã khảo sát) |
| OB18 | open-backend@61c9c79c, bản phát hành v0.9.18 mà Kiot đang ghim |
| OB | open-backend@cae38095, nhánh chính ngày 01/01/2027, chưa phát hành chính thức |
| KT | open-ketoan@b5884113 |
| PF | bizcity-platform@0a8e909a |
| QT | open-pos-backend@1a5050ff, hệ cũ |

## 1. Tóm tắt cho chủ dự án

1. **Dữ liệu nhiều cửa hàng trong một bản cài: lõi đã có.** Mỗi cửa hàng là một đơn vị (tenant), dữ liệu tách nhau ở cơ sở dữ liệu.
2. **Tầng chuỗi: chưa có ở đâu.** Chưa có chỗ ghi "cửa hàng nào thuộc chuỗi nào", chưa có một người vào nhiều cửa hàng, chưa có nút chuyển cửa hàng, chưa tạo cửa hàng được từ màn hình, chưa có đình chỉ.
3. **Mô hình nhóm đơn vị đã được chủ dự án duyệt bên Kế toán** (KT ADR-0022, 05/11/2026) nhưng chưa có mã. Đề xuất đưa đúng mô hình đó vào lõi để Kiot và Kế toán dùng chung, không làm hai bản.
4. **Cần sáu PR nhỏ lên open-backend** trước khi có màn chuỗi. Trong lúc chờ, Kiot làm được tám PR không phụ thuộc.
5. **Mười nghìn cửa hàng chưa chạy được với vòng nền hiện nay.** Vòng kéo danh mục từ Kế toán mỗi lượt phải đi hết mọi cửa hàng; ước lượng 17 phút một lượt, trong khi lịch là mỗi phút. Chưa đo thật.

## 2. Hiện trạng

### 2.1 Lõi có gì cho nhiều cửa hàng

| Việc | v0.9.18 (đang dùng) | Nhánh chính | Thiếu cho chuỗi |
|---|---|---|---|
| Bảng đơn vị | `tenants`, mã duy nhất, có sẵn bộ đếm số tự tăng (OB18:`packages/platform/db/migrations/0001_platform_nen_tang.sql:2284`, `:2333`, `:2812`) | như cũ | không có nhóm, vùng, vòng đời |
| Người dùng | mỗi dòng `users` thuộc đúng một đơn vị (OB18:`…/0001_platform_nen_tang.sql:2500`) | như cũ | không có khái niệm "cùng một người" ở hai đơn vị |
| Chuẩn về người ở hai đơn vị | hai dòng, nối bằng email, sau này bằng `sub` (PF:`docs/standard/BIZCITY-USERS-ROLES-v1.md:42`) | như cũ | chưa có chỗ nối |
| Tạo đơn vị | chỉ tạo đơn vị **đầu tiên**, khi cơ sở dữ liệu còn trống (OB18:`packages/platform/src/core/first-owner.ts:99`, `:107`) | thêm `addTenant`, `addUser` (OB:`packages/platform/src/core/first-owner.ts:172`, `:211`) | cả hai chỉ chạy bằng lệnh triển khai, không phải thao tác trên màn |
| Tạo song song | mã số = số lớn nhất + 1 (OB18:`…/first-owner.ts:113`) | như cũ (OB:`…/first-owner.ts:183`) | hai lượt cùng lúc có thể ra cùng số; khoá chính làm một lượt hỏng chứ không tạo đôi (suy từ mã, chưa chạy). Phải chuyển sang bộ đếm |
| Nhận ra đơn vị lúc đăng nhập | theo mã, theo tên miền, hoặc đơn vị duy nhất (OB18:`…/core/auth-session.ts:74`) | như cũ | màn đăng nhập Kiot đang giả định một cửa hàng (KI:`apps/web/src/model/sign-in.ts:8`); có từ hai cửa hàng thì phải hỏi mã hoặc nhận theo tên miền |
| Phiên đăng nhập | gắn một đơn vị; bảng phiên tách theo đơn vị (OB18:`…/migrations/0021_platform_nguoi_dung_phien.sql:64`) | như cũ | chuyển cửa hàng = mở phiên mới |
| Mở phiên không cần mật khẩu, sau khi máy chủ tự kiểm | `issueExternalSession` (OB18:`…/core/auth-external.ts:75`), Kế toán đang dùng cho đăng nhập một lần (KT:`apps/api/src/modules/auth/wp-sso.ts`) | như cũ | dùng được làm phần mở phiên khi chuyển cửa hàng |
| Thu hồi | phiên được kiểm ở từng yêu cầu, không đệm (OB18:`…/core/security/session-state.ts:67`) | như cũ | đủ dùng: thu hồi có hiệu lực ở yêu cầu kế tiếp |
| Phạm vi quyền | chi nhánh, kho, phòng ban **trong một đơn vị** (OB18:`…/core/authz/scope.ts:75`) | mã phạm vi đổi sang chữ (migration 0043) | không có phạm vi chuỗi hoặc vùng |
| Đọc xuyên đơn vị | `withSystemScope` với lý do khai trước (OB18:`…/core/security/system-scope.ts:91`) | phải là thành viên vai hệ thống (migration 0042) | dùng cho việc nền, không dùng làm quyền xem của người |
| Cờ `tenants.is_active` | được đọc khi đăng nhập và khi phát đồng hồ | như cũ | chưa phải công tắc đình chỉ |
| Khoá chỉ đọc | có ở mức **cả bản cài**: ghi thì trả 423 (OB18:`…/db/site-lifecycle.ts:7`, `…/core/request-context.ts:122`) | như cũ | có mẫu để làm theo ở mức đơn vị |
| Việc nền | một lượt chạy một giao dịch, thuộc một đơn vị (OB18:`…/core/jobs.ts:175`) | như cũ | việc tạo hàng loạt cần nhiều giao dịch nhỏ |
| Nhập tệp ở nền | tới 200.000 dòng, 50 MB; ghi hết hoặc không ghi gì (OB18:`…/entity/import-jobs.ts:52`) | như cũ | dùng lại phần đọc tệp, không dùng phần ghi |
| Màn người dùng, màn vai | có sẵn trong bộ giao diện (OB18:`packages/web-shell/src/users-screen.tsx`, `roles-screen.tsx`) | như cũ | Kiot chưa gắn vào khung quản trị |
| Thử tải 10.000 | 10.000 **chi nhánh trong một đơn vị** (OB:`packages/platform/test/scale-10k-workspace-day.test.mjs`) | như cũ | chưa phải 10.000 đơn vị |

Ngày 01/01/2027 open-backend có bản 0.9.19 dạng xem trước, ghi rõ không dùng cho bản thật (OB:`CHANGELOG.md:34`). Từ bản đó có hai việc ảnh hưởng lane này: quyền mới phải được đơn vị cũ duyệt mới có hiệu lực (migration 0040), và việc đọc xuyên đơn vị cần vai hệ thống riêng (migration 0042).

### 2.2 Đã có đề xuất nhiều cửa hàng cho một người chưa

| Nguồn | Nội dung | Tình trạng |
|---|---|---|
| KT:`docs/adr/ADR-0022-quan-tri-du-lieu-goc-nen-mong.md:34` (D026-4) | `tenant_groups` và vai của đơn vị trong nhóm; tách dữ liệu theo đơn vị giữ nguyên | **đã duyệt 05/11/2026**, không tìm thấy mã |
| KT:`docs/phases/PHASE-026-MASTER-DATA-GOVERNANCE/20-KIEN-TRUC.md:50` | cột của hai bảng, báo cáo nhóm chỉ đọc với quyền `group:read` | thiết kế |
| PF:`docs/research/NC-006-DA-CHI-NHANH-DANH-MUC-SO-CAI.md:18` | ghi luôn trong một đơn vị; đọc gộp chỉ đọc; chọn cửa hàng ở thanh trên | nghiên cứu. Phần "sổ theo pháp nhân" **khác** quyết định 1 cửa hàng Kiot ↔ 1 đơn vị Kế toán; P9 theo quyết định sau |
| PF:`docs/standard/BIZCITY-SPINE-v1.md:31` | chuỗi = nhiều đơn vị; mã `^[a-z][a-z0-9-]{2,29}$` | chuẩn; lõi đang nhận rộng hơn (40 ký tự, có `_`, được bắt đầu bằng số) |
| OB:`docs/phases/CLAIMS.md:366` | thêm đơn vị bằng lệnh triển khai | đã vào nhánh chính |
| "Danh sách cửa hàng của tôi", "chuyển cửa hàng" | tìm ở CLAIMS, LANES, ADR của open-backend và open-ketoan | **không thấy** |

### 2.3 Kiot có gì

| Việc | Nguồn | Nhận xét |
|---|---|---|
| Chuỗi = nhiều đơn vị trong một bản cài | KI:`docs/adr/ADR-0004-mo-hinh-trien-khai.md:20` | đã chốt |
| Vùng bán | KI:`modules/quay/vung.ts` | vùng của **chi nhánh trong một cửa hàng**, dùng xem tồn cùng vùng. Giữ nguyên, không dùng làm vùng của chuỗi |
| Thông tin cửa hàng, logo, màu | KI:`apps/api/src/cua-hang/thong-tin-in.ts:45`, `giao-dien.ts:17` | theo cửa hàng và theo chi nhánh |
| Trạng thái chuyển từ Open POS | KI:`apps/api/src/actions/cat-chuyen.ts:52` | trục riêng, không trộn với đình chỉ |
| Một quầy một ca mở | KI:`db/migrations/0207_kiot_ca_ban.sql:23` | cần khi xét đình chỉ |
| Người dùng, vai | KI:`apps/api/src/server.ts:48` | action của lõi đã gắn; giao cho Kế toán quản thì ghi trả 409 |
| Khoá API | KI:`apps/api/src/server.ts` | chưa gắn action của lõi |
| Dữ liệu đầu của một cửa hàng | KI:`apps/api/src/authz.ts:76`, `apps/api/src/seed-dev.ts` | vai khai trong mã, cài đặt có mặc định, nên cửa hàng mới cần rất ít dòng |

### 2.4 Hệ cũ làm thế nào

| Phần | Cách làm ở nguồn | Nguồn |
|---|---|---|
| Chuyển chi nhánh | ở nguyên website, lựa chọn nằm trong cookie ký 30 ngày, kiểm lại quyền ở từng yêu cầu | QT:`includes/class-tgs-work-blog.php:44`, `:117`, `:193` |
| Cây chi nhánh | bảng cha con trong một tuỳ chọn toàn mạng; không khai thì suy từ tên miền | QT:`functions/ajax/class-tgs-ajax-admin-settings.php:842` |
| Danh sách shop | có tên màn nhưng tệp màn không có trong kho mã | QT:`tgs-shop-management.php:669` |
| Kiểm quyền chi tiết | gọi plugin ngoài; vắng plugin thì trả không có quyền | QT:`includes/class-tgs-permission-helper.php:74` |
| Cài đặt đặc biệt | chín công tắc theo website; vài cái áp cả mạng | QT:`…/class-tgs-ajax-admin-settings.php:990` |
| Đặt cho mọi website | lặp qua từng website trong một yêu cầu | QT:`…/class-tgs-ajax-admin-settings.php:169` |
| Nhật ký | tệp theo ngày, nén sau 30 ngày, xoá sau 180 ngày | QT:`functions/tgs-helper-functions.php:194`, `:281` |
| Mẫu in tem | danh sách mẫu chung cả mạng, mỗi website chọn một | QT:`admin/class-tgs-settings-print.php:244`, `:321` |
| Mười sáu mục menu của plugin ngoài | danh sách website, cây chi nhánh, nhân viên, quyền của tôi, sao lưu… | không có mã, xem dòng `SOURCE_BLOCKED` |

### 2.5 Việc nền khi có 10.000 cửa hàng

Mọi con số ở cột cuối là **ước lượng từ mã, chưa đo**. Giả định mỗi lượt gọi Kế toán mất 0,5 giây.

| Vòng | Nhịp | Cách chọn cửa hàng | Ở 10.000 cửa hàng |
|---|---|---|---|
| Gửi chứng từ (KI:`apps/api/src/ke-toan/gui.ts:125`) | 3 giây | lấy tối đa 50 nơi đến hạn, chạy 5 (KI:`…/ke-toan/hang-doi.ts:44`) | tối đa 100 lượt cửa hàng mỗi phút; đi hết 10.000 nơi có việc mất ít nhất 100 phút |
| **Kéo danh mục** (KI:`…/ke-toan/keo-ve.ts:100`) | 60 giây | **mọi** nơi đã nối, không giới hạn, từng nhóm 5 | 2.000 nhóm, khoảng 17 phút một lượt. **Nghẽn trước tiên** |
| **Kéo đơn từ Kế toán** (KI:`apps/api/src/don-ke-toan/keo.ts:101`) | 60 giây | như trên | như trên |
| Hoá đơn điện tử (KI:`apps/api/src/hoa-don/gui.ts:113`) | 3 giây | 5 nơi có hoá đơn, 5 nơi có thư | cùng cỡ vòng gửi chứng từ |
| Báo Zalo (KI:`apps/api/src/bao-zalo/gui.ts:79`) | 5 giây | 5 nơi chờ lâu nhất | tối đa 60 lượt mỗi phút |
| Nhắc hoá đơn mỗi giờ (KI:`apps/api/src/hoa-don/nhac.ts:34`) | mỗi giờ | **mọi** đơn vị đang dùng, mỗi nơi một sự kiện (OB18:`…/core/events.ts:487`) | 10.000 sự kiện mỗi giờ, phát trong một giao dịch rồi giao lần lượt 100 việc một lượt (OB18:`…/core/events.ts:293`, `:310`) |
| Kết nối cơ sở dữ liệu | — | tối đa 10 kết nối (OB18:`…/db/client.ts:40`) | vòng nền và người dùng tranh nhau |

Mỗi nhóm 5 phải chờ nơi chậm nhất trong nhóm. Một nơi treo làm chậm cả lượt, dù lỗi của nó không dừng nơi khác.

## 3. Phương án

### 3.1 Danh tính xuyên cửa hàng

| | A. Lớp danh tính ở lõi | B. Kiot tự nối | C. Một phiên thấy nhiều cửa hàng |
|---|---|---|---|
| Cách làm | mỗi cửa hàng vẫn một dòng người dùng; lõi thêm bảng nối "các dòng này là một người"; chuyển cửa hàng = phiên mới ở cửa hàng đích | Kiot thêm bảng nối riêng rồi gọi hàm mở phiên của lõi | phiên mang danh sách cửa hàng, luật tách dữ liệu xét cả danh sách |
| Ghi trong đúng một cửa hàng | giữ | giữ | dễ vỡ: mỗi câu ghi phải tự nói cửa hàng nào |
| Đúng chuẩn "app không tạo bảng người dùng, vai" | đúng | sai | đúng nhưng đổi luật gốc |
| Kế toán, Cake dùng chung | được | không | được |
| Việc phải làm ở lõi | vừa | gần như không | lớn, chạm mọi bảng |
| Khi nào dùng được | sau khi lõi ra bản mới | sớm | rất lâu |

**Đề xuất: A.** B nhanh hơn nhưng thành hệ danh tính thứ hai, đúng điều P9 đã cấm. C mâu thuẫn luật "ghi luôn trong đúng một đơn vị" (PF:`docs/research/NC-006-…:18`).

Luật nối người, áp cho A:

- Một người được nhận ra bằng **nơi phát danh tính + mã cố định ở nơi đó**, không bằng email hay số điện thoại. Cùng mã số ở hai nơi phát là hai người ([21, mục 3.2](21-DINH-DANH-VA-THAM-QUYEN.md#32-định-danh-chuẩn-và-cách-nối)).
- Không tự nối chỉ vì trùng email. Người đó phải đăng nhập được ở cả hai nơi, hoặc nhập mã nối một lần. Cùng cách với nối cửa hàng ở KT:`docs/adr/ADR-0037-khoa-cai-dat-open-pos-moi-blog-mot-tenant.md`.
- Người được giao quyền theo vùng chưa có dòng ở cửa hàng đích thì lõi tạo dòng ngay lúc vào lần đầu. Không tạo sẵn 10.000 dòng cho một người quản chuỗi.
- Email đó đã có ở cửa hàng đích mà chưa nối thì dừng và yêu cầu xác nhận.
- Khi Kế toán giữ tài khoản và vai, lớp này chỉ nhận bản đã cấp; không sửa ở Kiot.

### 3.2 Dữ liệu chuỗi để ở đâu

Đề xuất: mỗi chuỗi có một **văn phòng chuỗi**, cũng là một đơn vị bình thường nhưng không bán hàng (`ho_tenant_id` trong ADR-0022). Bảng của chuỗi mang `tenant_id` của văn phòng chuỗi. Nhờ vậy:

- dùng nguyên luật tách dữ liệu hiện có, không thêm kiểu luật mới;
- chuỗi A không thấy chuỗi B vì là hai đơn vị khác nhau;
- danh sách 10.000 cửa hàng là một câu đọc trong một đơn vị, không phải đi 10.000 nơi;
- việc nền, nhật ký, tệp nạp của chuỗi có chỗ thuộc về.

Cửa hàng lẻ không cần văn phòng chuỗi và không thấy menu Chuỗi.

### 3.3 Chia việc

| Thuộc | Phần |
|---|---|
| Lõi (PR lên open-backend) | người xuyên đơn vị, nhóm đơn vị, cây vùng, giao quyền theo nhóm, chuyển đơn vị, tạo đơn vị lúc đang chạy, vòng đời đơn vị |
| Kiot | thông tin bán lẻ của cửa hàng, mẫu cửa hàng, nạp tệp, áp cài đặt, màn hình, luật khi đình chỉ với ca, đơn, chứng từ |
| Kế toán | dùng lại nhóm của lõi. Bảng nhóm không phải làm trong P9. Muốn mở cửa hàng và giao người từ Kế toán thì cần các việc KT-MOI-C ở [21, mục 10](21-DINH-DANH-VA-THAM-QUYEN.md#10-việc-phải-làm) |

## 4. Mô hình dữ liệu đề xuất

Tên bảng là đề xuất, chốt khi làm PR. Cột `tenant_id` dưới đây là **văn phòng chuỗi**, trừ chỗ ghi khác.

### 4.1 Ở lõi

| Bảng | Cột chính | Khoá và chỉ mục | Ai đọc, ghi |
|---|---|---|---|
| `principals` | `id` (ULID), `status`, `created_at`. Không chứa tên, email. Kèm bảng con: nơi phát, mã ở nơi phát, duy nhất theo cặp | khoá chính `id` | không thuộc đơn vị nào; người dùng không đọc thẳng; chỉ hàm của lõi, trong phạm vi hệ thống có lý do riêng |
| `principal_users` | `principal_id`, `tenant_id` (đơn vị của dòng người dùng), `user_id`, `linked_by`, `linked_at`, `revoked_at` | duy nhất `(tenant_id, user_id)`; duy nhất `(principal_id, tenant_id)` khi chưa thu hồi | tách theo đơn vị như bảng người dùng; câu "các đơn vị của tôi" do hàm lõi chạy với đúng `principal_id` của người hỏi |
| `tenant_groups` | `tenant_id`, `id`, `code`, `name`, `status` | duy nhất `(tenant_id, code)` | luật tách theo đơn vị có sẵn |
| `tenant_group_units` (vùng) | `tenant_id`, `group_id`, `id`, `parent_id`, `code`, `name`, `path` | duy nhất `(group_id, code)`; chỉ mục `(tenant_id, path)` | như trên |
| `tenant_group_members` | `tenant_id`, `group_id`, `member_tenant_id`, `unit_id`, `role` (ho, store, warehouse, legal_entity), `valid_from`, `valid_to` | mỗi cửa hàng một dòng còn hiệu lực: duy nhất `(member_tenant_id) WHERE valid_to IS NULL`; chỉ mục `(tenant_id, unit_id, member_tenant_id)` | như trên |
| `group_role_grants` | `tenant_id`, `group_id`, `principal_id`, `role_key`, `scope_type` (group, unit, tenant), `scope_id`, `valid_from`, `valid_to`, `granted_by`, `reason` | chỉ mục `(principal_id, group_id) WHERE valid_to IS NULL` | như trên; ghi cần xác thực lại khi vai rủi ro cao |
| `tenants` thêm cột | `lifecycle` (active, suspended, archived), `lifecycle_at`, `origin_ref` | duy nhất `origin_ref` khi có; chỉ mục `lifecycle` | `tenants` là sổ chung của bản cài: màn chuỗi luôn đi từ `tenant_group_members`, không liệt kê thẳng bảng này |

Các bảng có `tenant_id` đều bật và buộc luật tách theo đơn vị: `USING (bizcity_tenant_visible(tenant_id)) WITH CHECK (bizcity_tenant_visible(tenant_id))`.

### 4.2 Ở Kiot

| Bảng | Cột chính | Khoá và chỉ mục |
|---|---|---|
| `mod_chuoi.cua_hang` | `tenant_id`, `store_tenant_id`, `ma`, `ten`, `dia_chi`, `dien_thoai`, `loai_hinh`, `ngay_khai_truong`, `mau_id`, `trang_thai` (bản chép của lõi), `cap_nhat_luc` | duy nhất `(tenant_id, store_tenant_id)`; chỉ mục `(tenant_id, trang_thai, ma)`; chỉ mục tìm tên không dấu |
| `mod_chuoi.tinh_trang` | `tenant_id`, `store_tenant_id`, `ca_mo`, `cho_gui`, `ke_toan_trang_thai`, `loi_gan_nhat`, `do_luc` | duy nhất `(tenant_id, store_tenant_id)`. Do việc nền ghi; quá hạn thì màn ghi "Chưa có số" |
| `mod_chuoi.mau` | `tenant_id`, `ma`, `phien_ban`, `noi_dung` (cài đặt, quầy đầu, danh mục đầu) | duy nhất `(tenant_id, ma, phien_ban)` |
| `mod_chuoi.viec` | `tenant_id`, `id`, `loai` (tao, cai-dat, vong-doi, vung), `khoa`, `tep_bam`, `trang_thai`, `tong`, `xong`, `loi`, `nguoi`, `tao_luc` | duy nhất `(tenant_id, loai, khoa)` |
| `mod_chuoi.viec_dong` | `tenant_id`, `viec_id`, `dong`, `ma`, `du_lieu`, `trang_thai` (cho, dang, xong, loi, bo), `loi_ma`, `loi_cau`, `store_tenant_id`, `giu_toi` | khoá chính `(viec_id, dong)`; duy nhất `(viec_id, ma)`; chỉ mục `(viec_id, trang_thai, dong)` |

Khi Kế toán giữ tổ chức, tên, mã, vùng ở đây là bản chỉ xem; thông tin bán lẻ (khai trương, mẫu, loại hình) vẫn sửa ở Kiot. Mã nối với Kế toán nằm ở `entity_links` của lõi, không thêm cột riêng.

Tên và mã nằm ở cả `tenants` lẫn `mod_chuoi.cua_hang` để tìm và phân trang trong một đơn vị. Nguồn đúng là `tenants`; một hàm duy nhất ghi cả hai trong cùng giao dịch.

## 5. Màn, thao tác, quyền, sự kiện

### 5.1 Màn

| Mã | Màn | Ai dùng |
|---|---|---|
| CH00 | Tổng quan chuỗi | quản chuỗi, quản vùng |
| CH01 | Danh sách cửa hàng | quản chuỗi, quản vùng |
| CH02 | Chi tiết cửa hàng: thông tin, trạng thái, người, nhật ký | quản chuỗi, quản vùng |
| CH03 | Thêm một cửa hàng | quản chuỗi |
| CH04 | Nạp từ tệp | quản chuỗi |
| CH05 | Vùng | quản chuỗi |
| CH06 | Giao quyền theo chuỗi, vùng, cửa hàng | quản chuỗi |
| CH07 | Việc đang chạy | người tạo việc, quản chuỗi |
| CH08 | Nhật ký thay đổi | quản lý cửa hàng, quản chuỗi |
| CH09 | Mẫu in tem | quản lý cửa hàng |
| CH10 | Bảng điều khiển cửa hàng | quản lý cửa hàng |
| — | Ô chọn cửa hàng trên thanh | người có từ hai cửa hàng |

Tình trạng nối Kế toán của từng cửa hàng: lane L3 giữ màn, CH01 và CH02 chỉ hiện kết quả.

### 5.2 Thao tác của Kiot

Thao tác, quyền và bảng của chuỗi thuộc module `chuoi` ([00, mục 3](00-KE-HOACH.md#3-các-điểm-đã-thống-nhất-giữa-các-lane)); phần của một cửa hàng ở lại `kiot`. Thao tác `chuoi.vung.*` gọi hàm vùng của lõi, không có bảng vùng thứ hai.

| Thao tác | Loại | Quyền | Chống trùng |
|---|---|---|---|
| `chuoi.cua-hang.list`, `.summary`, `.get` | đọc | `chuoi:xem` | — |
| `chuoi.cua-hang.create` | ghi; Kế toán giữ tổ chức thì trả 409, màn đổi sang gửi yêu cầu ([22, mục 4.3](22-THAO-TAC-HAI-CHIEU.md#43-kế-toán-đang-giữ-tổ-chức)) | `chuoi:cua-hang-tao` | khoá yêu cầu, mã cửa hàng |
| `chuoi.cua-hang.update`, `.move-region` | ghi | `chuoi:sua` | khoá yêu cầu |
| `chuoi.cua-hang.suspend`, `.reopen`, `.archive` | ghi, rủi ro cao | `chuoi:vong-doi` | khoá yêu cầu, trạng thái đang có |
| `chuoi.nap.preview`, `.start`, `.status`, `.pause`, `.resume`, `.cancel`, `.errors` | ghi, đọc | `chuoi:cua-hang-tao` | khoá việc |
| `chuoi.cai-dat.preview`, `.apply` | ghi | `chuoi:cai-dat` | khoá việc |
| `chuoi.vung.list`, `.create`, `.update`, `.archive` | đọc, ghi | `chuoi:xem`, `chuoi:sua` | mã vùng |
| `chuoi.mau.*` | đọc, ghi | `chuoi:cai-dat` | mã, phiên bản |
| `kiot.audit.list` | đọc | `kiot:nhat-ky-xem`; cả chuỗi `chuoi:nhat-ky` | — |
| `kiot.label-template.*` | đọc, ghi | `kiot:tem-in-sua` | mã mẫu |

### 5.3 Vai mới

| Vai | Phạm vi | Quyền |
|---|---|---|
| `kiot_quan_chuoi` Quản chuỗi | cả chuỗi | mọi quyền `chuoi:*`, vào mọi cửa hàng với vai quản lý |
| `kiot_quan_vung` Quản vùng | vùng | `chuoi:xem`, vào cửa hàng trong vùng. Vào để xem hay để sửa: Q-L1-4 |

Khi lên bản lõi sau 0.9.18, đơn vị đã có từ trước phải duyệt quyền mới thì mới dùng được. Ghi vào bước nâng cấp.

### 5.4 Sự kiện

| Sự kiện | Khi nào | Ai nghe |
|---|---|---|
| `core.tenant.created`, `core.tenant.lifecycle-changed` | tạo, đổi vòng đời | Kiot, Kế toán |
| `core.group.member-moved` | đổi vùng | báo cáo chuỗi (lane L2B) |
| `core.group.grant-changed` | giao, thu hồi | nhật ký |
| `chuoi.nap.finished` | việc nạp xong hoặc dừng | thông báo cho người tạo |

## 6. Luồng

### 6.1 Chuyển cửa hàng

```mermaid
sequenceDiagram
  participant N as Người dùng
  participant K as Kiot
  participant L as Lõi
  N->>K: Chọn cửa hàng hn-002
  K->>K: Còn giỏ dở hoặc đơn mất mạng chưa gửi?
  K-->>N: Hỏi lại nếu có
  K->>L: core.tenant.switch (cửa hàng đích)
  L->>L: Người này có dòng đang dùng hoặc được giao quyền ở đó không
  alt Không có quyền, hoặc cửa hàng đã lưu trữ
    L-->>K: 403, phiên cũ giữ nguyên
  else Được
    L->>L: Đóng phiên cũ, mở phiên mới, ghi nhật ký ở cả hai nơi
    L-->>K: Phiên mới
    K->>K: Xoá dữ liệu đệm của cửa hàng cũ, tải lại màn
  end
```

Đơn mất mạng lưu trên máy đã gắn mã cửa hàng và quầy (KI:`apps/web/src/model/offline/engine.ts:49`). Còn đơn chưa gửi thì không cho chuyển. Giỏ đang dở gắn theo gì thì chưa kiểm; là ca kiểm bắt buộc của PR.

### 6.2 Tạo hàng loạt

```mermaid
stateDiagram-v2
  [*] --> XemTruoc: tải tệp
  XemTruoc --> ChoChay: xác nhận
  XemTruoc --> Huy: bỏ
  ChoChay --> DangChay
  DangChay --> TamDung: bấm dừng hoặc máy tắt
  TamDung --> DangChay: chạy tiếp
  DangChay --> Xong: hết dòng
  TamDung --> Huy: huỷ phần còn lại
```

| Điểm | Thiết kế |
|---|---|
| Tệp | CSV UTF-8 hoặc XLSX, tối đa 10.000 dòng một việc. Cột: `ma`, `ten`, `vung`, `dia_chi`, `dien_thoai`, `quan_ly` (email, không bắt buộc), `mau`, `ghi_chu` |
| Xem trước | kiểm khuôn mã, trùng trong tệp, trùng trong hệ thống, vùng và mẫu có thật. Ghi kết quả vào bảng dòng, chưa tạo gì |
| Khoá chống trùng | người dùng bấm hai lần: cùng khoá việc thì trả việc cũ. Từng dòng: `origin_ref = viec:dong` trên `tenants` là duy nhất, nên chạy lại không tạo lần hai |
| Thứ tự trong một giao dịch | 1. giữ dòng; 2. lấy số từ bộ đếm, thêm đơn vị; 3. vào ngữ cảnh đơn vị mới: người chủ hoặc lời mời, quầy đầu, thông tin in, cài đặt theo mẫu, nhật ký; 4. về ngữ cảnh văn phòng chuỗi: thành viên nhóm, thông tin cửa hàng, dòng = xong |
| Hỏng giữa chừng | giao dịch của cửa hàng đó huỷ hết; dòng về "lỗi" với mã lỗi; việc đi tiếp dòng sau |
| Chạy tiếp | lấy dòng còn "chờ", và dòng "đang" đã quá hạn giữ |
| Huỷ | dòng chưa chạy thành "bỏ"; cửa hàng đã tạo giữ nguyên, muốn bỏ thì lưu trữ |
| Mật khẩu | không đặt mật khẩu hàng loạt. Người quản lý nhận lời mời; quản chuỗi vào được nhờ quyền theo nhóm |
| Kế toán | Kiot giữ tổ chức: không tự tạo đơn vị bên Kế toán; nối sau, theo lane L3. Kế toán giữ tổ chức: nạp từ tệp làm ở Kế toán, Kiot nhận từng cửa hàng theo J01 ở trang [22](22-THAO-TAC-HAI-CHIEU.md) |

Ước lượng khối lượng, tính từ mã, **chưa đo**: mỗi cửa hàng khoảng 8 đến 12 dòng ghi (đơn vị, người hoặc lời mời, nối người, quầy, thông tin in, thành viên nhóm, thông tin cửa hàng, dòng việc, 2 nhật ký, cài đặt khác mặc định). 10.000 cửa hàng khoảng 80.000 đến 120.000 dòng ghi. Nếu mỗi giao dịch mất 50 ms và chạy lần lượt thì khoảng 8 phút. Con số thật phải lấy từ lượt thử B03.

Việc này chạy bằng vòng nền của Kiot (như vòng gửi chứng từ), không bằng việc nền của lõi: một lượt của việc nền lõi là một giao dịch nên không chốt được từng cửa hàng.

### 6.3 Vòng đời

```mermaid
stateDiagram-v2
  [*] --> DangMo: tạo xong
  DangMo --> DinhChi: có lý do
  DinhChi --> DangMo: mở lại
  DinhChi --> LuuTru: không còn việc dở
  LuuTru --> DinhChi: lấy lại
```

| Việc | Đang mở | Đình chỉ | Lưu trữ |
|---|---|---|---|
| Xem, in lại, xuất | được | được | chỉ quản chuỗi |
| Mở ca, bán mới, đơn online mới | được | không | không |
| Đóng ca đang mở, đếm tiền | được | được | không còn ca |
| Xác nhận hoặc huỷ đơn chờ tiền | được | được | không còn đơn |
| Nhận đơn đã bán lúc mất mạng trước khi đình chỉ | được | được, vào diện duyệt | không |
| Trả hàng của khách | được | Q-L1-3 | không |
| Gửi chứng từ sang Kế toán | được | **vẫn gửi cho hết** | phải hết mới cho lưu trữ |
| Kéo danh mục từ Kế toán | được | dừng | dừng |
| Khoá API ghi | được | không | không |
| Chuyển vào cửa hàng | được | được, có dải báo | không |

Ba trục độc lập: vòng đời, trạng thái chuyển từ Open POS, kết nối Kế toán. Tắt Kế toán không làm đình chỉ cửa hàng. Đình chỉ không làm mất chứng từ chờ gửi.

## 7. Việc nền ở 10.000 cửa hàng

| Việc | Đề xuất | Thuộc |
|---|---|---|
| Kéo danh mục, kéo đơn | mỗi cửa hàng có `hen_keo` (lần kéo kế tiếp); mỗi lượt chỉ lấy số nơi tới hẹn, có giữ chỗ; nơi không đổi thì giãn hẹn | lane L3 viết, L1 đưa yêu cầu |
| Chờ nhau theo nhóm 5 | một bể chạy có giới hạn, xong nơi nào lấy nơi kế tiếp | lane L3 |
| Công bằng | giới hạn số chứng từ mỗi lượt một cửa hàng; xếp theo lần chạy gần nhất | lane L3 |
| Đồng hồ mỗi giờ | phát gộp một câu ghi; chỉ phát cho đơn vị có việc đăng ký | lõi, CORE-7 |
| Nhắc hoá đơn | đổi từ "mọi cửa hàng mỗi giờ" sang "cửa hàng có chứng từ chưa có hoá đơn" | Kiot |
| Tình trạng cho CH01 | một việc nền ghi bảng tình trạng theo lượt; màn không đi từng cửa hàng | Kiot |
| Kết nối cơ sở dữ liệu | tách hạn mức cho việc nền và cho người dùng; đo rồi mới đổi số 10 | lõi và vận hành |

Phân biệt ba phép thử: (1) tạo và liệt kê 10.000 cửa hàng; (2) nhiều cửa hàng bán cùng lúc; (3) dồn việc sau khi Kế toán tắt rồi bật. Xong phép thử (1) chưa nói gì về (2) và (3).

## 8. PR theo thứ tự

### 8.1 Lên open-backend

| PR | Hợp đồng đề xuất | Xong khi |
|---|---|---|
| **CORE-1** Nhóm đơn vị | bảng `tenant_groups`, `tenant_group_units`, `tenant_group_members`; hàm `memberTenants(tx, groupId, scope, cursor)`; action `core.group.get`, `core.group.unit.*`, `core.group.member.list`, `.move` | 2 nhóm không thấy nhau; một cửa hàng không vào hai nhóm; chặn vòng; danh sách 10.000 phân trang không trùng, không sót |
| **CORE-2** Một người nhiều đơn vị | bảng `principals`, `principal_users`; định danh theo nơi phát + mã (LOI-MOI-C-1); action `core.tenant.mine` trả `[{tenantId, code, name, lifecycle, via}]`; `core.identity.link.start`, `.accept` (mã một lần, 24 giờ) | trùng email không tự nối; câu đọc chỉ trả đơn vị của chính người hỏi; đối chứng bỏ điều kiện thì ca phải đỏ |
| **CORE-3** Chuyển đơn vị | `core.tenant.switch({ tenantId })` ra kết quả như đăng nhập; đóng phiên cũ lý do `switched`; nhật ký ở cả hai đơn vị; cần phiên còn sống, không nhận khoá API | không có quyền trả 403 và phiên cũ còn; sau khi chuyển, phiên cũ 401; bắt buộc đổi mật khẩu thì không chuyển được |
| **CORE-4** Tạo đơn vị lúc đang chạy | hàm `createTenant(tx, { code, name, groupId, unitId, originRef, by }, seed)`; số lấy từ bộ đếm, kèm bước nâng bộ đếm lên trên số lớn nhất; `seed` chạy trong ngữ cảnh đơn vị mới; lý do hệ thống `core.tenant.provision`; quyền `tenants:create` mặc định không vai nào có | 50 lượt song song ra 50 số khác nhau; cùng `originRef` trả đơn vị cũ; seed lỗi thì không còn dòng nào; lệnh triển khai cũ dùng chung hàm này |
| **CORE-5** Vòng đời | cột `lifecycle`; kiểm ở mỗi yêu cầu cùng câu kiểm phiên; action khai `whenSuspended: 'allow'`, mặc định đọc được, ghi trả 423 `TENANT_SUSPENDED`; action `core.tenant.suspend`, `.reopen`, `.archive`; móc `canArchive` cho app báo việc dở | mọi action ghi chưa khai đều bị chặn; phiên đang mở bị chặn ở yêu cầu kế tiếp; việc nền vẫn chạy trừ khi khai dừng |
| **CORE-6** Giao quyền theo nhóm | bảng `group_role_grants`; `core.group.grant`, `.revoke`, `.preview`; tính quyền = vai ở đơn vị hợp với vai từ nhóm; không giao quyền người giao không có; vai chủ không giao theo nhóm | thu hồi có hiệu lực ở yêu cầu kế tiếp; chuyển vùng đổi quyền ngay; khác nhóm bị từ chối; có nhật ký |
| **CORE-7** Đồng hồ nhiều đơn vị | phát gộp; lịch khai được câu chọn đơn vị có việc | 10.000 đơn vị: có số đo trước và sau, không đổi kết quả |

Thứ tự: CORE-1 → CORE-2 → CORE-3; CORE-1 → CORE-4; CORE-5 độc lập; CORE-1 + CORE-2 → CORE-6; CORE-7 độc lập.

Trước khi mở PR lõi: xin một ADR ở open-backend, ghi rõ dùng lại D026-4 của Kế toán. Nhóm này chạm đăng nhập, quyền và tách dữ liệu nên cần người duyệt bảo mật. **Không có PR nào được viết trong đợt tài liệu này.**

### 8.2 Ở Kiot, không chờ lõi

| PR | Nội dung | Phụ thuộc | Xong khi, ca kiểm |
|---|---|---|---|
| P9-L1-01 | Khung menu nhiều khối, tìm màn Ctrl + K, nhãn bản thử | — | phần khác thêm màn không sửa khung; thu ngân không thấy mục quản trị |
| P9-L1-02 | Gắn màn người dùng, màn vai của lõi; xem quyền của tôi | P9-L1-01 | mời, khoá, gán vai; Kế toán quản thì 409 và màn nói rõ |
| P9-L1-03 | Nhật ký thay đổi CH08 (một cửa hàng) | P9-L1-01 | lọc, phân trang, che giá trị bí mật |
| P9-L1-04 | Khoá API: gắn action lõi, màn quản khoá, mô tả API | P9-L1-01 | khoá hiện một lần; thu hồi thì 401; cửa hàng khác 403 |
| P9-L1-05 | Mẫu in tem CH09, chọn mẫu, ba công tắc in mã vạch | lane L2A: in tem; lane L2B: mẫu phiếu | xoá mẫu đang dùng thì về mẫu còn lại; kích thước in khớp mẫu chuẩn |
| P9-L1-06 | Vật tư được bán lẻ trong nhóm không bán | lane L2A: nhóm hàng, cờ không được bán | mã ngoài nhóm bị từ chối; 501 mã bị từ chối |
| P9-L1-07 | Tin Zalo cho khách theo mẫu, nhà cung cấp giả | — | một đơn một tin; dừng sau ba lần lỗi |
| P9-L1-08 | Bảng điều khiển cửa hàng CH10 | lane L2A, L2B: số liệu | từng ô khớp số đếm tay |

### 8.3 Ở Kiot, chờ lõi

| PR | Nội dung | Phụ thuộc | Xong khi, ca kiểm |
|---|---|---|---|
| P9-L1-10 | Nâng lõi, khai vai hệ thống, duyệt quyền mới ở cửa hàng cũ | bản phát hành lõi có CORE-1…CORE-4 | mọi ca cũ vẫn đạt; vòng nền vẫn tìm được cửa hàng |
| P9-L1-11 | Văn phòng chuỗi, vùng CH05, danh sách CH01, tổng quan CH00 | P9-L1-10, CORE-1 | hai chuỗi không thấy nhau; 10.000 dòng phân trang thật, tổng khớp |
| P9-L1-12 | Tạo một cửa hàng CH03, chi tiết CH02, mẫu cửa hàng | P9-L1-11, CORE-4, lane L2B: danh mục lý do, hình thức thu | tạo 2 cửa hàng bằng màn thật; bán được ngay khi chưa nối Kế toán |
| P9-L1-13 | Ô chọn và chuyển cửa hàng, đăng nhập khi có nhiều cửa hàng | CORE-2, CORE-3 | vào đúng nơi, nơi kia bị từ chối; giỏ cũ không lẫn |
| P9-L1-14 | Giao quyền CH06 | CORE-6, P9-L1-13 | B05: giao, thu hồi, chéo chuỗi, có nhật ký |
| P9-L1-15 | Nạp từ tệp CH04, việc đang chạy CH07 | P9-L1-12 | B03: 10.000 dòng, ngắt, chạy tiếp, đúng 10.000; cùng khoá không thêm |
| P9-L1-16 | Đình chỉ, mở lại, lưu trữ | CORE-5 | đủ bảng mục 6.3, kể cả ca đang mở và chứng từ chờ gửi |
| P9-L1-17 | Áp cài đặt và vật tư cho nhiều cửa hàng; nhật ký cả chuỗi | P9-L1-11, P9-L1-15 | không quyền ở một nơi thì nơi đó không đổi, nơi khác vẫn đổi |
| P9-L1-18 | Thử 1, 2, 100, 1.000, 10.000 cửa hàng | P9-L1-15, CORE-7, lane L3: vòng kéo và gửi | báo cáo có máy, dữ liệu, p50, p95, p99, số lỗi; không kết luận năng lực bản thật |

B03, B04, B05 là mã ca kiểm trong brief của chủ dự án. B04 (không lẫn dữ liệu) chạy ở mọi PR của mục 8.3.

## 9. Kết quả kiểm kê nguồn

| Cách xử lý | Số năng lực | Gồm |
|---|---:|---|
| `ADAPT_CORE` | 15 | chuỗi, chuyển cửa hàng, tạo, vòng đời, quyền theo vùng, menu, API |
| `PORT` | 14 | áp cài đặt, vật tư, mẫu tem, nhật ký, bảng điều khiển, tin Zalo |
| `REUSE_EXISTING` | 10 | đổi mật khẩu, thương hiệu, đào tạo, nhật ký hoạt động. **Chưa chạy đối chiếu với nguồn này** |
| `UPSTREAM_FIX` | 1 | giữ và dọn nhật ký |
| `PROPOSE_NOT_APPLICABLE` | 8 | vỏ WordPress, WooCommerce, tài khoản đăng nhập cho khách, khoá danh mục tạm, cờ HTsoft, trang mẫu giao diện, kho tệp mẫu |
| `SOURCE_BLOCKED` | 10 | màn của plugin ngoài, gửi báo cáo email |
| **Tổng** | **58** | |

## 10. Rủi ro

| Rủi ro | Hệ quả | Cách giảm |
|---|---|---|
| Lõi chưa nhận bộ PR này | mọi màn chuỗi đứng lại | làm trước mục 8.2; chốt ADR sớm; không dựng bản tạm ở Kiot |
| Phân quyền theo nhóm sai | người vùng này thấy vùng kia | ca đối chứng ở mỗi PR; người duyệt bảo mật |
| Hai nguồn tên và mã cửa hàng | danh sách lệch | một hàm ghi cả hai; lệnh so hằng ngày |
| Đình chỉ làm kẹt chứng từ | thiếu doanh thu ở Kế toán | vòng gửi vẫn chạy; ca kiểm riêng |
| Giỏ hoặc đơn mất mạng lẫn cửa hàng | bán sai nơi | gắn mã cửa hàng trên máy; máy chủ so lại |
| Vòng nền nghẽn | danh mục cũ, chứng từ gửi chậm | mục 7, đo theo ba phép thử |
| Nhóm ở Kiot và ở Kế toán khác nhau | hai sơ đồ chuỗi | một mô hình ở lõi, mỗi lúc một nơi giữ. Đề xuất Kiot giữ tới khi Kế toán mở được cửa hàng, rồi chuyển một lần có epoch (câu V2-C-1 ở [21](21-DINH-DANH-VA-THAM-QUYEN.md#11-câu-hỏi-cho-chủ-dự-án)) |
| Thiếu mã plugin ngoài | sót việc nhân viên đang dùng | xin mã hoặc ảnh chụp trước khi cắt chuyển |
| Quyền mới chưa được duyệt ở cửa hàng cũ sau khi nâng lõi | màn mới báo không có quyền | bước duyệt trong P9-L1-10 |

## 11. Câu hỏi cho chủ dự án

| Mã | Câu hỏi | Repo đã có gì | Đề xuất | Hệ quả nếu chọn khác | Chặn |
|---|---|---|---|---|---|
| Q-L1-1 | Đưa nhóm đơn vị và "một người nhiều cửa hàng" vào **lõi** open-backend? | mô hình nhóm đã duyệt cho Kế toán (ADR-0022), chưa có mã | Có, sáu PR CORE-1 tới CORE-6 | Để ở Kiot thì nhanh hơn nhưng Kế toán phải làm lại và trái luật không có hệ danh tính thứ hai | **Có**, chặn mục 8.3 |
| Q-L1-2 | Mỗi chuỗi có một văn phòng chuỗi, là đơn vị không bán hàng? | ADR-0022 có `ho_tenant_id` | Có | Không có thì phải thêm kiểu luật tách dữ liệu mới, rủi ro hơn | **Có**, chặn CORE-1 |
| Q-L1-3 | Khi đình chỉ, khách còn trả hàng được không? | chưa có luật | Không cho ở cửa hàng đó; quản chuỗi mở lại nếu cần. Ca đang mở vẫn đóng được, chứng từ vẫn gửi hết | Cho trả hàng thì két còn biến động sau khi đình chỉ | Chặn P9-L1-16 |
| Q-L1-4 | Quản vùng vào cửa hàng để xem hay được sửa? | chuẩn nền: quản vùng không mở hết sổ; ghi luôn trong một cửa hàng | Mặc định chỉ xem; muốn sửa thì giao thêm vai quản lý ở nơi đó | Cho sửa ngay thì một người đổi được nhiều nơi | Chặn P9-L1-14 |
| Q-L1-5 | Ai được tạo cửa hàng? | chưa có | Chỉ quản chuỗi, có xác thực lại khi tạo hàng loạt | Rộng hơn thì khó kiểm số cửa hàng | Không |
| Q-L1-6 | Khuôn mã cửa hàng? | chuẩn: 3 tới 30 ký tự, chữ thường, số, gạch ngang, bắt đầu bằng chữ. Lõi nhận rộng hơn. Hệ cũ dùng mã số như `8004` (QT:`database/class-tgs-database.php:2801`) | Theo chuẩn; mã cũ lưu ở cột riêng để tra | Dùng mã số thì lệch chuẩn liên thông | Chặn P9-L1-12 |
| Q-L1-7 | Mã của cửa hàng đã lưu trữ có dùng lại không? | mã là duy nhất cả bản cài | Không dùng lại | Dùng lại thì tra cứu cũ lẫn hai cửa hàng | Không |
| Q-L1-8 | Giữ nhật ký bao lâu? | hệ cũ 180 ngày; lõi chưa có lịch dọn | Giữ ít nhất 24 tháng trong máy, sau đó chuyển kho lưu | Ngắn hơn thì khó tra khi tranh chấp; dài hơn thì tốn chỗ | Không |
| Q-L1-9 | Bỏ hẳn nối WooCommerce? | hệ cũ có đẩy mặt hàng và tồn | Bỏ; nơi nào cần thì nối qua API | Giữ thì thêm một mảng phải nuôi | Không |
| Q-L1-10 | Duyệt bỏ 8 mục ở mục 9? | 28/12/2026 đã duyệt bỏ nhóm HTsoft ở open-pos | Duyệt | Không duyệt thì chuyển sang `PORT` và thêm PR | Không |
| Q-L1-11 | Xin được mã hoặc ảnh chụp của plugin ngoài không? | menu có, mã không | Ưu tiên: nhân viên, cây chi nhánh, phân quyền, email báo cáo | Không có thì không so được đủ việc cũ | Không |
| Q-L1-12 | Nhật ký và dữ liệu riêng của một cửa hàng có cần khôi phục lẻ không? | sao lưu hiện là cả bản cài | Chưa làm ở P9 | Cần thì thành một phase riêng | Không |

Không hỏi lại: một cửa hàng = một đơn vị; chuỗi = nhiều đơn vị; một cửa hàng ↔ một đơn vị Kế toán; Kế toán tắt vẫn bán.
