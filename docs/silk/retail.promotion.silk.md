---
silk: bizcity_silk_thread@1
id: retail.promotion
title: Khuyến mại, combo và mã giảm giá tại quầy
intent: Máy tính khuyến mại cho cả giỏ: chương trình nào được áp, giảm bao nhiêu ở từng dòng, tặng mấy món; hai chương trình không giảm chồng lên nhau và quà không vượt mức hay vượt tồn.
keywords: [khuyến mại, promotion, combo, mã giảm giá, voucher, quà tặng, mua X tặng Y]
version: 0.11.0
language: vi
repo: hoanganh8389/open-kiot
commit: 7e96d5e8c6d24290b880fbca3d38e96c39d45120
updated: 2027-01-01
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new (việc L2-KM1); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2026-12-27 02:04 PM Johnny Chu - Chu Hoàng Anh] L1-KM — đọc lại và ghim 7423bd96e: luật và mã máy chủ không đổi từ lần ghim trước; thêm ca kiểm ở màn bán cho R05–R08 -->

<!-- [2026-12-27 05:06 PM Johnny Chu - Chu Hoàng Anh] L1-BILLZ — đọc lại và ghim e043d189c: gắn ca bill gom theo bộ cho R14. -->

<!-- [2026-12-27 09:35 PM Johnny Chu - Chu Hoàng Anh] L1-KM-KHACH — đọc lại và ghim 87594a8ab: mã máy chủ không đổi, thêm ba ca màn bán -->

<!-- [2026-12-28 03:32 AM Johnny Chu - Chu Hoàng Anh] L1-HAN-MUC — đọc lại và ghim db295d216: màn bán hiện câu hết hạn mức do máy chủ trả; luật không đổi -->

<!-- [2026-12-28 03:50 AM Johnny Chu - Chu Hoàng Anh] L1-LY-DO-QUA — đọc lại và ghim d44b20500: thêm R29 và mã giữ luật; các luật khác không đổi -->

<!-- [2026-12-28 04:28 AM Johnny Chu - Chu Hoàng Anh] L1-BANG-KM — đọc lại và ghim 3f9da9fb8: thêm R30, R31; tách điều kiện đầu chương trình, luật cũ không đổi -->

<!-- [2026-12-28 10:13 AM Johnny Chu - Chu Hoàng Anh] L1-LUOT-KM — đọc lại và ghim 524a359dc: thêm R32 hạn mức lượt; luật cũ không đổi -->

<!-- [2026-12-28 10:58 AM Johnny Chu - Chu Hoàng Anh] L1-BANG-KM — đọc lại và ghim 4b603d92d: gộp main sau #271: luật hai bên giữ nguyên, chỉ xếp lại số bản -->

<!-- [2026-12-28 11:02 AM Johnny Chu - Chu Hoàng Anh] L1-LUOT-KM — đọc lại và ghim c58518497: gộp main sau #271, R32 không đổi -->

<!-- [2026-12-28 05:04 PM Johnny Chu - Chu Hoàng Anh] L1-LUOT-KM — đọc lại và ghim 56c0e2d5e: gộp nhánh tích hợp, luật không đổi -->

<!-- [2026-12-28 05:47 PM Johnny Chu - Chu Hoàng Anh] L1-TIEN-SHIP — đọc lại và ghim 79c6fecaf: gộp hai nhánh cùng ghim, luật hai bên đủ -->

<!-- [2026-12-28 07:22 PM Johnny Chu - Chu Hoàng Anh] L1-CHON-QUA — đọc lại và ghim fe7c163ef: thêm R33 số món khách chọn; luật cũ không đổi, chương trình không khai thì như trước -->

<!-- [2026-12-28 07:26 PM Johnny Chu - Chu Hoàng Anh] L1-CHON-QUA — đọc lại và ghim 555155a85: gộp nền lô 4: luật không đổi -->

<!-- [2026-12-28 07:43 PM Johnny Chu - Chu Hoàng Anh] L1-HOI-HINH-THUC — đọc lại và ghim 57b50d4fa: chỉ đổi chữ nút Mã giảm giá · điểm -->

# Silk — Khuyến mại, combo và mã giảm giá tại quầy

## Ý định

Máy tính khuyến mại cho cả giỏ: chương trình nào được áp, giảm bao nhiêu ở từng dòng, tặng mấy món; hai chương trình không giảm chồng lên nhau và quà không vượt mức hay vượt tồn.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Chương trình chỉ áp khi đang bật, trong thời gian, đúng cửa hàng, đúng thứ và khung giờ (tính cả hai đầu, chạy được qua đêm), đủ điều kiện đơn và khách | `packages/retail-kernel/src/promo/gate.ts#runningPrograms` · `packages/retail-kernel/src/promo/gate.ts#onSchedule` · `packages/retail-kernel/src/promo/gate.ts#headerMatches` |
| R02 | Tiền giảm của mỗi chương trình làm tròn về đồng một lần rồi chia vào các dòng theo thành tiền; đồng dư cho phần lẻ lớn nhất; tổng các dòng luôn bằng khoản giảm, một dòng không giảm quá tiền của nó | `packages/retail-kernel/src/promo/calc.ts#allocate` · `packages/retail-kernel/src/promo/compute.ts#computePromotions` |
| R03 | Nhiều bậc cho một mã hàng thì chỉ lấy bậc số lượng cao nhất đạt được; dòng thu ngân đã giảm tay không nhận khuyến mại nhưng vẫn tính vào tổng đơn | `packages/retail-kernel/src/promo/evaluate.ts#evaluateProgram` |
| R04 | Hai chương trình đụng cùng mã hàng chỉ cùng áp khi cả hai đều cho cộng dồn; quà theo tổng đơn đụng với mọi chương trình | `packages/retail-kernel/src/promo/select.ts#blockedReason` |
| R05 | Máy chỉ tự chọn chương trình giảm giá, và chọn chương trình tạo sau cùng; quà do thu ngân chọn; đã bỏ chọn thì không tự chọn lại | `packages/retail-kernel/src/promo/select.ts#autoSelect` |
| R06 | Số quà = số nhỏ nhất trong mức chương trình cho, số thu ngân hạ tay, phần kho quà chung còn lại và tồn sau khi trừ hàng cùng mã đang bán | `packages/retail-kernel/src/promo/gifts.ts#buildGifts` · `packages/retail-kernel/src/promo/pool.ts#allocatePool` |
| R07 | Mã giảm giá phải nhập mới áp, kiểm hết lượt của chương trình và của khách; mã nhập tay thắng dòng tự áp của cùng chương trình nên không giảm hai lần | `packages/retail-kernel/src/promo/compute.ts#computePromotions` |
| R08 | Chốt đơn tính lại khuyến mại ở máy chủ từ lựa chọn của thu ngân, không tự chọn thêm; lựa chọn không còn đúng, mã hỏng hoặc kết quả khác màn hình thì từ chối cả đơn | `apps/api/src/ban-hang/khuyen-mai.ts#promote` · `apps/api/src/ban-hang/lap-don.ts#confirmSale` |
| R09 | Lượt dùng của mã giảm giá đếm từ các đơn chưa huỷ, nên huỷ đơn là trả lại lượt; hai quầy cùng dùng lượt cuối thì chỉ một đơn được | `apps/api/src/khuyen-mai/nap.ts#loadPrograms` |
| R10 | Quà vào đơn thành dòng giá 0 và trừ tồn; món rẻ nhất tách khỏi chính dòng bán nên tổng số lượng không đổi, và khoản giảm không quá tiền phần còn bán; đơn chụp mã và tên chương trình lúc bán | `packages/retail-kernel/src/promo/lines.ts#promoOrderLines` · `apps/api/src/ban-hang/khuyen-mai.ts#insertPromoUses` |
| R11 | Combo giá cố định bán theo bộ: đủ số lượng từng mã mới thành bộ, bộ xét theo thứ tự khai và hàng đã vào bộ trước không dùng lại; khách trả giá trọn bộ, phần dư bán giá thường | `packages/retail-kernel/src/promo/bundle.ts#evaluateBundles` |
| R12 | Giảm của bộ không quá trần phần trăm tính trên giá lẻ cả bộ (mặc định 50, chương trình miễn trần thì bỏ); tiền giảm chia về dòng theo tỉ lệ tiền, đồng dư cho dòng tiền lớn nhất | `packages/retail-kernel/src/promo/bundle.ts#evaluateBundles` |
| R13 | Bộ chưa thành thì báo thiếu gì, bao nhiêu, hoặc hàng đã vào bộ nào | `packages/retail-kernel/src/promo/bundle.ts#evaluateBundles` · `packages/retail-kernel/src/promo/evaluate.ts#bundleReasons` |
| R14 | Combo không phải mặt hàng: đơn và tồn đi theo từng dòng hàng, mỗi dòng chụp phần thuộc từng bộ; bill gom theo bộ, cộng các phần đúng bằng tiền dòng | `packages/retail-kernel/src/promo/lines.ts#promoOrderLines` · `packages/retail-kernel/src/promo/bundle-bill.ts#bundleGroups` |
| R15 | Hạn mức quà và hàng được giảm đếm theo ĐVT nhỏ nhất: số còn lại là số nhỏ hơn giữa phần còn của cả chương trình và của cửa hàng, bỏ phần lẻ; mức riêng của cửa hàng thắng mức chung mỗi cửa hàng | `packages/retail-kernel/src/promo/limits.ts#remainingOf` |
| R16 | Vượt hạn mức thì vẫn bán: quà hạ về phần còn lại, hàng chỉ phần còn lại được giảm và tiền giảm chia theo tỉ lệ; hết phần thì dòng về giá thường và không mang chương trình | `packages/retail-kernel/src/promo/limits.ts#applyPromoLimits` |
| R17 | Combo giá cố định có hạn mức thì kẹp trọn bộ, không giảm nửa bộ | `packages/retail-kernel/src/promo/limits.ts#applyPromoLimits` |
| R18 | Phần đã dùng đếm từ đơn chưa huỷ và chưa trả hết; hai quầy lấy phần cuối cùng lúc thì một nơi được, nơi kia phải báo giá lại | `apps/api/src/khuyen-mai/nap.ts#loadPrograms` |
| R19 | Ngân sách của chương trình chỉ cảnh báo, không chặn bán: từ 80% là sắp hết, quá 100% là vượt | `packages/retail-kernel/src/promo/limits.ts#budgetLevel` |
| R20 | Chương trình sinh nhật chỉ áp khi hồ sơ khách có ngày sinh hợp ngày, tuần hoặc tháng bán; quầy luôn là bán lẻ nên chương trình chỉ cho loại đơn khác thì không áp; máy chủ kiểm lại khi chốt | `packages/retail-kernel/src/promo/gate.ts#headerMatches` · `apps/api/src/ban-hang/khuyen-mai.ts#promote` |
| R21 | Chương trình theo lô hoặc hạn dùng chỉ đếm và chỉ giảm phần hàng thuộc lô khớp: hạn còn tối đa N ngày, tháng hoặc năm hạn dùng, số lô; tiền giảm vào đúng dòng có lô đó | `packages/retail-kernel/src/promo/lots.ts#lotMatches` · `packages/retail-kernel/src/promo/lots.ts#matchedQty` · `packages/retail-kernel/src/promo/evaluate.ts#evaluateProgram` |
| R22 | Lô của dòng là lô kho sẽ xuất, hạn gần trước; kho xuất đúng lô đã tính, dòng bị tách món rẻ nhất vẫn dùng lô của dòng gốc và lô được giảm ở lại phần còn bán; lô đã tính không còn đủ thì từ chối cả đơn để báo giá lại | `packages/retail-kernel/src/promo/lots.ts#projectLots` · `packages/retail-kernel/src/promo/lots.ts#shareLots` · `apps/api/src/khuyen-mai/dieu-kien.ts#soldLots` · `apps/api/src/khuyen-mai/dieu-kien.ts#assertLots` |
| R23 | Chương trình khai kênh bán hoặc loại kênh chỉ áp cho đơn từ kênh đó; không biết kênh thì không áp | `packages/retail-kernel/src/promo/gate.ts#headerMatches` |
| R24 | Chương trình bắt buộc thông tin khách mà khách trên đơn còn thiếu thì báo giá nêu trường thiếu và máy chủ không chốt đơn; bỏ chọn chương trình thì bán được | `packages/retail-kernel/src/promo/lots.ts#missingCustomer` · `apps/api/src/khuyen-mai/dieu-kien.ts#needCustomer` · `apps/api/src/khuyen-mai/dieu-kien.ts#assertCustomer` |
| R25 | Đổi hàng tính khuyến mại, voucher và tổng tiền một lần, trước phiếu trả, đúng như lúc báo giá; điểm hoặc voucher mà phiếu trả lấy lại thì không dùng được cho đơn mới, cả giao dịch lùi | `apps/api/src/actions/doi-hang.ts` · `apps/api/src/ban-hang/lap-don.ts#confirmSale` · `apps/api/src/voucher/tren-don.ts#recordVouchers` |
| R26 | Ưu đãi theo hạng thành viên chỉ áp khi nhập mã và khách đúng hạng: giảm phần trăm của tổng đơn, có trần, chia vào dòng theo thành tiền; không khai phần trăm thì ra số điểm = phần nghìn trọn của tổng đơn nhân hệ số, bỏ phần lẻ | `packages/retail-kernel/src/promo/member-tier.ts#memberTier` · `packages/retail-kernel/src/promo/evaluate.ts#evaluateProgram` · `packages/retail-kernel/src/promo/gate.ts#runningPrograms` |
| R27 | Hạng của khách do máy chủ tính từ tổng điểm đã tích, máy khách không gửi; chương trình nào cũng khai được điều kiện hạng, khách ngoài hạng hoặc khách lẻ thì không áp | `apps/api/src/diem/so-diem.ts#memberTierOf` · `packages/retail-kernel/src/promo/gate.ts#headerMatches` · `apps/api/src/ban-hang/khuyen-mai.ts#promote` |
| R28 | Đơn ghi mã, số bản và mã băm của từng chương trình đã áp, mỗi chương trình một lần, không sửa được; chương trình đổi sau báo giá thì từ chối chốt đơn; đổi tên không đổi mã băm | `apps/api/src/khuyen-mai/nap.ts#programHash` · `apps/api/src/ban-hang/khuyen-mai.ts#insertPromoUses` |
| R29 | Đơn tặng ít hơn mức chương trình thì lưu mức cho, số thực tặng và lý do; thu ngân tự hạ quà phải gõ lý do 1–200 ký tự, thiếu thì không ra đơn; máy tự hạ vì hết hạn mức, tồn hoặc kho quà chung thì tự ghi | `packages/retail-kernel/src/promo/shortfall.ts#giftShortfalls` · `apps/api/src/ban-hang/tang-thieu.ts#checkShortfalls` · `apps/api/src/ban-hang/tang-thieu.ts#insertShortfalls` |
| R30 | Báo giá nêu mọi chương trình đang chạy ở cửa hàng, đúng kênh, mà giỏ không áp được, kèm một lý do; chương trình của cửa hàng hay kênh khác và mã phải nhập thì không nêu. Màn bán ẩn sẵn phần này, bấm mới hiện | `packages/retail-kernel/src/promo/skipped.ts#skippedPrograms` · `apps/web/src/view/sale/PromoSheet.tsx#PromoSheet` |
| R31 | Quà thu ngân đang chọn mà vừa hết tồn thì chưa thu tiền được cho tới khi thu ngân tự bỏ dòng đó | `apps/web/src/model/sale/promo.ts#goneGifts` |
| R32 | Chương trình có thể khai hạn mức lượt cho mỗi cửa hàng, riêng từng cửa hàng và mỗi khách; một lượt là một đơn có áp, đơn chờ tiền có tính, đơn huỷ hoặc trả hết thì trả lại lượt; hết lượt thì báo giá nêu rõ đã dùng bao nhiêu và máy chủ không nhận đơn còn áp chương trình đó | `apps/api/src/khuyen-mai/luot.ts#quotasAt` · `apps/api/src/khuyen-mai/luot.ts#assertQuota` |
| R33 | Nhóm quà khai "khách chọn N món" chỉ cho quà khi đã chọn đủ N; chưa đủ thì chưa có dòng quà và chưa thu tiền được; chọn thêm thì thay món chọn sớm nhất. Món còn tồn ít hơn N thì chọn hết món còn tồn là đủ. Cả nhóm là một lần quyền lợi của kho quà chung. Chương trình không khai N thì tính như 1, kết quả không đổi | `packages/retail-kernel/src/promo/select.ts#giftsNeeded` · `packages/retail-kernel/src/promo/gifts.ts#buildGifts` · `apps/web/src/model/sale/promo.ts#toggled` |

## Khác biệt đã biết

<!-- [2026-12-27 12:43 PM Johnny Chu - Chu Hoàng Anh] L2-KM1 -->
- POS tính bằng số thực: khoản giảm đúng nửa đồng có lúc tròn xuống (thiếu 1 đồng, 14/100.000 giỏ khi dò). Kiot giữ cách tròn của ADR-0011: bigint, nửa đồng luôn tròn lên.
- Dòng cân lẻ tiền (4,25 kg × 110.727) giảm 100%: POS ghi giảm 470.590, lớn hơn tiền dòng 0,25 đồng; Kiot giảm đúng 470.589,75. Tổng phải trả như nhau.
- Bán khi mất mạng (kẹp theo số lưu gần nhất) chưa có. Ngày sinh khách giữ ở hồ sơ của quầy (`retail.customer`).
- POS tính khuyến mại ở máy bán rồi gửi kết quả; Kiot chỉ nhận lựa chọn (dòng chọn, mã nhập, số quà hạ tay) và máy chủ tính lại (2026-12-27 01:24 PM).
- POS so id chương trình bằng số; Kiot dùng ULID nên so chuỗi, nghĩa vẫn là "tạo sau thắng".
- Trả hàng có quà theo chương trình: chưa chia quà phải trả theo tỉ lệ, đang theo luật quà tay (`retail.sale-return`).
- Combo theo bộ (2026-12-27 02:33 PM): Kế toán cho dòng đã vào bộ không nhận chương trình khác khi chương trình bật "áp riêng"; Kiot dùng luật trùng mã sẵn có, hai chương trình chỉ cộng dồn khi cả hai cho cộng dồn. Trần 50% của Kiot mới áp cho combo theo bộ.
<!-- [2026-12-27 06:51 PM Johnny Chu - Chu Hoàng Anh] L2-KM5 -->
- Lô: POS quét từng mã lô, mỗi mã là một đơn vị; Kiot tính trên lô kho sẽ xuất (hạn gần trước) theo số lượng, thu ngân không quét lô. Khi lọc lô, tiền tính theo phần tiền thật của số lượng khớp, không lấy giá ĐVT bán nhân số lô như bản PHP.
- Một mặt hàng trong một chương trình chỉ có một điều kiện lô; combo theo bộ, combo nhóm, món rẻ nhất và mã giảm giá chưa nhận điều kiện lô.
<!-- [2026-12-28 Johnny Chu - Chu Hoàng Anh] L3-VIP-HANG -->
- Ưu đãi theo hạng: POS cộng các dòng khai trùng một hạng, Kiot không cho khai trùng. Số điểm chỉ để hiện, không vào sổ điểm; ở POS số này cũng không được ghi vào đâu.
<!-- [2026-12-28 01:58 AM Johnny Chu - Chu Hoàng Anh] L3-BAN-CHUONG-TRINH -->
- Bản chương trình: POS gửi tham chiếu sang Kế toán và chỉ cảnh báo khi lệch; Kiot tính lại ở máy chủ, lệch thì từ chối và báo giá lại, bản đã áp ghi trên đơn. Không gửi sang Kế toán vì chương trình của Kiot chưa có trong sổ chính sách bên đó: mọi đơn sẽ bị IN-POL-001, bật kiểm chặt thì bị giữ chờ duyệt (open-ketoan@e387cf7f4:packages/kernel/src/modules/intake/policy-check.ts).
<!-- [2026-12-28 07:19 PM Johnny Chu - Chu Hoàng Anh] L1-CHON-QUA -->
- Quà lựa chọn: ở POS nhóm đủ món mới hiện dòng quà và Kế toán tính; Kiot tính ở máy chủ của mình. Khi quà gần hết, POS để nhóm treo; Kiot hạ số phải chọn về số món còn tồn.

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586
- gh:H-Joyy — làm ra R08–R10 trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586
- gh:H-Joyy — làm ra R11–R14 trong hoanganh8389/open-ketoan@e387cf7f4
- gh:H-Joyy — làm ra R15–R19 trong hoanganh8389/open-ketoan@e387cf7f4
- gh:H-Joyy — làm ra R20 trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586
- gh:H-Joyy — làm ra R21–R24 trong hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705
- gh:H-Joyy — làm ra R26–R27 trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586
- gh:H-Joyy — làm ra R28 trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586
- gh:H-Joyy — làm ra R29 trong hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586

## Lịch sử

- 2026-12-28: 0.11.0, thêm R33 (L1-CHON-QUA) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586.
- 2026-12-28: 0.10.0, thêm R32 (L1-LUOT-KM).
- 2026-12-28: 0.9.0, gộp R29–R31 (L1-LY-DO-QUA, L1-BANG-KM) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586 lên trên R26–R28.
- 2026-12-28: 0.8.0, thêm R28 — hồi cứu (retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586:react/packages/pos-core/src/promo/policyRefs.ts:21-60; không tính là bằng chứng native (UIU-05b). Ghim lại `084ea8c67`.
- 2026-12-28: 0.7.0, thêm R26–R27 — hồi cứu (retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586:react/packages/pos-core/src/promo/engine.ts:999-1025; không tính là bằng chứng native (UIU-05b). Ghim lại `b93d414ad`.
- 2026-12-27: 0.6.0, thêm R21–R25 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@e387cf7f4e566a2bada0737756187175f1f35705; không tính là bằng chứng native (UIU-05b). Ghim lại `098c0df18`.
- 2026-12-27: 0.5.0, thêm R20 — hồi cứu (retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586; không tính là bằng chứng native (UIU-05b). Ghim lại `d8b6d6807`.
- 2026-12-27: 0.4.0, thêm R15–R19 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@e387cf7f4; không tính là bằng chứng native (UIU-05b). Ghim lại `e74c4bf30`.
- 2026-12-27: 0.3.0, thêm R11–R14 — hồi cứu (retrospective) từ hoanganh8389/open-ketoan@e387cf7f4; không tính là bằng chứng native (UIU-05b). Ghim lại `9244fe252`.
- 2026-12-27: 0.2.0, thêm R08–R10 — hồi cứu (retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586; không tính là bằng chứng native (UIU-05b). Ghim lại `a47fe3f2f`.
- 2026-12-27: hồi cứu (origin retrospective) từ hoanganh8389/open-pos@104b3075b3cc0cfc26b270f0952d457fd6124586; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | negative | `packages/retail-kernel/test/promo-giam-gia.test.ts` | trong thời gian, đúng cửa hàng, đang bật mới áp |
| R01 | positive | `packages/retail-kernel/test/promo-giam-gia.test.ts` | khung giờ tính cả hai đầu và chạy được qua đêm |
| R02 | positive | `packages/retail-kernel/test/promo-giam-gia.test.ts` | chia tiền voucher theo thành tiền, dư 1 đồng vào mã nhỏ trước, tổng đúng bằng tiền voucher |
| R02 | negative | `packages/retail-kernel/test/promo-giam-gia.test.ts` | giảm tiền mỗi bộ không quá tiền dòng |
| R03 | positive | `packages/retail-kernel/test/promo-giam-gia.test.ts` | nhiều bậc %: lấy bậc số lượng cao nhất đạt được |
| R03 | negative | `packages/retail-kernel/test/promo-giam-gia.test.ts` | dòng giảm tay không nhận khuyến mại nhưng vẫn tính vào tổng đơn |
| R04 | negative | `packages/retail-kernel/test/promo-giam-gia.test.ts` | hai chương trình trùng mã chỉ cùng áp khi cả hai cho cộng dồn |
| R05 | positive | `packages/retail-kernel/test/promo-giam-gia.test.ts` | một mã có hai chương trình giảm: tự chọn chương trình tạo sau, chương trình kia bị khoá |
| R05 | negative | `packages/retail-kernel/test/promo-giam-gia.test.ts` | giữ lựa chọn của thu ngân; bỏ chọn rồi thì không tự chọn lại |
| R06 | negative | `packages/retail-kernel/test/promo-qua.test.ts` | thu ngân hạ được số quà, không vượt mức chương trình |
| R06 | detects | `packages/retail-kernel/test/promo-qua.test.ts` | quà không vượt tồn; hàng cùng mã đang bán dùng trước |
| R06 | positive | `packages/retail-kernel/test/promo-qua.test.ts` | kho quà chung: doanh thu của đơn chỉ được tính cho một lần quà, chương trình nào cũng tiêu từ đó |
| R07 | negative | `packages/retail-kernel/test/promo-giam-gia.test.ts` | mỗi lý do từ chối có mã riêng |
| R07 | detects | `packages/retail-kernel/test/promo-giam-gia.test.ts` | mã nhập tay thắng dòng tự áp của cùng chương trình: không giảm hai lần |
| R08 | positive | `apps/api/test/khuyen-mai.test.ts` | máy tự chọn chương trình giảm %; bán xong đơn giữ giá, khoản giảm và chương trình theo dòng |
| R08 | negative | `apps/api/test/khuyen-mai.test.ts` | chương trình vừa đổi hoặc tắt sau báo giá: từ chối, không bán theo số cũ; tiền giảm máy khách không tự khai được |
| R09 | positive | `apps/api/test/khuyen-mai.test.ts` | mỗi khách một lượt (mặc định); khách khác vẫn dùng được; huỷ đơn thì trả lại lượt |
| R09 | detects | `apps/api/test/khuyen-mai.test.ts` | lượt cuối: hai quầy chốt cùng lúc chỉ một đơn được giảm |
| R10 | positive | `apps/api/test/khuyen-mai.test.ts` | mua 2 tặng 1: thu ngân chọn mới có quà; quà là dòng giá 0, trừ tồn, không cần lý do; hạ được số quà |
| R10 | positive | `apps/api/test/khuyen-mai.test.ts` | mua 3 tặng món rẻ nhất: tách khỏi chính dòng bán, tổng số lượng không đổi |
| R10 | negative | `packages/retail-kernel/test/promo-dong.test.ts` | tách món rẻ nhất: khoản giảm không quá tiền phần còn bán, chương trình sau nhận phần còn lại; cả dòng thành quà thì bỏ dòng bán |
| R08 | detects | `apps/web/e2e/khuyen-mai.e2e.ts` | chương trình đổi sau khi báo giá: đơn bị từ chối, không bán theo số cũ, tính lại rồi bán được |
| R05 | detects | `apps/web/e2e/khuyen-mai.e2e.ts` | giảm giá: máy tự chọn chương trình mới nhất, bấm thanh toán thì xem bảng trước; lọc không dấu, dòng trùng báo lý do, bỏ rồi chọn lại, Enter đi tiếp |
| R06 | detects | `apps/web/e2e/khuyen-mai.e2e.ts` | quà: máy không tự chọn; mỗi nhóm phải chọn một quà mới đi tiếp; hạ số quà; quà trừ tồn, dòng quà 0đ |
| R07 | positive | `apps/web/e2e/khuyen-mai.e2e.ts` | mã giảm giá: gõ chữ thường vẫn nhận, mã sai báo riêng và không chặn bán, bỏ mã thì hết giảm; mỗi khách một lượt |
| R11 | positive | `apps/api/test/combo-bo.test.ts` | đủ bộ thì máy tự áp, khách trả đúng giá bộ + phần dư; đơn giữ phần thuộc bộ dù chương trình đổi sau đó |
| R11 | positive | `packages/retail-kernel/test/combo-bo.test.ts` | cùng mã ở hai dòng khác ĐVT: lấy theo thứ tự dòng, tiền theo giá từng dòng |
| R12 | negative | `apps/api/test/combo-bo.test.ts` | bỏ chọn thì bán giá thường; giảm quá 50% giá lẻ của bộ bị kẹp, chương trình miễn trần thì không |
| R13 | positive | `apps/api/test/combo-bo.test.ts` | chưa đủ bộ thì nói thiếu gì, kể cả mã chưa có trong giỏ; bán theo Kg vẫn tính đúng bộ |
| R14 | positive | `packages/retail-kernel/test/combo-bo.test.ts` | bill gom theo bộ: phần dư ngoài bộ in riêng, cộng các phần = tiền dòng; làm tròn dồn vào phần cuối |
| R08 | detects | `apps/web/e2e/khuyen-mai.e2e.ts` | chương trình đổi sau khi báo giá: đơn bị từ chối, không bán theo số cũ, tính lại rồi bán được |
| R05 | detects | `apps/web/e2e/khuyen-mai.e2e.ts` | giảm giá: máy tự chọn chương trình mới nhất, bấm thanh toán thì xem bảng trước; lọc không dấu, dòng trùng báo lý do, bỏ rồi chọn lại, Enter đi tiếp |
| R06 | detects | `apps/web/e2e/khuyen-mai.e2e.ts` | quà: máy không tự chọn; mỗi nhóm phải chọn một quà mới đi tiếp; hạ số quà; quà trừ tồn, dòng quà 0đ |
| R07 | positive | `apps/web/e2e/khuyen-mai.e2e.ts` | mã giảm giá: gõ chữ thường vẫn nhận, mã sai báo riêng và không chặn bán, bỏ mã thì hết giảm; mỗi khách một lượt |
| R15 | positive | `apps/api/test/han-muc.test.ts` | quà: mức mỗi cửa hàng và mức riêng; đếm theo cửa hàng; trả cả đơn thì trả lại phần đã dùng |
| R15 | positive | `apps/api/test/han-muc.test.ts` | bán theo hộp đếm theo ĐVT gốc: còn 15 thì 1 hộp rưỡi được giảm |
| R16 | negative | `apps/api/test/han-muc.test.ts` | hàng được giảm: tổng 5, bán 3 còn 2; đơn sau chỉ 2 được giảm; hết thì bán giá thường; trả cả đơn thì được dùng lại |
| R17 | negative | `apps/api/test/han-muc.test.ts` | combo theo bộ: còn 3 mà mỗi bộ 2 món thì giữ trọn 1 bộ, bill in 1 bộ |
| R18 | negative | `apps/api/test/han-muc.test.ts` | phần cuối: hai quầy chốt cùng lúc thì chỉ một đơn được giảm, quầy kia phải báo giá lại |
| R19 | positive | `packages/retail-kernel/test/han-muc.test.ts` | ngân sách chỉ báo mức: đúng 80% là sắp hết, đúng 100% chưa vượt, hơn 1 xu là vượt; ngân sách 0 vượt ngay khi có tiền giảm; không khai thì không báo |
| R20 | negative | `apps/api/test/khuyen-mai-sinh-nhat.test.ts` | đúng ngày sinh: chỉ khách có ngày sinh trùng ngày tháng hôm nay; khách lẻ và khách chưa khai ngày sinh thì không; chốt đơn máy chủ kiểm lại |
| R20 | positive | `apps/api/test/khuyen-mai-sinh-nhat.test.ts` | theo tháng: mọi ngày sinh trong tháng này; theo tuần: hôm nay có, cách 20 ngày thì không |
| R20 | negative | `apps/api/test/khuyen-mai-sinh-nhat.test.ts` | loại đơn: chương trình chỉ cho bán sỉ hoặc đơn đặt không áp tại quầy; có bán lẻ thì áp; kèm đơn tối thiểu thì phải đủ cả hai |
| R14 | positive | `apps/web/e2e/bill-z.e2e.ts` | combo giá cố định: bill gom món dưới tên bộ, giá lẻ và số giảm ở cuối bộ, phần dư in dòng thường |
| R21 | positive | `apps/api/test/khuyen-mai-lo.test.ts` | giảm hàng cận hạn: chỉ phần kho sẽ xuất từ lô cận hạn được giảm; bán xong kho trừ đúng lô, lần sau hết lô thì hết giảm; trả hàng rồi bán lại vẫn đúng |
| R21 | positive | `packages/retail-kernel/test/promo-lo.test.ts` | hai dòng cùng mã: tiền giảm vào đúng dòng có lô khớp; bán theo thùng chỉ giảm phần lon thuộc lô |
| R21 | negative | `packages/retail-kernel/test/promo-lo.test.ts` | còn đúng N ngày và hết hạn hôm nay vẫn khớp; quá hạn, không hạn thì không; tháng, năm, số lô; nhiều tiêu chí phải khớp cả |
| R21 | negative | `apps/api/test/khuyen-mai-lo.test.ts` | khai lô sai thì không lưu: không tiêu chí, tháng sai, một mặt hàng hai điều kiện lô |
| R22 | positive | `packages/retail-kernel/test/promo-lo.test.ts` | lô dự kiến: hạn gần trước, các dòng cùng mặt hàng lấy nối tiếp, bỏ lô đã hết hạn; mặt hàng không có lô thì không có phần lô |
| R22 | detects | `apps/api/test/khuyen-mai-lo.test.ts` | lô vừa bị đơn khác lấy mất trong lúc chốt: từ chối cả đơn, không giảm nhầm cho lô khác |
| R22 | positive | `apps/api/test/khuyen-mai-lo-chot.test.ts` | hai dòng cùng mặt hàng, một dòng bị tách món rẻ nhất: chốt được ngay, phần tách vẫn lấy lô của dòng gốc |
| R22 | positive | `apps/api/test/khuyen-mai-lo-chot.test.ts` | lô được giảm là lô xa: hàng đã giảm vẫn xuất lô xa, món tặng lấy lô còn lại |
| R22 | positive | `packages/retail-kernel/test/promo-lo.test.ts` | lô được giảm giá ở lại phần còn bán, phần tách nhận lô còn lại; không lô nào chia hai lần |
| R23 | positive | `apps/api/test/khuyen-mai-lo.test.ts` | chương trình theo kênh: nguồn trên báo giá và chốt đơn quyết định; đổi kênh lúc chốt thì báo giá lại |
| R23 | negative | `packages/retail-kernel/test/promo-lo.test.ts` | kênh bán: theo mã kênh, theo loại kênh, khai cả hai thì phải đúng cả hai; không biết kênh thì không áp |
| R24 | positive | `apps/api/test/khuyen-mai-lo.test.ts` | chương trình bắt buộc thông tin khách: báo giá nêu trường thiếu, chốt đơn bị chặn; bổ sung đủ thì bán được |
| R24 | negative | `packages/retail-kernel/test/promo-lo.test.ts` | thông tin khách bắt buộc: khách lẻ thiếu hết, chỉ có khoảng trắng cũng là thiếu |
| R25 | positive | `apps/api/test/khuyen-mai-lo-chot.test.ts` | chương trình cho lô xa, khách trả áo lô cận hạn: giảm như đã báo và ghi sổ đúng lô xa |
| R25 | positive | `apps/api/test/doi-hang-khuyen-mai.test.ts` | hạn mức số lượng giảm giá: suất của đơn cũ chưa về lúc tính, đơn mới giảm đúng như đã báo và không vượt hạn mức |
| R25 | negative | `apps/api/test/doi-hang-khuyen-mai.test.ts` | đổi điểm bằng điểm của chính đơn đang trả: từ chối, không ghi gì; bớt phần đổi điểm thì đổi được |
| R25 | negative | `apps/api/test/doi-hang-khuyen-mai.test.ts` | voucher do đơn đang trả phát ra: phiếu trả thu hồi nên không dùng được cho đơn mới, cả giao dịch lùi |
| R23 | detects | `apps/web/e2e/km-khach.e2e.ts` | chương trình cho kênh online: đổi nguồn bán thì báo giá lại, đơn chốt đúng giá của nguồn đang chọn |
| R24 | positive | `apps/web/e2e/km-khach.e2e.ts` | chương trình bắt buộc thông tin khách: chưa đủ thì không mở thanh toán và đưa con trỏ về ô khách; bấm bổ sung là tới đúng ô thiếu, lưu xong tính lại và bán được |
| R24 | negative | `apps/web/e2e/km-khach.e2e.ts` | cửa hàng không cho sửa khách ở quầy: chỉ còn chọn khách khác hoặc bỏ chương trình; bỏ thì bán giá thường |
| R16 | positive | `apps/web/e2e/han-muc.e2e.ts` | quà hết hạn mức: dòng quà hạ về phần còn lại và nói lý do; đơn lưu đúng số quà thật tặng |
| R18 | negative | `apps/web/e2e/han-muc.e2e.ts` | hàng được giảm hết hạn mức: báo còn giảm bao nhiêu, phần dư bán giá thường; quầy khác lấy mất phần cuối lúc hộp tiền đang mở thì đơn không tạo, tính lại, nói rõ chương trình |
| R17 | positive | `apps/web/e2e/han-muc.e2e.ts` | combo hết hạn mức: giữ trọn một bộ, bill in một bộ, món dư in dòng thường |
| R26 | positive | `packages/retail-kernel/test/promo-hang.test.ts` | giảm phần trăm của tổng đơn cho đúng hạng, có trần, chia vào dòng theo thành tiền |
| R26 | positive | `packages/retail-kernel/test/promo-hang.test.ts` | không khai phần trăm: điểm = phần nghìn trọn của tổng đơn × hệ số, bỏ phần lẻ; tiền không đổi |
| R26 | negative | `packages/retail-kernel/test/promo-hang.test.ts` | không tự áp khi chưa nhập mã, dù chương trình bật tự áp |
| R27 | positive | `apps/api/test/khuyen-mai-hang.test.ts` | khách mới nhập mã: không giảm, báo số điểm của chương trình; mua đủ lên hạng thì được giảm có trần, đơn ghi khoản giảm |
| R27 | negative | `apps/api/test/khuyen-mai-hang.test.ts` | khách lẻ nhập mã thì báo chưa đủ điều kiện; không nhập mã thì không áp; máy khách không tự khai hạng để được giảm |
| R27 | positive | `apps/api/test/khuyen-mai-hang.test.ts` | chương trình giảm giá thường khai điều kiện hạng: chỉ tự áp cho khách hạng đó |
| R28 | positive | `apps/api/test/khuyen-mai-ban.test.ts` | đơn ghi mã, số bản, mã băm của từng chương trình đã áp, mỗi chương trình một lần; sửa chương trình thì đơn mới mang bản mới, đơn cũ giữ bản cũ; chỉ đổi tên thì băm không đổi |
| R28 | negative | `apps/api/test/khuyen-mai-ban.test.ts` | CSDL: số bản và mã băm đi cùng nhau; dòng đã ghi không sửa được |
| R28 | negative | `apps/api/test/khuyen-mai.test.ts` | chương trình vừa đổi hoặc tắt sau báo giá: từ chối, không bán theo số cũ; tiền giảm máy khách không tự khai được |
| R29 | positive | `apps/web/e2e/ha-qua.e2e.ts` | hạ quà về 0 phải ghi lý do; nâng đủ mức thì bỏ lý do; đơn lưu mức cho, số tặng, lý do và chi tiết đơn hiện lại |
| R29 | negative | `apps/web/e2e/ha-qua.e2e.ts` | giỏ lưu từ trước có quà đã hạ mà thiếu lý do: không mở thanh toán, nói cần sửa gì; ghi lý do rồi bán được |
| R29 | detects | `packages/retail-kernel/test/promo-tang-thieu.test.ts` | vừa hạ tay vừa bị cắt: hết hạn mức thì không hỏi, thiếu tồn thì vẫn hỏi; số hạ tay không dưới mức cho thì không tính là hạ |
| R29 | positive | `packages/retail-kernel/test/promo-tang-thieu.test.ts` | máy tự hạ vì hết hạn mức, tồn hay kho quà chung thì tự ghi lý do, không hỏi thu ngân |
| R30 | positive | `packages/retail-kernel/test/promo-bang.test.ts` | nêu đúng lý do đầu tiên: lịch, sinh nhật, tổng đơn, dòng giảm tay, chưa đủ hàng |
| R30 | negative | `packages/retail-kernel/test/promo-bang.test.ts` | chương trình đang áp được, của cửa hàng khác, kênh khác, đã tắt, hết hạn hoặc phải nhập mã thì không nêu |
| R30 | positive | `apps/api/test/khuyen-mai-quan-ly.test.ts` | báo giá kèm giá trước và sau giảm, tồn quà, và lý do các chương trình không áp |
| R30 | positive | `apps/web/e2e/bang-km.e2e.ts` | bảng khuyến mại: phần trăm giảm, giá, tồn quà; chương trình không áp ẩn sẵn, bấm xem mới hiện lý do; quà đang chọn vừa hết tồn thì phải bỏ mới thu tiền được |
| R31 | negative | `apps/web/e2e/bang-km.e2e.ts` | bảng khuyến mại: phần trăm giảm, giá, tồn quà; chương trình không áp ẩn sẵn, bấm xem mới hiện lý do; quà đang chọn vừa hết tồn thì phải bỏ mới thu tiền được |
| R32 | positive | `apps/api/test/luot-km.test.ts` | mỗi cửa hàng hai đơn, một cửa hàng riêng một đơn: hết lượt thì báo giá nêu rõ và máy chủ không nhận đơn còn áp; bỏ chương trình thì bán được |
| R32 | negative | `apps/api/test/luot-km.test.ts` | hai quầy cùng chốt lượt cuối: một đơn được, đơn kia bị từ chối |
| R32 | detects | `apps/api/test/luot-km.test.ts` | huỷ đơn chờ tiền hoặc trả cả đơn thì được lại lượt; đơn chờ tiền đang giữ lượt |
| R32 | positive | `apps/api/test/luot-km.test.ts` | mỗi khách một lần ở mọi cửa hàng; khách khác và khách lẻ không bị giới hạn |
| R32 | check | `apps/web/e2e/han-muc.e2e.ts` | chương trình hết lượt ở cửa hàng: báo rõ đã dùng bao nhiêu, F7 không mở hộp tiền; lượt cuối vừa bị quầy khác lấy lúc hộp tiền đang mở thì đơn không tạo; bỏ chương trình rồi bán được |
| R27 | check | `packages/retail-kernel/test/promo-bang.test.ts` | chương trình dành cho hạng thành viên: khách ngoài hạng hoặc khách lẻ thì không áp và nêu lý do; đúng hạng thì áp, không nêu |
| R33 | positive | `packages/retail-kernel/test/promo-qua.test.ts` | chưa đủ món thì chưa có quà nào; đủ thì tặng cả; chọn quá thì chỉ lấy đủ số |
| R33 | limit | `packages/retail-kernel/test/promo-qua.test.ts` | còn ít món có tồn hơn số phải chọn thì chọn hết món còn tồn là đủ |
| R33 | limit | `packages/retail-kernel/test/promo-qua.test.ts` | kho quà chung: cả nhóm N món chỉ tiêu một lần quyền lợi |
| R33 | negative | `packages/retail-kernel/test/promo-qua.test.ts` | chương trình cũ không khai choose: kết quả y như trước, và y như khai 1 |
| R33 | detects | `apps/web/e2e/chon-qua.e2e.ts` | khách chọn 2 trong 3 quà: chưa đủ thì chưa thu tiền được và chưa có dòng quà; chọn món thứ ba thì thay món chọn sớm nhất; đơn lưu đúng hai quà |
| R33 | positive | `apps/api/test/khuyen-mai-chon.test.ts` | khách chọn 2 trong 3 quà: chưa đủ thì chưa có quà, đủ thì cả hai trừ tồn; khai số chọn sai thì không lưu; chương trình không khai thì câu trả lời không thêm trường |
| R07 | positive | `apps/web/e2e/soat-cheo-3.e2e.ts` | một ô Mã giảm giá: gõ mã voucher đổi điểm thì áp voucher của khách, trùng mã chương trình vẫn lấy voucher trước; gõ mã khuyến mãi thì áp chương trình, mã lạ thì báo không có |
| R21 | positive | `apps/web/e2e/khuyen-mai-lo.e2e.ts` | giảm hàng cận hạn: quầy bán 3 thì 2 món của lô cận hạn được giảm, kho trừ lô cận hạn trước; hết lô đó thì bán giá thường |

## Nguồn

- `packages/retail-kernel/src/promo/gate.ts`
- `packages/retail-kernel/src/promo/calc.ts`
- `packages/retail-kernel/src/promo/compute.ts`
- `packages/retail-kernel/src/promo/evaluate.ts`
- `packages/retail-kernel/src/promo/select.ts`
- `packages/retail-kernel/src/promo/gifts.ts`
- `packages/retail-kernel/src/promo/pool.ts`
- `apps/api/src/ban-hang/khuyen-mai.ts`
- `apps/api/src/ban-hang/lap-don.ts`
- `apps/api/src/khuyen-mai/luot.ts`
- `apps/api/src/khuyen-mai/nap.ts`
- `packages/retail-kernel/src/promo/lines.ts`
- `packages/retail-kernel/src/promo/bundle.ts`
- `packages/retail-kernel/src/promo/bundle-bill.ts`
- `packages/retail-kernel/src/promo/limits.ts`
- `packages/retail-kernel/src/promo/lots.ts`
- `packages/retail-kernel/src/promo/member-tier.ts`
- `apps/api/src/diem/so-diem.ts`
- `apps/api/src/khuyen-mai/dieu-kien.ts`
- `apps/api/src/actions/doi-hang.ts`
- `packages/retail-kernel/src/promo/shortfall.ts`
- `apps/api/src/ban-hang/tang-thieu.ts`
