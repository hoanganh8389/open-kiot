# P9: dùng lại lõi, không làm trùng

<!-- [2027-01-01 12:35 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — ma trận 17 nhóm năng lực lõi × chỗ Kiot dùng thật, phần trùng, việc gửi lõi, trạng thái bản phát hành -->

**Kết luận: Kiot đã dùng lõi thật ở phần cốt: đăng nhập, quyền, thao tác, chứng từ, sự kiện, bí mật. Có bốn chỗ tự làm việc mà lõi cũng làm. Bốn nhóm của lõi chưa dùng tới.** Chưa chỗ nào cần dựng thêm khung mới cho P9.

- Tự làm việc lõi cũng làm: hàng đợi gửi Kế toán, khoá tài khoản theo lệnh Kế toán, tệp Excel sổ quỹ, đọc thẳng bảng nhật ký.
- Chưa dùng: không gian làm việc, báo cáo, tự kiểm lúc chạy, sổ lỗi.
- Bản lõi phát hành mới nhất vẫn là **v0.9.18**, đúng bản Kiot đang ghim. Mục 1 nói về bản 0.9.19.

Nguồn: `K` = `open-kiot@9710d21c`; `B918` = `open-backend@61c9c79c` (v0.9.18); `Bm` = `open-backend@cae38095` (main, **chưa phát hành**). Đường dẫn `B918`, `Bm` tính từ `packages/`, trừ khi bắt đầu bằng `docs/`, `templates/` hoặc `CHANGELOG`. Đường dẫn `K` ở mục 2 và 3 tính từ `apps/api/src/`, trừ khi ghi đủ. Đọc mã ngày 01/01/2027; không có ô nào ở đây là kết quả chạy thử.

## 1. Bản phát hành của lõi

| Câu hỏi | Trả lời, kiểm ngày 01/01/2027 |
|---|---|
| Bản phát hành mới nhất | **v0.9.18**, ngày 30/12/2026 (danh sách bản phát hành và thẻ trên GitHub) |
| Có bản 0.9.19 không | **Không có thẻ, không có bản phát hành.** Main đã ghi số 0.9.19 và `Bm:CHANGELOG.md:34` gọi nó là bản thử |
| Kiot ghim ở đâu | Tám gói `@bizcity/*` cùng bản 0.9.18, ở `K:package.json`, `apps/api/package.json`, `apps/web/package.json` |
| P9 làm gì với việc này | Không tự nâng. Chờ bản chính thức rồi làm một đợt riêng theo `Bm:docs/UPGRADING-AFTER-0.9.18.md` |

Bản sau 0.9.18 có thay đổi chạm Kiot, phải thử trên bản sao dữ liệu trước:

| Thay đổi ở main | Ảnh hưởng tới Kiot |
|---|---|
| Từ chối ghi khi còn migration chưa chạy | Đổi thứ tự phát hành: chạy migration trước, mở máy chủ sau |
| Migration xoá dữ liệu phải có dòng xác nhận; migration module không được đổi vai | Kiểm các migration mới của P9 |
| Câu lệnh CSDL quá 60 giây bị ngắt | Báo cáo lớn và việc nền phải nằm trong hạn hoặc khai hạn riêng |
| Mã phạm vi trong bảng giao quyền đổi từ số sang chữ | Mã Kiot không đọc thẳng bảng này. Cần khoảng dừng để chạy migration nếu bảng lớn |
| Mật khẩu, khoá mẫu chưa thay thì không khởi động | Rà cấu hình từng bản cài |

## 2. Ma trận 17 năng lực

Cột **Cách xử**: DÙNG = đang dùng, giữ; BẮT ĐẦU DÙNG = lõi có, P9 dùng; NỐI = Kiot giữ phần nghiệp vụ, phần máy lấy của lõi; CHỜ LÕI = lõi thiếu, không tự dựng; NỢ = đang trùng, có hạn trả.

| # | Năng lực | Lõi 0.9.18 có | Main thêm (chưa phát hành) | Kiot dùng thật ở | Phần riêng của Kiot | Cách xử |
|---:|---|---|---|---|---|---|
| 1 | Danh tính | Đăng nhập, phiên, mời, khoá người dùng: `B918:platform/src/core/auth-session.ts`, `users-admin-actions.ts:442` | Thêm người lúc triển khai: `Bm:platform/src/core/first-owner.ts:211` | `server.ts:15-16`, thu hồi phiên `actions/lien-thong.ts:102` | Cập nhật thẳng bảng `users` tại `actions/lien-thong.ts:101` | DÙNG; chỗ riêng là NỢ T-2. Một người nhiều cửa hàng: CHỜ LÕI (LOI-2) |
| 2 | Đơn vị (tenant) | Mỗi dòng dữ liệu gắn đơn vị, cách ly ở CSDL; phạm vi hệ thống phải có lý do: `B918:platform/src/core/security/system-scope.ts:91` | Thêm đơn vị lúc triển khai: `Bm:platform/src/core/first-owner.ts:172` | `moi-cua-hang.ts:10-15`, hai lý do đã khai | Không | DÙNG. Tạo, khoá cửa hàng trong ứng dụng: CHỜ LÕI (LOI-3, LOI-4) |
| 3 | Người dùng, quyền, vai | Khai quyền, vai, phạm vi trong một đơn vị: `B918:platform/src/core/authz/` | Cấm theo nơi: `Bm:platform/src/core/authz/scope.ts:77` | `authz.ts:95-96`; mọi thao tác khai quyền | Bảng `kiot_erp_grant`: bản quyền nhận từ Kế toán, có số phiên bản | DÙNG. Bảng nhận quyền là NỐI tới khi có LOI-MOI-C-2. Quyền theo chuỗi, vùng: CHỜ LÕI (LOI-5) |
| 4 | Không gian làm việc, phạm vi | Bàn, nhiệm vụ, ghế: `B918:platform/src/core/workspace/registry.ts:99,114`, `seats.ts:124` | Có | **Không dùng** | Không | BẮT ĐẦU DÙNG ở các màn của `chuoi`. Không dựng menu theo vai riêng |
| 5 | Sổ thao tác | Kiểm quyền, chống trùng, nhật ký, chạy thử: `B918:platform/src/core/actions.ts` | Có | 263 thao tác viết tay, 124 do lõi sinh từ 12 thực thể ([51](51-CHIA-MODULE-THEO-NGHIEP-VU.md)) | Không | DÙNG |
| 6 | Chứng từ | Trục chứng từ `B918:platform/src/core/document-spine.ts:51`; số, phiên bản, tệp kèm `documents.ts:110` | Có | Trục: đơn, phiếu trả, phiếu thu nợ (`K:modules/ban-hang/module.ts:27,48,57`). Số phiếu: 9 loại | Kiểu số cũ `ma-phieu/cap-so.ts`, hết thì về bộ số của lõi | DÙNG. **Chuyển kho, đề nghị, định mức, xuất điều chỉnh, chuyển tiền chưa vào trục**: BẮT ĐẦU DÙNG khi P9 chạm tới |
| 7 | Đồng bộ với bản cài khác | Kênh gửi có biên nhận `B918:platform/src/core/peer-delivery.ts:97,181`; kéo theo con trỏ `sync/pull.ts:426` | Có | Mã băm nội dung `ke-toan/so.ts:4`; đường ra mạng `ke-toan/http.ts:138` | Vòng gửi và hai vòng kéo riêng | NỢ T-1 |
| 8 | Hàng đợi ra, vào | Sự kiện ghi cùng giao dịch: `B918:platform/src/core/events.ts:178` | Luồng sự kiện theo miền: `Bm:platform/src/core/domain-event-stream.ts` | Mọi chỗ phát sự kiện; nghe ở `ke-toan/su-kien.ts:116`, `khung-gio/bao-chan.ts:22` | Bảng `kiot_accounting_delivery`, `kiot_einvoice`, `kiot_zalo_tin` tự giữ chỗ và thử lại | DÙNG phần sự kiện; phần giao ra ngoài là NỢ T-1 |
| 9 | Màn, danh sách, view đọc | Thực thể, màn, danh sách: `B918:platform/src/entity/entity.ts:322`, `screen.ts:135`, `core/list.ts:443`. View `bizcity_read.*` cho module khác | Báo thiếu view khi cài: `Bm:platform/src/core/read-view-plan.ts:15`; trần đếm dòng `list.ts:119` | 12 thực thể, 12 màn | Danh sách nghiệp vụ tự viết câu đọc; chưa có `bizcity_read` | DÙNG. Màn quản trị mới: BẮT ĐẦU DÙNG danh sách của lõi |
| 10 | Báo cáo | `B918:platform/src/core/report.ts:178`: xem và xuất | Có | **Không dùng** | `bao-cao/` tự viết câu đọc | BẮT ĐẦU DÙNG cho báo cáo mới và `bao-cao-chuoi`. Báo cáo cũ đổi khi chạm tới |
| 11 | Tệp | Tệp kèm tối đa 15 MB, liên kết có hạn: `B918:platform/src/core/documents.ts:62`, `file-links.ts:156` | Có | `don-online/tep.ts:27,46`, `qr/cau-hinh.ts:74,95` | Sổ quỹ xuất bảng HTML đuôi `.xls` | DÙNG; xuất Excel là NỢ T-3 |
| 12 | Việc nền, lịch | `B918:platform/src/core/jobs.ts:148,175` | Lịch kiểu cron, huỷ lượt đang chờ: `Bm:platform/src/core/jobs-cron.ts:64`, `jobs.ts:296` | Một lịch: `hoa-don/nhac.ts:34` | Năm vòng nền gắn ở `server.ts:66` | NỐI. Tạo hàng loạt, nhập, phát danh mục: BẮT ĐẦU DÙNG việc nền của lõi. Chia đều giữa cửa hàng: CHỜ LÕI (LOI-7) |
| 13 | Tự kiểm | Đăng ký phép kiểm lúc chạy: `B918:platform/src/system/diagnostics.ts:195` | Có | **Không dùng** lúc chạy | `K:tests/conformance/selfcheck.mjs`, `luat-ma.mjs`: kiểm mã, không kiểm bản đang chạy | BẮT ĐẦU DÙNG: hàng đợi kẹt, lệch tồn, kết nối Kế toán |
| 14 | Sổ lỗi | `bizcity doctor` đọc sổ trong cây mã (`B918:cli/src/doctor.mjs:175`). Không phải thành phần lúc chạy | Có | **Không dùng** | Không | BẮT ĐẦU DÙNG theo khuôn có sẵn; cách ghi ở [61](61-BANG-CHUNG-VA-BO-KIEM.md). Không dựng sổ riêng |
| 15 | Bằng chứng | Nhật ký thao tác, niêm phong; công cụ `bizcity-evidence` trong gói testing | Liệt kê bằng chứng: `Bm:platform/src/core/evidence-actions.ts:82` | `actions/ban-hang.ts:134`; nhật ký của mọi thao tác ghi | `nhat-ky/nap.ts:40,56` đọc thẳng bảng `audit_logs` | DÙNG; chỗ đọc thẳng là NỢ T-4. Bằng chứng nghiệm thu: trang 61 |
| 16 | Trình soi | Thao tác đọc `core.inspect.*`, runner tự gắn: `B918:server/src/index.ts:286` | Có | Được gắn mặc định; Kiot chưa bật thu thập (`enableInspector`) | Không | DÙNG. So khai báo với lúc chạy: phần đo ở trang 51 |
| 17 | Theo dõi | Số đo, truy vết: `B918:platform/src/core/metrics.ts:180`, `tracing.ts` | Có | `server.ts:68`, mở khi có khoá | Không có số đo riêng | NỐI: thêm tuổi hàng đợi, số chờ theo cửa hàng, thời gian trả tiền. Không dựng hệ theo dõi khác |

Ngoài 17 nhóm, Kiot còn dùng đúng của lõi: cài đặt (`ban-hang/cai-dat.ts:144`), bí mật (`ke-toan/ket-noi.ts:13,49`), thông báo (`hoa-don/nhac.ts:31`), danh mục hàng và đối tác (`catalog.ts`).

Kiot **chưa** dùng cổng giữa các module (`B918:platform/src/core/ports.ts:85,98`), vì chỉ có một module. Lát `mua-hang` sẽ là nơi dùng đầu tiên.

## 3. Phần Kiot đang tự làm trùng hoặc gần trùng lõi

Không dòng nào dưới đây được sửa kèm một việc khác.

| Mã | Đang có ở Kiot | Lõi có | Khác nhau thật | Cách xử | Hạn |
|---|---|---|---|---|---|
| T-1 | Hàng đợi gửi Kế toán `ke-toan/hang-doi.ts:20-106`: giữ chỗ, thử lại, giãn nhịp; ngắt mạch ở `ke-toan/ket-noi.ts:73`. Cùng kiểu ở hoá đơn `hoa-don/ghi.ts:63,100` | `peer-delivery.ts:97` có giữ chỗ, thử lại, giãn nhịp, ngắt mạch | Kiot có thêm: chờ chứng từ gốc gửi trước, tra lại khi mất trả lời, báo huỷ, giữ lại khi đang chuyển đổi. Kế toán nhận ở cửa nạp sổ, không nhận theo phong bì đồng bộ của lõi | **Không thay trong P9** nếu chưa có số đo cho thấy cần. Viết bảng so từng tính chất, rồi quyết. Kênh gửi **mới** của P9 phải dùng lõi | Bảng so: trước nấc tải 1.000 |
| T-2 | `actions/lien-thong.ts:101` khoá, mở tài khoản bằng cách sửa bảng `users` | `core.users.lock` theo mã người dùng (`users-admin-actions.ts:442`) | Lệnh từ Kế toán tìm người theo mã nơi phát, chạy trong thao tác đang mở | Chờ hàm của lõi (LOI-MOI-B-1), rồi bỏ câu sửa bảng | Trước cổng S2 |
| T-3 | `quy/xuat-excel.ts:16` ghép bảng HTML thành `.xls` | `B918:platform/src/core/xlsx.ts:134` tạo `.xlsx` thật | Không có lý do nghiệp vụ; làm theo bản cũ | Đổi sang hàm của lõi khi chạm sổ quỹ | Đợt tiền của L2B |
| T-4 | `nhat-ky/nap.ts:40,56` đọc `audit_logs` | 0.9.18 chưa có thao tác liệt kê; main có | Cần lọc theo người, chi nhánh, việc | Giữ. Khi nâng lõi, đổi sang cách đọc công khai nếu đủ bộ lọc | Đợt nâng lõi |

Không phải trùng, giữ nguyên: cấp số phiếu kiểu cũ (khách quen mã cũ), bảng nhận quyền từ Kế toán, kết nối nhà cung cấp hoá đơn và Zalo, chống trả tiền hai lần theo ý định (chặt hơn chống trùng của lõi: `ban-mat-mang/y-dinh.ts:3`).

Tệp mô tả ứng dụng `K:bizcity.app.json` còn ghi trạng thái cũ "chưa có mã". Cần cập nhật khi làm KT-0.1.

## 4. Luật cho mã mới của P9

| Cần | Phải dùng | Không được |
|---|---|---|
| Đăng nhập, vai, quyền theo chuỗi | Lõi, chờ LOI-1 tới LOI-5 | Bảng người dùng, bảng quyền, bảng cửa hàng riêng thay lõi |
| Việc dài: tạo hàng loạt, nhập, phát giá | Việc nền của lõi | `setInterval`, vòng nền mới |
| Gửi ra hệ khác | Sự kiện rồi kênh gửi của lõi | Gọi mạng trong giao dịch; hàng đợi thứ tư |
| Danh sách, xuất tệp, báo cáo | Danh sách, báo cáo của lõi | Khung bảng hay khung báo cáo riêng |
| Dữ liệu của module khác | Cổng, hoặc view `bizcity_read.*` | Đọc hay ghi thẳng bảng |
| Cấu hình nhiều bậc | Cài đặt của lõi | Bảng cấu hình riêng cho thứ lõi đã giữ |

Phần nghiệp vụ riêng vẫn được viết: bảng hàng đang bán, trình hướng dẫn mở cửa hàng, bộ nối Kế toán. Điều kiện: không quyết định chính sách thay lõi.

Lõi thiếu thì đi đúng đường: ghi đề xuất ở open-backend → lõi phát hành → Kiot và Kế toán nâng bản. Không sửa gói lõi trong Kiot, không chép mã lõi.

Bộ kiểm cần thêm ở CM-1 ([51, mục 6](51-CHIA-MODULE-THEO-NGHIEP-VU.md#6-thứ-tự-cắt)):

| Bắt được | Cách |
|---|---|
| Ghi bảng của lõi ngoài hàm của lõi | So tên bảng ghi với danh sách bảng `kiot_*`; hôm nay có một chỗ (T-2), chỗ thứ hai thì đỏ |
| Đường gọi không khai | So đường lúc chạy với thao tác; một chỗ được phép ghi tên trong danh sách |
| Vòng nền, phần nghe sự kiện không có chủ | Mỗi tên phải nằm trong bảng chủ |
| Import tệp nội bộ của lõi | Chỉ nhận đường công khai của gói |

## 5. Việc gửi lên lõi

Việc cũ LOI-1 tới LOI-12: [00, mục 4](00-KE-HOACH.md#4-việc-phải-gửi-lên-lõi). Việc về danh tính và quyền từ Kế toán: LOI-MOI-C-1…C-5 ở [21, mục 10](21-DINH-DANH-VA-THAM-QUYEN.md). Thêm:

| Mã | Lõi thiếu gì | Đề xuất | Làm tạm | Chặn |
|---|---|---|---|---|
| LOI-MOI-B-1 | Hàm khoá, mở tài khoản theo **nơi phát + mã**, gọi được trong thao tác đang mở, có nhật ký | Mở hàm công khai cạnh `core.users.lock`. Có thể gộp vào LOI-MOI-C-2 | Giữ câu lệnh hiện có, một chỗ duy nhất | Trả nợ T-2 |
| LOI-MOI-B-2 | Khai báo module chưa có chỗ cho vòng nền (`B918:module-sdk/src/index.ts:208`); vòng nền không dừng theo module | Thêm vào khai báo, lõi bỏ qua cửa hàng đã tắt module | Module mới chỉ dùng lịch, việc nền, kênh gửi | Tách `noi-ke-toan`, `hoa-don` sau P9 |
| LOI-MOI-B-3 | `module check` coi thao tác do lõi sinh là đã khai nhưng không in ra (`B918:cli/src/module-check.mjs:59`) | In danh sách lúc chạy: viết tay, lõi sinh, vòng nền, phần nghe sự kiện | Phép đo ở CM-1 | Chấm PM-03 đủ mẫu số |

Không có việc mới gửi Kế toán từ trang này.

## 6. Giới hạn

- Cột "Kiot dùng thật ở" là nơi **gọi trong mã**. Chưa chạy thử từng chỗ.
- Chưa so từng trường của hàng đợi Kiot với kênh gửi của lõi: `TBD—SOURCE`, là việc của T-1.
- Phần giao diện web chỉ ghi nhận có dùng `@bizcity/web-shell`, chưa xét từng màn.
- Danh sách thay đổi ở mục 1 là phần chạm Kiot đọc thấy, không phải toàn bộ ghi chú nâng bản.
