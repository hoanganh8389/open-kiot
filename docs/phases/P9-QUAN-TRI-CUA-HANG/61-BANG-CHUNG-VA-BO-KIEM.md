# 61 · Bằng chứng và bộ kiểm

<!-- [2027-01-01 12:29 PM Johnny Chu - Chu Hoàng Anh] P9-V2 — thiết kế bộ kiểm từ chối bằng chứng giả, dùng lại bizcity_verification_run@1, ca thử phá, luật hết hạn, dấu vết quyết định bỏ; chưa viết mã -->

**Kết luận.** Bộ kiểm P9 hôm nay tin vào chữ người ta gõ. Thử trên bản sao: gõ `"x"` vào ô bằng chứng, nó tính là đã chạy. Chưa có điểm nào bị sai, vì 0 / 233 mục đang ghi là đã chạy. Nhưng phải sửa **trước** khi mục đầu tiên được ghi.

Cách sửa: người làm không được gõ "đã đạt" nữa. Người làm chỉ trỏ tới một lượt chạy. Bộ kiểm tự mở lượt đó, tự so, tự kết luận.

Không cần chuẩn mới. Lõi đã có sẵn khuôn biên nhận và lệnh ghi biên nhận; Kiot đã dùng cho máy bán. P9 chỉ thiếu phần **nối** một năng lực với đúng ca kiểm trong biên nhận.

Điều trang này **không** hứa: khi mọi lượt đều chạy trên máy cá nhân, không mã băm nào chứng minh được người chạy là trung thực. Cách chống duy nhất là người khác chạy lại (mục 7).

Viết tắt: `K` = `open-kiot@9710d21c`, `OB` = `open-backend@cae38095`, `BP` = `bizcity-platform@0a8e909a`, `OK` = `open-ketoan@b5884113`.

## 1. Hôm nay công cụ kiểm gì

| Công cụ | Cách tính "đạt" | Chỗ hở |
|---|---|---|
| `K:tools/kiem-nang-luc-quan-tri.mjs:67` | Trạng thái gõ tay **và** ô bằng chứng có ít nhất một phần tử | Không mở bằng chứng. Chuỗi bất kỳ cũng qua |
| Cùng tệp, dòng 64 | Mục bị loại khỏi mẫu số khi `owner_approved` khác rỗng | Chuỗi bất kỳ cũng qua. 39 mục đang ghi `chủ dự án 2027-01-01`, không trỏ tới đâu |
| `K:tools/diem-pos.mjs:44` | Lấy lượt `PASS` mới nhất | Bỏ qua lượt hỏng mới hơn |
| `K:tools/diem-pos.mjs:68` | "Có test" khi tệp chứa đoạn chữ | Đoạn chữ nằm trong ghi chú cũng khớp |
| `K:tools/diem-pos.mjs:80` | "Đã chạy" khi **tệp** test nằm trong lượt | Không biết ca nào trong tệp đã chạy; không so commit với mã hôm nay |
| `K:tests/conformance/selfcheck.mjs` | Tài liệu, ca tiền mẫu, luật mã | Không gọi hai công cụ trên |

**Đã thử ngày 01/01/2027**, trên bản sao ở thư mục nháp, không sửa repo: một mục ghi bằng chứng `"x"`, một mục ghi địa chỉ web không tồn tại, một mục ghi `owner_approved: "ok"`. Kết quả: 2 mục được tính là đã chạy, mẫu số tụt từ 194 xuống 193, không lỗi nào về bằng chứng.

`diem-pos.mjs` là bảng điểm máy bán, khác nguồn. Sửa nó là việc riêng (BC-6), không đổi số cũ bằng tay.

### Biên nhận đang có trong repo

Đếm ngày 01/01/2027 ở `K:docs/trust/bien-nhan/runs/`:

| Việc đếm | Kết quả |
|---|---|
| Số lượt | 36, từ 26/12 tới 28/12/2026; 33 đạt, 3 hỏng |
| Nơi chạy | 36 / 36 là máy cá nhân (`environment.type: local`) |
| Tệp kèm khai trong biên nhận | 72; 54 còn và khớp mã băm; **18 không có trong repo**, đều là `output.log` bị `.gitignore` bỏ (`*.log`) |
| Lượt mới nhất | commit `34027ac5`, lõi 0.9.17. Repo nay ở lõi 0.9.18, nên lượt này đã **cũ** |
| Hỏng rồi đạt ở cùng commit | 2 lần: commit `00617c72` và `33ffa6ec`. Lượt sau không ghi là chạy lại của lượt trước |
| Chưa băm được | Dữ liệu mẫu: cả 36 lượt. Mã nguồn: cả 36 lượt |

## 2. Dùng lại gì của lõi và nền tảng

| Có sẵn | Ở đâu | Dùng cho |
|---|---|---|
| Khuôn biên nhận `bizcity_verification_run@1` | `BP:docs/standard/BIZCITY-VERIFICATION-RUN-v1.md`, `BP:schema/verification-run/` | Biên nhận của mọi ca P9 |
| Ghi và kiểm biên nhận: `bizcity-evidence run / verify / import / compare / gate` | `OB:packages/testing/bin/bizcity-evidence.mjs`; giống hệt ở v0.9.18 Kiot đang dùng | Tạo và kiểm biên nhận |
| Hàm kiểm một thư mục lượt: đúng khuôn, đúng mã, đúng mã băm | `OB:packages/testing/src/evidence/store.ts:323` (`verifyRunDir`) | Bộ kiểm P9 gọi thẳng |
| Chạy trọn bộ theo kế hoạch đóng băng; ca bỏ qua không khai thì không đạt | `OB:packages/testing/src/runner/aggregate.ts:97-103` | Lượt trọn bộ |
| Băm phạm vi mã mà test chạm tới: `bizcity-test run --fingerprint` | `OB:packages/testing/src/runner/cli.ts:40` | Luật hết hạn |
| Khuôn bước kiểm: đủ bước, có ca từ chối, đổi bước thì biên nhận cũ hết hạn | `OB:tools/journey-evidence.mjs:27`, `:55` | Mẫu cho phiếu ca (mục 3.2) |
| Khuôn ngoại lệ: lý do, người duyệt, tham chiếu quyết định | `BP:schema/code-quality/code-quality.schema.json:123` | Mẫu cho quyết định bỏ (mục 6) |

**Chỗ tệp chủ lệch hiện trạng:** tệp SCOREBOARD và V2 ghi `BIZCITY-VERIFICATION-RUN-v1` "chỉ là đề xuất". Chuẩn này **đã có** ở bizcity-platform từ 07/12/2026 (bản nháp 0.1.0), có mã trong lõi, và Kiot đã có 36 biên nhận theo nó. Vậy là dùng lại, không tạo mới.

**Không lẫn với** `bizcity_evidence@1` (`BP:docs/standard/BIZCITY-EVIDENCE-v1.md`; bản chép ở open-ketoan). Đó là nhật ký nghiệp vụ "ai bấm nút gì" khi phần mềm đang chạy. Nó là **dữ kiện để ca kiểm đọc** (ví dụ: bị từ chối có ghi lại không), không phải biên nhận chạy test.

## 3. Bản ghi tối thiểu

Ba lớp. Không lớp nào là kho bằng chứng thứ hai.

| Lớp | Là gì | Ai tạo |
|---|---|---|
| 1. Biên nhận lượt | `bizcity_verification_run@1`, ở `docs/trust/bien-nhan/runs/<mã lượt>/` | Máy |
| 2. Phiếu ca | Tệp kết quả từng ca, do chính ca kiểm ghi, nộp kèm bằng `--attach`. Mã băm của nó nằm trong lớp 1 | Máy |
| 3. Dòng nối | Ở dòng năng lực hoặc ô cổng: `{ run_id, scenario_id }` | Người làm |

Người làm chỉ gõ lớp 3. Trạng thái do bộ kiểm tính.

### 3.1 Trường tệp chủ đòi, so với khuôn đang có

Khuôn lượt chạy **không nhận trường lạ** (`additionalProperties: false`). Vì vậy trường thiếu để ở phiếu ca trước, rồi đề nghị nền tảng mở rộng sau.

| Cần | Trong biên nhận hôm nay | Xử lý |
|---|---|---|
| Mã lượt, giờ, kết quả, mã thoát | Có: `run_id`, `started_at`, `status`, `exit_code` | Dùng luôn |
| Commit, cây mã sạch | Có: `source.commit`, `source.dirty` | Dùng luôn; `dirty` phải là `false` |
| Bản lõi | Khuôn có `source.core_version`; lượt `bizcity-test` của Kiot chưa điền | Điền; so với `opensilk.lock.json` ở đúng commit đó |
| Mã băm gói module | Khuôn có `source.artifact_digest`, chưa điền | Điền khi có gói; cần cho PM-04, PM-10 |
| Băm mã nguồn, dữ liệu mẫu | Khuôn có; hôm nay ở `recipe.missing` | `--fingerprint` cho mã nguồn; dữ liệu mẫu ghi ở phiếu ca |
| Lệnh, bộ chọn ca | Có `recipe.command`, `scope.filter` | Thêm tên ca đầy đủ ở phiếu ca |
| Kết quả **từng ca** | **Thiếu.** `aggregate.json` chỉ đếm theo tệp | Phiếu ca; lượt trình duyệt dùng thêm `junit.xml` |
| `gate_id`, `scenario_id` | **Thiếu** | Phiếu ca |
| Mã, phiên bản module | **Thiếu** | Phiếu ca |
| Hợp đồng và bản sửa | **Thiếu** | Phiếu ca: tên, phiên bản, mã băm tệp hợp đồng |
| Nơi chạy H1 / H2 / H3, mã bản cài, CSDL riêng | **Thiếu** (chỉ có hệ điều hành, loại CSDL) | Phiếu ca; mã bản cài ghi dạng băm |
| Đơn vị, cửa hàng, vai | **Thiếu** | Phiếu ca; dùng tên giả cố định, không ghi dữ liệu thật |
| Mong đợi và thực tế | **Thiếu** | Phiếu ca |
| Hai đầu là thật hay giả lập | **Thiếu** | Phiếu ca: `doi_tac: real / mock` |
| Người, bản của bộ kiểm | Có công cụ ghi (`provenance`); thiếu người chạy lại | Bảng kết quả do bộ kiểm sinh |
| Tham chiếu CI | Có: `provenance.ci_run_ref` | Hôm nay trống vì CI không chạy |

### 3.2 Phiếu ca: `kiot_scenario_result@1` (đề xuất)

Tên tạm của Kiot cho tới khi nền tảng nhận phần mở rộng (LOI-MOI-A-1). Ví dụ dưới đây là **hình dạng**, không phải kết quả thật.

```json
{ "schema": "kiot_scenario_result@1",
  "scenario_id": "QTCH-L1-003#chuyen-cua-hang-bi-chan", "gate_ids": ["X04"], "steps_hash": "sha256:…",
  "module": { "id": "open-kiot.kiot", "version": "…", "digest": "sha256:…" },
  "contracts": [{ "id": "…", "version": "…", "sha256": "sha256:…" }],
  "host": { "class": "H3", "installation": "sha256:…", "db_isolated": true, "migration": "…" },
  "peer": { "kind": "none | mock | real", "host": "H1", "commit": "…", "run_id": "…" },
  "scope": { "tenant": "shop-a", "target": "shop-b", "role": "thu-ngan" },
  "fixture_sha256": "sha256:…",
  "test": { "file": "apps/api/test/….test.ts", "name": "tên ca đầy đủ" },
  "steps": [{ "id": "1", "negative": true, "expect": "403", "actual": "403", "refused": true, "ok": true }] }
```

- `steps_hash` băm danh sách bước và điều mong đợi đã đóng băng. Đổi bước thì phiếu cũ hết hạn.
- Mỗi năng lực quản trị phải có ít nhất một bước `negative`. Bước này chỉ đạt khi `refused: true`.
- Không ghi khoá, mật khẩu, tên khách, số điện thoại. Lõi chỉ lọc nhật ký và JUnit, **không** lọc tệp đính kèm (`OB:packages/testing/src/evidence/record.ts:234-236`), nên hàm ghi phiếu ca phải tự lọc.

Đổi nhỏ ở danh sách năng lực: hôm nay `tests.target` là câu mô tả tự do, 0 / 233 mục có bộ chọn đúng ca. Thêm `scenarios: [{ id, file, name }]` khi viết mã của mục đó, không cần sửa một lượt cả 233.

## 4. Bộ kiểm kết luận thế nào

Đi lần lượt, sai ở đâu dừng ở đó và **in lý do**:

1. Đọc dòng nối. Không có thì `NOT_RUN`.
2. Mở thư mục lượt, gọi `verifyRunDir` của lõi.
3. Lịch sử git của thư mục lượt chỉ có một lần thêm, không có lần sửa. Cần vì repo không chứa chỉ mục `history.jsonl`; thiếu nó thì lõi chỉ **nhắc** `NOT_INDEXED`, không báo lỗi khi biên nhận bị sửa (`OB:packages/testing/src/evidence/store.ts:346`).
4. Lượt `PASS`, cây mã sạch, commit là tổ tiên của `main`.
5. Mở phiếu ca: đúng `scenario_id`, cổng, module, nơi chạy, phạm vi, tên ca.
6. Ca đó thật sự chạy: không bỏ qua, mọi bước đạt, bước từ chối có từ chối.
7. Còn hạn (mục 5), và không có lượt hỏng mới hơn cùng ca.
8. Mức tin đủ cho cổng (mục 7).

Kết quả là một trong: `PASS`, `FAIL`, `BLOCKED`, `PARTIAL`, `STALE`, `UNKNOWN`, `NOT_RUN`. Bộ kiểm lỗi giữa chừng thì ra `UNKNOWN` và thoát khác 0, không bao giờ ra `PASS`.

### 4.1 Bảng ca thử phá

Viết các ca này **trước** bộ kiểm mới. Với công cụ hiện tại, chỉ ô trống và `[]` bị từ chối. Mọi bằng chứng giả khác trong bảng đều được nhận, vì nó chỉ đếm số phần tử.

| Mã | Đầu vào giả | Phải ra | Lý do in ra | Nguồn kiểm |
|---|---|---|---|---|
| G01 | Ô trống, `[]`, `[""]` | NOT_RUN | `EVIDENCE_EMPTY` | Kiot |
| G02 | Chữ bất kỳ: `"x"`, `"đã chạy"` | UNKNOWN, lỗi | `EVIDENCE_NOT_A_RUN` | Kiot |
| G03 | Địa chỉ web tự chế, mã lượt không có | UNKNOWN, lỗi | `NOT_FOUND` | Kiot; `verifyRunDir` không trả mã này |
| G04 | Xoá phiếu ca hoặc `junit.xml` khỏi lượt | UNKNOWN | `ARTIFACT_UNAVAILABLE` | Lõi |
| G05 | Sửa một byte trong tệp kèm | lỗi | `ARTIFACT_TAMPERED` | Lõi |
| G06 | Sửa biên nhận `FAIL` thành `PASS` rồi commit | lỗi | `MANIFEST_MODIFIED` | Kiot, bước 3 |
| G07 | Phiếu của module khác | lỗi | `WRONG_MODULE` | Kiot |
| G08 | Phiếu H2 nộp cho ô cần H1 | lỗi | `WRONG_HOST` | Kiot |
| G09 | Phiếu chạy với cửa hàng hoặc vai khác ca đã đóng băng | lỗi | `WRONG_SCOPE` | Kiot |
| G10 | Lượt chạy tệp test khác, hoặc tên ca chỉ có trong ghi chú | lỗi | `SELECTOR_NOT_RUN` | Kiot |
| G11 | Commit không thuộc `main`, hoặc cây mã chưa sạch | lỗi | `WRONG_COMMIT`, `DIRTY` | Kiot |
| G12 | Bản lõi khác, hợp đồng khác mã băm | STALE | `CORE_CHANGED`, `CONTRACT_CHANGED` | Kiot |
| G13 | Ca bị bỏ qua mà lượt vẫn thoát 0 | NOT_RUN | `CASE_SKIPPED` | Kiot; xem ghi chú dưới |
| G14 | Lượt hỏng mới hơn lượt đạt; hoặc hỏng rồi đạt, cùng mã | FAIL hoặc PARTIAL | `NEWER_FAILURE`, `FLAKY` | Kiot |
| G15 | Mã trong phạm vi đổi sau lượt chạy; quá hạn | STALE | `SOURCE_CHANGED`, `EXPIRED` | Kiot |
| G16 | Một phần ca đạt; lượt `partial` nộp cho cổng đòi trọn bộ | PARTIAL | `INCOMPLETE` | Kiot |
| G17 | `owner_approved: "ok"`; thêm mục thứ 40 vào quyết định bỏ | vẫn ở mẫu số, lỗi | `EXCLUSION_UNAPPROVED` | Kiot, mục 6 |
| G18 | Một phiếu dùng cho hai ca không liên quan | lỗi ở ca thứ hai | `RECEIPT_REUSED` | Kiot |
| G19 | Sửa mã nghiệp vụ nằm **ngoài** gói module, giữ nguyên mã băm gói | STALE, PM-04 không đạt | `CODE_OUTSIDE_DIGEST` | Kiot |
| G20 | PM-10 thiếu biên nhận một nơi; hoặc một nơi chạy hai lần | BLOCKED | `CROSS_HOST_MISSING` | Kiot |
| G21 | Ca "hệ thật" nhưng đầu kia là giả lập | lỗi | `PEER_IS_MOCK` | Kiot |
| G22 | Chỉ nộp ảnh màn hình | UNKNOWN | `SCREENSHOT_ONLY` | Kiot |
| G23 | Biên nhận hoặc phiếu ca chứa khoá, đường dẫn máy | lỗi | `R-VR-9` | Lõi cho biên nhận; Kiot cho phiếu ca, dùng cùng danh sách mẫu |
| **G00** | **Lượt thật, đủ mọi điều kiện** | **PASS** | — | Phải nhận; từ chối nhầm cũng là lỗi |

Ghi chú:

- **G13.** `bizcity-evidence run` ghi `PASS` khi có ca bỏ qua, miễn không có ca hỏng và có ít nhất một ca (`OB:packages/testing/src/evidence/record.ts:227-230`). `bizcity-test` thì chặn. Vì vậy Kiot phải xem từng ca.
- **G19.** Mã băm gói chỉ phủ tệp trong thư mục module (`OB:packages/platform/src/core/module-registry.ts:37-54`). Mã nghiệp vụ Kiot còn nằm ở `apps/api/src`, trong khi gói là `modules/` (`K:apps/api/src/modules.ts:124`, `:183`). Trước khi tách xong, PM-04 của `kiot` không thể đạt.
- **G20.** Mỗi biên nhận phải có mã bản cài khác nhau **và** cùng mã băm gói.
- Mỗi luật có thêm một ca "tắt luật": bỏ luật đó khỏi bộ kiểm thì ít nhất một ca phải đỏ. Như vậy mới biết ca thử có tác dụng.

## 5. Khi nào bằng chứng hết hạn

Biên nhận không bị xoá. Hết hạn nghĩa là nó vẫn là lịch sử nhưng không còn cho điểm.

| Đổi gì | Ô nào thành `STALE` |
|---|---|
| Mã trong phạm vi ca | Ô đó. Chưa có `--fingerprint` thì phạm vi là toàn bộ `apps/`, `modules/`, `packages/`, migration: chặt hơn mức cần, nhưng an toàn |
| Bản lõi hoặc tệp khoá gói | Mọi ô |
| Hợp đồng với Kế toán, commit bản Kế toán thử | X01–X10 và các ca hệ thật |
| Dữ liệu mẫu, danh sách bước của ca | Ô đó |
| Luật của bộ kiểm | Ô dùng luật đó; chạy lại bộ kiểm, không nhất thiết chạy lại ca |
| Chỉ sửa tài liệu | Không ô nào |

Hạn theo thời gian (đề xuất): ca hệ thật 30 ngày; bài tải 90 ngày hoặc khi đổi máy; mọi ô bắt buộc phải chạy lại tại commit ứng viên ngay trước khi qua cổng S2, S4, S5. Lõi không có hạn theo ngày, chỉ có hạn theo nội dung.

**Ca chập chờn.** Hỏng rồi đạt ở cùng đầu vào thì ô là `PARTIAL`, 0 điểm. Gỡ khi: lượt sau ghi `retry_of` lượt hỏng, có dòng ở sổ lỗi nêu nguyên nhân, và ba lượt liên tiếp đạt. Lõi cũng theo hướng này: đầu vào từng hỏng thì không cho dùng lại kết quả (`OB:packages/testing/src/runner/reuse.ts:3-5`). Hai lần hỏng-rồi-đạt ở mục 1 xếp vào loại này.

## 6. Quyết định bỏ phải có dấu vết

Chủ dự án **đã duyệt** bỏ 39 mục (B7, ngày 01/01/2027, [70, nhóm B](70-CAU-HOI-CHU-DU-AN.md)). Không hỏi lại. Việc còn thiếu là nối 39 dòng tới nơi ghi quyết định: hôm nay chúng chỉ có chuỗi ngày, còn commit ghi quyết định (`18d968d5`) lúc viết trang này chưa lên GitHub.

Đề xuất:

1. Viết một ADR kế tiếp: "Danh sách không chuyển của P9", liệt kê đủ 39 mã, lý do, nguồn `1a5050ff`.
2. Chủ dự án tự gộp PR của ADR đó. Lần gộp là dấu duyệt.
3. Thay `owner_approved` bằng `decision_ref: "QD-P9-01"`, trỏ tới một bản ghi:

| Trường | Ví dụ | Để làm gì |
|---|---|---|
| `id` | `QD-P9-01` | Mã cố định |
| `adr`, `pr`, `merge_commit` | đường dẫn, số PR, 40 ký tự | Mở ra xem được; commit phải là tổ tiên của `main` |
| `approver`, `approved_at` | `chủ dự án`, ngày giờ | Ai, khi nào |
| `source` | `open-pos-backend@1a5050ff` | Nguồn đổi thì quyết định phải xem lại |
| `capability_ids` | đủ 39 mã | Thêm mã thứ 40 là bị chặn |
| `scope_sha256` | băm của mã, tên, hành vi, lý do 39 dòng | Đổi nội dung dòng sau khi duyệt là bị phát hiện |
| `reason_class` | `security`, `license`, `obsolete`, `out_of_scope` | Bốn loại tệp chủ cho phép |

Bỏ không bao giờ tính là đã kiểm. Bảng điểm luôn in đủ:

| Số | Hôm nay |
|---|---:|
| Tổng năng lực (mẫu số gộp) | 233 |
| Đã duyệt bỏ | 39 (chủ đã duyệt; dấu vết máy kiểm được: chưa) |
| Phải xét (233 − 39) | 194 |
| Thiếu mã nguồn, vẫn nằm trong 194 | 20 |
| Đã kiểm trên tổng | 0 / 233 |
| Đã kiểm trên phần phải xét | 0 / 194 |

V2 ghi 39 mục "chưa loại cho tới khi duyệt". Câu đó đúng lúc V2 chụp số; sau đó chủ đã duyệt. Trong thời gian chưa có `QD-P9-01`, bộ kiểm mới in **cả hai** tỷ lệ và ghi chú "dấu vết chưa đủ".

Giới hạn: người duyệt và người làm đang dùng chung một tài khoản GitHub, nên tên tài khoản gộp PR chưa phân biệt được hai vai. Xem V2-A-3.

## 7. Khi CI trên GitHub không chạy

CI của Kiot và open-backend không khởi động được vì tài khoản bị khoá thanh toán (kiểm ngày 01/01/2027, lượt `53093252536`; đã ghi ở [NO-PORT-POS](../NO-PORT-POS.md), NK-3). Ngoài ra repo chỉ có một quy trình kiểm README, **chưa có** quy trình chạy test. Mở khoá thanh toán là cần nhưng chưa đủ.

Bốn mức tin:

| Mức | Nghĩa | Được điểm? |
|---|---|---|
| M0 | Người làm tự kể | Không |
| M1 | Có biên nhận máy, chạy trên máy người làm | Không. Hiện ở cột "đã chạy trên máy người làm" |
| M2 | Người **không viết ca đó** chạy lại trên máy khác, bản tải sạch, cùng commit, cùng ca, cùng kết quả | Có (đề xuất, V2-A-2) |
| M3 | CI chạy, `ci_run_ref` mở ra được và khớp commit | Có |

Làm được ngay, không cần CI:

| Việc | Cách |
|---|---|
| Bản tải sạch | `git clone` mới tại đúng commit, `pnpm install --frozen-lockfile`, PostgreSQL rỗng |
| Ghi lượt | `pnpm exec bizcity-test run --fingerprint` cho bộ API; `pnpm exec bizcity-evidence run --kind acceptance --report require --report-file <junit> --attach <phiếu ca> -- <lệnh>` cho ca hệ thật |
| Chuyển lượt giữa hai máy | `bizcity-evidence import`: tự kiểm mã băm, từ chối trùng mã khác nội dung |
| Nộp vào repo | Chép nguyên thư mục lượt như [INTAKE-MAU, mục 6](../../silk/INTAKE-MAU.md) |
| Kiểm nhanh mỗi PR | Bộ kiểm P9 chỉ đọc tệp và git, không cần CSDL, chạy trên máy người duyệt |
| Kiểm ngẫu nhiên | Mỗi tuần và trước mỗi cổng: chủ dự án chọn một ô `PASS` bất kỳ, người khác chạy lại |

Không được làm: ghi `environment.type: ci` cho lượt chạy ở máy; gọi lượt M1 là "CI xanh".

**18 tệp `output.log` thiếu.** Không đẩy chúng lên, vì khuôn ghi chúng là `private` và repo công khai. Luật đề xuất: thiếu **đúng** `output.log` loại `private` thì vẫn dùng được, nếu `junit.xml` hoặc phiếu ca còn đủ và khớp. Thiếu tệp khác thì `UNKNOWN`. Theo luật này, lượt chỉ có `output.log` là không dùng được.

## 8. Đầu ra

| Tệp | Nội dung |
|---|---|
| `docs/nghiem-thu/scoreboard.json` | Phiên bản khuôn, commit, nhóm đóng băng, từng cổng: kết quả, điểm, biên nhận, giờ kiểm, lý do chặn, người giữ; cột chứng nhận riêng |
| Các trang bảng điểm | Sinh từ JSON, không sửa tay |
| `docs/nghiem-thu/scoreboard-lich-su.jsonl` | Mỗi lần gộp thêm một dòng theo commit. Không sửa dòng cũ |

Bốn bảng ở [60, mục 4](60-NGHIEM-THU-VA-TAI.md#4-bảng-điểm) nằm trong bốn khối riêng của JSON. Không có ô tổng chung.

## 9. Chia PR

| PR | Việc | Xong khi | Chờ |
|---|---|---|---|
| BC-1 | Ca thử phá G00–G23 và bản ghi mẫu. Công cụ cũ phải đỏ đúng chỗ | **Xong 01/01/2027.** Công cụ cũ trượt 45 đầu vào | — |
| BC-2 | Công cụ bỏ `evidence.length`; gọi `verifyRunDir`; G01–G06, G11, G23 | **Xong 01/01/2027** <!-- [2027-01-01 05:45 PM Johnny Chu - Chu Hoàng Anh] P9-BC -->. Các ca đó xanh; vẫn là 0 mục đạt vì chưa có bước 5–8 | BC-1 |
| BC-3 | Phiếu ca: hàm ghi dùng chung cho test API và trình duyệt, `scenarios` ở dòng năng lực; G07–G10, G13, G16, G18, G21, G22 | Một ca thật đi trọn đường, ra M1 | BC-2 |
| BC-4 | Hết hạn, chập chờn, mức tin (mục 4, bước 8): G12, G14, G15, G19 và G00 | Sửa một dòng mã thì ô đổi sang `STALE`; một lượt thật ra `PASS` | BC-3 |
| BC-5 | ADR danh sách bỏ, `QD-P9-01`, G17 | 39 mục nối được; mục thứ 40 bị chặn | Chủ gộp PR |
| BC-6 | `diem-pos.mjs`: không nhảy qua lượt hỏng mới hơn, so theo ca | Công bố số cũ và số mới cạnh nhau, không sửa tay | BC-4; báo người giữ bảng máy bán |
| BC-7 | `scoreboard.json`, sổ PM và X, lịch sử; G20 | Trang bảng điểm sinh ra từ JSON | BC-4, nhóm `C0` |
| BC-8 | Quy trình CI chạy test và bộ kiểm | Một lượt M3 thật | Mở khoá thanh toán |

BC-1 và BC-2 phải xong trước khi bất kỳ lane nào ghi mục đầu tiên là đã chạy. Mục đầu tiên chỉ có điểm sau BC-3 và BC-4. Chạy lấy bằng chứng ở commit đã vào `main`, rồi nộp bằng PR sau: chạy trên nhánh rồi gộp kiểu squash thì lượt đó không bao giờ hợp lệ. Ước lượng ngày công: chưa có cơ sở, không ghi.

Việc gửi nơi khác:

| Mã | Gửi | Việc | Chặn |
|---|---|---|---|
| LOI-MOI-A-1 | bizcity-platform, rồi lõi | Mở rộng khuôn lượt chạy bằng trường tuỳ chọn: ca, cổng, module, hợp đồng, nơi chạy, phạm vi | Không. Phiếu ca dùng tạm được |
| LOI-MOI-A-2 | open-backend | Chốt nghĩa 12 cổng và trọng số (nếu có); sửa `pm-projection.md` phần PM-04 đã cũ | Cột chứng nhận |
| LOI-MOI-A-3 | open-backend | `bizcity-test` ghi kết quả theo **ca**, không chỉ theo tệp; điền `core_version` | Không |
| LOI-MOI-A-4 | open-backend | `bizcity-evidence run` có lựa chọn coi ca bỏ qua là không đạt | Không |
| KT-MOI-A-1 | open-ketoan | Bản thử ghi biên nhận phía Kế toán (commit, mã lượt) cho cùng phiên kiểm | X01–X10, B07–B09 |

## 10. Câu hỏi cho chủ dự án

| Mã | Câu hỏi | Đề xuất | Hệ quả | Chặn gì |
|---|---|---|---|---|
| V2-A-1 | Trọng số 12 cổng lấy từ tệp chủ dự án giao, được không? Không tìm thấy Phase-049, và open-backend không có trọng số | Dùng làm **điểm quản trị Kiot**. Có bản Phase-049 gốc thì gửi để so | Câu này thay C8 và Q-KT-1. Trọng số đổi thì mở nhóm đóng băng mới | Chấm điểm PM |
| V2-A-2 | Khi chưa có CI, lượt chạy lại trên máy thứ hai có được tính điểm không? | Có, nếu người chạy lại không viết ca đó. Song song, mở khoá thanh toán GitHub | Chọn "chỉ CI": điểm đứng ở 0 tới khi mở khoá | Mọi điểm |
| V2-A-3 | Chủ dự án xác nhận quyết định bằng cách nào để tách khỏi người làm? | Chủ dự án tự gộp PR của ADR. Khi phát hành bản chính thức thì ký tay, như đã chọn cho lõi (Q009-24) | Để người làm gộp hộ: dấu vết yếu | `QD-P9-01`, mọi miễn trừ |
| V2-A-4 | Module Kiot nào phải cài được vào Kế toán để đạt PM-10? | Chọn một module thí điểm nhỏ; các module còn lại chưa xin chứng nhận. Chúng vẫn nhận điểm các cổng khác | Đòi cả nhóm: PM-10 của mọi module bị chặn lâu | PM-06, PM-10 ở cột chứng nhận |
| V2-A-5 | Hành trình liên ứng dụng chấm theo X01–X10 hay theo UC-01…UC-10 đã duyệt ở ADR-0009? | Kiot dùng X để quản việc; Open BA giữ điểm chính thức. Mỗi ca X ghi kèm mã UC | Giữ hai thang không nối: hai con số cho cùng một việc | Không chặn viết ca |
| V2-A-6 | Dùng một bộ cổng S0–S5 thay S0–S4? | Có. S0–S3 giữ số; S4 cũ tách thành S4 (tải, lỗi) và S5 (hệ thật, phát hành) ([60, mục 5](60-NGHIEM-THU-VA-TAI.md#5-cổng-s0s5)) | Không đổi: trang Kiot và V2 gọi cùng tên cho hai việc khác nhau | Cách gọi ở mọi trang |
