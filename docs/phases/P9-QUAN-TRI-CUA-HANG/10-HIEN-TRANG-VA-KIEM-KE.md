# 10 · Hiện trạng và kiểm kê nguồn
<!-- [2027-01-01 11:15 AM Johnny Chu - Chu Hoàng Anh] P9-0 — kiểm kê open-pos-backend, cách đếm, phần thiếu nguồn; chờ duyệt, chưa viết mã -->

> **Trạng thái:** nhóm B đã duyệt ngày 01/01/2027. Mọi năng lực đang là `CHUA_LAM` theo nghĩa của bảng điểm này: chưa năng lực nào có lượt chạy đối chiếu với nguồn.

## 1. Kết luận

1. Nguồn là plugin WordPress `tgs_shop_management`, ghim ở `open-pos-backend@1a5050ff`. Đã quét bằng máy, không đếm tay.
2. Có **748 mục bề mặt** và **2.205 hàm**. Tất cả đã được gán vào **233 năng lực**.
3. **Chưa thể nói tới 100%.** Menu của nguồn gọi 46 màn thuộc plugin khác và 10 màn trỏ tới tệp không có trong kho mã.
4. Điểm của phần này **không cộng** vào điểm máy bán OpenPOS. Hai nguồn khác nhau, hai mẫu số khác nhau.

## 2. Các nguồn đã đọc

| Kho mã | Bản ghim | Dùng để |
|---|---|---|
| open-kiot | `ee2f480e` | Nơi sẽ viết mã |
| open-pos-backend | `1a5050ff` | Nguồn cần chuyển |
| open-pos | `db504ae1` | Đối chiếu phần máy bán |
| open-ketoan | `ba72e998` | Đầu nhận chứng từ |
| open-ketoan-bridge | `0e2badb0` | Cách hệ cũ gửi sang Kế toán |
| open-backend | `v0.9.18` (bản Kiot đang dùng), `09b3909a` (bản mới nhất lúc đọc) | Lõi |
| bizcity-platform | `832ed5f7` | Luật chung |

open-pos-backend cùng chủ, giấy phép GPL-2.0-or-later. Đây là kho riêng tư, nên trang này chỉ dẫn đường dẫn tệp, không chép mã.

## 3. Bề mặt nguồn

| Loại | Số mục | Nghĩa |
|---|---:|---|
| Màn | 98 | Đường dẫn màn quản trị |
| Mục menu | 70 | Dòng trên menu |
| Lệnh AJAX | 305 | Lệnh màn hình gọi máy chủ |
| REST | 23 | Đường gọi cho máy khác |
| Hook phát ra | 72 | Chỗ plugin khác nghe |
| Hook nghe vào | 43 | Chỗ plugin này nghe |
| Việc nền | 2 | Chạy theo lịch |
| Tuỳ chọn | 33 | Cài đặt đã lưu |
| Bảng | 102 | Bảng dữ liệu được nhắc tới |
| **Cộng** | **748** | |

Ngoài ra có 2.205 hàm trong 359 tệp PHP.

## 4. Cách đếm và giới hạn

- Bề mặt được gán **từng mục một**. Hàm được gán **theo tệp**: cả tệp vào một hoặc nhiều năng lực. Vì thế "2.205 hàm đã gán" không có nghĩa từng hàm đã được đọc kỹ.
- Máy quét chỉ thấy tên viết thẳng trong mã. Tên ghép lúc chạy có thể sót.
- JavaScript của màn hình không nằm trong số hàm. Các lane đọc khi cần hiểu thao tác.
- Lane nào đọc chưa kỹ tệp nào thì ghi trong tài liệu của lane đó.

Chạy lại:

```bash
node tools/kiem-ke-quan-tri.mjs --src <thư-mục-open-pos-backend> --sha <sha> --out docs/phases/P9-QUAN-TRI-CUA-HANG/kiem-ke
node tools/kiem-nang-luc-quan-tri.mjs
```

Lệnh thứ hai báo lỗi khi còn một mục bề mặt hoặc một tệp chưa được gán.

## 5. Cách xử lý 233 năng lực

| Cách xử lý | Số | Nghĩa |
|---|---:|---|
| `REUSE_EXISTING` | 52 | Kiot hoặc lõi đã có; chỉ cần ca đối chiếu |
| `PORT` | 80 | Viết ở Kiot theo luật cũ |
| `ADAPT_CORE` | 41 | Làm bằng khung của lõi, có chỗ cần lõi bổ sung |
| `UPSTREAM_FIX` | 1 | Phải sửa ở lõi |
| `PROPOSE_NOT_APPLICABLE` | 39 | Không mang sang, **chủ dự án duyệt 01/01/2027** |
| `SOURCE_BLOCKED` | 20 | Thiếu mã nguồn |

174 năng lực đã xếp việc phải làm. Mẫu số bảng điểm là 194: 233 trừ 39 mục đã duyệt bỏ. 20 mục thiếu nguồn vẫn nằm trong mẫu số. Số theo nhóm: [BACKEND-PARITY](../../nghiem-thu/BACKEND-PARITY.md).

## 6. Phần thiếu mã nguồn

**46 mục menu** gọi tới plugin khác:

| Nhóm | Mục |
|---|---|
| Chuỗi, người dùng | `multisite-hierarchy`, `website-list`, `staff-management`, `my-permissions`, `activity-log` |
| Mua hàng | `purchase-analysis`, `purchase-analysis-layout`, `purchase-batches`, `purchase-dashboard`, `purchase-orders`, `purchase-policies`, `purchase-sell-speed-config`, `purchase-stock-config`, `bp-luong-mua-hang` |
| Giao nhận | `poa-create`, `poa-delivery-schedule`, `poa-list`, `poa-scan`, `box-list` |
| Chuyển kho | `ticket-transfer-exports`, `transfer-export-add`, `transfer-report`, `stock-max-registration`, `storekeeper-stock-report` |
| Báo cáo | `analytics-report-inventory`, `analytics-report-overview`, `analytics-report-sales`, `analytics-report-transfer`, `email-report-dashboard`, `rollup-sync`, `bp-tong-quan` |
| Chính sách bán | `selling-policies`, `selling-policy-report`, `bp-chinh-sach-ban`, `hcl-items`, `hcl-kpi` |
| Nối ngoài | `viettel-invoice-settings`, `viettel-mail-settings`, `zalo-oa`, `htsoft-monitor`, `products-htsoft-converter` |
| Khác | `tgs-backup`, `doc-tracker-dashboard`, `training-manager`, `ai-guides`, `ai-settings` |

**10 màn** có đường dẫn nhưng tệp không có: `htsoft-reconciliation`, `internal-transfer`, `ledger`, `lots`, `purchase-detail`, `purchases`, `sale-detail`, `sales`, `shops`, `suppliers`.

Một số mục trên vẫn được gán vào năng lực có nguồn vì nhu cầu thấy được ở chỗ khác. Phần không có gì để đối chiếu là 20 năng lực `SOURCE_BLOCKED`.

Có ba cách xử lý từng mục: cấp mã nguồn của plugin, mô tả lại nhu cầu để làm mới, hoặc duyệt bỏ. Làm mới thì không được ghi là "giống bản cũ".
