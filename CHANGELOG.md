# Changelog

## [Unreleased]

### Hoá đơn điện tử
- 2027-01-01 — <!-- [2027-01-01 07:14 PM Johnny Chu - Chu Hoàng Anh] PT-NO --> **Ba khoang cửa hàng, hoá đơn, mã phiếu thôi đọc thẳng bảng của khoang khác**: công tắc sổ quỹ, số phiếu thu chi lớn nhất và dòng đã sang bill Z nay hỏi qua khoang làm chủ dữ liệu. Cách chạy không đổi.
- 2027-01-01 — <!-- [2027-01-01 12:45 PM Johnny Chu - Chu Hoàng Anh] L2-GUI-LAI-Z --> **Hoá đơn lỗi có dòng đã sang bill Z thì không gửi lại bản cũ.** Trước đây bấm Gửi lại (hoặc việc ngầm đang chờ) vẫn phát hành cả dòng đó. Nay nút Gửi lại ẩn, máy chủ từ chối kèm lý do; bấm Gửi thuế để lập lại từ các dòng còn phải khai. Lần gửi trước chưa rõ kết quả thì vẫn tra nhà cung cấp trước.
- 2027-01-01 — <!-- [2027-01-01 12:45 PM Johnny Chu - Chu Hoàng Anh] L2-DON-DAY-DU --> Thêm ca kiểm trên màn hình: một đơn đủ khách, khuyến mãi, quà, điểm, voucher, ghi chú và mã chi nhánh của quầy trên chứng từ Kế toán; khuyến mãi theo lô cận hạn.

### Đổi giao diện quầy
- 2027-01-01 — <!-- [2027-01-01 10:32 AM Johnny Chu - Chu Hoàng Anh] L1-MENU-QUY --> **Đầu trang hiện logo và tên cửa hàng của chi nhánh; nhóm Quỹ - Ngân hàng ẩn được.** Chi nhánh tắt sổ quỹ thì menu mất mục Quản lý quỹ; Thiết lập có công tắc "Menu Quỹ - Ngân hàng" để bỏ cả nhóm. Mặc định vẫn hiện đủ như trước.

- 2027-01-01 — <!-- [2027-01-01 05:04 PM Johnny Chu - Chu Hoàng Anh] L1-CHAN-TRANG-2 --> Trên điện thoại, trang dài (như Báo cáo khi có nhiều chi nhánh) vẫn thấy dòng "Open Backend phiên bản …" mà không phải cuộn; dòng này không che khối thanh toán.
- 2027-01-01 — <!-- [2027-01-01 10:43 AM Johnny Chu - Chu Hoàng Anh] L1-THANH-BEN --> Thanh bên trang Quản trị có nền trắng, viền nhẹ; mục đang mở có vạch màu.
- 2027-01-01 — <!-- [2027-01-01 10:11 AM Johnny Chu - Chu Hoàng Anh] L1-CHAN-TRANG --> **Mọi màn quầy có dòng "Open Backend phiên bản …" ở cuối trang.** Trước đó chỉ trang quản trị có. Số lấy từ máy chủ.
- 2027-01-01 — <!-- [2027-01-01 04:58 AM Johnny Chu - Chu Hoàng Anh] L1-MENU-CON-TRO --> Menu đầu trang không còn tự đóng khi màn vừa mở đặt con trỏ vào ô của nó (gặp ở màn Ca bán).
- 2027-01-01 — <!-- [2027-01-01 01:19 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-2 --> **Màn quầy theo mẫu đã duyệt.** Đầu trang còn hai hàng: năm nhóm Tổng quan, Kho, Quỹ - Ngân hàng, Báo cáo, Thiết lập ở hàng trên, dải tab ở hàng dưới; mục quản trị nằm trong nhóm Thiết lập, vẫn lọc theo quyền. Đổi ngôn ngữ, mật khẩu và đăng xuất nằm trong thẻ nhân viên. Hộp lập phiếu có tổng tiền ở chân hộp, điện thoại thì đầy màn. Phông Manrope để sẵn trong bộ cài, dùng được khi mất mạng. Cửa hàng có vài trăm quầy vẫn bấm được menu khi chưa chọn quầy.

### Đăng nhập
- 2027-01-01 — <!-- [2027-01-01 01:26 AM Johnny Chu - Chu Hoàng Anh] DN-BO-DON-VI --> **Bỏ ô Mã đơn vị khỏi màn đăng nhập.** Chỉ cần email và mật khẩu, máy chủ tự nhận cửa hàng. Máy chủ chứa nhiều cửa hàng thì phải đặt `VITE_KIOT_TENANT` khi dựng web; ô chọn cửa hàng làm sau, cùng phần quản lý nhiều cửa hàng.

### Mã phiếu
- 2027-01-01 — <!-- [2027-01-01 11:51 AM Johnny Chu - Chu Hoàng Anh] L2-MA-THU-CHI --> **Phiếu thu, phiếu chi có mã nối tiếp theo cửa hàng**, dạng `26001T01K234` và `26001C01K234`. Chi nhánh chọn mã theo cửa hàng ở Thiết lập › Mã phiếu thì mỗi khoản thu lúc bán, mỗi lần thu nợ, mỗi lần tiền chuyển khoản về lấy một mã thu; mỗi lần trả tiền khách lấy một mã chi. Chuyển từ phần mềm cũ thì gõ mã cuối cùng để chạy tiếp. Chi nhánh đánh số theo năm không đổi.

### Sửa màn bán
- 2027-01-01 — <!-- [2027-01-01 03:28 AM Johnny Chu - Chu Hoàng Anh] CA-F7 --> **Mở ca xong bấm F7 là ra hộp Thanh toán.** Trước đây màn bán phải hỏi lại máy chủ mới biết ca đã mở; mạng chậm thì hộp Mở ca bật lại.

### Sửa nâng cấp
- 2027-01-01 — <!-- [2027-01-01 06:42 PM Johnny Chu - Chu Hoàng Anh] P9-GIA --> **Nâng module `kiot` lên 0.1.22.** Thêm lệnh `kiot.price.set` (`POST /api/v1/kiot/bang-gia`): đặt giá phải nói rõ trước thuế hay đã gồm thuế. Bảng giá lưu thêm giá trước thuế (migration 0321). **Chưa đổi số tiền bán:** quầy vẫn tính theo giá gồm thuế, và mặt hàng khai 8% vẫn bán 8% tới bước GIA-3.
- 2027-01-01 — <!-- [2027-01-01 01:52 AM Johnny Chu - Chu Hoàng Anh] KIOT-0.1.21 --> **Nâng module `kiot` lên 0.1.21.** Màn duyệt đơn mất mạng thêm lệnh đọc `kiot.ca.closed`; giữ 0.1.20 thì cửa hàng đã cài số đó không nâng cấp được (`MODULE_IMMUTABLE`).
- 2026-12-31 — <!-- [2026-12-31 11:42 PM Johnny Chu - Chu Hoàng Anh] KIOT-0.1.20 --> **Nâng module `kiot` lên 0.1.20.** Mã trong `modules/` đã đổi ở lõi 0.9.18 và phần nhận đơn mất mạng mà số phiên bản giữ nguyên, nên cửa hàng đã cài 0.1.19 chạy migrate là dừng với `MODULE_IMMUTABLE`.

### Quyết định
- 2027-01-01 — <!-- [2027-01-01 05:41 PM Johnny Chu - Chu Hoàng Anh] P9-CHOT-14 --> **Chủ dự án chốt 11 câu về giá, chốt ngày, điểm và quyền của P9.** Ba câu về đơn chờ QR, thuế quà tặng và hàng không lên hoá đơn còn chờ kế toán trưởng. Chỉ tài liệu và Silk, chưa đổi mã.

### Sửa bộ kiểm
- 2027-01-01 — <!-- [2027-01-01 10:32 AM Johnny Chu - Chu Hoàng Anh] L2-SOAT-CHEO-3 --> **Thêm ca màn hình cho ba điểm của luồng thanh toán.** Hoá đơn chờ máy chủ xác nhận thì nút Thanh toán khoá kèm lý do; ngày xuất theo giờ Việt Nam quanh nửa đêm; một ô mã giảm giá thì voucher đổi điểm được xét trước, kể cả khi trùng mã với một chương trình khuyến mãi. Không đổi mã chạy ở cửa hàng.

- 2027-01-01 — <!-- [2027-01-01 05:45 PM Johnny Chu - Chu Hoàng Anh] P9-BC --> **Bảng điểm quản trị cửa hàng không còn tin chữ gõ tay.** Một mục chỉ được tính khi bộ kiểm tự mở được lượt chạy và kiểm được. Chưa mục nào có điểm, vẫn 0 / 194.
- 2027-01-01 — <!-- [2027-01-01 05:38 PM Johnny Chu - Chu Hoàng Anh] P9-DO --> **Khoá nợ phụ thuộc giữa các phần của mã.** `selfcheck` đỏ khi có bảng hoặc thao tác không chủ, ghi chéo, gọi ngược hay vòng mới; nợ cũ giữ ở mức hôm nay và chỉ được giảm. Lệnh lấy số migration chạy lại được với dải 0200–0399.
- 2027-01-01 — <!-- [2027-01-01 04:31 AM Johnny Chu - Chu Hoàng Anh] E2E-DON-CONG-TAC --> **Ca kiểm duyệt đơn mất mạng tắt lại công tắc khi xong.** Trước đó công tắc vẫn bật cho các ca chạy sau, nên ca "bốn lần gửi đều hết giờ" chuyển sang bán mất mạng và trượt khi chạy trọn bộ. Không đổi mã chạy ở cửa hàng.

### Thêm (nối Kế toán)
- 2026-12-31 — <!-- [2026-12-31 05:24 PM Johnny Chu - Chu Hoàng Anh] KT-NGUON --> **Đơn bán và phiếu trả gửi sang Kế toán kèm quầy, ca, thu ngân và kênh** ở `extra.retail` (hợp đồng `bizcity_retail_source@1` của open-ketoan). Bán ngoài ca gửi `shift: null`. Không gửi tên hay số điện thoại khách trong khối này. Đơn đã gửi từ trước giữ nguyên, không ghi sổ lại. Không có migration. Kế toán lưu khối này nhưng chưa có màn nào đọc.

### Tài liệu
- 2027-01-01 — <!-- [2027-01-01 01:56 PM Johnny Chu - Chu Hoàng Anh] P9-GIA --> **Chốt cách tính voucher (ADR-0013):** voucher cửa hàng là giảm giá; voucher đổi điểm là hình thức thanh toán, thuế tính trên giá đủ. Chỉ tài liệu, cách tính ở quầy chưa đổi.
- 2027-01-01 — <!-- [2027-01-01 01:04 PM Johnny Chu - Chu Hoàng Anh] P9-THUE --> **Ghi quyết định thuế:** hàng đang khai 8% chuyển sang 10% từ 01/01/2027. Chỉ tài liệu; mức thuế của từng mặt hàng chưa đổi. Thêm ADR-0013 (đã duyệt): giá gốc trước thuế, thuế theo ngày, khuyến mại và quà gửi đủ nguồn.
- 2027-01-01 — <!-- [2027-01-01 12:38 PM Johnny Chu - Chu Hoàng Anh] P9-V2 --> **Nâng tài liệu P9 theo bản V2 của chủ dự án**, chưa viết mã. Thêm trang danh tính và quyền sửa, thao tác hai chiều, chứng từ và ngày cửa hàng, chia module, kế thừa lõi, bộ kiểm bằng chứng, bảng điểm module; kiểm kê 387 thao tác hiện có. 18 câu hỏi mới ở trang 70, nhóm E.
- 2027-01-01 — <!-- [2027-01-01 11:33 AM Johnny Chu - Chu Hoàng Anh] P9-B --> **Chủ dự án duyệt tám quyết định nền của P9 (nhóm B).** Chuỗi và "một người nhiều cửa hàng" đặt ở lõi; đơn mua lập ở Kế toán; bỏ 39 năng lực nên mẫu số bảng điểm là 194. Chưa viết mã, còn chờ câu C7.
- 2027-01-01 — <!-- [2027-01-01 11:21 AM Johnny Chu - Chu Hoàng Anh] P9-0 --> **Kế hoạch phase P9: quản trị cửa hàng và chuỗi**, chuyển từ open-pos-backend, chờ duyệt, chưa viết mã. Gồm kiểm kê nguồn bằng máy (748 mục bề mặt, 233 năng lực), tài liệu từng lane, đặc tả có hình, bảng điểm riêng và hai công cụ kiểm kê. ROADMAP cập nhật theo lõi 0.9.18 và các PR đã gộp.
- 2027-01-01 — <!-- [2027-01-01 10:55 AM Johnny Chu - Chu Hoàng Anh] CHAM-MAT-MANG --> Bảng điểm OpenPOS lên 1.208/1.281: 25 mục bán khi mất mạng có ca chứng minh; 18 mục còn lại ghi rõ thiếu ca nào.
- 2026-12-31 — <!-- [2026-12-31 11:59 PM Johnny Chu - Chu Hoàng Anh] README-OWNER-FIRST --> README bỏ khối liên hệ cuối trang; điện thoại và email vẫn ở thư đầu trang (chủ 2026-12-31).
- 2026-12-31 — <!-- [2026-12-31 11:32 PM Johnny Chu - Chu Hoàng Anh] README-OWNER-FIRST --> **README viết lại cho chủ cửa hàng** (ba cách dùng, cài thử, hiện trạng thật); thêm ba hướng dẫn ở `docs/huong-dan/`; khối Silk chuyển sang `docs/silk/README.md`.

### Sửa màn hoàn hàng
- 2026-12-31 — <!-- [2026-12-31 08:25 PM Johnny Chu - Chu Hoàng Anh] HOAN-TIM-DON --> **Mở đơn để hoàn, đổi hàng chỉ còn hai yêu cầu tới máy chủ.** Trước đây đơn của quầy khác thì màn hình hỏi danh sách đơn của từng quầy cùng lúc: cửa hàng nhiều quầy phải chờ lâu và các thao tác khác bị nghẽn theo. `kiot.return.prepare` trả thêm `sale_id`.

### Đổi (lõi 0.9.18)
- 2026-12-30 — <!-- [2026-12-30 09:03 AM Johnny Chu - Chu Hoàng Anh] CORE-0.9.18 --> **Lên lõi Open Backend 0.9.18** từ 0.9.17: `bizcity upgrade plan/apply`, `opensilk.lock.json` theo `SHA256SUMS` của bản có chữ ký. Ba migration lõi mới 0037–0039, chạy ở bước chuẩn bị CSDL như mọi migration lõi.
- **Ghim đổi sang địa chỉ `open-backend`.** Các gói lõi 0.9.18 trỏ nhau bằng địa chỉ này; giữ `open-silk` thì pnpm cài lõi hai bản.
- **Việc nền hỏi "cửa hàng nào có việc" phải khai lý do** (`apps/api/src/moi-cua-hang.ts`): từ 0.9.18, kết nối chưa gắn doanh nghiệp đọc được 0 dòng mà không báo lỗi. Đã sửa gửi Zalo, gửi chứng từ sang Kế toán, kéo sổ, kéo đơn, gửi hoá đơn và lệnh tự kiểm; phần xử lý từng cửa hàng vẫn chạy đúng trong cửa hàng đó.

### Tạm dừng port OpenPOS
- 2026-12-29 — <!-- [2026-12-29 08:41 PM Johnny Chu - Chu Hoàng Anh] NO-PORT-POS --> **Tạm dừng ở 1.183 / 1.281 chức năng**, chờ `open-backend` phát hành bản mới. 98 mục còn nợ ghi từng mục ở `docs/phases/NO-PORT-POS.md`: 43 bán khi mất mạng, 36 chờ nhà cung cấp thật, 15 chưa xong mã hoặc thiếu ca kiểm, 4 thiếu ca trên màn hình.
- **Bán khi mất mạng chưa có trong bản này**: tám PR #305–#312 còn mở. Đã kiểm trên bản gộp thử ngày 29/12/2026, còn lỗi phải sửa trước khi gộp (MM-1 đến MM-7 ở `docs/phases/NO-PORT-POS.md`).
- Kế toán, ngân hàng, hoá đơn điện tử, Zalo và bot đơn online mới chạy với bản giả lập.

### Thêm (chuyển từ OpenPOS, trả hàng, khuyến mại, hoá đơn)
- 2026-12-29 — <!-- [2026-12-29 01:12 AM Johnny Chu - Chu Hoàng Anh] TICH-HOP-12 --> **Địa chỉ OpenPOS cũ** `/pos/<màn>` mở đúng màn Kiot (#235); mẫu máy chủ web ở `docker/web.conf.template`.
- **Trả hàng**: lịch sử hoàn đầy đủ, xin duyệt trả ngay ở hộp hoàn, chứng từ nêu kho hàng lỗi (#243).
- **Khuyến mại**: báo còn tặng, còn giảm bao nhiêu khi hết hạn mức (#240); ưu đãi theo hạng thành viên; đơn ghi số bản chương trình (#245). Migration 0300–0302.
- **Hoá đơn điện tử**: bản xem trước, câu lỗi nói rõ nguyên nhân (#242). Vẫn chỉ có nhà cung cấp giả lập.
- **Hàng hoá**: đánh dấu mặt hàng không được bán, mã vạch theo lô, nhóm hàng hiện ở quầy theo chi nhánh (#244–#246). Migration 0303. Quầy duyệt hàng theo nhóm (#283), quét mã lô (#281).
- **Tiền ship thu hộ và voucher giấy** ở máy chủ (#247), mặc định tắt; Kế toán phải khai lý do `POS-SHIP-THU-HO` trước. Migration 0304. Màn bán có ô nhập (#276, #279); màn khai loại voucher giấy (#290).
- **Đơn online**: màn của cửa hàng, chia đơn cho cửa hàng (#249, #250, #265). Mới chạy với bot giả lập. Migration 0282.
- **Màn Đơn hàng**: lọc nguồn bán, xuất Excel, sửa ghi chú, dấu đã in, QR phần còn nợ, phiếu bán do kế toán lập chỉ để xem (#256, #257, #259).
- **Thiết lập**: các mục Voucher, Tích điểm, Khuyến mại, Nguồn bán (#260, #262, #264, #266).
- **Bảng khuyến mại**: giá sau khuyến mại, tồn quà, lý do chương trình không áp (#270).
- **Đơn online** đổ vào giỏ ở màn bán để thu tiền (#277); tab ghim kèm số đơn chờ, tắt được theo cửa hàng (#284, #290).
- **Kho quà** riêng của chi nhánh, xem tồn và chuyển hàng ngay ở màn bán (#253, #285). Migration 0268.
- **Phiếu chuyển kho**: làm lại phiếu bị từ chối, huỷ hết đề nghị chờ (#255). Migration 0290.
- **Khách hàng**: màn khách có hạng thành viên, xuất Excel (#273); hạn mức lượt của chương trình khuyến mại (#274).
- **Màn bán**: bảng hàng đủ 13 cột (#289), hiệu ứng theo dịp và nút tắt (#282), tab ghim Chính sách và Giao dịch thanh toán (#275, #291), chấm báo màn mới ở menu (#288).
- **Chọn đích danh nhân viên được giảm tay** (#293). Migration 0283.
- **Đào tạo**: màn soạn bài (#263). Người chỉ bán hàng đăng nhập là vào máy bán (#261).
- **Quà khuyến mại**: chương trình khai được số món khách chọn (#297); hộp hoá đơn nêu tên quà không rõ của hàng nào (#295).
- **Hỏi lại theo hình thức thu**: cửa hàng khai câu hỏi cho chuyển khoản, QR, thẻ; để trống thì không hỏi (#298).
- **Chi tiết phiếu chuyển kho** có chứng từ gốc và giá trị theo giá bán đang dùng (#299); bảng phiếu chia trang (#295).
- **Tồn có hoá đơn ở màn bán**, dạng "4 (+6 Z)", chặn bán quá phần có hoá đơn. Công tắc theo chi nhánh, mặc định tắt; khoá API ở Kế toán cần thêm quyền `pos:sell` (#301). Migration 0292.
- **Báo đơn vào nhóm Zalo của chi nhánh**, mặc định tắt; mới có đầu Zalo giả lập (#296). Migration 0284.

### Đổi hành vi
- **Chốt ca lệch két thì gửi phiếu sang Kế toán, mặc định bật** (#280). Kế toán cần có lý do `POS-THIEU-KET`, `POS-THUA-KET` và đối tượng `CN-<mã chi nhánh>`.
- **Ca bán trừ tiền mặt chuyển khỏi quầy** (#287). Chi nhánh có nhiều quầy đang mở ca thì phiếu chuyển tiền phải nêu quầy, thiếu thì trả 400 `TILL_REQUIRED`. Migration 0306.
- Mức đơn tối thiểu đặt được riêng cho từng chi nhánh (#286). Migration 0312.
- Chặn bán khi lệch tồn chưa giải trình, mặc định tắt (#254). Migration 0269.
- Tắt sổ quỹ két được theo chi nhánh; sổ quỹ cộng tiền ship thu bằng tiền mặt (#258, #272). Migration 0291.
- **Từng phần tiền thu phải tròn đồng** khi tổng đơn tròn đồng; sai thì trả 400 `PAYMENT_AMOUNT_INVALID`. Trước đây hai phần lẻ xu cộng lại vừa tổng thì vẫn được nhận. Đơn có tổng lẻ xu vẫn thu đúng tổng được (#300).
- Hạ quà chương trình phải ghi lý do; đơn lưu phần tặng thiếu (#248). Migration 0311.
- Mã không gửi thuế bán được giá 0đ; hàng gửi thuế chưa có giá thì không thêm vào giỏ (#269).

### Sửa
- Hỏi ngân hàng không còn giữ giao dịch cơ sở dữ liệu khi ngân hàng chậm (#251).
- Máy chủ không trả lời tới hết giờ chờ thì màn báo "Chưa rõ đơn đã tạo hay chưa", không còn hỏng cả màn (#239).


### Kiểm (dùng lại Silk của lõi)
- 2026-12-28 — <!-- [2026-12-28 10:12 PM Johnny Chu - Chu Hoàng Anh] SILK-I18N-R01 --> **Bộ chữ màn bán theo luật hai ngôn ngữ của lõi**: test gọi bộ kiểm của lõi (`messageErrors`, Silk `hoanganh8389/open-silk:platform.i18n-locale-invariants` luật R01, ghim open-backend v0.9.17) trên đúng bộ chữ `saleT` dùng lúc chạy: câu tiếng Anh có khoá lạ hoặc tham số khác tiếng Việt thì test đỏ. Bộ chữ hiện tại đã đạt, không đổi chữ nào. Biên nhận dùng lại: `docs/receipts/SILK-I18N-R01.json`.

### Thêm (màn bán, QR, hoá đơn, kho)
- 2026-12-28 — <!-- [2026-12-28 03:51 AM Johnny Chu - Chu Hoàng Anh] TICH-HOP-11 --> **Màn bán**: hộp hoá đơn điện tử sau khi thu tiền, voucher của khách, khuyến mại theo nguồn bán và chương trình đòi thông tin khách (#217, #218, #222).
- **Khung ứng dụng** (#219, #220): địa chỉ trống mở màn bán, trang quản trị ở `#/quan-tri`; đổi mật khẩu ở quầy; tab trang giữ bộ lọc đang xem.
- **Tra cứu lịch sử mua** của khách ở mọi chi nhánh (#221).
- **Thanh toán QR**: mã đúng số tiền của đơn, đơn tự chốt khi ngân hàng báo khớp, màn Giao dịch thanh toán (#212). Mới chạy với ngân hàng giả lập.
- **Hoá đơn**: xem chi tiết và lọc theo tuổi hàng; giao diện, màu theo chi nhánh; ghi lý do bị đăng xuất (#209, #210). Vẫn chỉ có nhà cung cấp giả lập.
- **Kho và báo cáo**: nhóm hàng chiến lược, đơn vị bán chính, tài khoản nhận tiền và cột Ngân hàng (#224–#226). Migration 0266, 0267.

- **Giỏ hàng**: bấm số tồn xem tồn cửa hàng cùng vùng, nêu dòng chưa khai thuế hoặc giá, khoá QR khi chưa khai tài khoản, cảnh báo lệch giờ (#229–#231, #233).
- **Bán số lẻ** theo đơn vị tính (#232), mặc định tắt: cửa hàng đang bán số lẻ phải bật và đánh dấu đơn vị trước. Migration 0310.
- **Duyệt trả hàng** (#234): quá hạn và đơn cửa hàng khác phải có người khác duyệt; hàng lỗi về kho hàng trả lại. Migration 0228.

### Đổi hành vi
- Trả đơn khác chi nhánh chỉ được khi hai chi nhánh khai cùng mã số thuế; trả đơn đã có hoá đơn mang mã số thuế cần quyền `kiot:tra-hang-hoa-don` (#234).

### Sửa
- Quà 0đ của hàng dưới 24 tháng tách sang bill Z ngay lúc chốt đơn (#214).
- Hai cửa sổ cùng hết phiên thì ít bị đăng xuất hơn (#205).

### Thêm (báo cáo, tổng quan, đào tạo, khoá sổ)
- 2026-12-27 — <!-- [2026-12-28 12:35 AM Johnny Chu - Chu Hoàng Anh] TICH-HOP-10 --> **Báo cáo bán hàng** (#194, #195): theo dòng, theo phiếu, thu tiền, theo danh mục, theo ngày; xuất Excel. **Sổ chăm sóc khách hàng, Chính sách bán hàng** (#196). **Tổng quan chi nhánh** (#197).
- **Tìm hàng ở quầy** theo thứ tự của OpenPOS, một ô nhiều mã vạch; **hàng nội bộ** 0đ, ô Khai thuế (#199). Migration 0262.
- **Đào tạo nhân viên** (#200), **Cho xuất điều chỉnh** (#201), **Vùng bán và tồn chi nhánh cùng vùng** (#203). Migration 0263–0265.
- **Hoá đơn**: PDF, email cho khách, tra mã số thuế (#189); **hàng dưới 24 tháng** phải xác nhận trước khi gửi thuế (#202). Migration 0243, 0244. Vẫn chỉ có nhà cung cấp giả lập.
- **Khoá sổ theo chi nhánh** (#204): phiếu lập trước mốc không thu nợ thêm, không sửa hình thức thanh toán, không gửi thuế. Migration 0245.
- **Cấu hình nhận tiền QR** và duyệt tài khoản (#190). Migration 0226.

### Sửa
- Chọn "Chưa khai chi nhánh" không còn bị hỏi lại mãi (#198).

- 2026-12-27 — <!-- [2026-12-27 11:32 PM Johnny Chu - Chu Hoàng Anh] OBM-3 --> Tài liệu: repo lõi đổi tên thành `hoanganh8389/open-backend`; khối README sinh lại để link trỏ tên mới. Ghim lõi giữ URL cũ (vẫn chuyển hướng) tới bản phát hành kế tiếp.

- 2026-12-27 — <!-- [2026-12-27 11:10 PM Johnny Chu - Chu Hoàng Anh] OBM-1 --> Tài liệu: tên hiển thị OpenSilk → **Open Backend** (trước đây là OpenSilk) trong README và AGENTS; khối README sinh lại từ opensilk-growth. Định danh, URL ghim lõi và lịch sử không đổi.

### Đổi hành vi khi nâng cấp
- 2026-12-27 — <!-- [2026-12-27 10:37 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-9 --> **Khung giờ bán 06:30–22:15 và đơn tối thiểu 1.000đ** (#178), theo mặc định của OpenPOS: ngoài khung giờ hoặc dưới mức này thì không ra đơn. Đổi trong Thiết lập; đơn tối thiểu đặt 0 là tắt.

### Thêm (chuyển kho, tồn max, thiết lập, hoá đơn điều chỉnh)
- **Đề nghị điều chuyển** (#182): lập, sửa, chọn lô, nhập từ Excel. **Nhật ký và báo cáo chuyển kho** (#183).
- **Đăng ký và duyệt tồn max** (#184, #185).
- **Thiết lập cửa hàng** (#178): kiểu mã phiếu, khung giờ bán, đơn tối thiểu, thông tin và logo in trên phiếu, người dùng quầy, giao diện, nhật ký hoạt động. Migration 0238–0242.
- **Hoá đơn điều chỉnh cho phiếu trả; tra, gắn, sửa số hoá đơn** (#177). Migration 0236, 0237. Vẫn chỉ có nhà cung cấp giả lập.
- **Nhắc chứng từ chưa có hoá đơn, chuông ở máy bán** (#179).

### Sửa
- Đóng hộp kết quả trước khi bill tải xong vẫn in đúng một bản; in hỏng thì báo và cho in lại (#181).

### Thêm (khuyến mại theo lô, khách và điểm ở quầy)
- 2026-12-27 — <!-- [2026-12-27 09:36 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-8 --> **Khuyến mại theo lô, hạn dùng, kênh bán, bắt buộc thông tin khách** (#167). Mới có phần máy chủ: quầy chưa gửi nguồn bán khi báo giá, trang khai chương trình chưa có các ô này.
- **Chi tiết đơn** (#174): khối bill Z, nút Sang bill Z, khuyến mại của đơn, số đã hoàn.
- **Thêm, sửa khách ở quầy; chip khách đang nợ** (#175).
- **Điểm thành viên ở màn bán** (#176): điểm, hạng, đổi quà, đổi voucher.

### Sửa
- Vé đăng nhập hết hạn giữa ca: nhiều lần gọi cùng lúc chỉ làm mới một lần, thu ngân không bị đăng xuất (#173).

### Thêm (hoá đơn điện tử, đổi điểm, xuất điều chỉnh, kệ kiểm kho)
- 2026-12-27 — <!-- [2026-12-27 08:55 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-7 --> **Hoá đơn điện tử** (#152, #156, #158): phát hành chạy ngầm, không phát hành hai lần; màn Gửi thuế và hộp hoá đơn. **Chỉ có nhà cung cấp giả lập**, chưa dùng được ở cửa hàng thật. Migration 0235.
- **Đổi điểm lấy quà hoặc voucher** (#153). Mới có API. Migration 0224.
- **Kiểm giỏ trước khi thu tiền** (#155): tồn, đơn vị tính, giá, thuế.
- **Màn Phiếu xuất điều chỉnh** (#149) và **màn Sắp xếp kệ kiểm kho** (#159).
- **Gửi Open Kế toán**: xuất điều chỉnh, chênh lệch kiểm kê, lô chuyển kho (#151). Migration 0234. Tám lý do xuất chưa có mục đích bên Kế toán thì chặn, màn báo rõ phải nhập tay ở Kế toán (#162).
- **Voucher cửa hàng và voucher hãng** (#160): phát mã, dùng trên đơn, tự phát cho lần mua sau, thu hồi khi trả hàng. Mới có phần máy chủ. Migration 0225.
- **Màn Hàng sắp hết hạn** (#165); kệ kiểm kho đọc được tệp .xls đời cũ (#166).

### Sửa
- Gửi khoản tiền mà mất trả lời rồi làm lại thì không ghi hai lần (#163).

### Đổi (lõi)
- 2026-12-27 — <!-- [2026-12-27 07:04 PM Johnny Chu - Chu Hoàng Anh] CORE-0.9.17 --> **Lên lõi Open Silk 0.9.17** từ 0.9.15 (thêm vào, không phá vỡ): `bizcity upgrade plan/apply`, `opensilk.lock.json` theo `SHA256SUMS`. Một migration lõi mới từ 0.9.16: `0036_platform_han_ho_phien.sql` (SSO-HAN, thêm cột `user_sessions.family_expires_at`), chạy bằng bước chuẩn bị CSDL như mọi migration lõi. Quyền lõi mới `devtools:write` (ghi `bizcity.authz.json`); app không có vai nào dùng devtools nên không đổi vai. Lõi mới có `bizcity owner create` cho chủ đầu tiên lúc cài.

### Thêm (thu nợ, Kho, bill Z, điểm thành viên)
- 2026-12-27 — <!-- [2026-12-27 06:02 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-6 --> **Màn thu nợ đơn và sửa hình thức khoản đã thu** (#138): mất trả lời rồi đóng hộp mở lại vẫn một phiếu.
- **Màn Kho** (#141): báo cáo tồn, sổ kho theo mặt hàng, thẻ kho, kiểm tổng, kiểm đặc biệt, xuất Excel.
- **Màn bán** (#142): ghi chú tổng, nguồn bán, dòng Tổng hợp, báo mã vừa đổi giá, Toàn cảnh.
- **Bill Z in cùng lượt với bill chính**, combo gom theo bộ trên bill (#145).
- **Điểm thành viên** (#147): bốn cách tích, hạng, hạn dùng theo lô, hoàn điểm khi trả hàng. Mới có API. Migration 0223.
- **Gửi Open Kế toán**: đổi hoặc chia hình thức thu (#143); kéo danh mục, xác nhận chuyển tiền, tự kiểm mã kho (#148).

### Đổi
- Test chỉ chạy khi có `TEST_DATABASE_URL` trỏ tới CSDL `kiot_test*` (#144).

### Thêm (sổ quỹ, chuyển tiền, lô, thu nợ, gửi Kế toán)
- 2026-12-27 — <!-- [2026-12-27 05:19 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-5 --> **Màn Quản lý quỹ** (#119) và **màn Phiếu chuyển tiền** (#125): tiền trong két, sổ theo ngày, ghi và xoá khoản tay, xuất Excel, lập và sửa phiếu nộp ngân hàng.
- **Lô và hạn dùng** (#122, #127): đếm tồn theo lô, bán lấy hạn gần trước, trả và huỷ về đúng lô, hàng sắp hết hạn. Mới có API. Chưa gửi lô sang Kế toán.
- **Thu nợ khách tại quầy** (#130): trừ đơn cũ trước hoặc một đơn, nhiều hình thức, két phải có tính cả tiền mặt thu nợ. Két của ca và sổ quỹ tính cả phần này (#135), phiếu thu sang Kế toán sau các đơn liên quan (#136). Mới có API. Migration 0221.
- **Đổi hoặc chia hình thức của khoản đã thu** (#134): tổng tiền không đổi, có nhật ký; khoản ngân hàng đã báo có thì không sửa. Mới có API; Kế toán chưa nhận thay đổi này. Migration 0222.
- **Màn Phiếu chuyển kho** (#137): đề nghị và phiếu trong một danh sách, duyệt, nhận thiếu, từ chối, huỷ, ghi chú, xuất Excel.
- **Chọn lô khi chuyển kho** (#132): mới có API. Migration 0261.
- **Gửi Open Kế toán**: phiếu chuyển tiền và chuyển kho (#124, migration 0233), dòng không lên hoá đơn và bản kế tiếp (#116), form nhập khoá API một chiều (#129).
- **Màn Đơn hàng, Hoàn hàng**: tổng tiền theo bộ lọc, chi tiết phiếu trả ở máy chủ (#121).

### Sửa
- Danh sách phiếu trả (#121) và kiểm kê kho (#128) chỉ trong phạm vi chi nhánh của người dùng.

### Thêm (khách hàng, khuyến mại, trả và đổi hàng, kho, nối Kế toán)
- 2026-12-27 — <!-- [2026-12-27 03:40 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-4 --> **Màn bán**: khách và ghi nợ, tra khách và lịch sử mua, thanh toán QR, quét mã, ca bán, khuyến mại (#105), Hoàn hàng (#111), Đổi hàng (#114). Chưa có in bill Z, bill theo bộ combo, tích điểm, xuất Excel.
- **Khuyến mại** ở máy chủ: chương trình giảm giá, quà, mã giảm giá, mua X tặng Y, combo giá cố định theo bộ (#106), hạn mức số lượng và ngân sách (#113), sinh nhật khách (#118). Migration 0218. Sợi `retail.promotion` 0.4.0.
- **Thêm, sửa khách tại quầy** (#118): mới có API; sửa khách mặc định tắt. Migration 0219.
- **Trả hàng** phải trả kèm quà của chương trình theo tỉ lệ (#103). Sợi `retail.sale-return` 0.3.0.
- **Nguồn bán, ghi chú đơn** (#100) và **bill Z** cho hàng tặng 0đ không gửi thuế (#102, #110): mới có API. Sợi `retail.sale-source`, `retail.bill-z`.
- **Kho**, mới có API: báo cáo tồn và thẻ kho, định mức tồn, đề nghị điều chuyển, phiếu trả hàng chuyển thiếu (#99), nhật ký và ghi chú chuyển kho, phiếu xuất điều chỉnh 19 lý do (#107), kệ kiểm kho theo chi nhánh (#112). Migration tới 0259 và 0271.
- **Nối Open Kế toán** (#86, #109): đơn bán, ghi nợ, phiếu trả, đổi hàng, đơn QR đi qua hàng đợi riêng, gửi đúng một lần; màn hàng đợi có lọc, gửi lại, tạm dừng; `pnpm kiot:selfcheck`; đối soát một ngày. Kế toán tắt thì quầy vẫn bán. Phiếu quỹ, thu nợ, chuyển kho chưa gửi. Khoá API mới nhập qua API, chưa có màn.
- **ADR-0012** (#108): lô và hạn dùng, chưa có mã.

### Sửa
- **Huỷ đơn chờ tiền mà mất trả lời của Kế toán** (#104): trước đây đơn còn hiện "đã ghi sổ" tới lần hỏi lại; nay ghi "chưa rõ" trước khi gọi và tự hỏi lại. Migration 0231.

### Thêm (bill, đơn hàng, chuyển kho, đơn chờ QR)
- 2026-12-27 — <!-- [2026-12-27 12:35 PM Johnny Chu - Chu Hoàng Anh] TICH-HOP-3 --> **In bill 80 mm và màn Đơn hàng** (#82) ở `#/don-hang`: in ngay sau khi bán bằng phím P, in lại đúng số tiền đã lưu dù giá đã đổi. Chưa có bill Z, xuất Excel, logo và địa chỉ cửa hàng; chưa thử trên máy in nhiệt thật. Sợi `retail.sale-receipt`.
- **Phiếu chuyển kho** (#83) giữa kho và chi nhánh: lập, nhận theo số thực nhận, bỏ nhận, từ chối, huỷ; hàng chưa nhận thấy được là đang trên đường. Mới có API, chưa nối Kế toán. Migration 0252. Sợi `retail.stock-transfer`.
- **Đơn chờ tiền QR và huỷ đơn** (#84): đơn chờ giữ hàng, tiền về mới ghi thu. Chỉ huỷ được đơn còn chờ; đơn đã thu xong phải lập phiếu trả. Còn đơn chờ thì chốt ca phải ghi lý do. Mới có API. Migration 0212. Sợi `retail.awaiting-transfer`.
- **Danh sách đơn** (#85) có thêm số điện thoại, hình thức thu, đã thu, còn nợ, số món, giờ lập và người lập. Mới có API. Migration 0213.

### Sửa
- **CSDL cài mới không huỷ được đơn** (#84): migration 0252 chạy sau 0212 và làm mất lý do xuất nhập kho `sale_void`. Migration 0270 chốt lại đủ danh sách. Lý do mới từ nay phải thêm bằng migration có số lớn hơn 0270.

### Thêm (màn bán, đổi hàng, phiếu chuyển tiền)
- 2026-12-27 — <!-- [2026-12-27 11:59 AM Johnny Chu - Chu Hoàng Anh] TICH-HOP-2 --> **Màn bán hàng React** (#79) ở `#/ban-hang`, chạy trên API thật: tìm và quét hàng, nhiều hoá đơn, giỏ còn nguyên khi tải lại trang, thu tiền mặt hoặc nhiều hình thức. Mất mạng lúc thu tiền thì gửi lại không tạo đơn trùng. Chưa có khách, ghi nợ, giảm tay, in bill. Sợi `retail.checkout-attempt`.
- **Đổi hàng** (#78): phiếu trả và đơn mới ghi trong một lần; tiền hàng trả trừ vào đơn mới, khách trả phần chênh, có thể ghi nợ. Phần đối trừ không vào két. Mới có API. Migration 0211.
- **Phiếu chuyển tiền / nộp ngân hàng** (#77): lập, sửa trong ngày, danh sách, Kế toán xác nhận; tiền rời két trừ quỹ ngay. Mới có API; lập được sau khi nạp danh mục từ Kế toán. Migration 0251.

### Sửa
- **Bảng điểm OpenPOS chặt hơn:** chức năng giao diện chỉ tính đạt khi có test trên giao diện. 15 mục từng tính đạt chuyển sang cột "Chờ màn" vì mới có máy chủ. Lượt Playwright cùng commit nay được tính là đã chạy.

### Thêm (bán ghi nợ, sổ quỹ két, đọc đơn, cổng kế toán)
- 2026-12-27 — <!-- [2026-12-27 11:51 AM Johnny Chu - Chu Hoàng Anh] TICH-HOP-1 --> **Đọc cho màn bán** (#71): tìm hàng theo mã vạch / SKU / tên kèm giá đúng như báo giá, danh sách đơn của quầy, xem một đơn, quầy của tôi. Mỗi khoản thu có mã cố định `collection_id` để Kế toán không ghi tiền hai lần. Migration 0209.
- **Bán ghi nợ** (#74): đơn ghi rõ đã thu và còn nợ; khách nợ phải có tên và số điện thoại; cửa hàng tự bật, mặc định tắt. Giảm tay và quà tay kiểm quyền ở máy chủ, bắt buộc ghi lý do. Ca bán hiện riêng phần ghi nợ, không tính vào két. Migration 0210. Sợi `retail.sell-on-credit`.
- **Sổ quỹ két** (#75): số dư, sổ theo ngày, khoản ghi tay năm loại, xoá mềm, ngày mở sổ và mốc nhắc; phát sự kiện cho Kế toán. Mới có API, chưa có màn. Migration 0250. Sợi `retail.cash-book`.
- **Cổng kế toán** (#72): ánh xạ đơn bán, phiếu trả, phiếu thu sang chứng từ Open Kế toán (đối chứng với chính module pos), kiểm trước khi gửi, máy trạng thái giao. Chưa gửi thật.

### Sửa
- **Danh sách đơn sót đơn khi số thứ tự sang thêm một chữ số** (#73): sắp theo chữ thay vì theo số; bài học L-85 của open-silk.
- **Bảng điểm OpenPOS**: lượt PASS không có danh sách tệp test không còn làm cột "đã chạy" tụt về 0.

### Thêm (trả hàng tại quầy)
- 2026-12-27 — <!-- [2026-12-27 10:44 AM Johnny Chu - Chu Hoàng Anh] POS-TR --> Phiếu trả hàng: `GET /api/v1/kiot/tra-hang/chuan-bi?sale_no=` (dòng còn trả được, hạn trả), `POST /api/v1/kiot/tra-hang` (lập phiếu), `GET /api/v1/kiot/tra-hang?from=&to=` (danh sách). Tiền hoàn luật A (lần trả nốt nhận phần còn lại) và tách chưa thuế / thuế như module pos của open-ketoan; trả vượt ⇒ 400 RETURN_QTY, thiếu lý do ⇒ RETURN_REASON; trả hết hàng mua mà giữ quà ⇒ RETURN_GIFT_REQUIRED. Hạn trả theo ngày lịch, cài đặt `bizcity.kiot.return_days` (mặc định 3); quá hạn ⇒ RETURN_EXPIRED, trừ người có quyền mới `kiot:tra-hang-duyet` ghi lý do duyệt. Hàng về kho của quầy nhận trả; đơn gốc thành trả một phần / đã trả; đơn huỷ ⇒ 409. Tiền mặt hoàn trừ vào két phải có của ca. Migration 0208 (`kiot_return`, `kiot_return_line`, chỉ thêm). Sợi Silk `retail.sale-return` 0.1.0.

### Thêm (bảng điểm so với OpenPOS)
- 2026-12-27 — <!-- [2026-12-27 10:18 AM Johnny Chu - Chu Hoàng Anh] POS-PARITY --> Kiểm kê OpenPOS (`hoanganh8389/open-pos@104b3075`) thành 1.351 chức năng nhỏ nhất trong `docs/nghiem-thu/pos-inventory/` (giao diện bán, quản lý, máy chủ, luật). Bảng điểm `docs/nghiem-thu/POS-PARITY.md` + `pos-parity-summary.json` sinh bằng `node tools/diem-pos.mjs --write` từ ánh xạ `pos-parity-map.json` (chức năng ⇒ test Kiot ⇒ sợi Silk); chỉ tính là đạt khi test có thật, đã chạy khi nằm trong lượt PASS mới nhất. `npm run diem-pos` báo FAIL khi bảng cũ hoặc ánh xạ trỏ sai. Mốc đầu: 25/1.351 (1,9%). Ghi chú quyền và điểm yếu bảo mật của OpenPOS đã lược khỏi bản công khai.

### Thêm (ca bán và két)
- 2026-12-27 — <!-- [2026-12-27 10:12 AM Johnny Chu - Chu Hoàng Anh] POS-CA --> Mở ca (`POST /api/v1/kiot/ca/mo`, tiền đầu ca), xem ca đang mở (`GET /api/v1/kiot/ca?quay=`), chốt ca (`POST /api/v1/kiot/ca/chot`) với đếm két theo mệnh giá 500.000…1.000 đ: tiền dự kiến = đầu ca + bán tiền mặt − hoàn tiền mặt; chênh lệch và báo cáo ca được lưu; đếm theo mệnh giá không khớp tổng ⇒ 400 CASH_COUNT_MISMATCH. Mỗi quầy chỉ một ca mở (chỉ mục duy nhất). Cài đặt `bizcity.kiot.require_shift` (mặc định off): bật thì xác nhận đơn khi quầy chưa mở ca ⇒ 409 SHIFT_REQUIRED. Quyền `kiot:ca-mo`, `kiot:ca-khoa`. Migration 0207 (`kiot_ca`). Sợi Silk `retail.shift-cash` 0.1.0.

### Thêm (liên thông quyền với Open Kế toán)
- 2026-12-27 — <!-- [2026-12-27 09:47 AM Johnny Chu - Chu Hoàng Anh] SR-K2A --> Kiot chạy được hai cách theo bizcity-platform ADR-0009 (chủ duyệt 2026-12-27). **Cài một mình** (mặc định): quản trị Kiot tự tạo người dùng, gán vai bằng action của lõi. **Nối WordPress + Open Kế toán**: quản trị bật từng trục (`PUT /api/v1/kiot/lien-thong`, trục `users` / `roles`); Kế toán gửi lệnh cấp quyền tới `POST /api/v1/kiot/lien-thong/cap-quyen` bằng khoá máy có `kiot:lien-thong-nhan`. Lệnh áp theo phiên bản (trùng ⇒ duplicate, cũ ⇒ stale, cùng phiên bản khác nội dung ⇒ VERSION_CONFLICT, vai không phải của Kiot ⇒ 400); khoá ⇒ tắt tài khoản cục bộ và thu hồi phiên ngay. Trục đã giao thì `core.users.create/update/lock/unlock/invite.resend`, `core.roles.assign/revoke` ở Kiot trả 409 AXIS_MANAGED_BY_ERP. Migration 0206 (`kiot_erp_grant`), quyền mới `kiot:lien-thong-nhan`.
- 2026-12-27 — <!-- [2026-12-27 09:47 AM Johnny Chu - Chu Hoàng Anh] SR-K2A --> Biên nhận lượt chạy chuyển sang sổ bằng chứng chung `docs/trust/bien-nhan/runs/<run_id>/manifest.json` (khuôn open-silk, Platform đọc bằng `silk.mjs maturity --evidence`). Ghim `@bizcity/testing` 0.9.15 vào `opensilk.lock.json` (thiếu từ PR #63, `kiem-loi` báo TRƯỢT).

### Thêm (biên nhận lượt chạy)

- 2026-12-27 — <!-- [2026-12-27 12:05 AM Johnny Chu - Chu Hoàng Anh] VR-KIOT --> Bộ test chạy bằng `bizcity-test` của lõi (`@bizcity/testing` 0.9.15, `bizcity.test.json`): mỗi lượt có CSDL riêng và manifest máy theo `bizcity_verification_run@1`. Lượt đầu `20261226T170407447Z-736f9893e025f490` (183/183, PASS) chép vào `docs/nghiem-thu/runs/`, gắn vào các mục SR-ACCEPTANCE đang partial. Chạy: `TEST_DATABASE_URL=<máy chủ test> npx bizcity-test run --workers 1`.

### Thêm (SR-K1B — màn đăng nhập web)

- 2026-12-27 — <!-- [2026-12-27 12:01 AM Johnny Chu - Chu Hoàng Anh] SR-K1B --> Web Kiot không còn bắt buộc khoá dev: dùng màn đăng nhập, đổi mật khẩu tạm và nút đăng xuất của lõi (`@bizcity/web-shell/auth-screen`). Vé truy cập chỉ ở bộ nhớ, gặp 401 thì làm mới một lần bằng cookie, tải lại trang khôi phục phiên. Sửa luôn lỗi build có từ trước: `await` ở mức trên cùng trong `main.tsx`.

### Thêm (SR-K1 — đăng nhập thật)

- 2026-12-26 — <!-- [2026-12-26 11:56 PM Johnny Chu - Chu Hoàng Anh] SR-K1 --> API Kiot gắn bộ action đăng nhập, người dùng, vai chuẩn của lõi (`core.auth.*`, `core.users.*`, `core.roles.*`). Khoá dev `KIOT_DEV_AUTH` vẫn chỉ cho máy dev. Chưa có cổng thư nên quên mật khẩu / mời chưa gửi thư.

### Thêm (SR-K4B — cắt chuyển theo quầy)

- 2026-12-26 — <!-- [2026-12-26 11:52 PM Johnny Chu - Chu Hoàng Anh] SR-K4B --> Trạng thái chuyển đổi Open POS → Kiot đặt được riêng từng quầy: Kiot khai bậc cài đặt `kiot_quay` với lõi; `kiot.cutover.get/set` nhận `quay` và trả `scope`; đơn bán đọc ở quầy của đơn. Sợi `retail.store-cutover` 0.2.0 (R06).

### Thêm (SR-K3 — quầy theo chi nhánh và người đứng quầy)

- 2026-12-26 — <!-- [2026-12-26 11:46 PM Johnny Chu - Chu Hoàng Anh] SR-K3 --> `kiot_quay` có chi nhánh; bảng `kiot_quay_nguoi` (màn "Người đứng quầy"). `kiot.sale.quote` / `confirm` khai `branchOf` để lõi so với phạm vi chi nhánh của người gọi (403 `BRANCH_OUT_OF_SCOPE`); quầy đã gán người thì người khác bị 403 `QUAY_NOT_ASSIGNED`. Sợi Silk `retail.counter-scope` 0.1.0. Phạm vi chi nhánh do lõi điền từ gán vai chưa có (C-SR-4).

### Thêm (SR-K4 — một người ghi theo cửa hàng)

- 2026-12-26 — <!-- [2026-12-26 11:38 PM Johnny Chu - Chu Hoàng Anh] SR-K4 --> Trạng thái chuyển đổi native · legacy · shadow · frozen · kiot · rollback trong `retail-kernel` (`checkTransition`, `capabilitiesOf`); vào `kiot` phải khai ca Open POS đã đóng, 0 đơn chờ ghi sổ và mã lượt đối soát (SR-Q5). Cài đặt `bizcity.kiot.cutover` dùng `setSetting` của lõi (phiên bản + lý do). Action `kiot.cutover.get` / `kiot.cutover.set`; `kiot.sale.confirm` từ chối `CUTOVER_NO_SELL` và gắn `ledger: post|hold` vào sự kiện. Sợi Silk `retail.store-cutover` 0.1.0 (tạo bằng lệnh tạo sợi của Platform). Còn bậc tenant, chưa theo cửa hàng.

### Tài liệu (SR — thay Open POS liền mạch)

- 2026-12-26 — <!-- [2026-12-26 11:23 PM Johnny Chu - Chu Hoàng Anh] SR-0 --> Rà hiện trạng theo brief "Seamless POS Replacement & Parallel Operation": `docs/research/11-seamless-replacement.md` (ma trận ánh xạ 10 khái niệm, bốn chế độ theo cửa hàng, gap analysis theo lane, 8 tiêu chí), báo cáo nguồn F/G/H, nghiệm thu máy đọc `docs/nghiem-thu/SR-ACCEPTANCE.json`, khối BACKLOG SR. ADR-0006 ghi quyết định một động cơ tiền (chủ dự án 26/12). Chưa code.

### Tài liệu (giấy phép open-pos)

- 2026-12-26 — <!-- [2026-12-26 10:55 PM Johnny Chu - Chu Hoàng Anh] R0 Q-R0-1 --> Ghi quyết định giấy phép (câu 11 CAU-HOI-P0, 01/12) vào ADR-0006 mục 5, 03 L-1, BACKLOG P0-R5 — trước đây chỉ có ở bảng câu hỏi. open-pos thêm `LICENSE` GPL-2.0-or-later (PR #304). P3-2 không còn bị chặn bởi giấy phép.

### Đổi (tiền — cùng số với Kế toán)

- 2026-12-26 — <!-- [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — Q-R0-2 / Q-R0-3, chủ dự án duyệt 26/12 --> `priceLine` tách thuế từ thành tiền **chưa làm tròn** như `lineMoney` của open-ketoan (1.104,6 gồm 10% ⇒ net 1.004, trước 1.005). `cumulativeRefunds` (luỹ kế) thay bằng `partialRefunds` — luật A của `refundFor`: lần trả nốt nhận phần còn lại (100đ bán 3 ⇒ 33 · 33 · 34). Số lượng trả 0 nay là lỗi. Golden thêm `tests/golden/rule/` (G-R01…G-R03); G-L03 mang `legacy_differs: true`, giữ số hệ cũ ở khoá `legacy`; kind `refund_cumulative` đổi tên `refund_partial`. ADR-0011 có Bổ sung 26/12. Biên nhận intake `docs/silk/intake/R0-MONEY.json` (EVOLVE `retail.line-money`).

### Đổi (lõi 0.9.15)

- 2026-12-26 — <!-- [2026-12-26 10:44 PM Johnny Chu - Chu Hoàng Anh] P1-R — R0 Q-R0-4, chủ dự án duyệt 26/12 --> Lên lõi open-silk **0.9.15** (từ 0.9.0) bằng `bizcity upgrade plan/apply` của CLI 0.9.15: chín ghim `@bizcity/*` ở năm workspace; đồng bộ `opensilk.lock.json` (còn ghi 0.8.1 từ trước UIU-08) với sha256 của `SHA256SUMS`; `pnpm-lock.yaml` theo `pnpm install`. Phụ thuộc chung (zod 4.6.7, kysely 0.28.20, fastify 5.12.8, fastify-type-provider-zod 7.0.0, pg 8.13.1) không đổi. Hai test kỳ vọng chuỗi phiên bản lõi sửa sang 0.9.15. Từ bản này `bizcity tool run` (intake, silk.gate…) chạy được ở repo.
- Nợ **NO-TEST-1** đã có tên: `apps/api/test/ton-kho.test.ts` làm worker vitest thoát bất thường ở lần chạy cả bộ trên lõi 0.9.0 (100/101, 1 lỗi "Worker exited unexpectedly"); chạy riêng tệp này 3 lần đều 5/5. Chưa sửa.

### Đổi (lõi 0.9.0)

- 2026-12-16 — <!-- [2026-12-16 12:41 PM Johnny Chu - Chu Hoàng Anh] UIU-08 (open-silk PHASE-009) --> Lên lõi open-silk **0.9.0** (từ 0.8.1): chín ghim `@bizcity/*` ở `package.json`, `apps/api`, `apps/web`, `modules/ban-hang`, `modules/quay` + `pnpm-lock.yaml`, làm bằng `bizcity upgrade plan` → `apply`. Hai test ghim phiên bản lõi (`authz.test.ts`, `khung-api.test.ts`) đổi kỳ vọng 0.8.1 → 0.9.0 như các lần lên lõi trước. Không đổi mã sản phẩm. Test 101/101 trước và sau.

### Thêm (OpenSilk Lint)

- 2026-12-15 — <!-- [2026-12-15 06:24 PM Johnny Chu - Chu Hoàng Anh] LINT-16 --> open-kiot nhận OpenSilk Lint (`bizcity_lint@1`, bizcity-platform PHASE-010): chính sách `bizcity.lint.json`, sổ nợ `tools/lint/no.json` (rỗng), `tools/kiem-lint.mjs`. `pnpm test` chạy Lint trước vitest; quét riêng: `pnpm lint:opensilk`. Năm luật chỉ cảnh báo, không chặn; thiếu `../bizcity-platform` thì in SKIP (không phải đạt). Khối chỉ dẫn chung trong `AGENTS.md` đồng bộ lại theo mẫu. Không đổi mã sản phẩm.

### Ghi nợ

- 2026-12-15 — <!-- [2026-12-15 02:51 PM Johnny Chu - Chu Hoàng Anh] NO-TEST-1 — ghi nợ theo yêu cầu chủ dự án, làm sau --> BACKLOG thêm **NO-TEST-1**: một test đỏ một lần chưa rõ nguyên nhân khi làm P3-1b; làm sau.

### Thêm (chính sách tồn theo cửa hàng — P3-1b)

- 2026-12-15 — <!-- [2026-12-15 02:46 PM Johnny Chu - Chu Hoàng Anh] P3-1b --> Khoá cài đặt `bizcity.kiot.stock_policy` (registry cài đặt của lõi, phạm vi đơn vị): `block` (mặc định, chặn bán quá tồn) hoặc `allow_negative` (cho bán âm, ADR-0009 §2). `kiot.sale.confirm` đọc khoá này thay cho hằng cố định.
- `GET /api/v1/kiot/cai-dat/chinh-sach-ton` (`kiot.stock-policy.get`) và `PUT` cùng đường (`kiot.stock-policy.set`, quyền `kiot:ton-kho-sua`, bắt buộc lý do + `Idempotency-Key`). Ghi qua `setSetting` của lõi: có phiên bản, lý do, nhật ký. Module `kiot` 0.1.4 → **0.1.5**.
- **Khi triển khai phải chạy job migrate** (nâng module). Không có migration mới; cửa hàng chưa đặt khoá vẫn là `block` như trước.
- Kiểm: 101 / 101 test trên Postgres thật, 6 lần liền; một lần chạy trước đó có 1 test đỏ không lặp lại, chưa bắt được tên. Đột biến cố định `block` ⇒ 2 test đỏ.

### Thêm (màn giá bán + thuế suất — P2-6)

- 2026-12-15 — <!-- [2026-12-15 02:29 PM Johnny Chu - Chu Hoàng Anh] P2-6 --> Hai màn + API sinh từ `defineEntity` / `defineScreen` của lõi: `/api/v1/kiot/hang-ban` (mã thuế KCT / R00 / R05 / R08 / R10, cờ hàng chính) và `/api/v1/kiot/gia` (giá gồm VAT theo ĐVT; `kho` rỗng = giá công ty, mã kho = giá chi nhánh). Quản lý sửa (`kiot:danh-muc-sua`), thu ngân chỉ xem.
- Máy chủ kiểm: mặt hàng có thật và còn dùng; ĐVT là ĐVT gốc hoặc ĐVT quy đổi còn dùng của mặt hàng; một giá cho mỗi (mặt hàng, ĐVT, phạm vi), một dòng thuế cho mỗi mặt hàng.
- Migration **0204**: thêm `id`, `created_by` cho `kiot_hang_ban`, `kiot_gia`, khoá chính chuyển sang `id`, khoá cũ thành UNIQUE. Module `kiot` 0.1.3 → **0.1.4**.
- **Khi triển khai phải chạy job migrate** (migration 0204 + nâng module).
- Kiểm: 97 / 97 test trên Postgres thật, hai lần liên tiếp; đột biến bỏ kiểm ĐVT ⇒ 2 test đỏ.

### Thêm (nhập tồn đầu kỳ / kiểm kê — P3-1c)

- 2026-12-15 — <!-- [2026-12-15 02:20 PM Johnny Chu - Chu Hoàng Anh] P3-1c --> `POST /api/v1/kiot/ton-kho/kiem-ke` (`kiot.stock.count`, bắt buộc `Idempotency-Key`): nhập **số đếm** từng mặt hàng ở một kho; máy chủ khoá số dư, tính chênh, ghi chuyển động (lần đầu ở kho ⇒ `opening`, sau ⇒ `adjust`), đặt số dư = số đếm, phát `kiot.stock.counted`. Số dư luôn = tổng chuyển động.
- Quyền mới `kiot:ton-kho-sua` (rủi ro cao, vai quản lý); `bizcity.authz.json` sinh lại. Module `kiot` 0.1.2 → **0.1.3**.
- **Khi triển khai phải chạy job migrate** (nâng module). Không có migration mới.
- Kiểm: 89 / 89 test trên Postgres thật, hai lần liên tiếp; đột biến bỏ bước đặt số dư ⇒ 5 test đỏ.

### Thêm (bán hàng ở máy chủ — P3-1)

- 2026-12-15 — <!-- [2026-12-15 02:09 PM Johnny Chu - Chu Hoàng Anh] P3-1 --> `POST /api/v1/kiot/ban-hang/bao-gia` (`kiot.sale.quote`): máy chủ tính tiền từ giá DM14 + thuế, làm tròn từng dòng (ADR-0011). Máy khách không gửi tiền dòng / tổng.
- `POST /api/v1/kiot/ban-hang` (`kiot.sale.confirm`, bắt buộc `Idempotency-Key`): một giao dịch ghi đơn, dòng, thanh toán, chuyển động kho, đầu phiếu `kiot.sale`, phiên bản chứng từ và sự kiện `kiot.sale.confirmed` vào outbox. Gửi lại cùng khoá ⇒ cùng biên nhận. `expected_total` lệch ⇒ `PRICE_CHANGED`.
- Kho: chặn bán âm (`STOCK_INSUFFICIENT`), khoá số dư theo thứ tự mã hàng và câu trừ tồn tự kiểm đủ tồn. Chiết khấu / quà cần quyền `kiot:chiet-khau-sua`.
- Migration **0203** `kiot_hang_ban` (mã thuế, hàng chính) + `kiot_gia` (giá công ty / chi nhánh) — lõi `@bizcity/catalog` không giữ giá bán, thuế. Module `kiot` 0.1.1 → **0.1.2** (manifest khai thêm hai action).
- **Khi triển khai phải chạy job migrate** (migration 0203 + nâng module). Chưa có màn giá / nhập tồn: khai bằng SQL (P2-6, P3-1c).
- Kiểm: 84 / 84 test trên Postgres thật (hai lần liên tiếp); đột biến bỏ cả ba lớp chống tranh chấp ⇒ 2 test G09 đỏ.

### Đổi (ảnh API chạy JS đã biên dịch)

- 2026-12-15 — <!-- [2026-12-15 01:49 PM Johnny Chu - Chu Hoàng Anh] P1-6b --> Ảnh `docker/api.Dockerfile` hai tầng: biên dịch retail-kernel, module, API ra JS rồi chạy `node --conditions=kiot-dist dist/main.js`; tầng chạy chỉ có phụ thuộc production (bỏ tsx, typescript). Ảnh 440 → 349 MB. `tsx` chuyển sang devDependencies; thêm `pnpm build`, `start` = JS, `migrate:dist`. Job `db-migrate` chạy `dist/migrate.js`.
- Module `kiot` 0.1.0 → **0.1.1**: mã trong `modules/` đổi từ TS sang JS nên mã hash đổi, lõi chỉ nhận khi tăng phiên bản.
- **Khi triển khai phải chạy job migrate** (nâng module 0.1.0 → 0.1.1). Bỏ qua ⇒ API mới không khởi động: `UAR_MODULE_NOT_INSTALLED`.
- **Lùi về ảnh cũ:** chạy job migrate của ảnh cũ trước (ghi lại module 0.1.0), rồi mới chạy API cũ. Chạy thẳng API cũ trên CSDL đã nâng ⇒ `UAR_MODULE_NOT_INSTALLED`.
- Kiểm: 69 / 69 test trên Postgres thật; selfcheck 62 / 62; ảnh mới: migrate hai lần (lần hai không làm gì), health / ready / about 200, `/api/v1/kiot/quay` không khoá 401, CSDL chưa migrate ⇒ từ chối chạy, dừng thoát 0; diễn tập nâng từ ảnh `main` và lùi lại đều chạy.

### Đổi (API chạy trên Universal App Runner của lõi)

- 2026-12-14 — <!-- [2026-12-14 09:37 PM Johnny Chu - Chu Hoàng Anh] P1-10 --> API lắp bằng `createServer` của `@bizcity/server` thay cho Fastify tự dựng. Miền Kiot khai thành module `kiot` 0.1.0 (`modules/bizcity.module.json`). Thêm được: đóng êm khi nhận SIGTERM / SIGINT, mã yêu cầu + log chuẩn, màn Phân hệ (`core.module.*`), tự sửa (`core.repair.*`), kiểm module lúc khởi động.
- **Khi triển khai phải chạy job migrate** (không có migration mới, nhưng job nay cài module). Bỏ qua ⇒ API bản thật không khởi động: `UAR_MODULE_NOT_INSTALLED`. Lùi về ảnh cũ trên cùng CSDL vẫn chạy.
- **Đổi khuôn trả lời:** `/api/v1/system/health/ready` khi chưa sẵn sàng trả mã `NOT_READY` với `details.checks` (trước: `SCHEMA_NOT_READY` với `details.pending`); khi đạt có thêm `status`, `state`, `checks`, bỏ `schema`. `/health` vẫn có `app`, `version`.
- `/metrics` chỉ mở khi đặt `METRICS_TOKEN`.
- Còn nợ: `modules/*` vẫn import `@bizcity/platform` (SC-STD-7, 1 cảnh báo) vì SDK chưa mở `defineEntity` / `defineScreen` / `defineDocumentType`.
- Kiểm: 69 / 69 test trên Postgres thật; diễn tập ảnh Docker: CSDL từ ảnh cũ ⇒ API mới từ chối chạy trước job, chạy được sau job, dữ liệu giữ nguyên, dừng thoát 0.

<!-- [2026-12-14 08:45 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC-CORE -->
- Tài liệu nghiệp vụ từ một link: trang dẫn `AI-DOC-TRUOC-KHI-VIET-TAI-LIEU-NGHIEP-VU/` và bảng "Mở gì trước" ở README; dùng khuôn 20 mục chung ở open-silk, trang này chỉ khai nguồn riêng của repo.

### Đổi (lõi Open Silk 0.8.1 — bản chính thức)

- 2026-12-14 — <!-- [2026-12-14 08:43 PM Johnny Chu - Chu Hoàng Anh] CLL-06 — lõi 0.8.1 --> Gói lõi `@bizcity/*` 0.8.0-beta.10 → **0.8.1** (tarball của bản phát hành). Từ 0.8.0, `fastify` / `kysely` / `zod` / `pg` là peer dependency của lõi; app đã khai sẵn đúng phiên bản nên cây vẫn một bản lõi, một bản mỗi thư viện.
- **Khi triển khai phải chạy job migrate:** lõi thêm ba migration 0024 (hướng dẫn, mẫu in), 0025 (số serial mặt hàng), 0026 (quyền của phiên cấp ngoài). Chưa chạy ⇒ `/health/ready` trả 503.
- `opensilk.lock.json` ghim 0.8.1 bằng sha256 của SHA256SUMS bản phát hành. Hai test đổi số phiên bản lõi mong đợi.
- **Sửa ảnh API:** `docker/api.Dockerfile` thiếu `modules/ban-hang/package.json` ⇒ API trong ảnh dừng ngay với `ERR_MODULE_NOT_FOUND @bizcity/platform` (có từ trước, không do lõi mới).
- Kiểm: typecheck, 64 / 64 test (Postgres thật), `selfcheck` PASS, `kiem-loi` PASS, build web và ảnh API. Diễn tập nâng cấp: CSDL dựng và nạp dữ liệu mẫu bằng ảnh beta.10, migrate bằng ảnh 0.8.1 ⇒ số dòng các bảng cũ giữ nguyên, API chạy vai `kiot_app`, `health/ready` đạt. LOI-1 (id không phải số trả 500) vẫn còn ở lõi 0.8.1.

<!-- [2026-12-13 07:48 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->
- Silk Thread (MAT-11): thêm `docs/silk/` (index rỗng), luật Native Silk trong `AGENTS.md`, khối nghiệp vụ trong README; dấu bản đồ khuôn đổi sang `bizcity:skeleton@1`. Chưa trích sợi nào.

### Tài liệu (khuôn bizcity:khung@1)

- 2026-12-13 — <!-- [2026-12-13 02:51 AM Johnny Chu - Chu Hoàng Anh] BAS-12 — khuôn tài liệu --> Khuôn tài liệu chung `bizcity:khung@1`: bảng ánh xạ ở `docs/architecture/README.md`, bản đồ năng lực lõi ở `docs/CAPABILITY-MAP.md`; liên kết canon chung trỏ về bizcity-platform. Không đổi mã.

### Thêm (Lean Code — LCQ-06)

- 2026-12-11 — <!-- [2026-12-11 12:01 AM Johnny Chu - Chu Hoàng Anh] LCQ-06 --> Lean Code ở nấc chỉ báo (bizcity-platform PHASE-005 LCQ-06): `bizcity.code-quality.json` + `tools/lean-code/` (ESLint + SonarJS, jscpd, dependency-cruiser, typescript — ghim, chỉ dev, ngoài workspace) + sổ nợ ban đầu **2 mục** (chờ chủ duyệt). Chưa gắn hook / CI. Cách dùng: `tools/lean-code/README.md`.

### Tài liệu (README-STANDARD)

- 2026-12-08 — <!-- [2026-12-08 12:05 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD --> README viết lại theo chuẩn tám mục của opensilk-growth (mở đầu cho anh em dev, Dual Trust, bảng thời gian mục tiêu, chạy thử 3 lệnh, trụ cột có trạng thái, skill, repo liên quan, liên hệ); trạng thái sửa cho đúng mã (P1 + một phần P2, chưa có màn thanh toán); "Bất biến" và phần kỹ thuật dời xuống dưới. Thêm bản tiếng Anh `README.en.md`. Chỉ tài liệu.

### Đổi (lõi Open Silk 0.8.0-beta.10 — dùng CLI của lõi `@bizcity/cli`, ca `cll:0002`)

- 2026-12-07 — <!-- [2026-12-07 05:27 PM Johnny Chu - Chu Hoàng Anh] CLL-06 (cll:0002) --> Gói lõi `@bizcity/*` 0.8.0-beta.8 → **0.8.0-beta.10** (tarball của bản phát hành). `opensilk.lock.json` ghim beta.10 (sha256 từ SHA256SUMS), thêm `@bizcity/cli` và `@bizcity/server` (phụ thuộc của cli, cùng bản). Cây chỉ có một bản lõi, một bản zod / kysely.
- Thêm `@bizcity/cli` (devDependency): `pnpm core:link <thư mục open-silk>` / `pnpm core:unlink` chạy Kiot trên bản open-silk ở máy dev, qua `bizcity dev link-core` của lõi. `tools/loi-dev.mjs` gọi lệnh đó cho **mọi** gói workspace có lõi (apps/api, apps/web, modules/ban-hang, modules/quay): nối thiếu một gói là app chạy hai bản lõi. Chỉ máy dev, CI ⇒ từ chối; package.json và các tệp khoá không đổi. `pnpm core:tim <từ khoá> --core <thư mục open-silk>` tra lỗi / mã của lõi (`bizcity doctor --tim`).
- Kiểm: typecheck, 64 / 64 test (Postgres thật, có `apps/api/test/loi-dev.test.ts`), `selfcheck` PASS, `kiem-loi` PASS. Thử thật: nối vào bản open-silk `main` build sẵn ⇒ cả apps/api và modules/quay nạp `@bizcity/platform` của bản đó; test chạy trên lõi nối; `core:unlink` ⇒ về bản ghim, git sạch.

### Đổi (lõi Open Silk 0.8.0-beta.8 — bỏ bản chép `ensureAppRole`, ca `cll:0001`)

- 2026-12-07 — <!-- [2026-12-07 12:45 AM Johnny Chu - Chu Hoàng Anh] CLL-06 --> Gói lõi `@bizcity/*` 0.7.7 → **0.8.0-beta.8** (tarball của bản phát hành). Hàm tự viết `ensureAppRole` bị xoá: job migrate và `freshDb` của test gọi `ensureRuntimeRole` của lõi (`@bizcity/platform/db/runtime-role`, open-silk ADR-0013), vẫn theo `KIOT_APP_ROLE`. Cùng quyền như cũ; thêm: kiểm tên trước khi kết nối, câu lệnh dựng bằng `format('%I')`, từ chối vai có sẵn là superuser / BYPASSRLS.
- Cùng lõi: `zod` 3.25.76 → 4.6.7, `kysely` 0.27.4 → 0.28.20, `fastify-type-provider-zod` 4.0.2 → 7.0.0 (bản lõi dùng; hai bản zod làm lỗi kiểm đầu vào thành 500). `opensilk.lock.json` ghim 0.8.0-beta.8 bằng sha256 của SHA256SUMS bản phát hành; bỏ `@bizcity/accounting-contracts` (lõi xoá ở beta.3, app không dùng). `tools/kiem-loi.mjs` nhận phiên bản thử (`-beta.N`). Hai test đổi số phiên bản lõi mong đợi.
- Kiểm: typecheck, 61 / 61 test (Postgres thật), `selfcheck` PASS, `kiem-loi` PASS (tải lại tgz, sha256 khớp).


### Tài liệu (CLL-06 — sổ học năng lực)

- 2026-12-06 — **Sổ học năng lực: quan sát đầu tiên `open-kiot:obs-0001`** (db.runtime-role; <!-- [2026-12-06 09:24 PM Johnny Chu - Chu Hoàng Anh] CLL-06 -->): hàm `ensureAppRole` (`apps/api/src/migrate.ts`) trùng gần nguyên văn với open-cake. Chủ dự án duyệt ca `cll:0001` (CAP-3) ở bizcity-platform; hướng xử lý: ADR-0013 của open-silk: `migrate({ runtimeRole })`; khi lên bản lõi có điểm này, xoá `ensureAppRole`. Chép khối "Lõi trước" + ô "Lõi hay app?" bản `bizcity_core_first@1` 1.3 (thêm dòng CLL; tra lõi bằng `open-silk/tools/tim-loi.mjs`). Chỉ tài liệu, không đổi mã.

### Thêm (P2-2a — danh mục cục bộ)
- 2026-12-02 — <!-- [2026-12-02 01:05 AM Johnny Chu - Chu Hoàng Anh] P2-2a --> Nối gói `@bizcity/catalog` v0.7.7 (phân loại, mặt hàng, ĐVT, cây đơn vị, kho, đối tác): migration `09xx` vào chuỗi migrate, action + màn danh mục vào API / web, quyền `catalog:read` cho thu ngân, `catalog:write` cho quản lý. Lần ghi đầu ⇒ `data_authority` = local cho đơn vị (bất biến S-2). `BIZCITY_INSTANCE` trong `.env.example`.

### Thêm (P2-5 — lược đồ bán)
- 2026-12-02 — <!-- [2026-12-02 12:45 AM Johnny Chu - Chu Hoàng Anh] P2-5 --> Migration `0202_kiot_ban_hang`: `kiot_sale` (doc_ref `kiot.sale:<ULID>`, hai trục trạng thái bán / kế toán, tổng = trước thuế + thuế), `kiot_sale_line` (chụp giá / thuế / ĐVT; SL quy đổi = SL × tỉ lệ; quà 0 đồng), `kiot_sale_payment`, `kiot_stock_move` (có dấu, không trùng theo chứng từ + dòng + lý do), `kiot_stock_balance`; dòng / thanh toán / chuyển động **chỉ thêm** (trigger); RLS mọi bảng. Module `@open-kiot/module-ban-hang`: loại chứng từ `kiot.sale` phản chiếu + quyền theo loại. Selfcheck SO-1 tính cả `kiot_sale_line`.

### Thêm (P2-3 — giá DM14)
- 2026-12-02 — <!-- [2026-12-02 12:30 AM Johnny Chu - Chu Hoàng Anh] P2-3 --> `resolveUnitPrices` trong `@open-kiot/retail-kernel`: luật giá DM14 của hệ cũ (hàng chính chỉ giá công ty; hàng thường chi nhánh trước; quy đổi theo ĐVT tỉ lệ lớn nhất; giá 0 = chưa có giá) tính bằng bigint, 4 số lẻ. Golden G-L05 chạy đủ 10 ca.

### Thêm (P1-5, P1-6 — bộ nền cho dev)
- 2026-12-02 — <!-- [2026-12-02 12:10 AM Johnny Chu - Chu Hoàng Anh] P1-5 / P1-6 --> Selfcheck thêm luật tĩnh (`tests/conformance/luat-ma.mjs`): RLS-1, SO-1, TIEN-1, HDR-1, DAI-1 (+ ZOD-34 chuyển sang); `tools/so-migration.mjs`. Ảnh Docker API + job `db-migrate` (profile `api`, cổng 8131, vai `kiot_app`). Sổ tay `docs/HUONG-DAN-DEV.md`; BACKLOG §Việc sẵn nhận.

### Thêm (P1-4 — mẫu màn quản trị đầu-cuối)
- 2026-12-01 — <!-- [2026-12-01 11:55 PM Johnny Chu - Chu Hoàng Anh] P1-4 --> Quầy bán `kiot.quay`: migration `0201` (RLS), `modules/quay` (`defineEntity` + `defineScreen` — lõi sinh 10 action có quyền / bằng chứng / chống gửi lặp), `apps/web` (Vite + React 18.3.1 + `@bizcity/web-shell` 0.7.7, model / controller / view, token `bizcity_ux@1`), `/api/v1/system/core-routes`, đăng nhập dev `KIOT_DEV_AUTH` (mặc định tắt), `pnpm api:seed`. `.gitattributes` LF. Ảnh màn: `docs/evidence/p1-4/`.

### Thêm (P2-1 — động cơ tiền)
- 2026-12-01 — <!-- [2026-12-01 11:05 PM Johnny Chu - Chu Hoàng Anh] P2-1 --> Gói `@open-kiot/retail-kernel` (thuần, không lõi / HTTP / SQL): `priceLine` (giá gồm VAT → gross / net / tax, làm tròn từng dòng), `sumLines`, `sumAmounts`, `cumulativeRefunds` (hoàn luỹ kế), `taxCodeOf`, số thập phân chuỗi ↔ bigint. Test nạp tự động mọi fixture `tests/golden/*` — thêm fixture là thêm test.

### Thêm (P1-3 — quyền, chính sách nâng lõi)
- 2026-12-01 — <!-- [2026-12-01 10:40 PM Johnny Chu - Chu Hoàng Anh] P1-3 --> 13 quyền `kiot:*` + vai `kiot_thu_ngan`, `kiot_quan_ly` khai qua sổ của lõi; `bizcity.authz.json` sinh bằng `authzManifest()` của lõi (`pnpm authz:manifest`); action `kiot.system.info` (GET `/api/v1/kiot/system/info`, gác `kiot:cau-hinh-xem`); máy chủ dừng khởi động nếu action khai quyền chưa đăng ký. ADR-0003 §Nâng lõi: không chờ 0.8 / 1.0, zod tương thích 3 ∩ 4 (selfcheck `ZOD-34`), lên 0.8.0-beta.1 cùng open-ketoan, Kiot vào ma trận app của lõi.

### Thêm (P1-1, P1-2 — khởi tạo trên OpenSilk)
- 2026-12-01 — <!-- [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P0-R1 / P1-1 / P1-2 --> Chốt P0: 15 câu theo đề xuất, 11 ADR Chấp nhận; định hướng standalone trước, sẵn sàng đồng bộ Open-Ketoan (ROADMAP S-1…S-6). ADR-0004 dùng `entity_links` của lõi thay cho bảng `kiot_external_ref` (lõi trước).
  - Workspace pnpm 9.15.9; lõi open-silk **v0.7.7** ghim bằng `opensilk.lock.json` (sha256 sáu tgz) + `pnpm kiem-loi`.
  - `apps/api`: Fastify trên lõi (request context, lỗi chuẩn, `authPlugin`, `mountActions`, `core.meta.about`), `/api/v1/system/health` + `/health/ready` (503 `SCHEMA_NOT_READY` khi thiếu migration), `migrate.ts` (lõi rồi app, vai `kiot_app` NOLOGIN, không vượt RLS).
  - `docker-compose.yml` (PostgreSQL 16, CSDL `kiot` + `kiot_test`), test HTTP 6/6 trên PostgreSQL thật.

### Thêm (P0 — kiểm kê nguồn & chốt canon)
- 2026-12-01 — <!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] INIT / P0 --> Khởi tạo repo Open-Kiot 2.0 (TypeScript trên OpenSilk). Kiểm kê nguồn `open-pos@38c0e824`, `open-pos-backend@0db92873`, `open-ketoan-bridge@928fc58`, `open-silk@74cc12d` (+ release v0.7.7), `open-ketoan@bc8fa950`, `bizcity-platform@9db07f6`, `bizcity-open-setup@f6eb063`, `open-cake@89cf459`.
  - `docs/research/` 00–04 + CONFLICTS + năm báo cáo bằng chứng (`sources/`).
  - `docs/adr/` ADR-0001…0011 (Đề xuất).
  - `docs/phases/ROADMAP.md`, `BACKLOG.md`.
  - `tests/golden/`: ví dụ vàng của open-ketoan (chép nguyên văn) + G-L01…05 trích từ hệ cũ; `tests/conformance/selfcheck.mjs` kiểm thuật toán tiền ADR-0011 bằng bigint.
