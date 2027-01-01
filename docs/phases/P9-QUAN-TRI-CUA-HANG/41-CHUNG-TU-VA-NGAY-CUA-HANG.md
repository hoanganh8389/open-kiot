# 41 · Chứng từ vào sổ và ngày của cửa hàng

<!-- [2027-01-01 12:34 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — đường đi thật của chứng từ, cổng ngày có bắt Kiot không, đóng ca khác chốt ngày, 12 nhóm kiểm soát, ca thử X07 X08; chưa viết mã -->

**Kết luận.**

1. **Cổng ngày hôm nay không giữ chứng từ nào của Kiot.** Có hai lý do, mỗi lý do đủ để cho qua: cổng chưa được đăng ký ở đâu ngoài bộ thử, và bản khai phạm vi có sẵn chỉ nhận mã `pos:`, trong khi Kiot dùng `kiot.`.
2. **Chưa đăng ký thì cổng cho qua, không chặn.** Chưa có cảnh báo nào cho việc này.
3. Đơn của Kiot đang chờ ở Kế toán là nhờ **chế độ duyệt**, không phải nhờ cổng ngày. Kế toán bấm ghi trước khi cửa hàng chốt ngày thì sổ nhận ngay. Nếu đổi sang chế độ tự động thì chứng từ vào sổ ngay khi tới.
4. **Phần "đúng một lần" thì chắc.** Gửi lặp, mất trả lời, đổi nội dung cùng phiên bản đều đã có mã chặn và có ca thử. Còn thiếu ca 100 lần và ca hai cửa hàng với Kế toán thật.
5. **Thêm chữ `kiot.` vào phạm vi là chưa đủ, và làm một mình sẽ gây kẹt.** Cần làm cùng lúc năm việc ở mục 3.4.
6. Mục tiêu "không có bút toán nào trước khi chốt ngày" **khác** chính sách đã chốt ngày 24/12/2026: đơn nợ, thu nợ, đơn về muộn được ghi ngay. Trang này giữ chính sách đã chốt và ghi rõ chỗ khác (mục 6).

Chưa có gì ở trang này được chạy. Trang 40 nói cách nối và gửi; trang này chỉ nói từ lúc gửi tới lúc vào sổ, và việc chốt ngày.

| Ký hiệu | Nguồn |
|---|---|
| `KI:` | open-kiot@9710d21c, thư mục `apps/api/src/` nếu không ghi khác |
| `KT:` | open-ketoan@b5884113 |
| `KN:` | open-ketoan@b5884113, thư mục `packages/kernel/src/modules/` |
| `DN:` | open-ketoan@b5884113, thư mục `apps/api/src/phan-he/ke-toan/dong-ngay/` |
| `OB:` | open-backend@cae38095 |

## 1. Ba trạng thái, không trộn

| Trạng thái | Trả lời câu hỏi | Giá trị | Ai đổi |
|---|---|---|---|
| **Đơn bán** `sale_status` | Đã bán chưa? | chờ trả tiền, đã bán, đã trả một phần / hết, đã huỷ | Quầy |
| **Gửi** | Kế toán đã nhận chưa? | `queued`, `sending`, `unknown_timeout`, `rejected_retryable`, `rejected_blocked` | Hàng đợi của Kiot |
| **Kế toán** | Đã vào sổ chưa? | `pending` (chờ duyệt hoặc chờ chốt ngày), `posted`, `accepted_error`, `cancelled` | Kế toán |

Hôm nay Kiot để trạng thái gửi và trạng thái kế toán **chung một cột** (`KI:ke-toan/trang-thai.ts:6-7`), và chỉ ghi `posted` khi Kế toán nói đã ghi (`KI:ke-toan/trang-thai.ts:61-87`). Màn hình phải tách hai ý: "Kế toán đã nhận" **không** phải "đã vào sổ". Việc tách ở màn là D-K06.

Trạng thái thứ tư, của **ngày**, không phải của chứng từ: `chua-dong`, `da-dong`, `da-mo-lai` (`DN:store-day.ts:112`), kèm cờ "cần kiểm lại". Dùng ba trạng thái có sẵn, không thêm dãy `open → collecting → review…` như tệp chủ gợi ý. Các bước "đang gom", "đang xem" là kết quả kiểm, không phải trạng thái lưu.

## 2. Đường đi thật của một đơn

| # | Chặng | Mã hôm nay | Trạng thái sau chặng | Biên nhận |
|---|---|---|---|---|
| 1 | Bán xong, ghi đơn và sự kiện cùng một giao dịch | `KI:ban-hang/ghi-don.ts:40-74` | Đơn: đã bán hoặc chờ trả tiền | Số phiếu |
| 2 | Xếp hàng, mỗi mã và phiên bản một dòng | `KI:ke-toan/su-kien.ts:59-119` · `KI:ke-toan/hang-doi.ts:23-32` | Gửi: `queued`. Chưa nối thì không xếp (`su-kien.ts:82`) | Dòng hàng đợi |
| 3 | Dựng nội dung, khoá nội dung và mã băm | `KI:ke-toan/nap-chung-tu.ts:40-72` · `KI:ke-toan/hang-doi.ts:75-80` | `sending` | `payload_hash` |
| 4 | Gửi lô tối đa 100 | `KI:ke-toan/gui.ts:22` · `KI:ke-toan/http.ts` | Mất trả lời: `unknown_timeout` | Chưa có |
| 5 | Kế toán nhận, kiểm mã, phiên bản, băm, chi nhánh | `KN:documents/document.service.ts:481-551` | Lưu `accounting_events` | `docKey`, `version`, `status` |
| 6 | **Xét chế độ duyệt** (ACC14) | `KN:documents/document.service.ts:572-576` | `pending`, dừng ở đây | Như trên |
| 7 | **Cổng ngày** | `KN:documents/document.service.ts:578` | Hôm nay luôn cho qua | Chưa có mã `SD-HOLD` cho Kiot |
| 8 | Dựng và ghi bút toán, nơi duy nhất | `KN:documents/document.service.ts:629` | `posted` | `entryIds`, `posted_version` |
| 9 | Kiot hỏi lại mỗi 5 phút | `KI:ke-toan/hang-doi.ts:13` | Kiot: `posted` | Kiot **không lưu** mã bút toán |

Chú ý thứ tự chặng 6 rồi mới tới 7. Nó gây ra chỗ hở ở mục 3.3.

**Vì sao không ghi trùng:** cùng mã, phiên bản, nội dung thì trả `unchanged`; khác nội dung thì từ chối 409 `IN-BIZ-005` (`KN:documents/document.service.ts:507-518`); phiên bản thấp hơn bị từ chối (`:503-505`); cùng mã lần thu tiền không ghi tiền lần hai (`:600-609`). Phiên bản mới đảo phần đã đổi rồi ghi lại, không sửa đè.

## 3. Cổng ngày có bắt chứng từ từ Kiot không

**Không.** Bằng chứng từng bước:

| Câu hỏi | Trả lời | Nguồn |
|---|---|---|
| Cổng dựa vào đâu để biết chứng từ thuộc phạm vi? | Tiền tố của mã chứng từ, trừ các chi nhánh ngoại lệ | `KN:store-day/gate.ts:66-68` |
| Ai khai phạm vi? | App gọi `registerStoreDayScope` một lần lúc khởi động | `KN:store-day/gate.ts:27-29` |
| Có ai gọi chưa? | **Chưa.** Tìm trong `packages`, `apps`, `modules`: chỉ bộ thử gọi | Tìm ngày 01/01/2027 |
| Chưa khai thì sao? | Phạm vi rỗng, cổng trả `pass: true`. **Cho qua** | `KN:store-day/gate.ts:31`, `:131` |
| Nếu khai bằng bản có sẵn? | Chỉ nhận `pos:`. Mã `kiot.sale:` vẫn **qua** | `DN:pham-vi.ts:22` |
| Vì sao chưa khai? | Chờ POS đổi nút chốt ngày sang lần chuyển mới | `DN:pham-vi.ts:8-9` |

### 3.1 Mọi đường ghi sổ

Cổng chỉ được gọi ở **một** chỗ, ngay trước chỗ ghi duy nhất. Thiết kế này tốt: bật đúng một lần là mọi đường dưới đây cùng bị giữ.

| Đường | Nơi gọi | Qua cổng? |
|---|---|---|
| Ghi một / nhiều chứng từ ở ACC14 | `KN:documents/document.service.ts:784-827` | Có |
| Tự ghi khi nhận (chế độ tự động) | Cùng hàm nhận, `:742-769` | Có |
| API nhận một, nhận lô | `KN:documents/document.routes.ts:83`, `:102` | Có |
| Module trong Kế toán nộp chứng từ | `KN:documents/document.service.ts:416-424` | Có |
| Chứng từ kéo về từ kết nối | Luôn chờ; khi ghi thì vào cùng hàm | Có |
| Lần chuyển sổ sau chốt ngày | `KN:store-day/transfer.ts:95-126` | Có, kèm mã lần chuyển |
| Huỷ sau khi đã chốt | `KN:store-day/gate.ts:110-120` | Đánh dấu cần kiểm lại |
| Xem thử định khoản | Giao dịch bị huỷ | Bỏ qua, không vào sổ |
| Phiếu kế toán tay, bút toán kết chuyển | Không đi qua cửa chứng từ | **Không.** Đúng ý: không phải chứng từ bán lẻ |

### 3.2 Chứng từ được ghi ngay dù ngày chưa chốt

Kể cả khi đã khai phạm vi, `KN:store-day/gate.ts:54-64` cho qua:

- phiếu thu của khách: thu nợ, **tiền QR về sau**;
- đơn có tiền thu **nhỏ hơn** tổng đơn.

Cách nhận ra "đơn nợ" này bắt nhầm hai loại đơn của Kiot:

| Loại | Vì sao nhầm | Nguồn |
|---|---|---|
| Đơn chờ tiền QR | Kiot bỏ phần QR khỏi danh sách tiền thu; không gửi dấu hiệu nào để phân biệt với nợ | `KI:ke-toan/nap-chung-tu.ts:52-55` · `KI:ke-toan/chung-tu.ts:87-90` |
| Đơn đổi hàng | Phần đối trừ với phiếu trả cũng không nằm trong tiền thu | `KI:ke-toan/chung-tu.ts:87-90` |

### 3.3 Chỗ hở do thứ tự xét

Đọc mã mà suy ra, **chưa chạy thử**. Ở chế độ duyệt (mặc định), chứng từ dừng ở chặng 6, không tới cổng. Hệ quả khi đã bật phạm vi:

1. Đơn về muộn sau khi ngày đã chốt chỉ thành `pending`. Ngày **không** bị đánh dấu cần kiểm lại.
2. Kế toán bấm ghi thì bị từ chối vì phải đi qua lần chuyển (`KN:store-day/gate.ts:156-158`).
3. Lần chuyển cũ không có chứng từ này, và cùng một lần chốt chỉ cấp một lần chuyển (`KN:store-day/transfer.ts:47-48`).
4. Chứng từ kẹt cho tới khi có người mở lại ngày.

Ngoài ra chứng từ chờ ở chế độ duyệt không mang mã `SD-HOLD`, nên Kiot không biết nó chờ duyệt hay chờ chốt ngày.

### 3.4 Năm việc phải đi cùng nhau khi bật cho Kiot

| Thiếu việc nào | Thì sao |
|---|---|
| Phạm vi là **danh sách nguồn × loại chứng từ** | Nhân chỉ giữ một hàm khai phạm vi, khai sau đè khai trước. Tiền tố trần `kiot.` giữ cả phiếu kho, trái chính sách dòng 12 |
| **Nguồn số liệu** của Kiot | Không có danh sách ca dự kiến thì bị coi là thiếu (`DN:store-day.ts:33`), không chốt được ngày, chứng từ kẹt |
| **Việc "chốt ngày"** cho cửa hàng Kiot | Danh sách việc hiện tính từ bảng ca của POS (`KT:modules/pos/api/dong-ngay.ts:81-107`), cửa hàng Kiot không có việc nào để ký |
| Phân biệt **chờ QR, đối trừ, nợ** | Đơn chờ QR và đơn đổi lọt cổng |
| Báo muộn **trước** khi xét chế độ duyệt | Chỗ hở 3.3 |

**Khi khai phạm vi bị thiếu.** Hôm nay mặc định cho qua. Đề xuất: nguồn đã đăng ký mức 3 (có ca, có bảng kê ngày) mà không tìm thấy phạm vi thì **giữ chờ và báo**, không ghi. Nguồn chưa đăng ký giữ như cũ để không đổi hành vi của người đang dùng. Câu V2-D-2.

## 4. Hợp đồng nguồn bán lẻ

`BIZCITY-RETAIL-SOURCE-v1` **vẫn là bản nháp 1.0.0-draft, "chưa có mã"** (`KT:docs/contracts/BIZCITY-RETAIL-SOURCE-v1.md:4`). Khuôn JSON đã có. Tìm trong mã: không nơi nào đọc `extra.retail`, không có đường `retail/facts`, `retail/sources`, `retail/days`.

| Phần | Kế toán | Kiot |
|---|---|---|
| Nhận chứng từ, xin huỷ, tìm theo nguồn | **Có mã** | **Đang dùng** |
| Sự kiện đã ghi sổ / đã đảo | **Có mã** | Chưa nhận; đang hỏi lại |
| Đăng ký nguồn, khai mức 1–3 | Nháp | Chưa |
| Quầy, ca, bảng kê ngày (`retail/facts`) | Nháp | Chưa gửi |
| Trạng thái ngày (`retail/days`), sự kiện ngày đóng / mở lại | Nháp | Chưa nhận |

### 4.1 `extra.retail` Kiot đang gửi

Nguồn: `KI:ke-toan/ngu-canh.ts:9-21`, `KI:ke-toan/nap-chung-tu.ts:55`, `:71`.

| Trường | Đơn bán, phiếu trả | Ghi chú |
|---|---|---|
| `v`, `counter`, `shift`, `cashier`, `channel`, `soldAt`, `origin` | **Đủ** | Bán ngoài ca thì `shift` để trống; `origin` luôn trống |
| `offline` | **Thiếu** | Kiot biết đơn nào bán lúc mất mạng, chỉ chưa gửi |
| Dấu "đang chờ tiền QR" | **Thiếu**, khuôn cũng chưa có | Cần thêm vào hợp đồng (KT-MOI-D-3) |

Chưa kèm `extra.retail`: phiếu thu QR, phiếu thu nợ, tiền ship, chênh két, chuyển tiền, phiếu kho. Phiếu thu tiền và chênh két cần có quầy và ca thì mới đối chiếu được két.

`extra.retail` không nằm trong mã băm của Kiot, nên đổi tên quầy không sinh phiên bản mới. Khi gửi lại, Kiot dùng đúng bản đã khoá, nên Kế toán vẫn thấy cùng nội dung.

Tài liệu khung của Kế toán (`KT:docs/framework/06-NGUON-BAN-HANG.md` §2) còn ghi Kiot "không gửi quầy, ca". Câu đó đã cũ.

### 4.2 Bảng kê ngày phải có gì

Mục đích: Kế toán biết **còn thiếu gì**, không chỉ cộng những gì đã nhận.

| Cần | Khuôn nháp | Đề xuất |
|---|---|---|
| Số đơn, tổng tiền, danh sách mã đơn và phiếu trả, theo quầy | Có | Dùng luôn |
| Danh sách ca của quầy; lý do quầy không bán | Có | Dùng luôn |
| Tổng theo cách trả | Có `byMethod`, một con số | Tách **thu** và **hoàn** |
| Tiền chờ QR; nợ mới; nợ đã thu; đối trừ đổi hàng | Thiếu | Thêm, mỗi loại một số |
| Phiên bản và mã băm từng chứng từ | Thiếu | Thêm. Thiếu nó thì Kế toán giữ bản cũ mà vẫn đếm khớp |
| Số thứ tự cuối | Thiếu | Thêm **số thứ tự bảng kê**, tăng dần theo cửa hàng |
| Đơn mất mạng chưa lên | Thiếu | Thêm số đơn, tổng tiền, lý do (Kiot đã có lúc chốt ca: `KI:actions/ca.ts:156`) |

**Không dùng số phiếu làm "số thứ tự cuối".** Số phiếu đếm theo cửa hàng, không theo quầy, và máy bán mất mạng được cấp trước cả dải số (`KI:ban-mat-mang/dai-so.ts`). Trống số là bình thường, không phải mất đơn. Kiot phải đếm bảng kê từ **bảng đơn**, không từ hàng đợi; đếm từ hàng đợi thì đơn lọt khỏi hàng đợi sẽ không ai thấy.

## 5. Đóng ca khác chốt ngày

| | Đóng ca | Chốt ngày |
|---|---|---|
| Ở đâu | Kiot, từng quầy | Kế toán, từng cửa hàng |
| Ai làm | Thu ngân có quyền | Cửa hàng trưởng; mở lại là kế toán trưởng |
| Việc | Đếm két, ghi chênh lệch, bàn giao | Xác nhận đủ nguồn, không còn lỗi chặn, cho chuyển sổ |
| Mã | `KI:actions/ca.ts:145-198` | `DN:routes.ts`, `DN:store-day.ts` |
| Kết quả | Biên bản ca; chênh két thành một phiếu gửi Kế toán | Quyết định có người, giờ, phiên bản luật; rồi mới chuyển sổ |
| Không làm | **Không đóng ngày, không ghi sổ** | Không khoá kỳ, không mở kỳ |

Kiot có thêm nút **khoá sổ** (`KI:khoa-so/chan.ts`): chỉ chặn sửa phiếu cũ tại cửa hàng. Nút này cũng không phải chốt ngày. Cửa hàng chạy một mình dùng đóng ca và khoá sổ; không hiện "ngày kế toán".

Chốt ngày và chuyển sổ là **hai bước**. Chốt xong mà chuyển lỗi thì ngày vẫn là đã chốt, chứng từ lỗi hiện rõ lý do, chạy tiếp cùng lần chuyển (`KN:store-day/transfer.ts:69-93`).

### 5.1 Ngày kinh doanh, giờ cắt, ca qua đêm

| Việc | Kế toán | Kiot hôm nay |
|---|---|---|
| Múi giờ | Cố định +07:00 | +07:00 |
| Giờ cắt | Từng cửa hàng, mặc định 00:00 | **Không có.** Ngày là ngày lịch |
| Ngày của đơn | Theo giờ cắt | `KI:ban-hang/lap-don.ts:126` |
| Ngày của phiếu trả | Theo giờ cắt | `KI:ban-hang/lap-phieu-tra.ts:56` |
| Ngày của chênh két | Theo ngày của ca | Ngày **đóng** ca (`KI:ke-toan/lech-ket.ts:27-31`) |
| Ngày của tiền QR về | Ngày tiền về | Ngày tiền về (`KI:ke-toan/nap-chung-tu.ts:79`) |

Hậu quả: ca 22:00–02:00 ở Kiot bị chia làm hai ngày, chênh két rơi vào ngày sau. Cửa hàng bán qua đêm thì số két không bao giờ khớp số đơn.

Luật đích: một cửa hàng có một giờ cắt; đơn, phiếu trả, phiếu thu tại quầy, chênh két của cùng ca dùng **cùng một hàm** tính ngày; ngày được ghi cứng lên chứng từ lúc lập; đổi giờ cắt chỉ áp cho ca mở sau đó và có lịch sử. Ai giữ giờ cắt: câu V2-D-3.

### 5.2 Mười hai nhóm kiểm soát

"Chặn" là không cho chốt ngày. "Báo" là chốt được nhưng ghi lại. Cột mức là **đề xuất**, trừ chỗ ghi "đã chốt". Sai số cho phép mặc định bằng **0**; hai chênh +200.000 và −200.000 là hai lỗi, không bù nhau (`DN:store-day.ts:37-45`).

| Nhóm | Số thực | Số kỳ vọng | Mức | Ai xử | Hôm nay |
|---|---|---|---|---|---|
| 1. Đủ nguồn | Quầy, ca, chứng từ đã nhận | Bảng kê ngày của Kiot | Chặn | Cửa hàng trưởng | Có khung, chưa có nguồn Kiot |
| 2. Bán hàng | Số đơn, tổng bán, tổng trả ở Kế toán | Bảng kê | Chặn | Cửa hàng trưởng | Kiot tự so khi bấm (`KI:ke-toan/doi-soat.ts:26-47`) |
| 3. Tiền mặt | Tiền đếm | Đầu ca + bán + thu nợ − hoàn − chuyển đi | Chặn tới khi có lý do | Thu ngân, rồi cửa hàng trưởng | Kiot tính đủ khi đóng ca |
| 4. Cách trả | Tổng từng cách trả | Bảng kê theo cách trả | Chặn | Cửa hàng trưởng | Chưa so |
| 5. Ngân hàng | Tiền thật đã về | Phần QR của đơn | Chờ trong 24 giờ, quá hạn thì chặn (đã chốt) | Kế toán | Kế toán có luật hạn; Kiot chưa gửi số |
| 6. Tồn kho | Dòng xuất, nhập | Dòng hàng trên đơn, phiếu | Báo; phiếu kho ở ngoài cổng (đã chốt) | Kho | Chưa so theo ngày |
| 7. Nội bộ | Chuyển kho, chuyển tiền hai đầu | Bên kia đã nhận | Báo | Hai cửa hàng | Có phiếu, chưa so theo ngày |
| 8. Sổ cái | Số chứng từ đã ghi, có bút toán, đúng phiên bản | Lần chuyển | Chặn "đã ghi đủ" | Kế toán | Có (`KN:store-day/transfer.ts:129-150`) |
| 9. Quyền | Người ký, quyền lúc ký | Phân công đúng cửa hàng | Chặn | Quản trị | Có ở Kế toán |
| 10. Truy vết | Đơn → chứng từ → bút toán | Đi được hai chiều | Chặn phát hành, không chặn ngày | Kỹ thuật | Kiot chưa lưu mã bút toán |
| 11. Ngoại lệ | Đơn về muộn, mất mạng, chốt bất chấp | Đã có người xử, có lý do | Chặn khi chưa xử | Cửa hàng trưởng | Kiot có lý do lúc đóng ca; chưa gửi |
| 12. Đối chiếu cuối | Tổng ở Kiot, Kế toán, sổ cái | Ba số bằng nhau | Báo ngay, xử trước kỳ | Kế toán | Có phép so một ngày, chạy tay |

Mỗi lỗi lưu: nguồn số, số thực, số kỳ vọng, sai số được duyệt, mức, người xử, cách xử, bằng chứng.

### 5.3 Tình huống dễ sai

| Tình huống | Luật | Trạng thái mã |
|---|---|---|
| QR đang chờ | Là tiền **chờ**, không phải nợ. Không chặn chốt trong 24 giờ; quá hạn thì chặn. Đơn có được vào sổ trước không: câu V2-D-1 | Đang bị coi là nợ (3.2) |
| Bán nợ thật, thu nợ | Ghi ngay (đã chốt). Vẫn tính trong bảng kê | Có |
| Đơn về muộn, đơn mất mạng | Đơn giữ ngày lúc bán. Ghi ngay, ngày bị đánh dấu kiểm lại, không tự mở lại (đã chốt) | Có ở chế độ tự động; hở ở chế độ duyệt (3.3) |
| Ngày không bán | Cần một xác nhận "không bán" của từng quầy. Không gửi gì là **thiếu**, không phải 0 | Kế toán có luật; Kiot chưa gửi |
| Kỳ kế toán đã khoá | Không ghi, không tự mở kỳ; chứng từ nằm lỗi có lý do; kế toán xử | Có, có ca thử |
| Huỷ sau khi chốt | Dừng lần chuyển chưa xong, kiểm lại ngày | Có |
| Mở lại ngày | Kế toán trưởng, có lý do; phần đã ghi giữ nguyên | Có |

## 6. Chỗ tệp chủ khác điều đã chốt

Chính sách ở `KT:docs/dac-ta-nghiep-vu/van-hanh-chuoi/STORE-DAY.md` §7, chốt 24/12/2026. Không tự đổi.

| Tệp chủ V2 §7–§8 | Đã chốt | Đề xuất |
|---|---|---|
| Không bút toán nào trước chốt, trừ ngoại lệ được duyệt | Ngoại lệ: đơn nợ, thu nợ, tiền QR về, đơn muộn, cửa hàng ngoại lệ, phiếu kho | Giữ. Ca thử phải chứng minh **đúng** danh sách này, không thêm loại nào |
| Đơn muộn thành việc chờ xem xét | Ghi ngay rồi kiểm lại ngày | Giữ |
| Không để QR chờ đi đường nợ | Chưa chốt riêng cho đơn chờ QR | Câu V2-D-1 |
| Còn khoản chưa xử thì không cho đóng | QR chưa tới hạn và đơn mất mạng chưa lên: vẫn cho đóng | Giữ |
| Thiếu phạm vi thì không được mặc định cho qua | Chưa chốt; mã đang cho qua | Câu V2-D-2 |

## 7. Ca thử X07: chứng từ tới sổ đúng một lần

Chạy với **hai bản cài thật**, dữ liệu giả. Đọc bảng chứng từ và bảng bút toán ở CSDL Kế toán; không tính "trả về 200" là đạt. `CT` là số chứng từ, `BT` là số bộ bút toán còn hiệu lực. Với đơn bán tiền mặt, một chứng từ có một bộ bút toán; số dòng theo luật định khoản, phải ghi vào bộ mẫu trước khi chạy.

`KI-T` = open-kiot `apps/api/test/`; `KI-TH` = open-kiot `apps/api/tich-hop/ke-toan-that.it.ts`; `KT-T` = open-ketoan `apps/api/test/`.

| Ca | Làm | CT | BT | Đã có ca |
|---|---|---|---|---|
| X07-01 | Bán tiền mặt, duyệt | 1 | 0 rồi 1 | `KI-TH:29` |
| X07-02 | Ngắt mạng trước khi Kế toán lưu | 0, nối lại thì 1 | 0 rồi 1 | `KI-T/ke-toan-giao:42` (giả lập) |
| X07-03 | Kế toán lưu xong, mất trả lời | 1 | 1 | `KI-TH:79` |
| X07-04 | Gửi lặp 100 lần, rồi 100 lần song song, **trước và sau** khi đã ghi | 1 | 1 | Chưa (mới có vài lần) |
| X07-05 | Cùng phiên bản, lệch một đồng | 1, bản cũ giữ nguyên, 409 | Không đổi | `KI-T/ke-toan-giao:86` (giả lập) |
| X07-06 | Phiên bản 2 tới sau bản 1 đã ghi | 1, phiên bản 2 | 1 còn hiệu lực, bản cũ bị đảo | `KI-TH:61` |
| X07-07 | Bản 2 tới trước, bản 1 tới sau | 1, phiên bản 2; bản 1 bị từ chối | 1 | Chưa |
| X07-08 | Mã hàng / cách trả chưa có ánh xạ | 0 hoặc 1 chờ xử, có lý do | 0 | Một phần: cách trả chặn tại Kiot |
| X07-09 | Khoá của cửa hàng B, mã của cửa hàng A; chi nhánh lạ | 0 ở cả hai sổ | 0 | `KI-T/ke-toan-giao-cua-hang` (giả lập) |
| X07-10 | Trả một phần rồi trả hết | 3 (đơn, hai phiếu trả) | 3, đúng đơn gốc | `KI-TH:110` có một phiếu trả |
| X07-11 | Đổi hàng có bù tiền | 2 | 2, nợ khách về 0 | `KI-TH:121` |
| X07-12 | Huỷ đơn đã gửi, rồi huỷ lặp | 1 đã huỷ | Hiệu lực về 0 | `KI-TH:150` |
| X07-13 | Trả tiền mặt + QR + voucher | Theo số phiếu thu riêng; tổng tiền bằng tổng đơn | Mỗi khoản đúng một lần | Một phần: `KI-TH:134` |
| X07-14 | Tắt ngang Kiot giữa lô 100 rồi bật lại | 100 | 100 | `KI-T/ke-toan-giao:125` (giả lập, hai tiến trình) |
| X07-15 | Kế toán từ chối 1 trong 100 | 99 và 1 có lỗi | 99 | `KI-T/ke-toan-giao:86` |
| X07-16 | Từ đơn mở tới bút toán, và ngược lại | Cùng một mã | Cùng một mã | `KI-TH:29` một chiều |
| X07-17 | Kế toán tắt, bán 200 đơn ở 2 cửa hàng, bật lại | 200, đúng từng sổ | 200 sau khi duyệt | Chưa |

## 8. Ca thử X08: chốt ngày

Các ca `KT-T` bên dưới đều dùng mã `pos:`. **Chưa có ca nào dùng mã `kiot.`**, nên chúng chứng minh luật, chưa chứng minh Kiot đi qua luật.

| Ca | Làm | CT | BT | Ca có sẵn để chép |
|---|---|---|---|---|
| X08-01 | Khai phạm vi cho Kiot, bán 10 đơn, chưa chốt | 10 chờ | 0 | `KT-T/bl-30-cong-ghi-so:31` |
| X08-02 | **Gỡ phạm vi** của nguồn đã khai mức 3 | 10 chờ, có cảnh báo | 0 | Chưa; hiện sẽ ra 10 |
| X08-03 | Ghi lẻ, ghi hàng loạt, tự ghi, API một / lô, module | 10 chờ | 0 với **từng** đường | `:45`, `:56`, `:68` |
| X08-04 | Chốt rồi chuyển sổ | 10 đã ghi | 10 | `:176` |
| X08-05 | Chuyển lại, chốt lại, mất trả lời lúc chuyển | 10 | 10 | `:195`, `:205` |
| X08-06 | 2 cửa hàng × 2 quầy × 2 ca; chỉ chốt A | A ghi hết, B chờ hết | B = 0 | `KT-T/bl-30-hoi-tu:71` |
| X08-07 | Ca 22:00–02:00, giờ cắt 04:00 | Cùng một ngày, cả chênh két | 0 trước chốt | `KT-T/l1-c18:48` |
| X08-08 | Ngày không bán, có xác nhận / không có | 0 | 0; có thì chốt được, không thì không | `KT-T/bl-30-mo-hinh-dong-ngay:45`, `:52` |
| X08-09 | Kiot 10 đơn, Kế toán nhận 9 | 9 chờ | 0; không chốt được, nêu đúng mã thiếu | `:112` (thiếu quầy, chưa phải thiếu đơn) |
| X08-10 | Đủ 10 đơn nhưng một đơn là phiên bản cũ | 10 | 0; không chốt được | Chưa |
| X08-11 | Đơn chờ QR, ngày chưa chốt | 1 | **0** nếu V2-D-1 được duyệt | Chưa |
| X08-12 | Bán nợ thật; thu nợ | 2 | 2 ngay, đúng chính sách | `:76` |
| X08-13 | Đơn đổi hàng, không nợ | 2 chờ | 0 | Chưa; hiện đơn mới sẽ lọt |
| X08-14 | QR quá 24 giờ | Giữ nguyên | Không chốt được | `:308`, `KT-T/l1-c20:113` |
| X08-15 | Đơn mất mạng về sau chốt, ở chế độ **tự động** | 11 | 11; ngày cần kiểm lại | `:235` |
| X08-16 | Như trên, ở chế độ **duyệt** | 11; ngày cần kiểm lại | 10, rồi 11 sau khi chốt lại | Chưa; mục 3.3 |
| X08-17 | Trả hàng, huỷ đơn sau chốt | Đúng số phiếu | Không ghi chứng từ đã huỷ; lần chuyển dừng | `:282` |
| X08-18 | Kỳ bị khoá giữa chốt và chuyển | Có lỗi, có lý do | Không thêm | `KT-T/bl-30-cong-ghi-so-lon:104` |
| X08-19 | Sai vai, sai cửa hàng, quyền bị thu lúc ký | Không đổi | Không đổi | `:137`, `KT-T/bl-30-cua-hang-truong:65` |
| X08-20 | Hai người chốt cùng lúc; chốt cùng lúc với mở lại; bán cùng lúc với chốt | Một quyết định; đơn hoặc nằm trong lần chốt, hoặc là muộn | Không sót, không trùng | `:155` mới có hai người chốt |
| X08-21 | Mở lại, sửa, chốt lại | Đúng phiên bản mới | Chỉ thêm phần đổi | `:262`, `KT-T/bl-30-hoi-tu:95` |
| X08-22 | Phiếu kho của Kiot khi ngày chưa chốt | Không bị cổng giữ | Theo chế độ duyệt | Chưa |
| X08-23 | Đóng đủ mọi ca ở Kiot | Không đổi | 0; ngày vẫn chưa chốt | `KT-T/l1-c26:72` |

Dòng chỉ ghi `:số` là ở `KT-T/bl-30-cong-ghi-so.test.ts`. Lượt này chỉ đọc, không chạy ca nào.

## 9. Việc ở từng repo

| Mã | Repo | Việc | Xong khi |
|---|---|---|---|
| D-K01 | Kiot | Ca X07 với Kế toán thật, hai cửa hàng (gộp vào L3-K03) | X07-01…17, có mã lượt chạy |
| D-K02 | Kiot | Giờ cắt theo cửa hàng, một hàm tính ngày | X08-07 |
| D-K03 | Kiot | Gửi `offline`; thêm quầy, ca vào phiếu thu và chênh két; dấu chờ QR | Khớp khuôn hợp đồng |
| D-K04 | Kiot | Gửi quầy, ca, bảng kê ngày, xác nhận không bán | X08-08…10 |
| D-K05 | Kiot | Lưu phiên bản đã ghi và mã bút toán; mở được từ đơn | X07-16 |
| D-K06 | Kiot | Màn tách ba trạng thái; hiện ngày ở Kế toán, chỉ đọc (L3-K18) | Không câu nào gọi "đã nhận" là "đã vào sổ" |
| KT-MOI-D-1 | Kế toán | Phạm vi và nguồn số liệu thành danh sách, lọc theo loại chứng từ; từng cửa hàng bật riêng (tách từ L3-U07) | X08-01, 06, 22; bộ thử `pos:` cũ vẫn đạt |
| KT-MOI-D-2 | Kế toán | Nguồn mức 3 mất phạm vi thì giữ chờ và báo | X08-02 |
| KT-MOI-D-3 | Kế toán | Phân biệt nợ, chờ QR, đối trừ | X08-11, 12, 13 |
| KT-MOI-D-4 | Kế toán | Đơn muộn ở chế độ duyệt cũng đánh dấu ngày; chờ chốt thì có `SD-HOLD` | X08-16 |
| KT-MOI-D-5 | Kế toán | Chốt bản 1.0 của hợp đồng, thêm trường ở 4.2; làm `retail/sources`, `retail/facts`, `retail/days` (tách từ L3-U09) | Bộ mẫu hai repo giống nhau |
| KT-MOI-D-6 | Kế toán | Việc "chốt ngày" cho cửa hàng không dùng POS; so bảng kê với chứng từ trước khi ký | X08-04, 09, 10 |
| KT-MOI-D-7 | Kế toán | Sự kiện ngày đã đóng / mở lại | D-K06 |
| LOI-MOI-D-1 | Lõi | Khoá ứng dụng nhận `<app>.<loại>:` và cho app mở thêm cửa nhận. **Đã có mã** ở bản thử 0.9.19 (`OB:CHANGELOG.md:50-59`), cả hai app còn ghim 0.9.18 | Có bản ổn định; không xin lõi viết thêm |

**Thứ tự PR**

1. D-K01, D-K02, D-K05. Không cần chờ ai.
2. Chốt hợp đồng: KT-MOI-D-5 phần chữ và khuôn. Hai repo dùng cùng bộ mẫu.
3. KT-MOI-D-1, 3, 4, 6 ở Kế toán, **chưa bật**.
4. KT-MOI-D-5 phần mã, rồi D-K03, D-K04 ở Kiot.
5. KT-MOI-D-2, D-7, rồi D-K06.
6. Bật cho một cửa hàng thử, chạy đủ X08, rồi cửa hàng thứ hai. Sau đó mới tới cửa hàng thật.

Muốn tắt: gỡ cửa hàng khỏi phạm vi và **khai lại mức nguồn**, để việc tắt là quyết định có người chịu trách nhiệm, không phải quên khai. Trong lúc chờ, giữ Kế toán ở chế độ duyệt và dặn kế toán chỉ ghi sau khi cửa hàng báo xong ngày. Đây là cách làm tay, không phải kiểm soát của máy.

## 10. Câu hỏi cho chủ dự án

| Mã | Câu hỏi | Đề xuất | Nếu chọn khác | Chặn |
|---|---|---|---|---|
| **V2-D-1** | Đơn chờ tiền QR có phải chờ chốt ngày mới vào sổ không? | Có. Chỉ nợ thật mới ghi ngay. Tiền QR về mà đơn chưa vào sổ thì phiếu thu chờ cùng đơn; điểm này sửa dòng 11 của chính sách 24/12 | Ghi ngay như nợ: sổ hiện khách nợ trong lúc chờ, và có bút toán trước khi chốt ngày | KT-MOI-D-3, D-K03 |
| **V2-D-2** | Nguồn đã khai là có chốt ngày mà máy không tìm thấy phạm vi: giữ hay cho qua? | Giữ chờ và báo. Quầy vẫn bán | Cho qua như hôm nay: cấu hình sót thì sổ nhận sớm mà không ai biết | KT-MOI-D-2 |
| **V2-D-3** | Giờ cắt ngày đặt ở đâu khi cửa hàng nối Kế toán? | Kiot giữ, vì quầy phải chạy khi Kế toán tắt; gửi kèm bảng kê; Kế toán thấy khác thì báo | Kế toán giữ: Kiot phải chép về và chờ khi mất nối | D-K02 |
| **V2-D-4** | Thiếu đơn so với bảng kê mà vẫn cần chốt thì ai được vượt? | Không ai vượt; đơn mất mạng đã khai lý do thì tính là "muộn", không phải "thiếu" | Cho kế toán trưởng vượt có lý do: linh hoạt, nhưng ngày chốt không còn nghĩa là đủ | KT-MOI-D-6 |
