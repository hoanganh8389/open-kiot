# P9: nghiệm thu, tải 10.000 cửa hàng, bảng điểm

<!-- [2027-01-01 11:16 AM Johnny Chu - Chu Hoàng Anh] P9-0 — bảng B01–B18, ba bài tải, bảng điểm, cổng S0–S4, vòng học -->

<!-- [2027-01-01 12:29 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — bốn bảng điểm không trộn, nấc tải theo V2, một bộ cổng S0–S5; kiểm lại nguồn ở commit mới -->

**Hôm nay chưa bài nào của P9 đạt.** P9 mới có tài liệu và kiểm kê. Mọi mục dưới đây là NOT RUN hoặc BLOCKED.

Ba điều cần nhớ: có **bốn bảng điểm riêng**, không cộng thành một số (mục 4). Tải đi từng nấc 1 → 2 → 100 → 1.000 → 10.000, trượt thì dừng (mục 3). Dùng **một** bộ cổng S0–S5 (mục 5, chờ V2-A-6).

Thế nào là bằng chứng hợp lệ: [61-BANG-CHUNG-VA-BO-KIEM.md](61-BANG-CHUNG-VA-BO-KIEM.md).

Ba từ dùng nghiêm trong trang này: *có mã* không phải *đã chạy*; *đã chạy* không phải *đã nghiệm thu*. Chạy với bản giả lập không tính là chạy với hệ thật.

Viết tắt nguồn như ở [50-KIEN-TRUC-MODULE.md](50-KIEN-TRUC-MODULE.md): `K` = `open-kiot@ee2f480e`, `B918` = `open-backend@61c9c79c` (v0.9.18), `Bm` = `open-backend@09b3909a` (main), `T` = `open-ketoan@ba72e998`. Đã mở lại các khẳng định chính ở `open-kiot@9710d21c`, `open-backend@cae38095`, `open-ketoan@b5884113` ngày 01/01/2027: mã Kiot không đổi; `BIZCITY-RETAIL-SOURCE-v1` vẫn là bản nháp, chưa có mã.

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

Repo **chưa có CI chạy test**, và CI của GitHub đang không khởi động được vì khoá thanh toán. Mọi lượt chạy là trên máy cục bộ; cách làm trong lúc chờ ở [61, mục 7](61-BANG-CHUNG-VA-BO-KIEM.md#7-khi-ci-trên-github-không-chạy). Lượt trọn bộ gần nhất có biên nhận là `20261228T173624496Z-5a3847f94b38f63d`: 2.042 / 2.042 ca đạt, commit 34027ac5, lõi 0.9.17. Lượt đó **cũ hơn** main và lõi 0.9.18 hôm nay, nên S1 phải chạy lại trước khi lấy làm mốc.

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
- Mỗi lượt phải có biên nhận máy và phiếu ca theo [61, mục 3](61-BANG-CHUNG-VA-BO-KIEM.md#3-bản-ghi-tối-thiểu). Thiếu thì không tính.
- Đổi mã, lõi, hợp đồng hoặc dữ liệu mẫu trong phạm vi của một bài thì kết quả cũ hết hiệu lực.
- B01–B18 là **bài phải chạy**, không phải bảng điểm thứ năm. Kết quả chảy vào bảng ở mục 4: B01, B02, B10, B13 → bảng 2; B04–B09 → bảng 3; B14, B15 → bảng 4; B17, B18 → bảng 1; B03, B11 → nấc tải. B12, B16 là điều kiện cổng S5 và S1.

## 3. Kế hoạch tải

Chưa có số đo nào. Mọi con số ở mục này là suy từ mã, giả định hoặc mục tiêu. **Không suy** kết quả 10.000 từ 1, 2 hay 100 cửa hàng rồi công bố.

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
| Việc | Nhập tệp; **tạo ánh xạ với Kế toán**; danh sách, tìm, lọc theo vùng và trạng thái, trang đầu và trang sâu; chuyển cửa hàng; khoá hàng loạt | Tính tiền, xác nhận đơn, thu tiền, trả hàng, xem tồn | Tắt Kế toán **4 giờ**, tích hàng đợi, bật lại; 1% cửa hàng hỏng lâu; dừng tiến trình và CSDL giữa chừng; gửi trùng; **đối soát ngày cửa hàng** sau khi xả |
| Đo ở máy chủ | p50 / p95 / p99 từng thao tác; dòng mỗi giây khi nhập | p50 / p95 / p99 xác nhận đơn; đơn mỗi giây; chờ kết nối; khoá CSDL | Chứng từ mỗi giây; tuổi việc cũ nhất theo **từng** cửa hàng; thời gian xả hết |
| Đúng sai | Đúng số cửa hàng, 0 trùng, 0 ánh xạ mồ côi | Tồn và tiền khớp đơn; 0 đơn trùng | Số chứng từ và tiền hai đầu khớp; 0 trùng; 0 thiếu biên nhận; cửa hàng hỏng không chặn cửa hàng khác |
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

Trước nấc 100, chủ dự án chốt và **đóng băng** hồ sơ: số cửa hàng đã tạo, số đang hoạt động, số bán cùng lúc; tỷ lệ bán, trả, tiền mặt, QR; số ca; số lần thu quyền khi đang tải; một cửa hàng gây tải lớn. "Đã tạo 10.000" và "10.000 đang bán" là hai kết quả khác nhau, phải ghi rõ. Đổi hồ sơ là bài mới, không so với số cũ.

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
| 2 | Cách ly và hành trình: **hai bản cài riêng** (Kiot, Kế toán), 2 cửa hàng; nối hai chiều, cấp và thu quyền, chứng từ chờ rồi vào sổ, chạy một mình sau khởi động lại | B04 đạt, 0 dòng chéo; X01–X04, X07 đạt với hai cửa hàng, cùng ca khởi động lại của X09 |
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
7. Người đã bị thu quyền vẫn gọi được API sau hạn đã chốt.
8. Một cửa hàng hỏng làm cửa hàng khoẻ ngừng gửi.
9. Có chứng từ đã gửi mà không có biên nhận, sau khi hàng đợi đã xả hết.
10. Mã, lõi, máy hoặc hồ sơ tải đổi giữa các lượt: bỏ cả ba lượt, chạy lại.

Dừng vì mục 1, 2 hoặc 7 thì ghi **NO-GO** và quay về nấc 2 sau khi sửa. Dừng vì mục khác thì chạy lại từ nấc đang đứng. Lượt dừng vẫn giữ biên nhận, không xoá. Không tăng số kết nối tuỳ tiện để qua nấc.

Mỗi lượt: làm nóng 5 phút, đo 30 phút. Nấc 10.000 chạy thêm một lượt 8 giờ. Báo cả ba lượt, không chọn lượt đẹp. p99 chỉ báo khi có ít nhất 1.000 mẫu.

### 3.5 Số phải thu ở mỗi lượt

- Thao tác: số mẫu, p50 / p95 / p99, số lỗi theo mã.
- CSDL: kết nối đang dùng và đang chờ, khoá, câu chậm nhất từ `pg_stat_statements`, `EXPLAIN (ANALYZE, BUFFERS)` của 10 câu chính bằng **đúng vai chạy** (vai quản trị bỏ qua luật cách ly nên kế hoạch sẽ khác).
- Việc nền: độ sâu, tuổi việc cũ nhất theo từng cửa hàng, số lần thử lại, việc chết.
- Máy: CPU, bộ nhớ, đĩa của tiến trình và của PostgreSQL.
- Đồng bộ: thời gian từ lúc bán tới lúc có biên nhận, phân bố theo từng cửa hàng; số trùng, mồ côi, thiếu biên nhận; số dòng chéo cửa hàng (phải là 0).
- Hồ sơ: máy, hệ điều hành, phiên bản PostgreSQL và Node, cấu hình, commit, bản lõi, hạt giống và cỡ dữ liệu, nhật ký.

### 3.6 Công cụ

| Công cụ | Dùng được gì | Không đủ chỗ nào |
|---|---|---|
| `Bm:tools/do-hieu-nang.mjs` | Thời gian khởi động, p50 / p95, bộ nhớ của một ứng dụng đã cài; so với bản trước | Gửi yêu cầu **lần lượt**, không đo đồng thời |
| `Bm:packages/platform/test/_stab-load.mjs` và hai bài PS-01, PS-03 | Mẫu cách viết ngân sách, máy chuẩn, bài ngắt và hồi phục | Đo lõi, không đo Kiot |
| `/metrics` của lõi | Số đo khi chạy, mở khi đặt `METRICS_TOKEN` (`K:apps/api/src/server.ts:68`) | Chưa có tuổi việc theo cửa hàng của hàng đợi Kiot |
| Trình soi của lõi | Xem câu truy vấn của một yêu cầu | Không phải công cụ tải |

Chưa repo nào có công cụ tạo tải đồng thời nhiều cửa hàng. Cần thêm: bộ sinh dữ liệu có hạt giống, bộ tạo tải nhiều cửa hàng, bộ gom số và so ngân sách. Dùng lại khuôn `bizcity_perf_budget@1` nếu đủ chỗ, thiếu thì đề nghị lõi mở rộng.

## 4. Bảng điểm

<!-- [2027-01-01 12:29 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — bốn bảng thay hai bảng; giữ bảng máy bán riêng -->

### 4.1 Bốn bảng, không cộng vào nhau

| | 1. Module | 2. Giống nguồn cũ (P9) | 3. Liên ứng dụng | 4. Kế thừa và nợ |
|---|---|---|---|---|
| Trả lời câu | Module có tháo lắp được không? | Đã chuyển đủ việc của `open-pos-backend` chưa? | Kiot và Kế toán dùng chung trơn tru và an toàn không? | Có dùng đúng lõi không, hay đang chép lại? |
| Đơn vị đếm | 12 cổng mỗi module, 100 điểm | Năng lực | X01–X10, 100 điểm | Số đếm, **không có điểm tổng** |
| Mẫu số | Nhóm module đóng băng; đề xuất `C0` chỉ có `kiot` | 233 tổng; 194 phải xét sau khi chủ duyệt bỏ 39 | Ca đóng băng theo từng mã X | Theo từng chỉ số |
| Hôm nay | UNKNOWN | **0 / 233** tổng; **0 / 194** phải xét | UNKNOWN | Mốc đọc mã: 21 thư mục trong một cụm vòng, 363 import chéo, 5 bảng nhiều nơi ghi |
| Trang | [PORTABLE-MODULE-SCOREBOARD](../../nghiem-thu/PORTABLE-MODULE-SCOREBOARD.md) mục 2, 6 | [BACKEND-PARITY](../../nghiem-thu/BACKEND-PARITY.md) | [PORTABLE-MODULE-SCOREBOARD](../../nghiem-thu/PORTABLE-MODULE-SCOREBOARD.md) mục 3 | [52](52-KE-THUA-LOI.md), [50, mục 2](50-KIEN-TRUC-MODULE.md) |
| Công cụ | Chưa có (BC-7) | `tools/kiem-nang-luc-quan-tri.mjs`, phải sửa trước khi dùng (BC-1, BC-2) | Chưa có (BC-7) | Chưa có (KT-0.4) |

Hai thứ đứng ngoài bốn bảng:

- **Nấc tải** (mục 3): ghi nấc cao nhất đã đạt và nấc đang đứng, không đổi thành điểm.
- **Máy bán** ([POS-PARITY](../../nghiem-thu/POS-PARITY.md)): nguồn khác (`open-pos@104b3075`), 1.183 / 1.281 ở lượt 28/12. Mục đã đạt ở đó **không** tự tính cho bảng 2; phải chạy đối chiếu với nguồn TSM.

Vì sao không trộn: điểm trung bình che được lỗi. Cách ly dữ liệu trượt mà 9 phần khác đạt thì con số chung vẫn đẹp, nhưng cửa hàng không dùng được.

### 4.2 Chỉ số

| Bảng | Chỉ số | Công thức | Trạng thái công cụ |
|---|---|---|---|
| 1 | Điểm module, điểm trung bình | Tổng trọng số cổng đạt; trung bình mọi module trong nhóm, kể cả bị chặn | Cần thêm |
| 1 | Chứng nhận APR100 | Kết quả của open-backend, cột riêng | UNKNOWN |
| 2 | Phủ bề mặt | Mục có ít nhất một năng lực ÷ tổng mục | Có: 748 / 748 |
| 2 | Phủ hàm | Hàm nằm trong tệp đã gán ÷ tổng hàm. Đếm theo **tệp**, chỉ là ước lượng trên; không phải phần đã chạy | Có: 2.205 / 2.205 |
| 2 | Đã kiểm trên tổng | Năng lực `PASS` ÷ 233 | Cần thêm |
| 2 | Đã kiểm trên phần phải xét | Năng lực `PASS` ÷ (233 − mục bỏ đã duyệt **có dấu vết**) | Có, nhưng đang tin chữ gõ tay |
| 2 | Thiếu nguồn, bị chặn, chưa chạy, bỏ | Đếm riêng từng loại. Giao cho lane chưa phải là tiến độ | Một phần |
| 3 | Ca đạt ÷ ca đóng băng, theo mã X | Mã X chỉ nhận điểm khi **mọi** ca đạt | Cần thêm |
| 3 | Cửa hàng nối thật, gửi lại, trùng, lệch, tuổi việc | Đếm; tách giả lập và thật | Cần thêm |
| 4 | Vòng, import chéo, bảng nhiều nơi ghi | Đếm; chỉ được giảm | Cần thêm (KT-0.4) |
| 4 | Dùng lõi thật, chép lại lõi | Đếm theo năng lực lõi, có chỗ gọi thật | Cần thêm |
| 4 | Silk đã kiểm, đã dùng lại; lỗi đã đóng | Chỉ đếm khi có lượt chạy; "dùng lại" cần module khác chạy ca của nó | Lấy từ công cụ platform |
| 4 | Token, chi phí, thời gian | Số đo thật; không có thì UNKNOWN | Chưa đo |

Mẫu số bảng 2 là 194 theo quyết định B7 ngày 01/01/2027, gồm cả 20 mục thiếu nguồn. Luôn in kèm số trên 233.

Trượt cách ly dữ liệu, trượt quyền hoặc trượt cổng sổ thì bản phát hành ghi **NO-GO**, dù các bảng khác đạt bao nhiêu.

### 4.3 Khi nào cập nhật

| Lúc | Ai | Việc |
|---|---|---|
| PR của lane | Lane | Sửa dòng năng lực của mình, gắn mã lượt và mã ca. **Không gõ trạng thái đạt**; bộ kiểm tính |
| Duyệt PR | Người không viết ca đó | Chạy lại ca ở bản tải sạch, nộp biên nhận của mình |
| Gộp vào main | Điều phối | Sinh lại các bảng, thêm một dòng lịch sử theo commit |
| Mỗi ngày có gộp | Điều phối | Báo cáo theo mẫu ở [bảng điểm, mục 7](../../nghiem-thu/PORTABLE-MODULE-SCOREBOARD.md#7-mẫu-báo-cáo-mỗi-ngày-và-mỗi-pr); nêu cả mục vừa hết hạn |
| Nguồn TSM đổi | Điều phối | Kiểm kê lại ở commit mới, mở nhóm mới; không sửa số cũ bằng tay |

## 5. Cổng S0–S5

<a id="5-cổng-s0s4"></a>
<!-- [2027-01-01 12:29 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — gộp S0–S4 của P9 với S0–S5 của V2 thành một bộ, chờ V2-A-6 -->

Trang này từng có S0–S4, V2 có S0–S5. Hai bộ trùng tên nhưng khác việc ở nửa sau. **Đề xuất một bộ S0–S5**: S0 tới S3 giữ số cũ, S4 cũ tách đôi.

| Cổng | P9 cũ | V2 | Bộ đề xuất |
|---|---|---|---|
| S0 | Kiểm kê, duyệt phạm vi | Đóng băng mốc, **bộ kiểm** | Cả hai |
| S1 | Nền, một cửa hàng | Module thí điểm, một lát bán khi chạy một mình | Cả hai |
| S2 | Hai cửa hàng, tới Kế toán thật | Hai bản cài: cửa hàng, người dùng, mã, chứng từ, ngày cửa hàng, ca bị từ chối | Theo V2 |
| S3 | Theo nhóm; nấc 100, 1.000 | Tách module, đủ năng lực | Cả hai |
| S4 | Hệ thật, nấc 10.000, nghiệm thu | Tải, lỗi, cùng gói ở nhiều nơi | Theo V2 |
| S5 | (không có) | Phát hành, nâng cấp, quay lui | Theo V2, cộng phần hệ thật và nghiệm thu của S4 cũ |

Qua cổng khi **mọi** dòng đạt. Người duyệt qua cổng là chủ dự án.

| Cổng | Điều kiện đo được | Hôm nay |
|---|---|---|
| **S0** Kiểm kê, bộ kiểm | `kiem-nang-luc-quan-tri.mjs` thoát 0 (đã đạt). BC-1, BC-2 xong: bằng chứng giả bị từ chối. Nhóm module `C0` đóng băng. 39 mục bỏ nối được tới quyết định (BC-5). Mục không có mã nguồn có danh sách và quyết định. Chủ duyệt giấy phép dùng lại mã, bản đồ module. Lệnh tạm dừng 28/12 được mở cho P9 | Nhóm B đã duyệt 01/01/2027, gồm danh sách bỏ và bản đồ module. Còn chờ: C7, giấy phép dùng lại mã, bộ kiểm, `C0` |
| **S1** Nền và 1 cửa hàng | Trọn bộ test xanh trên main với lõi đang ghim, có biên nhận. KT-0.1, 0.3, 0.4, 0.5 xong. `so-migration.mjs` chạy được. Một module thí điểm cài, tắt, bật, nâng trên CSDL sạch. Tạo 1 cửa hàng bằng cách chính thức của lõi. **Bán trọn một đơn khi không có Kế toán.** Hợp đồng ở tệp 50 mục 6.3 đã khoá. Khôi phục bản sao lưu một lần. B16 đạt | NOT RUN |
| **S2** Hai bản cài, 2 cửa hàng | J01, J02, J03 chạy trên màn, hai bản cài thật. X03, X04 đạt, gồm đủ ca bị từ chối. Một đơn, một phiếu thu đi tới danh sách chờ của Kế toán; không vào sổ trước khi đóng ngày trừ các loại chính sách 24/12/2026 cho ghi ngay ([41, mục 6](41-CHUNG-TU-VA-NGAY-CUA-HANG.md)), vào đúng một lần sau khi đóng (X07, X08; B07, B09 với 2 cửa hàng). Kế toán tắt, quầy vẫn bán. T2 có số nền ở nấc 1 và 2 | BLOCKED: U-2; cần Kế toán bản thử nghiệm; hợp đồng nguồn bán lẻ còn nháp |
| **S3** Theo nhóm và theo nấc | Từng nhóm năng lực đạt B02, B10, B13. X05, X06 đạt. Module mới đạt PM-01…PM-09. T1, T2, T3 đạt nấc 100 rồi 1.000. Điểm máy bán không giảm | NOT RUN |
| **S4** Tải, lỗi, nhiều nơi | Nấc 10.000 đạt 3 lượt liên tiếp và một lượt 8 giờ (B11). B03, B08 đạt: ngắt 4 giờ, 1% cửa hàng hỏng, khởi động lại. X09, X10 và J04 đạt. Module thí điểm cài cùng gói ở H1, H2, H3 (PM-10) | NOT RUN |
| **S5** Hệ thật, phát hành | B07, B08, B09 chạy lại tại commit ứng viên với Kế toán thật. Đối soát khớp 100% số đơn và tiền, 7 ngày liền. B12, PM-11, PM-12 đạt: nâng cấp, chuyển đổi, khôi phục thử. Nhãn phát hành đúng [bảng điểm, mục 8](../../nghiem-thu/PORTABLE-MODULE-SCOREBOARD.md#8-được-nói-gì-khi-phát-hành). Chủ dự án nghiệm thu trên cửa hàng thật | NOT RUN |

Nhóm năng lực không cần Kế toán được làm tiếp sang phần S3 khi S2 còn bị chặn, nhưng **cổng S3 không được đóng** trước S2. Nơi khác đang ghi "S4" theo nghĩa hệ thật thì đọc là S5.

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
| Q-KT-12 | Có Kế toán bản thử nghiệm với 2 đơn vị cho S2 không? | Dựng một bản riêng, dữ liệu giả | Không có thì B07, B08, B09 mãi là BLOCKED | Chặn S2, S4, S5 |
