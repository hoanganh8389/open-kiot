# 05 — open-pos: thay đổi từ 01/12 tới 26/12/2026 (38c0e824..4fe8adbd)

<!-- [2026-12-26 09:37 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — phân loại 197 commit của open-pos từ mốc P0 tới 26/12 và tác động lên Open-Kiot -->

Mốc cũ: `open-pos@38c0e824` (P0, 01/12, [00 §1](00-SOURCE-INDEX.md)). Mốc mới: `open-pos@4fe8adbd` (merge PR #299, 2026-12-26 14:20 +07, [00 §5](00-SOURCE-INDEX.md)). Nhãn: CODE · CONTRACT · TEST-EXISTS · RUN-VERIFIED · UNKNOWN. Không test nào của open-pos được chạy ở lượt này (không có `react/node_modules`).

## 1. Số liệu tổng (RUN-VERIFIED, lệnh ở §6)

| Đo | Giá trị |
|---|---|
| Commit trong `38c0e824..4fe8adbd` | **197** = 125 không merge + 72 merge |
| Commit không merge có chạm `react/dist` | 63 |
| Commit không merge **chỉ** chạm `react/dist` (build lại bản phát hành) | 35 |
| `git diff --shortstat` cả repo | 611 tệp, +18 743 / −48 521 |
| Bỏ `react/dist` | 383 tệp, +17 422 / −47 211 |
| Tệp đổi trong `docs/` | **0** |

Phần xoá lớn là việc gỡ POS PHP cũ (§4).

## 2. Phân loại theo nhóm

Số commit đếm bằng `git log --no-merges -- <đường dẫn>`; một commit có thể thuộc nhiều nhóm. Cột **Tác động Kiot**: *none* (không ảnh hưởng) · *spec change* (đặc tả Kiot cần cập nhật) · *new capability candidate* (năng lực mới để cân nhắc, ghi vào [03](03-react-reuse-matrix.md)) · *blocker* (chạm cổng chặn ở [06](06-blocker-disposition.md)).

| Nhóm | Commit | Commit chính | Tệp đáng chú ý | Tác động Kiot |
|---|---|---|---|---|
| `react/packages/pos-core` (tiền / thuế / KM / trả / tích điểm) | 2 | `fb48d43c` NT-DM-033 bán số lẻ theo ĐVT; `7d234658` NT-BH-087 quà ngoài CTKM, giảm tay bắt lý do | `money.ts` chỉ thêm `formatQty`; `tax.ts`, `cart.ts`, `split.ts`, `promo/*` **không đổi từ P0** | *none* cho phép tính tiền (B04 dùng mã P0 vẫn đúng); *spec change* nhỏ: số lẻ theo ĐVT, lý do giảm tay |
| Khuyến mại | 14 | `c5a9ce6e` NT-BH-143/144 (PR #297); `0a72598b` hạn mức combo theo bộ; `a85ec051` NT-BH-088; `59ed4ef8` NT-BH-133; `648d9964`/`a48d9ee3` NT-BH-121 | `promoLimits.ts`, `khachBatBuoc.ts`, `offlinePromo.ts`, `comboBill.test.ts`, `comboLimits.test.ts` | *new capability candidate* — P5 (KM) theo CAU-HOI-P0 Q8=A; luật ghi ở §3 |
| Thanh toán (checkout) | 15 | `a7b1adf2` NT-BH-077 bán khi mất mạng; `f7b9593c` bắt chọn hình thức TT; `39a05b1f` NT-BH-108/119 bán ghi nợ | `useCheckout.ts`, `CashDialog.test.tsx`, `exchangeDebt.test.ts` | *blocker* B05 (nợ ⇒ `customer_payment` sau) + *new capability candidate* (bán nợ) |
| Giỏ | 11 | `0146e160` khớp hàng theo item_id | `stockZ.ts`, `manualPromo.test.ts` | *spec change* nhỏ |
| Hoá đơn in (+`core/receipt.ts`) | 13 | `37786c1f`, `64c54fd8`, `7e2763d5`, `13ca3fb5` NT-BH-144 bill gom bộ + thuế theo thuế suất (PR #299); `0f390b07`; `204624ac` NT-BH-113 | `core/receipt.ts`, `receiptStore.ts`, `receiptQr.ts` | *new capability candidate* — P3-3 (bill 80 mm) |
| Trả hàng | 5 | `25d8c60c` bỏ giao hàng tại POS (NT-BH-073) | `features/returns/*` | *blocker* B04b (luật hoàn từng phần) |
| Ca | 8 | `8006a5f3` mở/chốt ca + đếm két theo mệnh giá; `432974b7` NT-BH-112 chặn chốt ca khi còn đơn mất mạng; `e56acabb` NT-BH-123; `5d64f896`/`cf26a7b8` POS_CASH_COUNT_MISMATCH | `ShiftDialog.tsx`, `cashCount.ts`, `shiftDialogStore.ts` | *new capability candidate* — P5 (ca, két) |
| Dự phòng mất mạng | 6 | `a7b1adf2` NT-BH-077 (code pool, boot snapshot); `c7c23587` tự tắt dự phòng | `codePool.ts`, `bootSnapshot.ts`, `localOrder.ts` (mang `combo`) | *none* — không port (ADR-0007, S1); chỉ đọc làm đặc tả cho P-OFF |
| Màn bán (UI) | 33 | `97e2b2ff` theme; `6c4c9c6e`; `33f2b957`; `7d41d38b` | `features/sale/**` | *spec change* UX cho P3-2 (chỉ đặc tả tới khi B03 xong) |
| Kho / tồn / online / đơn / HĐĐT | 14 / 20 / 5 | `1119acf3` chuyển kho; `ace2277b` NT-BH-131 chọn lô; `3a056249` NT-BH-109/114; `4958ed43` NT-BH-145/146/147 đơn online; `c8d7afa2` NT-BH-102 đọc phiếu kế toán lập; `cc9a8728`/`33739052` NT-BH-110/118 treo HĐĐT | `online/*`, `orders/ketoanOrders.test.ts`, `einvoice/invoiceDraft.ts` | *new capability candidate*: đơn online ⇒ phụ thuộc P6; đọc lại phiếu kế toán; treo HĐĐT ngoài MVP (Q9) |
| `react/src/api` | 38 | `c8d7afa2` thêm `api/ketoanOrders.ts`; `a7b1adf2` `setReauth`; `9c0e18c3`/`dbe22e6b` | `ketoanOrders.ts`, `client.ts`; `orders.ts` chỉ đổi chú thích, vòng thử lại giữ nguyên | *none* cho khoá chống trùng (mẫu P0 vẫn đúng) |
| `react/openapi/pos.yaml` | 12 | `c5a9ce6e`, `3b827b26`, `37786c1f` (LineCombo), `cc9a8728` (einvoiceHold / shipCollect), `39a05b1f` (debt) | `pos.yaml` 5 174 dòng + `schema.d.ts` sinh lại | *spec change* — luật nằm trong chú thích yaml |
| PHP / WP (tgs_pos) | 21 | `8c358923` **gỡ POS PHP cũ**; `2cdd4547` sửa deadlock ledger-mirror; `c8d7afa2` `class-tgs-pos-ketoan-orders-rest.php`; `b3f481a8`; `7d41d38b`; `71d8102d` write-fence | `includes/class-tgs-pos-*.php` | *blocker* B07 (người ghi hiện tại) — §4 |
| `docs/ke-hoach-react-api` | **0** | — | 00–20 giữ nguyên bản P0 | *spec change*: không đọc docs làm nguồn sự thật nữa — §5 |
| e2e Playwright | 5 | `a7b1adf2`, `f7b9593c` (`pay-method.spec.ts`) | `react/e2e/*.spec.ts`, `react/e2e-real/*` | *none* (TEST-EXISTS) |
| Test PHP tự viết | 14 | `c8d7afa2`, `2cdd4547` | 44 script, 10 mới | *none* |
| Công cụ / README | 5 | khối KILL SAAS NOW, liên hệ chủ | `README.md`; **không có `.github/`** | *blocker* B08 |

## 3. PR #297 và PR #299 (pilot NT-BH-144)

- **PR #297** (`bda1c6d2`, merge 2026-12-26 07:06Z, 64 tệp gồm dist; một commit `c5a9ce6e`): chỉ thẻ back-office hiện hai hợp đồng luật `sale.promo.pool_combo@3` (pool nhiều mức) và `sale.promo.combo@2` (combo giá cố định) — `react/src/features/backoffice/{SellingPoliciesPage.tsx,policyRows.ts}`. Tiền do lõi Ketoan tính qua `/api/v1/policies/evaluate` (`open-pos@4fe8adbd:react/src/features/promotions/corePromotions.ts:96`). CODE.
- **PR #299** (`4fe8adbd`, 07:20Z, 82 tệp gồm dist; 6 commit tính năng + 6 build lại): bill gom bộ + thuế theo thuế suất + hạn mức theo bộ. Luật (TEST-EXISTS):
  - **LUẬT I-0** — tổng / giảm / thuế / thanh toán giống hệt đơn không ghi combo (`comboBill.test.ts:79,175`).
  - Combo chỉ để in / truy vết (`open-pos@4fe8adbd:react/openapi/pos.yaml:2708-2713`, R-COMBO-2/4); danh tính = khoá chương trình + mã bộ (`LineCombo`, `pos.yaml:2732`).
  - Bill gom theo bộ: phần dư của dòng dồn vào phần bộ cuối (`react/src/core/receipt.ts:98`); chênh thuế dồn vào thuế suất có tiền thuế lớn nhất (`receipt.ts:110-114`); 0 % / KCT không in.
  - Hạn mức đếm theo bộ, chỉ giữ trọn bộ (`react/src/features/promotions/promoLimits.ts:124-150`; `comboLimits.test.ts:43,58,68`).
- Phía Ketoan: phiếu `open-ketoan@f17bb61b:docs/nghiem-thu/ban-hang/NT-BH-144-combo-gia-co-dinh.md` (Đã chốt 24–26/12, Võ Hoàng; dòng trạng thái :15 còn ghi "đã code nhánh, chưa vào dev, chờ nghiệm thu", nhưng mã đã vào `dev` qua PR #2826 (merge 79226dc8, 07:19:59Z) và lên `main` qua PR #2845 (merge 3406c6fd, 12:38:06Z) ngày 26/12 — phiếu lệch trạng thái thật, xem 08 G8) <!-- [2026-12-26 09:46 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — NT-BH-144 đã lên main, phiếu lệch -->; test `modules/pos/test/nt-bh-144-*.test.ts`, `apps/api/test/nt-bh-144-*.test.ts` (TEST-EXISTS); chứng từ `sale` **không mang combo** (`modules/pos/test/nt-bh-144-bill-combo.test.ts:44`).
- **Với Kiot:** chưa có khuyến mại và chưa có bill ⇒ bàn giao **DEFERRED** tới P3-3 (bill) + P5 (khuyến mại); mang theo vector của ba luật trên. Silk gần nhất: `open-ketoan:catalog.combo-identity@0.1.0` (decided, spec-only). PROPOSED.

## 4. Gỡ POS PHP cũ (`8c358923`, 2026-12-04) và "người ghi cũ"

- Commit "Gỡ mã POS PHP cũ … mọi shop đã chạy POS React": −42 template, −15 lớp ajax; xoá `includes/class-tgs-pos-sync-integration.php`. CODE.
- Hệ quả cho ADR-0010 (trạng thái `legacy`): "người ghi cũ" của một shop **không còn là PHP checkout** mà là:
  1. React gọi thẳng module `pos` của Open-Kế toán (`react/dist` build `hybrid`, `API_BASE` kết thúc `/m`, `open-pos@4fe8adbd:react/src/api/client.ts:11-20`; shell trả 503 khi shop chưa nối kế toán, `includes/class-tgs-pos-react-shell.php:140-152`);
  2. đường dự phòng WP `POST tgs-pos/v1/fallback-orders` (IndexedDB + local_ledger mirror, `react/src/features/fallback/store.ts:60-77`);
  3. bridge đẩy `btsoft:<blog>:…` cho phần WP cũ (`open-ketoan-bridge@6138e4b8:includes/class-tgs-acc-mapper.php:220-229`).
- Nguồn A (PHP checkout) ở [sources/A](sources/A-open-pos-php.md) và [01](01-legacy-source-inventory.md) nay là **lịch sử**: còn giá trị làm golden `legacy` (G-L01…05), không còn là đường chạy. Cutover P8 phải tắt (1)+(2) cho shop, không phải PHP. Chi tiết: [06](06-blocker-disposition.md) B07.

## 5. Tài liệu open-pos lỗi thời so với mã

- `docs/ke-hoach-react-api/00…20` **không đổi** trong delta (0 tệp). Luật mới nằm trong commit message + chú thích `react/openapi/pos.yaml` (dấu `[2026-12-25 Võ Hoàng] NT-BH-144…`). Ví dụ: doc 17 (02/11) vẫn ghi `sale.payments: []` + một `customer_payment` mỗi hình thức — không khớp module pos hiện hành ([CONFLICTS](CONFLICTS.md) C-22).
- `react/README.md:5` "Hiện chưa có API thật … MSW" — **lỗi thời**: `react/src/app/env.ts` có chế độ `mock|hybrid|real`, `main.tsx:23` chỉ bật MSW khi khác `real`, bản ship build `hybrid`. Nhóm nào thật ở production do `BOOT` quyết — UNKNOWN từ repo.
- `docs/nghiem-thu/` của open-pos chỉ có khuôn, **không có phiếu**; phiếu NT-BH-* ở open-ketoan.
- ⇒ Kiot trích luật từ **mã + test + `pos.yaml`** tại SHA ghim, không từ docs 00–20.

## 6. Cách tái lập delta (GitHub compare chỉ hiện tối đa 300 tệp)

Trang compare của GitHub cắt ở 300 tệp, delta này có 611 tệp ⇒ phải dùng git cục bộ:

```bash
git clone https://github.com/hoanganh8389/open-pos && cd open-pos
git rev-list --count 38c0e824..4fe8adbd                      # 197
git rev-list --count --no-merges 38c0e824..4fe8adbd          # 125
git log --no-merges --format=%h 38c0e824..4fe8adbd -- react/dist | wc -l   # 63 (chạm dist)
for h in $(git log --no-merges --format=%h 38c0e824..4fe8adbd); do
  [ -z "$(git show --name-only --format= $h | grep -v '^react/dist/')" ] && echo $h
done | wc -l                                                  # 35 (chỉ dist)
git diff --shortstat 38c0e824 4fe8adbd -- . ':!react/dist'    # 383 tệp
git log --no-merges --oneline 38c0e824..4fe8adbd -- react/src/features/promotions   # một nhóm
git diff --name-only 38c0e824 4fe8adbd -- docs | wc -l       # 0
```

Đổi đường dẫn ở dòng "một nhóm" để đếm từng nhóm của §2. Lần làm mới sau: thay `4fe8adbd` bằng SHA mới và ghi vào [00](00-SOURCE-INDEX.md).
