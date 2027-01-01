# P9: nghiệm thu, tải 10.000 cửa hàng, bảng điểm

<!-- [2027-01-01 11:16 AM Johnny Chu - Chu Hoàng Anh] P9-0 — bảng B01–B18, ba bài tải, bảng điểm, cổng S0–S4, vòng học -->

**Hôm nay chưa bài nào của P9 đạt.** P9 mới có tài liệu và kiểm kê. Mọi mục dưới đây là NOT RUN hoặc BLOCKED.

Ba từ dùng nghiêm trong trang này: *có mã* không phải *đã chạy*; *đã chạy* không phải *đã nghiệm thu*. Chạy với bản giả lập không tính là chạy với hệ thật.

Viết tắt nguồn như ở [50-KIEN-TRUC-MODULE.md](50-KIEN-TRUC-MODULE.md): `K` = `open-kiot@ee2f480e`, `B918` = `open-backend@61c9c79c` (v0.9.18), `Bm` = `open-backend@09b3909a` (main), `T` = `open-ketoan@ba72e998`.

## 1. Lệnh đang có

Đã đối chiếu `K:package.json` và thư mục `tools/`. Cột cuối là việc đã làm trong đợt này.

| Lệnh | Kiểm gì | Đợt này |
|---|---|---|
| `pnpm typecheck` | Kiểu dữ liệu | NOT RUN (worktree chưa cài gói) |
| `pnpm test` | Lint rồi toàn bộ test, tuần tự, cần PostgreSQL thật qua `TEST_DATABASE_URL` | NOT RUN |
| `pnpm e2e:web` | Thao tác thật trên trình duyệt | NOT RUN |
| `pnpm selfcheck` | Tài liệu bắt buộc, ca tiền mẫu, luật mã | **PASS 70/70** |
| `pnpm kiem-loi` | Gói lõi đúng bản ghim, đúng mã băm | NOT RUN |
| `pnpm diem-pos` | Bảng điểm máy bán khớp bằng chứng | NOT RUN |
| `node tools/kiem-nang-luc-quan-tri.mjs` | Kiểm kê quản trị cửa hàng | **PASS**: 748 / 748 mục, 2.205 / 2.205 hàm đã gán, 0 lỗi |
| `node tools/so-migration.mjs` | Số migration kế tiếp | **FAIL**: chỉ nhận dải 0200–0299 |
| `pnpm exec bizcity module check / pack / verify` | Manifest và gói module | PASS với manifest mẫu ở thư mục nháp |
| `standard-check`, `spine-check`, `users-check`, `failure-check` ở `../bizcity-platform/tools/` (cách gọi: `AGENTS.md:45-46`) | Chuẩn chung, trục chứng từ, người dùng, bản đồ lỗi | NOT RUN |
| `pnpm exec bizcity-evidence run --kind acceptance -- <lệnh>` | Chạy lệnh và ghi biên nhận | NOT RUN |

Repo **chưa có CI chạy test**. Mọi lượt chạy là trên máy cục bộ. Lượt trọn bộ gần nhất có biên nhận là `20261228T173624496Z-5a3847f94b38f63d`: 2.042 / 2.042 ca đạt, commit 34027ac5, lõi 0.9.17. Lượt đó **cũ hơn** main và lõi 0.9.18 hôm nay, nên S1 phải chạy lại trước khi lấy làm mốc.

## 2. Bảng nghiệm thu B01–B18

"Ca mới" nghĩa là phải viết, hôm nay chưa có. Môi trường: **Máy** = máy phát triển với PostgreSQL 16; **Đo** = máy đo tải riêng (Q-KT-8); **Thật** = Kế toán bản thử nghiệm thật, không phải giả lập.

| Mã | Nội dung | Cách đo và lệnh | Dữ liệu | Môi trường | Đạt khi | Hôm nay và lý do |
|---|---|---|---|---|---|---|
| B01 | Kiểm kê đủ nguồn | `node tools/kiem-nang-luc-quan-tri.mjs` | 748 mục bề mặt, 2.205 hàm của TSM@1a5050ff | Máy | Thoát 0, 0 mục chưa phủ. Muốn nói "đủ toàn nguồn" thì thêm 0 `SOURCE_BLOCKED` | **BLOCKED** ở mức toàn nguồn: 46 mục menu thuộc plugin không có mã nguồn, 20 năng lực `SOURCE_BLOCKED`. Lệnh kiểm phủ đã thoát 0 |
| B02 | Hành vi tương đương | `pnpm test`, `pnpm e2e:web`, biên nhận gắn vào từng năng lực | Ca đối chứng lấy từ nguồn | Máy | Mọi năng lực áp dụng có lượt chạy đạt; mục đã có sẵn cũng phải chứng minh | **NOT RUN**: 0 năng lực có bằng chứng |
| B03 | Tạo 10.000 cửa hàng | Ca mới: nhập tệp 10.000 dòng bằng job, dừng tiến trình giữa chừng ở 3 mốc, chạy lại cùng khoá; đếm tenant, mã trùng, dòng lỗi | Mã, tên sinh giả; có 1% dòng sai cố ý | Máy, rồi Đo | Đúng số dòng hợp lệ, 0 trùng, dòng sai có lý do, chạy lại không tạo thêm | **BLOCKED**: lõi chưa có cách tạo cửa hàng từ ứng dụng (U-1) |
| B04 | Cách ly dữ liệu | Ca mới: với **mỗi** action, màn, tệp xuất, job, tìm kiếm, tệp đính kèm: cửa hàng A gọi bằng mã của B. Thêm `SELECT` thẳng bằng vai chạy | 2 cửa hàng có dữ liệu cùng mã; sau đó 100 | Máy | 0 dòng chéo. Danh sách action lấy từ manifest, thiếu ca nào thì đỏ ca đó | **NOT RUN** cho P9. Kiot có ca hai cửa hàng ở nhiều test hiện có, chưa phủ tự động theo danh sách action |
| B05 | Quyền văn phòng / vùng / cửa hàng | Ca mới: ma trận vai × phạm vi × thao tác, gồm ca bị từ chối và ca thu quyền giữa phiên | 1 chuỗi, 3 vùng, 9 cửa hàng, 1 chuỗi khác | Máy | Mọi ô đúng; cấp và thu đều có nhật ký | **BLOCKED**: lõi chưa có người dùng nhiều cửa hàng và phạm vi chuỗi (U-2, U-3) |
| B06 | Nối cửa hàng, dữ liệu cũ | Ca mới: nối, nối lại, thu, đổi khoá, nối sai đích, nối trùng | 2 cửa hàng, 2 đơn vị Kế toán | Máy, rồi Thật | Sai hoặc trùng thì từ chối; cửa hàng cũ giữ đúng đơn vị và sổ | **NOT RUN**: hợp đồng nối của P9 chưa chốt |
| B07 | Đồng bộ, gửi lại | Ca mới: gửi lại 100 lần cùng khoá cùng phiên bản; cùng phiên bản khác nội dung; mất phản hồi; khởi động lại | 2 cửa hàng | **Thật** | Đếm đơn, chứng từ, bút toán, phiếu thu ở hai đầu không tăng; khác nội dung thì bị chặn | **NOT RUN** cho hai cửa hàng. Đã có bộ 10 ca với Kế toán thật cho một cửa hàng, từng chạy tay 8/8, không có mã lượt chạy (tệp 40, mục 2.5) |
| B08 | Kế toán tắt rồi bật | Ca mới: tắt Kế toán, bán, bật lại, đối soát; một cửa hàng lỗi liên tục | 10 cửa hàng, 1 cửa hàng hỏng | Máy, rồi Thật | Bán không chậm đi; gửi đủ; 9 cửa hàng kia không bị chậm; số đơn và tiền khớp | **NOT RUN** cho nhiều cửa hàng |
| B09 | Ngày cửa hàng, nguồn bán lẻ | Ca mới theo `BIZCITY-RETAIL-SOURCE-v1` | 2 cửa hàng, có đơn tới muộn | **Thật** | Không ghi sổ trước khi đóng ngày trong phạm vi áp dụng; đơn muộn theo chính sách | **BLOCKED**: hợp đồng còn bản nháp, tự ghi "chưa có mã" (`T:docs/contracts/BIZCITY-RETAIL-SOURCE-v1.md`) |
| B10 | Luật tiền, thuế, kho, mua, trả, quỹ | `pnpm selfcheck`, `pnpm test`; thêm ca mẫu từ TSM cho từng luật | Ca mẫu có kết quả tính tay | Máy | Mọi luật có ca đạt, ca từ chối và ca biên; Kiot không tự tính sổ | **NOT RUN** cho luật của P9. Ca mẫu tiền của máy bán đạt trong lượt 70/70 |
| B11 | Tải 10.000 cửa hàng | Mục 3 | Mục 3.2 | **Đo** | Đạt mục tiêu chủ dự án đã duyệt, có hồ sơ máy và dữ liệu | **BLOCKED**: chưa có công cụ tạo tải, chưa có máy đo, chưa duyệt mục tiêu |
| B12 | Nâng cấp, chuyển đổi | Ca mới: chạy thử, sao lưu, migration, khôi phục, đối chiếu trước và sau | Bản sao đã ẩn danh của một cửa hàng | Máy | Số giao dịch và tổng tiền khớp; mỗi thời điểm chỉ một nơi ghi; khôi phục được | **NOT RUN**. Lõi không có quay lui module, nên khôi phục là bắt buộc |
| B13 | Thao tác thật trên màn | `pnpm e2e:web` | 2 cửa hàng, sau đó 100 | Máy | Mọi thao tác quản trị chính chạy từ màn, máy chủ thật | **NOT RUN**: chưa có màn |
| B14 | Đúng khung lõi | `pnpm selfcheck`, `standard-check`, `spine-check`, `users-check` | Mã P9 | Máy | Tất cả đạt, không miễn trừ quá hạn | **NOT RUN** cho P9. `pnpm selfcheck` đạt trên mã hôm nay, nhưng chưa quét `modules/*` |
| B15 | Vòng học từ lỗi | `failure-check`, `silk.mjs gate` | Lỗi thật gặp khi làm | Máy | Mỗi lỗi có ca tái hiện và được nối với luật | **NOT RUN** |
| B16 | Một repo, một bản cài | Ca mới: cài sạch, bán và quản trị; không có PHP / WordPress. Chạy lại trọn bộ test máy bán | CSDL rỗng | Máy sạch | Cài một lần là chạy; điểm máy bán không giảm | **NOT RUN** |
| B17 | Module độc lập | Phép đo đồ thị ở tệp 50 mục 2, đưa thành luật; `bizcity module check` | Mã thật | Máy | Module mới: 0 import nội bộ, 0 vòng, 0 ghi bảng chéo. `kiot`: không xấu hơn mốc | **NOT RUN** cho module mới. `kiot` hôm nay **không đạt**: 21 thư mục trong một cụm vòng, 5 bảng ghi chéo |
| B18 | Vòng đời module | `bizcity module pack`, `verify`, `install`, `enable`, `disable`; thiếu phụ thuộc; sai phiên bản | Ứng dụng sạch và Kiot | Máy | Từng bước đạt, tắt module mới mà quầy vẫn bán | **BLOCKED** ở phần quay lui (lõi không có, U-8). Phần còn lại NOT RUN |

Luật đọc bảng:

- Ca bị bỏ qua, ca cố ý ghi "chưa đạt" không tính là đạt.
- Mỗi lượt ghi: commit, phiên bản lõi, lệnh đúng nguyên văn, mã thoát, máy, giờ chạy. Thiếu một mục thì không tính.
- Đổi mã hoặc đổi lõi trong phạm vi của một bài thì kết quả cũ của bài đó hết hiệu lực.

## 3. Kế hoạch tải

Mã hôm nay viết cho một chuỗi vừa. Đọc mã đã thấy vài chỗ chắc chắn chậm ở 10.000 cửa hàng. Đây là **số suy từ mã**, chưa đo.

| Chỗ | Mã | Hệ quả ở 10.000 cửa hàng |
|---|---|---|
| Gửi Kế toán: mỗi 3 giây lấy 5 cửa hàng, mỗi cửa hàng tối đa 100 chứng từ | `K:apps/api/src/ke-toan/gui.ts:127`, `:132`, `:22` | Nhiều nhất khoảng 1,7 cửa hàng mỗi giây. Đi hết 10.000 cửa hàng mất **khoảng 100 phút** |
| Kéo trạng thái về: mỗi phút đi lần lượt mọi cửa hàng, 5 cửa hàng một nhóm | `K:apps/api/src/ke-toan/keo-ve.ts:100-108` | 2.000 nhóm. Mỗi nhóm quá 30 mili giây là một vòng không kịp trong một phút |
| Chọn cửa hàng tới lượt: cửa hàng **chưa từng gửi được** đứng đầu | `K:apps/api/src/ke-toan/hang-doi.ts:49` | Nhiều cửa hàng mới nối mà cùng hỏng thì có thể chiếm lượt của cửa hàng khoẻ. Phải có ca đo |
| Gửi thông báo Zalo: 5 cửa hàng mỗi 5 giây | `K:apps/api/src/bao-zalo/gui.ts:74`, `:79` | Nhiều nhất 1 cửa hàng mỗi giây. Cả chuỗi cùng có tin thì hơn 2 giờ mới hết một vòng |
| Kết nối CSDL: cố định 10 mỗi tiến trình | `B918:platform/src/db/client.ts:40` | Bán hàng, màn quản trị và việc nền tranh 10 kết nối |
| Giao sự kiện: 100 việc cũ nhất, chung mọi cửa hàng | `B918:platform/src/core/events.ts:309-310` | Một cửa hàng dồn nhiều việc làm cửa hàng khác phải chờ |
| Đồng hồ giờ và ngày: ghi cho mọi cửa hàng trong một giao dịch | `B918:platform/src/core/events.ts:496-511` | Một giao dịch ghi ít nhất 10.000 dòng mỗi mốc |

Ba bài đo **tách riêng**. Trộn ngay từ đầu thì hỏng mà không biết hỏng ở đâu. Chỉ sau khi cả ba đạt mới chạy bài hỗn hợp.

### 3.1 Ba bài

| | T1: Tạo và liệt kê | T2: Nhiều cửa hàng bán cùng lúc | T3: Dồn đồng bộ và hồi phục |
|---|---|---|---|
| Câu hỏi | Văn phòng tạo, tìm, lọc, chuyển cửa hàng có nhanh không? | Quầy có chậm đi khi cả chuỗi cùng bán không? | Kế toán tắt vài giờ rồi bật: bao lâu gửi hết, có cửa hàng nào bị bỏ quên không? |
| Việc | Nhập tệp; danh sách, tìm, lọc theo vùng và trạng thái, trang đầu và trang sâu; chuyển cửa hàng; khoá hàng loạt | Tính tiền, xác nhận đơn, thu tiền, trả hàng, xem tồn | Tắt Kế toán, tích hàng đợi, bật lại; 1% cửa hàng hỏng lâu; dừng tiến trình giữa chừng |
| Đo ở máy chủ | p50 / p95 / p99 từng thao tác; dòng mỗi giây khi nhập | p50 / p95 / p99 xác nhận đơn; đơn mỗi giây; chờ kết nối; khoá CSDL | Chứng từ mỗi giây; tuổi việc cũ nhất theo **từng** cửa hàng; thời gian xả hết |
| Đúng sai | Đúng số cửa hàng, 0 trùng | Tồn và tiền khớp đơn; 0 đơn trùng | Số chứng từ và tiền hai đầu khớp; 0 trùng |
| Chờ | U-1, U-2 | Chỉ cần nhiều tenant. Có thể dựng tenant bằng lệnh triển khai để đo sớm | Kế toán giả lập cho bài tải; Kế toán thật cho B07, B08 |

T2 chạy được sớm nhất và quan trọng nhất với quầy. Nên làm đầu tiên.

### 3.2 Hồ sơ dữ liệu và công thức

Con số dưới là **giả định để dựng bài**, chưa phải số thật của cửa hàng nào. Chủ dự án sửa lại theo thực tế (Q-KT-9).

| Nhóm cửa hàng | Tỷ lệ | Đơn mỗi ngày |
|---|---:|---:|
| Nhỏ | 80% | 50 |
| Vừa | 18% | 200 |
| Lớn | 2% | 800 |
| **Trung bình** | | **92** |

Công thức, với `N` là số cửa hàng, `d` là đơn mỗi ngày, `h` là tỷ lệ đơn rơi vào giờ cao điểm, `k` là hệ số dồn trong giờ đó:

| Đại lượng | Công thức | N = 10.000, d = 92, h = 15%, k = 2 |
|---|---|---:|
| Đơn mỗi ngày | `N × d` | 920.000 |
| Đơn mỗi giây lúc cao điểm | `N × d × h × k ÷ 3.600` | khoảng 77 |
| Dòng ghi mới mỗi ngày | `N × d × r`, với `r` là số dòng mỗi đơn | khoảng 10 triệu nếu `r` = 11 |
| Kết nối CSDL bận khi bán | đơn mỗi giây × thời gian giữ kết nối mỗi đơn | 50 ms: khoảng 4; 150 ms: **khoảng 12, vượt 10** |
| Thời gian một vòng gửi Kế toán | `N ÷ (5 ÷ 3 giây)` | khoảng 6.000 giây |
| Dung lượng | `Σ số dòng × byte mỗi dòng`, byte đo bằng `pg_total_relation_size` | UNKNOWN, đo ở nấc 100 rồi nhân lên |

`r` = 11 gồm đơn, 3 dòng hàng, khoảng 1 dòng thu tiền, 3 dòng kho, 1 việc gửi Kế toán, 2 sự kiện. Phải đếm lại bằng mã ở nấc 1.

Nhận xét: tổng số chứng từ mỗi ngày không lớn so với sức gửi lý thuyết. Vấn đề là **mỗi cửa hàng phải chờ lâu mới tới lượt**. Vì vậy T3 phải đo tuổi việc theo từng cửa hàng, không chỉ đo tổng.

Ba bộ dữ liệu:

| Bộ | Nội dung | Dùng cho |
|---|---|---|
| Mỏng | 10.000 cửa hàng, mỗi cửa hàng 100 mặt hàng, 10 đơn | T1, T3 |
| Dày | 10.000 cửa hàng, 7 ngày bán theo bảng trên (khoảng 6,4 triệu đơn, 71 triệu dòng) | T2, báo cáo |
| Lệch | Như "dày", thêm 1 cửa hàng có lượng gấp 100 lần cửa hàng lớn | Công bằng, kế hoạch truy vấn |

Mọi dữ liệu là sinh giả có hạt giống cố định. Không dùng dữ liệu khách thật.

### 3.3 Mục tiêu đề xuất, CHỜ CHỦ DỰ ÁN CHỐT

Chưa số nào dưới đây được duyệt hay được đo.

| Thao tác | p50 | p95 | p99 | Lỗi |
|---|---:|---:|---:|---:|
| Xác nhận đơn tại quầy (ở máy chủ) | 100 ms | 300 ms | 800 ms | 0 đơn mất hoặc trùng; lỗi kỹ thuật ≤ 0,1% |
| Danh sách, tìm, lọc cửa hàng | 100 ms | 400 ms | 1 giây | ≤ 0,1% |
| Chuyển cửa hàng | 150 ms | 500 ms | 1 giây | 0 lần vào nhầm |
| Mở báo cáo chuỗi trong ngày | 500 ms | 2 giây | 5 giây | ≤ 0,1% |

| Việc nền | Mục tiêu đề xuất |
|---|---|
| Nhập 10.000 cửa hàng | ≤ 30 phút, tính cả một lần ngắt |
| Từ lúc bán tới lúc gửi Kế toán, ngày thường | 95% cửa hàng ≤ 5 phút; không cửa hàng khoẻ nào quá 15 phút |
| Kế toán tắt 4 giờ | Xả hết ≤ 2 giờ sau khi bật lại |
| Công bằng | Cửa hàng khoẻ chờ lâu nhất ≤ 3 lần mức giữa; 1% cửa hàng hỏng không làm mức này xấu quá 20% |
| Bán khi đang xả hàng đợi | p95 xác nhận đơn tăng không quá 20% |
| Kết nối CSDL | Chờ kết nối p95 ≤ 20 ms; không lúc nào hết kết nối quá 5 giây |

Với mã hôm nay, mục tiêu "95% ≤ 5 phút" **không thể đạt** ở 10.000 cửa hàng, vì một vòng gửi mất khoảng 100 phút. Phải sửa vòng gửi trước nấc 1.000, không chờ tới nấc cuối mới phát hiện.

Mốc so sánh duy nhất đã được duyệt là của riêng lõi: p95 ≤ 50 ms, p99 ≤ 100 ms với 4 luồng trên 10.000 dòng; lượt đo đầu trên máy chuẩn không đạt (p95 65,3 ms). Xả 1.000 sự kiện sau 10 giây ngắt: mục tiêu ≤ 60 giây, đo được 11,7–24 giây (`Bm:docs/trust/stability-properties.json`, mục PS-01 và PS-03). Hai số này **không** nói gì về Kiot hay về 10.000 cửa hàng.

### 3.4 Các nấc và điều kiện dừng

| Nấc | Mục đích | Lên nấc sau khi |
|---:|---|---|
| 1 | Mốc nền: đếm dòng mỗi đơn, thời gian giữ kết nối, kế hoạch truy vấn | Có số nền, lặp 3 lượt lệch ≤ 15% |
| 2 | Cách ly | B04 đạt, 0 dòng chéo |
| 100 | Chỗ tăng theo số cửa hàng; đo byte mỗi dòng | p95 không quá 1,5 lần nấc 1 với cùng tải mỗi cửa hàng |
| 1.000 | Công bằng, kết nối, việc nền | Mọi mục tiêu đạt; ngoại suy lên 10.000 còn dư ≥ 30% |
| 10.000 | Bài chính thức | 3 lượt liên tiếp đạt |

**Dừng ngay và không lên nấc** khi gặp một trong các điều sau:

1. Có một dòng dữ liệu chéo cửa hàng.
2. Mất đơn, trùng đơn, lệch tiền hoặc tồn.
3. Lỗi kỹ thuật quá 1% trong 1 phút.
4. Tuổi việc cũ nhất tăng đều trong 15 phút khi tải không tăng.
5. Hết kết nối quá 30 giây, hoặc đĩa còn dưới 20%.
6. Câu truy vấn chính quét toàn bảng có nhiều hơn 100.000 dòng.

Mỗi lượt: làm nóng 5 phút, đo 30 phút. Nấc 10.000 chạy thêm một lượt 8 giờ. Báo cả ba lượt, không chọn lượt đẹp. p99 chỉ báo khi có ít nhất 1.000 mẫu.

### 3.5 Số phải thu ở mỗi lượt

- Thao tác: số mẫu, p50 / p95 / p99, số lỗi theo mã.
- CSDL: kết nối đang dùng và đang chờ, khoá, câu chậm nhất từ `pg_stat_statements`, `EXPLAIN (ANALYZE, BUFFERS)` của 10 câu chính bằng **đúng vai chạy** (vai quản trị bỏ qua luật cách ly nên kế hoạch sẽ khác).
- Việc nền: độ sâu, tuổi việc cũ nhất theo từng cửa hàng, số lần thử lại, việc chết.
- Máy: CPU, bộ nhớ, đĩa của tiến trình và của PostgreSQL.
- Hồ sơ: máy, hệ điều hành, phiên bản PostgreSQL và Node, cấu hình, commit, bản lõi, hạt giống dữ liệu.

### 3.6 Công cụ

| Công cụ | Dùng được gì | Không đủ chỗ nào |
|---|---|---|
| `Bm:tools/do-hieu-nang.mjs` | Thời gian khởi động, p50 / p95, bộ nhớ của một ứng dụng đã cài; so với bản trước | Gửi yêu cầu **lần lượt**, không đo đồng thời |
| `Bm:packages/platform/test/_stab-load.mjs` và hai bài PS-01, PS-03 | Mẫu cách viết ngân sách, máy chuẩn, bài ngắt và hồi phục | Đo lõi, không đo Kiot |
| `/metrics` của lõi | Số đo khi chạy, mở khi đặt `METRICS_TOKEN` (`K:apps/api/src/server.ts:68`) | Chưa có tuổi việc theo cửa hàng của hàng đợi Kiot |
| Trình soi của lõi | Xem câu truy vấn của một yêu cầu | Không phải công cụ tải |

Chưa repo nào có công cụ tạo tải đồng thời nhiều cửa hàng. Cần thêm: bộ sinh dữ liệu có hạt giống, bộ tạo tải nhiều cửa hàng, bộ gom số và so ngân sách. Dùng lại khuôn `bizcity_perf_budget@1` nếu đủ chỗ, thiếu thì đề nghị lõi mở rộng.

## 4. Bảng điểm

### 4.1 Hai bảng, không cộng vào nhau

| | Máy bán (đã có) | Quản trị cửa hàng (P9) |
|---|---|---|
| Nguồn | `open-pos@104b3075` | `open-pos-backend@1a5050ff` |
| Công cụ | `tools/diem-pos.mjs` | `tools/kiem-nang-luc-quan-tri.mjs` |
| Kết quả | `docs/nghiem-thu/POS-PARITY.md`, `pos-parity-summary.json` | `docs/nghiem-thu/BACKEND-PARITY.md`, `backend-parity-summary.json` |
| Điểm | 1.183 / 1.281 (92,3%), lượt 28/12 | **0** năng lực đã chạy |

Mục ở bảng máy bán đạt rồi **không** tự tính điểm cho bảng P9. Phải chạy đối chiếu với nguồn TSM.

### 4.2 Chỉ số

| Chỉ số | Công thức | Trạng thái công cụ |
|---|---|---|
| Phủ bề mặt | mục có ít nhất một năng lực ÷ tổng mục | Có |
| Phủ hàm | hàm nằm trong tệp đã gán ÷ tổng hàm. Đếm theo **tệp**, nên chỉ là ước lượng trên | Có |
| Tương đương đã chạy | năng lực có trạng thái đã chạy **và** có bằng chứng ÷ năng lực áp dụng | Có, nhưng chưa đối chiếu bằng chứng với lượt chạy thật |
| Tách có mã / có test / đã chạy / đã nghiệm thu | đếm theo trạng thái | Một phần: chưa có trạng thái "có test" |
| Đề xuất bỏ | đếm, kèm lý do, tách "chờ duyệt" và "đã duyệt" | Có: `owner_approved` ghi người và ngày duyệt |
| Quy mô | số cửa hàng tạo được, đã nối, lỗi, trùng; nấc tải cao nhất đã đạt | Cần thêm |
| Tích hợp | số cửa hàng nối thật, gửi lại, trùng, lệch, tuổi việc; tách giả và thật | Cần thêm |
| Module độc lập | theo từng module: 12 cổng PM, mỗi cổng PASS / FAIL / BLOCKED / NOT RUN | Cần thêm |
| Mã dính nhau | số thư mục trong vòng, import chéo, bảng ghi chéo. Mốc: 21 / 363 / 5 | Cần thêm (KT-0.4) |
| Vòng học | lỗi → ca tái hiện → luật → lần dùng lại | Lấy từ công cụ platform |

Công thức đích, theo brief:

- Phủ kiểm kê = mục đã có cách xử lý ÷ tổng mục nguồn.
- Tương đương = năng lực đã chạy đạt ÷ (năng lực áp dụng + **đề xuất bỏ chưa được duyệt**).

Công cụ tính đúng cách này: mẫu số hôm nay là 233, gồm cả mục thiếu nguồn và mục đề xuất bỏ. Chỉ trừ mục có `owner_approved`.

Không lấy trung bình các chỉ số. Trượt cách ly dữ liệu hoặc trượt cổng sổ thì cả bảng ghi **NO-GO**, dù các phần khác đạt bao nhiêu.

### 4.3 Khi nào cập nhật

| Lúc | Ai | Việc |
|---|---|---|
| PR của lane | Lane | Sửa dòng năng lực của mình trong `kiem-ke/nang-luc-<lane>.jsonl`, chạy với `--lane` |
| Gộp vào main | Điều phối | Chạy `--write`, commit hai tệp sinh ra |
| Sau lượt test có biên nhận | Điều phối | Gắn mã lượt chạy vào `evidence` |
| Nguồn TSM đổi | Điều phối | Kiểm kê lại ở commit mới, ghi chênh; không sửa số cũ bằng tay |

## 5. Cổng S0–S4

Qua cổng khi **mọi** dòng đạt. Người duyệt qua cổng là chủ dự án.

| Cổng | Điều kiện đo được | Hôm nay |
|---|---|---|
| **S0** Kiểm kê | `kiem-nang-luc-quan-tri.mjs` thoát 0 (đã đạt). Mục không có mã nguồn có danh sách và quyết định. Chủ duyệt giấy phép dùng lại mã, danh sách đề xuất bỏ, bản đồ module. Các câu hỏi chặn S1 đã trả lời. Lệnh tạm dừng 28/12 được mở cho P9 | Chờ chủ dự án duyệt |
| **S1** Nền và 1 cửa hàng | Trọn bộ test xanh trên main với lõi 0.9.18, có biên nhận. KT-0.1, 0.3, 0.4, 0.5 xong. `so-migration.mjs` chạy được. Một module mới cài, tắt, bật, nâng trên CSDL sạch. Tạo 1 cửa hàng bằng cách chính thức của lõi. Hợp đồng ở tệp 50 mục 6.3 đã khoá. Khôi phục bản sao lưu một lần | NOT RUN |
| **S2** Lát dọc và 2 cửa hàng | 1 đơn, 1 phiếu thu, 1 đường lần vết từ quầy tới danh sách chờ của Kế toán thật; chưa ghi sổ sớm. B04 đạt với 2 cửa hàng. Người dùng chuyển đúng cửa hàng và bị từ chối ở cửa hàng kia. Kế toán tắt, quầy vẫn bán. T2 có số nền ở nấc 1 và 2 | BLOCKED: U-2; cần Kế toán bản thử nghiệm |
| **S3** Theo nhóm và theo nấc | Từng nhóm năng lực đạt B02, B10, B13. T1, T2, T3 đạt nấc 100 rồi 1.000. Module mới đạt PM-01…PM-08. Điểm máy bán không giảm | NOT RUN |
| **S4** Hệ thật | B07, B08, B09 với Kế toán thật. Đối soát khớp 100% số đơn và tiền, 7 ngày liền. Nấc 10.000 đạt 3 lượt. B12 đạt: chuyển đổi và khôi phục thử. Chủ dự án nghiệm thu trên cửa hàng thật | NOT RUN |

**NO-GO, không có ngoại lệ:**

1. Có một dòng dữ liệu chéo cửa hàng, ở bất kỳ nấc nào.
2. Kiot ghi sổ, hoặc chứng từ vào sổ khi cổng của Kế toán chưa cho.
3. Gửi lại mà sinh thêm chứng từ hoặc tiền.
4. Kế toán tắt mà quầy không bán được.
5. Không khôi phục được bản sao lưu.

Gặp một mục thì dừng gộp mã của nhóm đó, sửa, viết ca tái hiện, rồi chạy lại cổng từ đầu. Không đổi lấy điểm ở mục khác.

## 6. Silk, sổ lỗi, Open BA

Kiot đã có quy trình. P9 dùng đúng quy trình đó, không tạo sổ thứ hai.

| Lúc | Việc | Lệnh thật |
|---|---|---|
| Trước khi viết mã | Tìm luật đã có | `node ../bizcity-platform/tools/silk.mjs find "<ý>" --repo .` và `bizcity doctor --tim <từ khoá>` |
| Trước khi viết mã | Ghi phiếu đầu vào, commit **trước** mã | `node ../bizcity-platform/tools/silk.mjs intake start --repo . --task <MÃ> --ref <phiếu> --query "<ý>" --decision REUSE\|EVOLVE\|CREATE\|NO-OP` ; kết quả ở `docs/silk/intake/<MÃ>.json`, hướng dẫn ở `docs/silk/INTAKE-MAU.md` |
| Khi có lỗi thật | Ca tái hiện đỏ trước, sửa sau; ghi `docs/learning/obs-*.json` | `node ../bizcity-platform/tools/failure-check.mjs --repo . --report` |
| Khi nghiệm thu | Ghi biên nhận | `pnpm exec bizcity-evidence run --kind acceptance -- <lệnh>` |
| Mở PR | Dòng `Silk: …` trong mô tả; kiểm cổng | `node ../bizcity-platform/tools/silk.mjs gate --repo .` |

Áp cho P9:

- Một luật một chủ. Luật khung thuộc lõi; luật sổ, thuế thuộc Kế toán; luật bán lẻ thuộc Kiot (`docs/silk/retail.*`).
- Luật lấy từ TSM ghi nguồn: commit, tệp, dòng. Không ghi chi tiết riêng tư của nguồn vì repo này công khai.
- Nguồn có lỗi thì ghi là lỗi của nguồn, không chép sang.
- TSM đổi luật sau commit 1a5050ff thì mở phiếu bàn giao, không tự chép.
- Số sợi Silk không phải là điểm. Chỉ tính khi có ca chạy đạt và có nơi dùng lại.

Các lệnh Silk và sổ lỗi **chưa chạy** cho P9 trong đợt tài liệu này. Bản `bizcity-platform` nằm cạnh repo trên máy đang ở nhánh cũ (29/11/2026), chưa có `tools/silk.mjs`. Phải đưa về main (đã xem `832ed5f7`, có đủ lệnh) trước S1.

## 7. Câu hỏi cho chủ dự án

| Mã | Câu hỏi | Đề xuất | Hệ quả | Chặn gì |
|---|---|---|---|---|
| Q-KT-8 | Máy nào dùng để đo tải? | Một máy Linux riêng cho ứng dụng, một cho PostgreSQL, một cho bộ tạo tải; cấu hình gần máy thật. Không đo trên VPS đang phục vụ khách | Đo trên máy phát triển chỉ bắt được lỗi, không kết luận được sức tải | Chặn nấc 1.000 và 10.000, B11 |
| Q-KT-9 | Hồ sơ 80 / 18 / 2 và mục tiêu ở mục 3.3 có đúng thực tế không? | Lấy số đơn theo ngày của chuỗi đang chạy, chỉ số đếm, rồi chốt | Chốt thấp thì đạt dễ mà không có nghĩa; chốt cao thì tốn máy | Chặn chấm B11; không chặn viết công cụ |
| Q-KT-10 | Trễ gửi Kế toán bao lâu là chấp nhận được? | 95% cửa hàng ≤ 5 phút | Phải sửa vòng gửi ở Kiot trước nấc 1.000 | Chặn thiết kế T3 |
| Q-KT-11 | Lệnh tạm dừng 28/12 có mở cho P9 không? | Mở cho P9 từ S1, sau khi trọn bộ test xanh trên lõi 0.9.18 | Chưa mở thì P9 dừng ở tài liệu | Chặn S1 |
| Q-KT-12 | Có Kế toán bản thử nghiệm với 2 đơn vị cho S2 không? | Dựng một bản riêng, dữ liệu giả | Không có thì B07, B08, B09 mãi là BLOCKED | Chặn S2, S4 |
