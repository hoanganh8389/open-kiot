---
silk: bizcity_silk_thread@1
kind: trust
property_refs: [FP-02]
id: trust.capability-evidence
title: Năng lực chỉ được tính khi có lượt chạy thật, kiểm được
intent: Bảng điểm năng lực của Kiot chỉ tính một mục là đã chạy khi bộ kiểm tự mở được lượt chạy và tự kết luận; chữ người làm gõ không có giá trị.
keywords: [FP-02, bằng chứng, bằng chứng giả, biên nhận, lượt chạy, bảng điểm, evidence, run receipt, scoreboard, fake evidence]
version: 0.1.0
language: vi
repo: hoanganh8389/open-kiot
commit: 9ce317ab92949eaa878f28253de7246ecc7fde54
updated: 2027-01-01
origin: retrospective
spec: proposed
implementation: partial
verification: reported
acceptance: not-recorded
sharing: repo
derived_from: [hoanganh8389/open-silk:trust.evidence-integrity]
contributors: [gh:hoanganh8389]
neuralese:
  schema: open_neuralese@1
  asset_type: trust-silk
  concepts: [evidence-integrity, run-receipt, scoreboard, fail-closed]
  aliases: [gõ tay đã chạy, báo đạt mà không có lượt chạy]
---

<!-- [2027-01-01 05:24 PM Johnny Chu - Chu Hoàng Anh] P9-BC — ghi lại sau khi đã viết mã; kế thừa gốc lõi trust.evidence-integrity 0.1.0 R01, thêm phần của bảng điểm Kiot -->

# Silk — Năng lực chỉ được tính khi có lượt chạy thật

## Ý định

Bảng điểm P9 từng tin chữ gõ tay: ghi `"x"` vào ô bằng chứng là một năng lực được tính đã chạy. Người làm nay chỉ trỏ tới một lượt chạy; bộ kiểm tự mở, tự so, tự kết luận. Không kiểm được thì không có điểm.

Sợi gốc của lõi chỉ nói về một lượt đã chốt trong sổ cục bộ. Sợi này giữ nguyên bất biến đó và thêm chỗ nối năng lực với lượt, lịch sử git của biên nhận, commit thuộc `main`, và cách xử khi bộ kiểm hỏng.

<!-- Bảng Kiểm chứng đứng trước bảng quy tắc: silk.mjs check đọc nhầm cột Loại của bảng quy tắc sang bảng này khi nó đứng sau (SILK-5). Công cụ sửa xong thì dời xuống cuối. -->

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `tests/conformance/bang-chung/ca-thu-pha.mjs` | lượt thật qua hết luật của BC-2, không bị từ chối nhầm |
| R01 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | chữ "x" |
| R01 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | địa chỉ web tự chế |
| R02 | positive | `tests/conformance/bang-chung/ca-thu-pha.mjs` | lượt thật qua hết luật của BC-2, không bị từ chối nhầm |
| R02 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | chữ "đã chạy", không nằm trong mảng |
| R03 | positive | `tests/conformance/bang-chung/ca-thu-pha.mjs` | lượt thật qua hết luật của BC-2, không bị từ chối nhầm |
| R03 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | xoá phiếu ca khỏi lượt |
| R03 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | sửa một byte trong phiếu ca |
| R03 | limit | `tests/conformance/bang-chung/ca-thu-pha.mjs` | lượt chỉ có output.log, mà output.log không vào repo |
| R04 | positive | `tests/conformance/bang-chung/ca-thu-pha.mjs` | lượt thật qua hết luật của BC-2, không bị từ chối nhầm |
| R04 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | sửa biên nhận FAIL thành PASS rồi commit |
| R04 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | sửa biên nhận ngay trong commit gộp nhánh |
| R05 | positive | `tests/conformance/bang-chung/ca-thu-pha.mjs` | lượt thật qua hết luật của BC-2, không bị từ chối nhầm |
| R05 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | commit không thuộc main |
| R05 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | cây mã chưa sạch |
| R05 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | nộp nguyên lượt hỏng |
| R06 | negative | `tests/conformance/bang-chung/chay.mjs` | bộ kiểm hỏng giữa chừng thì không có PASS |
| R07 | positive | `tests/conformance/bang-chung/ca-thu-pha.mjs` | lượt thật qua hết luật của BC-2, không bị từ chối nhầm |
| R07 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | phiếu ca chứa chuỗi kết nối có mật khẩu |
| R07 | negative | `tests/conformance/bang-chung/ca-thu-pha.mjs` | phiếu ca chứa đường dẫn máy |
| R08 | positive | `tests/conformance/bang-chung/ca-thu-pha.mjs` | lượt thật qua hết luật của BC-2, không bị từ chối nhầm |

## Quy tắc hiện hành

| ID | Quy tắc | Loại | Nguồn |
|---|---|---|---|
| R01 | Ô trống, chữ gõ tay, địa chỉ web hay mã lượt không có ca đều không phải bằng chứng. Chỉ nhận `{ run_id, scenario_id }` trỏ tới lượt có trong repo | invariant | `tools/bang-chung.mjs#LUAT` · `docs/phases/P9-QUAN-TRI-CUA-HANG/61-BANG-CHUNG-VA-BO-KIEM.md` |
| R02 | "Đã chạy" do bộ kiểm tính. Trạng thái gõ tay và số phần tử của ô bằng chứng không cho điểm | invariant | `tools/kiem-nang-luc-quan-tri.mjs#ketLuan` · `tools/bang-chung.mjs#xetBangChung` |
| R03 | Lượt thiếu tệp, sai mã băm hay sai khuôn thì không đạt. Chỉ bỏ qua khi thiếu đúng `output.log` riêng tư và còn báo cáo ca | invariant | `tools/bang-chung.mjs#thieuNhatKyRieng` · `tools/bang-chung.mjs#LUAT` |
| R04 | Biên nhận bất biến sau khi nộp: mọi bản từng có trong git phải cùng một nội dung, kể cả thay đổi nằm trong commit gộp. Nộp trùng cùng nội dung thì không sao | invariant | `tools/bang-chung.mjs#taoNguCanh` · `tools/bang-chung.mjs#maBlob` |
| R05 | Lượt phải `PASS`, cây mã sạch, commit là tổ tiên của `main` | invariant | `tools/bang-chung.mjs#LUAT` · `tools/bang-chung.mjs#taoNguCanh` |
| R06 | Bộ kiểm hỏng giữa chừng hay thiếu lịch sử git thì ra `UNKNOWN` kèm lỗi và thoát khác 0, không bao giờ `PASS` | invariant | `tools/bang-chung.mjs#xetMot` |
| R07 | Biên nhận và tệp JSON kèm theo không được chứa khoá, mật khẩu hay đường dẫn máy; báo lỗi không in lại chuỗi bị lộ | invariant | `tools/bang-chung.mjs#tepJson` · `tools/bang-chung.mjs#LUAT` |
| R08 | Chưa có luật xét phiếu ca, hạn và mức tin thì lượt hợp lệ vẫn dừng ở `UNKNOWN`, không cho điểm trước | implementation | `tools/bang-chung.mjs#LUAT` |
| R09 | Đề xuất, chưa có mã (BC-3): phiếu phải đúng module, nơi chạy, phạm vi, ca; ca bị bỏ qua, lượt một phần, phiếu dùng lại, đầu kia giả lập hay chỉ có ảnh thì không đạt | policy | `docs/phases/P9-QUAN-TRI-CUA-HANG/61-BANG-CHUNG-VA-BO-KIEM.md` |
| R10 | Đề xuất, chưa có mã (BC-4): bằng chứng hết hạn khi mã, bản lõi, hợp đồng đổi hoặc quá ngày; lượt hỏng mới hơn hay hỏng rồi đạt thì không đạt | policy | `docs/phases/P9-QUAN-TRI-CUA-HANG/61-BANG-CHUNG-VA-BO-KIEM.md` |
| R11 | Đề xuất, chưa có mã (BC-5): mục bỏ chỉ rời mẫu số khi trỏ tới một quyết định kiểm được | policy | `docs/phases/P9-QUAN-TRI-CUA-HANG/61-BANG-CHUNG-VA-BO-KIEM.md` |
| R12 | Đề xuất, chưa có mã (BC-7): cổng mang đi được cần biên nhận của hai nơi cài khác nhau, cùng mã băm gói | policy | `docs/phases/P9-QUAN-TRI-CUA-HANG/61-BANG-CHUNG-VA-BO-KIEM.md` |

## Phạm vi áp dụng

- Danh sách năng lực quản trị cửa hàng P9, `tools/kiem-nang-luc-quan-tri.mjs`. Bảng điểm máy bán `tools/diem-pos.mjs` **chưa** theo luật này (BC-6).
- Lõi: `@bizcity/testing` 0.9.18, hàm `verifyRunDir` nhập từ `@bizcity/testing/evidence`.

## Cảnh báo

- R11 chưa có mã: `owner_approved` chứa chuỗi bất kỳ vẫn rút được mục khỏi mẫu số.
- Chạy ca trên nhánh rồi nộp ngay trong PR đó thì báo `WRONG_COMMIT` cho tới khi gộp; gộp kiểu squash thì commit đó không bao giờ thuộc `main`. Chạy tại commit đã ở `main`, rồi nộp bằng PR sau.
- Biên nhận bị sửa **trước** lần commit đầu tiên thì không phát hiện được. Chỉ người khác chạy lại hoặc CI mới bắt được.
- `verifyRunDir` trả `NOT_COMMITTED` cho thư mục không có; `NOT_FOUND` là của `verifyRun`. Kiot tự kiểm thư mục trước.
- Danh sách mẫu của lõi không bắt số điện thoại hay tên khách. Hàm ghi phiếu ca phải tự lọc.

## Bằng chứng

Lượt cục bộ ngày 01/01/2027, ở commit ghim của sợi, cây sạch. Sổ cục bộ, chưa đưa vào repo, chưa ai chạy lại độc lập.

- `20270101T102245145Z-a99a2dd20ff782b9` PASS: công cụ mới, 37 đạt, 0 trượt, 20 ca CHƯA LÀM (G00, G07–G10, G12–G22). CHƯA LÀM không phải là đạt.
- `20270101T102305276Z-3c5ae57830df3a4e` FAIL: cùng bộ ca trên công cụ trước khi sửa, 45 trượt. Đây là lượt đỏ trước khi sửa.

## Lỗi đã biết

- open-silk:L-61 · R02 · áp dụng
- open-silk:L-139 · R06 · áp dụng

## Chưa quyết

- V2-A-2: khi chưa có CI, lượt chạy lại trên máy thứ hai có được tính điểm không.
- V2-A-3: chủ dự án xác nhận quyết định bỏ bằng cách nào.

## Lịch sử

- 0.1.0 (01/01/2027): luật viết ở trang 61 (PR #336 của repo này), mã BC-1 và BC-2 viết sau đó, sợi này ghi **sau** mã. Trước khi viết mã chưa tra Silk, nên không phải tiếp nhận native. Tra lúc 17:23: repo này và thư viện đã ký đều `NOT_FOUND`; tra thẳng repo lõi mới thấy sợi gốc, vì sợi đó chưa công bố.

## Ghi công

- gh:hoanganh8389 — chỉ đạo việc này, có tên ở dấu của trang luật, hoanganh8389/open-kiot#336@06ff370c

## Nguồn

- `docs/phases/P9-QUAN-TRI-CUA-HANG/61-BANG-CHUNG-VA-BO-KIEM.md`
- `tools/bang-chung.mjs`
- `tools/kiem-nang-luc-quan-tri.mjs`
- `tests/conformance/bang-chung/ca-thu-pha.mjs`
