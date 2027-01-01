---
silk: bizcity_silk_thread@1
kind: trust
property_refs: [RL-03]
id: trust.module-ownership
title: Mỗi bảng, mỗi thao tác có một khoang làm chủ; nợ phụ thuộc chỉ giảm
intent: Người sửa Kiot biết ngay khi mã mới ghi bảng của khoang khác, gọi ngược lớp, tạo vòng hay thêm thứ không ai làm chủ, để còn tách được module về sau.
keywords: [RL-03, chủ bảng, chủ thao tác, khoang, module, phụ thuộc vòng, gọi ngược lớp, ghi chéo, mốc nợ, data ownership, single writer, dependency cycle, ratchet]
version: 0.1.0
language: vi
repo: hoanganh8389/open-kiot
commit: dbdea8ea16abcea0e5e1d2d0c0582c1e5527b623
updated: 2027-01-01
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
derived_from: [hoanganh8389/open-silk:trust.regression-protection]
contributors: [gh:hoanganh8389]
---

<!-- sinh bằng silk.mjs new (việc P9-DO); trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

<!-- [2027-01-01 05:23 PM Johnny Chu - Chu Hoàng Anh] P9-DO — hồi cứu: luật có ở trang 51 trước, sợi tạo sau mã nên không tính là native -->

# Silk — Mỗi bảng, mỗi thao tác có một khoang làm chủ; nợ phụ thuộc chỉ giảm

## Ý định

Người sửa Kiot biết ngay khi mã mới ghi bảng của khoang khác, gọi ngược lớp, tạo vòng hay thêm thứ không ai làm chủ, để còn tách được module về sau.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Mỗi bảng, mỗi thao tác, mỗi tệp mã máy chủ có đúng một khoang làm chủ; thiếu chủ hoặc khai thừa thì bộ kiểm đỏ | `tests/conformance/phu-thuoc/chu-so-huu.json` · `tests/conformance/phu-thuoc/do.mjs#ownerErrors` · `docs/phases/P9-QUAN-TRI-CUA-HANG/51-CHIA-MODULE-THEO-NGHIEP-VU.md` |
| R02 | Chỉ khoang làm chủ được ghi bảng của nó; khoang khác muốn ghi thì gọi hàm của chủ trong cùng giao dịch | `tests/conformance/phu-thuoc/do.mjs#measure` · `docs/phases/P9-QUAN-TRI-CUA-HANG/51-CHIA-MODULE-THEO-NGHIEP-VU.md` |
| R03 | Khoang lớp dưới không gọi khoang lớp trên và không có vòng phụ thuộc mới, kể cả giữa hai thư mục cùng khoang | `tests/conformance/phu-thuoc/do.mjs#measure` · `docs/phases/P9-QUAN-TRI-CUA-HANG/51-CHIA-MODULE-THEO-NGHIEP-VU.md` |
| R04 | Nợ đang có được khoá theo từng chỗ, chỉ được giảm: chỗ mới là đỏ dù tổng không tăng; nợ giảm thì nhắc hạ mốc, bộ kiểm không tự đổi mốc và từ chối hạ khi còn nợ mới | `tests/conformance/phu-thuoc/so-moc.mjs#compare` · `tests/conformance/phu-thuoc.mjs#lowerBaseline` |
| R05 | Khoá của nợ là tệp và bảng, không có số dòng: thêm một dòng phía trên không biến nợ cũ thành nợ mới | `tests/conformance/phu-thuoc/so-moc.mjs#toBaseline` |
| R06 | Chỗ phép đo không biết được tên bảng thì đếm và khoá riêng, không coi là sạch | `tests/conformance/phu-thuoc/doc-ma.mjs#scanSql` · `tests/conformance/phu-thuoc/doc-ma.mjs#scanCall` |

## Phạm vi áp dụng

- Mã máy chủ: `apps/api/src`, `modules`; bảng tạo trong `db/migrations` và migration riêng của module. Chỉ đọc mã, không chạy mã, không cần CSDL.
- Mốc ngày 01/01/2027 trên main `33781aa8`: gọi ngược lớp 187, ghi chéo 17, đọc thẳng bảng khoang khác 277, bảng có nhiều thư mục ghi 6, vòng gồm 10 khoang và 21 thư mục. Đây là nợ đang có, không phải đích.
- Xanh nghĩa là **không có nợ mới**. Không có nghĩa là các khoang đã tách được.

## Cảnh báo

- Không thấy: bảng đọc qua khung nhìn, trigger trong CSDL, ghi qua hàm của lõi, gọi qua sự kiện hay tham số hàm.
- Thực thể khai bằng `defineEntity` là một nơi ghi dù không có câu SQL. Bỏ sót thì `kiot_quay_nguoi` trông như chỉ có một nơi ghi.
- `DELETE FROM` là ghi, không phải đọc. Đếm cả hai thì số đọc chéo dư 2.
- Đổi dòng khai chủ cũng làm số nợ đổi mà không dời mã. Người duyệt phải xem `chu-so-huu.json` và `moc-no.json` như xem mã.
- `derived_from` chỉ ý "chỗ mới so với mốc là hồi quy" của RL-03. Kết quả PASS của lõi không chứng minh Kiot, và ngược lại.

## Lỗi đã biết

- open-silk:L-122 · R05 · áp dụng

## Chưa quyết

- V2-B-1: chủ dự án chưa trả lời việc giữ năm module và mười khoang chỉ là khoang. Chọn khác thì bảng khai chủ đổi, luật R02 tới R06 vẫn dùng được.
- Q-DO-1: catalog thuộc tính chưa có mã cho "một chủ dữ liệu". RL-03 là mã gần nhất, không khớp trọn R01 và R02. Cần chủ catalog quyết thêm mã hay giữ.

## Ghi công

- gh:hoanganh8389 — làm ra luật trong hoanganh8389/open-kiot#336@06ff370c

## Lịch sử

- 2027-01-01: hồi cứu (origin retrospective) từ hoanganh8389/open-kiot#336@06ff370c; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | negative | `tests/conformance/thu-pha-phu-thuoc.mjs` | (c) thao tác không chủ |
| R01 | negative | `tests/conformance/thu-pha-phu-thuoc.mjs` | (c2) bảng không chủ |
| R02 | negative | `tests/conformance/thu-pha-phu-thuoc.mjs` | (b) nơi ghi chéo mới, câu SQL |
| R03 | negative | `tests/conformance/thu-pha-phu-thuoc.mjs` | (a) vòng mới giữa hai khoang |
| R03 | negative | `tests/conformance/thu-pha-phu-thuoc.mjs` | (a2) vòng mới giữa hai thư mục cùng khoang |
| R04 | negative | `tests/conformance/thu-pha-phu-thuoc.mjs` | (b3) bớt một chỗ ghi chéo, thêm chỗ khác, tổng không tăng |
| R04 | positive | `tests/conformance/thu-pha-phu-thuoc.mjs` | (d) bớt một nơi ghi chéo ⇒ vẫn xanh ở mục ghi chéo, nhắc hạ mốc |
| R04 | negative | `tests/conformance/thu-pha-phu-thuoc.mjs` | (d) hạ mốc khi còn nợ mới ⇒ từ chối |
| R05 | positive | `tests/conformance/thu-pha-phu-thuoc.mjs` | (e) chỉ xê dòng ⇒ nợ cũ không thành nợ mới |
| R06 | negative | `tests/conformance/thu-pha-phu-thuoc.mjs` | (b2) nơi ghi chéo mới, Kysely và tên ghép |
| R01 | check | `tests/conformance/phu-thuoc.mjs` | PT-CHU |
| R02 | check | `tests/conformance/phu-thuoc.mjs` | PT-NO |

## Nguồn

- `tests/conformance/phu-thuoc/chu-so-huu.json`
- `tests/conformance/phu-thuoc/do.mjs`
- `docs/phases/P9-QUAN-TRI-CUA-HANG/51-CHIA-MODULE-THEO-NGHIEP-VU.md`
- `tests/conformance/phu-thuoc/so-moc.mjs`
- `tests/conformance/phu-thuoc.mjs`
- `tests/conformance/phu-thuoc/doc-ma.mjs`
