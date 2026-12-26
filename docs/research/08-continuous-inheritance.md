# 08 — Kế thừa liên tục OpenPOS → OpenKiot (R0) · PROPOSED

<!-- [2026-12-26 09:37 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — thiết kế kế thừa liên tục: luồng 0–6 bằng op chính thức, định tuyến tri thức về repo chủ, trạng thái handoff không lập sổ thứ hai, khoảng trống công cụ, bảng số đo -->

Trạng thái: **PROPOSED** — chưa ai duyệt. Không tạo sổ, CLI, schema hay cơ sở dữ liệu mới. Mọi thao tác dùng `bizcity tool run <op>` ở bản Platform ghim của `@bizcity/cli` 0.9.15 = bizcity-platform `70f8f376` (open-silk@1fd75d9:packages/cli/inheritance.json:4).

Mốc nguồn: open-pos `4fe8adb` · open-kiot `49cdb73` · open-ketoan `f17bb61` · open-silk `1fd75d9` · bizcity-platform `268df7e` · open-ba `9006cca` (đọc 26/12/2026). Nhãn: CODE · CONTRACT · DRAFT · TEST-EXISTS · RUN-VERIFIED · PROPOSED · UNKNOWN. Lượt này **không chạy op nào** của luồng dưới (không có `node_modules`; xem 00-SYNTHESIS §1).

Tài liệu kèm: [handoff/README.md](handoff/README.md) · thí điểm hồi cứu [handoff/NT-BH-144.md](handoff/NT-BH-144.md) · kế hoạch ca native [09-native-pilot-plan.md](09-native-pilot-plan.md) · phía open-pos: `open-pos/docs/OPEN-KIOT-INHERITANCE.md` (nhánh `docs/open-kiot-inheritance-proposal`).

## 1. Vấn đề trong một đoạn

Luật bán lẻ mới (combo, hạn mức, bill, thuế theo thuế suất…) được chốt trong phiếu NT-BH của open-ketoan và code phần lớn ở module `pos` + lõi của open-ketoan; open-pos giữ giao diện, cách trình bày và mẫu phía máy (CODE: PR #299 sửa `react/src/core/receipt.ts`, `promoLimits.ts`; PR #2826 open-ketoan sửa `modules/pos/api/domain/{promo,promo-limits,schema}.ts`). Kiot hôm nay không có cách nào **biết** một luật đã đổi, ngoài đọc lại mã — đúng thứ "Less Rediscovery" muốn bỏ. Bằng chứng tái khám phá đã xảy ra: Silk Kiot `retail.line-money` khai `extends: [hoanganh8389/open-ketoan:sales.pos-line-money]` nhưng R01/R03 của Kiot khác R01/R03 của Ketoan (open-kiot@49cdb73:docs/silk/retail.line-money.silk.md:19,38,40; open-ketoan@f17bb61:docs/silk/sales.pos-line-money.silk.md:39,41; số liệu B04 ở 00-SYNTHESIS §3).

## 2. Tri thức nằm ở đâu (định tuyến về repo chủ)

Nguyên tắc: **một luật một chủ**. Silk nằm ở repo nơi luật được chốt và chạy; Kiot dùng lại bằng `REUSE` / `extends` / `derived_from`, không chép Silk sang open-pos hay Kiot.

| Loại tri thức | Ví dụ | Repo chủ Silk | Kiot làm gì |
|---|---|---|---|
| Luật tiền / sổ / thuế / khuyến mại / hạn mức (chốt trong NT-BH, chạy ở module `pos` hoặc lõi) | tách thuế dòng, tiền hoàn, combo@2, hạn mức theo bộ, chứng từ sale không mang combo | **open-ketoan** (`docs/silk/`, đã có 30 Silk, `gate.json`, `intake/` — open-ketoan@f17bb61:docs/silk/) | `REUSE hoanganh8389/open-ketoan:<id>@<ver> R0x` hoặc Silk Kiot `extends` + vector |
| Mẫu phía máy (client pattern) | ý định thanh toán idempotent, hàng đợi ngoại tuyến, bố cục bill (gom bộ, thứ tự dòng thuế) | **open-pos** — chỉ khi luật nằm ở mã open-pos và không có ở Ketoan | `REUSE hoanganh8389/open-pos:<id>` — **chưa giải được** tới khi open-pos vào Open BA (Q-R0-8) |
| Riêng bán lẻ Kiot | `kiot.sale.confirm` một transaction, outbox `kiot.sale.confirmed` (open-kiot@49cdb73:apps/api/src/actions/ban-hang.ts:103-132) | **open-kiot** | CREATE/EVOLVE như thường |
| Trình bày thuần (màu, chữ, CSS) | theme ngày lễ, đổi nhãn nút | không ai | NO-OP, không tạo Silk |

Cách phân xử khi lẫn: phiếu NT-BH là nơi chốt ⇒ Silk ở open-ketoan; luật bill gom bộ của PR #299 chỉ đổi **cách in** (open-pos@4fe8adb:react/src/core/receipt.ts:103-104 "Chỉ đổi cách in") nên là mẫu phía máy, nhưng LUẬT I-0 "tiền không đổi" là luật tiền ⇒ Ketoan (open-ketoan@f17bb61:modules/pos/test/nt-bh-144-bill-combo.test.ts:44).

## 3. Luồng 0–6 (bằng op thật)

| Bước | Ở đâu | Làm gì | Op / tệp | Mã kết quả đọc được |
|---|---|---|---|---|
| 0. Nhận việc | repo chủ (thường open-ketoan; open-pos nếu chỉ client) | mở phiếu NT-BH hoặc việc | `docs/nghiem-thu/ban-hang/NT-BH-<n>-*.md` | gate coi `docs/nghiem-thu/**/NT-*.md` là dấu hiệu nghiệp vụ (platform@268df7e:tools/lib/silk-gate.mjs:21-24) |
| 1. Tra trước mã | repo chủ | `intake.start` (chạy `find`, `dupes`, thư viện) ghi biên nhận | `bizcity tool run intake.start --task <T> --ref <ref> --target <nhánh> --query "<ý định>" --decision <CREATE/EVOLVE/REUSE/NO-OP> [--ids …] [--assets id=DECISION]` ⇒ `docs/silk/intake/<T>.json` (`bizcity_native_intake_start@1`) | `dupes` thoát 3 = DUPLICATES; `find` "Repo này chưa có" = LIBRARY_ONLY (open-silk@1fd75d9:packages/cli/src/inheritance.mjs:39-90) |
| 2. Commit biên nhận riêng | repo chủ | commit thêm biên nhận **trước** commit mã đầu tiên | luật tổ tiên Git (platform@268df7e:tools/lib/silk-intake-record.mjs:68-73) | `PRE_CODE_MISSING` nếu sai thứ tự |
| 3. Code + test | repo chủ | như thường | — | — |
| 4. Chưng cất khi merge | repo chủ | EVOLVE/CREATE sửa Silk cùng PR (`silk.new`, `silk.evolve`); REUSE/NO-OP ghi dòng `Silk:`; thêm dòng "Kế thừa cho OpenKiot: yes/no/unknown — lý do" (PROPOSED) | `bizcity tool run silk.gate --base <b> --head <h> --pr-body <tệp>`; `silk.index`; `silk.check` | `NOT_BUSINESS · COVERED · MISSING · INVALID · UNKNOWN` + finding (`VERSION_NOT_BUMPED`, `REUSE_WITHOUT_EVIDENCE`, `NOOP_PLACEHOLDER`…) |
| 5. Bàn giao | open-kiot | người xét Kiot đọc Silk đã merge, ghi tệp handoff | `docs/research/handoff/<T>.md` (chỉ nguồn gốc, §4) | trạng thái CANDIDATE…READY/DEFERRED |
| 6. Kiot nhận | open-kiot | việc Kiot bắt đầu bằng intake của **chính Kiot**, rồi vector + lượt PASS | `intake.start --task KIOT-<x> --decision <REUSE/EVOLVE> --ids hoanganh8389/open-ketoan:<id>`; PR Kiot `Silk: REUSE …@<ver> R0x`; `silk.maturity --with hoanganh8389/open-ketoan=<dir>` | M4 `NO_VERIFIED_REUSE` tới khi có lượt PASS (platform@268df7e:tools/lib/silk-maturity.mjs:231-236) |

Không có bước tự động nào đẩy sang Kiot: **không cherry-pick, không merge, không push tự động** vào repo hạ nguồn. Bước 5–6 là việc người (hoặc agent theo lệnh người) ở Kiot.

## 4. Trạng thái một handoff — không lập sổ

Trạng thái được **suy ra** từ hai thứ đã có, không thêm bảng:
(a) tệp `docs/research/handoff/<T>.md` ở Kiot — chỉ ghi nguồn gốc (repo, PR, SHA, Silk id@version, vector) và một trường `status`;
(b) khi Kiot bắt đầu làm: biên nhận intake của Kiot (`docs/silk/intake/KIOT-<x>.json`, trường `ref` trỏ tệp handoff) + quan hệ Silk (`extends` / `derived_from`) + lượt test.

| Trạng thái | Nghĩa | Thể hiện bằng | Sang trạng thái sau khi |
|---|---|---|---|
| CANDIDATE | Silk repo chủ vừa CREATE/EVOLVE, có thể áp cho Kiot | tệp handoff `status: CANDIDATE` | người Kiot đọc xong |
| REVIEWED | đã đọc, xác định áp dụng hay không | `status: REVIEWED` + `applies: yes / no / unknown` | đủ vector + phụ thuộc |
| READY | có vector, phụ thuộc Kiot đã có | `status: READY` | Kiot commit biên nhận intake |
| PORTING | Kiot đang làm | **biên nhận intake Kiot tồn tại** (tệp handoff chỉ còn con trỏ) | PR Kiot merge + lượt PASS |
| PORTED | đã dùng lại có bằng chứng | Silk Kiot `extends`/`derived_from` + `Silk: REUSE/EVOLVE` + run PASS; tệp handoff **xoá trong PR đó** (lịch sử Git giữ) | — |
| DEFERRED | áp dụng nhưng Kiot chưa có chỗ cắm | `status: DEFERRED` + `unlock:` | điều kiện mở khoá đạt ⇒ READY |
| NOT_APPLICABLE | không áp cho bán lẻ Kiot | `status: NOT_APPLICABLE` + lý do | (đóng; xoá tệp ở lần dọn) |
| STALE | Silk nguồn đã lên version mới hơn version ghi trong handoff | so `silk@version` trong handoff với `index.json` repo chủ (đọc); `silk.stale` / `silk.reconcile` trên Silk Kiot có `extends` | cập nhật handoff ⇒ REVIEWED |
| BLOCKED | thiếu quyết định / quyền | `status: BLOCKED` + mã câu hỏi (Q-R0-x) | chủ trả lời |

**Khoá chống trùng:** `source_repo + task + silk_id@version + target`. Hai handoff cùng khoá là trùng; cùng task nhưng Silk lên version ⇒ handoff cũ STALE, không mở cái mới. Tệp handoff **không phải sổ**: không công cụ nào đọc nó để chấm điểm; số đo chỉ lấy từ biên nhận intake + lượt chạy (§7).

## 5. Khoảng trống so với công cụ hôm nay

| # | Khoảng trống | Bằng chứng | Đề xuất (không tự làm) |
|---|---|---|---|
| G1 | Biên nhận intake không có trường **đích kế thừa**; `--target` là nhánh đích, không phải app | `bizcity_native_intake_start@1` = `schema_version, task_id, ref, target_branch, base_sha, discovery[], initial_decision, asset_decisions?` (platform@268df7e:tools/lib/silk-intake-record.mjs:44) | **Q-R0-9**: PR Platform thêm `asset_decisions[].targets[] = [{repo, applies: yes / no / unknown, reason}]` (tuỳ chọn, cộng thêm); tới lúc đó dòng PR "Kế thừa cho OpenKiot" là chữ người đọc |
| G2 | Không op nào liệt kê ứng viên hạ nguồn | không có op handoff trong 28 op (open-silk@1fd75d9:packages/cli/src/inheritance.mjs:39-90); `inbound` của index chỉ trong một repo (open-kiot@49cdb73:docs/silk/index.json:38-42) | Q-R0-9: một op **chỉ đọc** (tên đề xuất `silk.downstream <id>`) đọc thư viện đã ký: Silk nào `extends`/`derived_from`/mang "## Bất biến kế thừa" của id này (platform@268df7e:tools/lib/silk-receipt.mjs:3-15 đã đọc được dạng này) |
| G3 | `silk.mjs loop` (LL1–LL7) mới hơn bản ghim 0.9.15 | stamp 2026-12-24 ở platform@268df7e:tools/silk.mjs:25; pin `70f8f376` | chờ release sau dời pin; Open BA vẫn gọi Platform trực tiếp |
| G4 | open-pos là PHP + React: gate nhận `domain/**/*.php` và `gate.json`; ký hiệu / library-use / capability-learning chỉ TS/JS hoặc loại repo PHP | platform@268df7e:tools/lib/silk-gate.mjs:18-24; `tools/library-use.mjs:16`; `docs/standard/BIZCITY-CAPABILITY-LEARNING-v1.md:29` | open-pos dùng gate + intake trên `docs/silk/**` (đọc Git), không trông vào chỉ mục ký hiệu |
| G5 | open-pos không có trong Open BA ⇒ `REUSE hoanganh8389/open-pos:<id>` = `REUSE_UNRESOLVED` ⇒ UNKNOWN | open-ba@9006cca:tools/sync-sources.mjs:27; `library/repos.json` (5 repo) | **Q-R0-8**: chủ đưa open-pos vào `library/repos.json`, `SOURCE_REPOS`, `daily-scoreboard.yml` qua PR Open BA |
| G6 | open-pos chưa có `.github/`, `AGENTS.md`, `docs/silk/`, LICENSE | ls ở open-pos@4fe8adb (00-SYNTHESIS B08) | retrofit chế độ bóng — `open-pos/docs/OPEN-KIOT-INHERITANCE.md` |
| G7 | Không repo nào chạy `silk.gate` trong CI; `--strict` không có trong allowlist CLI | grep `.github/workflows` của open-ketoan, open-silk, platform: 0 dòng gate; open-silk@1fd75d9:packages/cli/src/inheritance.mjs:54-55 | CI bóng chỉ nhắc; bật chặn là Q-SCG-2 của chủ |
| G8 | Phiếu NT-BH có thể lệch trạng thái thật | NT-BH-144 ghi "chưa vào dev" (open-ketoan@f17bb61:docs/nghiem-thu/ban-hang/NT-BH-144-combo-gia-co-dinh.md:15) nhưng PR #2826 đã merge vào `dev` 26/12 14:19 +07 và `dev`→`main` qua #2845 lúc 19:38 +07 (RUN-VERIFIED `git merge-base --is-ancestor 9ccb20598 origin/main` exit 0) | handoff dẫn **SHA merge**, không dẫn câu trạng thái trong phiếu |
| G9 | **Nghi** M4 xuyên repo không bao giờ ra "proven": `intake report` bỏ id có `:` khỏi `knowledge.silks`, còn M4 xuyên repo lấy version từ chính `knowledge.silks`; self-test không có ca `proven_cross_repo` <!-- [2026-12-26 09:41 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — G9 đọc mã, chưa chạy --> | platform@268df7e:tools/lib/silk-intake-record.mjs:84; tools/lib/silk-maturity.mjs:228,236 (đọc mã, chưa chạy) | chứng minh bằng ca giả lập trước thí điểm ([09](09-native-pilot-plan.md) §5); nếu đúng ⇒ PR Platform (lane R), không vá ở Kiot |

## 6. Lăn bóng: bóng trước, chặn sau

| Bậc | Làm gì | Chặn? | Điều kiện sang bậc sau |
|---|---|---|---|
| S0 hồi cứu | tệp handoff cho việc đã merge (NT-BH-144) | không | chủ duyệt R0 |
| S1 bóng | open-pos: `docs/silk/gate.json` + mẫu PR + CI chạy `silk.gate` không `--strict`; đo trước bằng `silk.shadow --business-path …` trên PR cũ | không (chỉ nhắc) | báo nhầm đo được và chủ chấp nhận (cùng cách Q-SCG-1 đã làm cho Ketoan: chỉ đường API vì đường web ra 2 báo nhầm — open-silk@1fd75d9:docs/phases/PHASE-009-UNIVERSAL-INHERITANCE-UPGRADE/56-SILK-COMPLETION-GATE.md:153) |
| S2 thí điểm native | một phiếu mới đi đủ 0–6 + một ca đối chứng NO-OP ([09](09-native-pilot-plan.md)) | không | Kiot có một lượt REUSE/EVOLVE có PASS |
| S3 chặn | hook/CI coi `MISSING/INVALID/UNKNOWN` là trượt | có | chủ duyệt Q-SCG-2 và CLI có cách chạy chặn |

**Thành công** (không đổi định nghĩa giữa chừng): ít nhất một Silk của repo chủ được Kiot dùng lại có **SHA nguồn + SHA đích + biên nhận intake Kiot trước mã + lượt test PASS** ⇒ M4 `proven_cross_repo ≥ 1` khi chạy `silk.maturity --with` (platform@268df7e:tools/lib/silk-maturity.mjs:236) và LL6 > 0 ở Open BA. Tạo tệp handoff, tạo Silk hay cập nhật index **không** phải LL6.

## 7. Bảng số đo đề xuất — gắn vào nguồn đã có

Không lập bảng mới: đề xuất thêm hàng vào scoreboard Open BA (open-ba@9006cca:tools/scoreboard.mjs, đọc `silk.mjs maturity/loop`) **qua chủ Open BA**, và chỉ số theo khuôn `bizcity_adoption_scoreboard@1` (giá trị thiếu mẫu = `unknown`; platform@268df7e:docs/standard/BIZCITY-ADOPTION-SCOREBOARD-v1.md §3).

| Chỉ số | Định nghĩa | Nguồn có sẵn | Hôm nay |
|---|---|---|---|
| Phủ PR → intake | PR có dấu hiệu nghiệp vụ có biên nhận intake trước mã / PR nghiệp vụ | `silk.kpi` (`with_silk`, `without_silk`), `intake.report` | open-pos: 0 biên nhận (chưa có `docs/silk/`); mẫu số UNKNOWN (gate chưa chạy). open-ketoan: 5 tệp trong `docs/silk/intake/` (4 start + 1 scaffold), không có tệp cho NT-BH-144 |
| Đủ trường handoff | handoff có đủ khoá chống trùng + vector + unlock / tổng handoff | chưa có công cụ (đếm tay) | 1/1 (NT-BH-144, hồi cứu) |
| Độ trễ tiêu thụ | thời gian từ merge nguồn tới PORTED, median / p95 | git log (đọc) | UNKNOWN (n = 0) |
| Dùng lại có bằng chứng | M4 `proven_cross_repo`; `reuse_receipts` | `silk.maturity`, `silk.kpi` (platform@268df7e:tools/lib/silk-kpi.mjs:74) | 0 (M4 = 0 mọi repo; BA-REUSE UNKNOWN — open-ba@9006cca:catalog/SCOREBOARD.md:27-30,64) |
| Khớp số (parity) | vector vàng cho cùng ca ra cùng số ở Ketoan / POS / Kiot | Evidence Ledger run (khi có) | 2 ca lệch đã biết (B04, tái lập bằng node — RUN-VERIFIED ở 00-SYNTHESIS §1) |
| Trôi / cũ | Silk Kiot `extends` sợi nguồn đã đổi | `silk.stale`, `silk.reconcile` | UNKNOWN (chưa chạy) |
| Trùng / thiếu | `dupes` thoát 3; gate MISSING | `silk.dupes`, `silk.gate` | UNKNOWN |
| Vòng học | LL5 · LL6 · LL7 | `silk.mjs loop` qua Open BA | 0 · 0 · 0 (open-ba@9006cca:catalog/SCOREBOARD.md:17) |
| Less Rediscovery (mốc) | việc Kiot chạm vùng luật mà không REUSE/EVOLVE Silk chủ | gate trên PR Kiot + kpi | mốc định tính: 1 ca (`retail.line-money` lệch R01/R03 dù khai `extends`); số UNKNOWN |

## 8. Câu cần chủ

Q-R0-8 (đưa open-pos vào Open BA + retrofit bóng) và Q-R0-9 (trường đích kế thừa + op chỉ đọc) — văn bản và đề xuất ở 00-SYNTHESIS §5. Thêm một ghi chú cho lane 2: dòng trạng thái NT-BH-144 lệch thực tế (G8).
