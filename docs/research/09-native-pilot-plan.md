# 09 — Kế hoạch ca native: một luật mới đi từ phiếu NT-BH tới Kiot · PROPOSED

<!-- [2026-12-26 09:42 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — kế hoạch ca native + ca đối chứng NO-OP + phương án giả lập; chưa chạy -->

Trạng thái: **PROPOSED**, chưa chạy bước nào. Thiết kế: [08-continuous-inheritance.md](08-continuous-inheritance.md). Ca hồi cứu đã làm: [handoff/NT-BH-144.md](handoff/NT-BH-144.md) — **không** được gọi là native.

## 1. Vì sao chưa có ca native hôm nay

"Native" nghĩa là biên nhận intake được commit **trước** commit mã đầu tiên (platform@268df7e:tools/lib/silk-intake-record.mjs:68-73). Mọi phiếu NT-BH tới 149 đều đã có mã, nên không phiếu nào còn dùng được:

| Phiếu (open-ketoan@f17bb61:docs/nghiem-thu/ban-hang/) | Dòng trạng thái (:9) |
|---|---|
| NT-BH-145-don-online-sua-don-bao-phan-hoi.md | "Chờ nghiệm thu. Đã chốt 25/12 …; code và test xong trên máy local" |
| NT-BH-146-don-online-ghi-page-nhan-vien.md | "Chờ nghiệm thu. Đã chốt 25/12 …; code và test xong trên máy local" |
| NT-BH-147-don-online-cho-chia-dieu-phoi.md | "Chờ nghiệm thu. Đã chốt 25/12 …; code và test xong trên máy local" |
| NT-BH-148-don-online-tu-chia-theo-bot.md | "Chờ nghiệm thu. Đã chốt 25/12 …; code và test trên máy local" |
| NT-BH-149-kho-ktl-kho-mac-dinh.md | "Chờ nghiệm thu. Đã chốt 26/12/2026 (Võ Hoàng); code và test thử trên máy local" |

NT-BH-144 cũng đã code và đã lên `main` (xem handoff, mục 1). ⇒ Ca native = **phiếu kế tiếp** (dự kiến NT-BH-150) do chủ / lane 2 mở **sau khi duyệt R0**. Chọn phiếu là việc của người chốt nghiệp vụ, không phải của agent.

## 2. Điều kiện trước (không đủ thì không bắt đầu)

| # | Điều kiện | Bằng chứng hôm nay |
|---|---|---|
| P1 | open-ketoan có CLI 0.9.15 (có `tool run`) | open-ketoan@f17bb61:package.json:14 — đạt |
| P2 | Kiot có `tool run` (có từ 0.9.3, open-silk@1fd75d9:CHANGELOG.md:536) | open-kiot@49cdb73:package.json:29 ghim **0.9.0** — chưa đạt ⇒ Q-R0-4 (nâng 0.9.15), hoặc chạy tay `node ../bizcity-platform/tools/silk.mjs intake start …` ở commit `70f8f376` kèm `--platform-commit` / `--profile` (open-silk@1fd75d9:docs/phases/PHASE-009-UNIVERSAL-INHERITANCE-UPGRADE/55-NATIVE-CONTRIBUTOR-INTAKE.md:22) |
| P3 | Luật thuộc open-pos (mẫu phía máy) thì open-pos có `docs/silk/` + vào Open BA | chưa đạt (Q-R0-8); phiếu không có phần client mới thì bỏ qua P3 |
| P4 | Ca giả lập §5 chứng minh M4 xuyên repo tính được (G9 ở 08) | chưa chạy |
| P5 | Người xét độc lập (không phải người code) cho bước 6 | UNKNOWN — chủ chỉ định |

## 3. Từng bước (ca native)

Ký hiệu: `T` = mã phiếu (vd `NT-BH-150`), `<login>` = người làm.

| # | Ở | Lệnh / việc | Đạt khi |
|---|---|---|---|
| 1 | open-ketoan | Giữ chỗ việc như thường (CLAIMS của repo) | có dòng giữ chỗ |
| 2 | open-ketoan | `bizcity tool run intake.start --task T --ref T-<login> --target dev --query "<ý định bằng lời nghiệp vụ>" --decision <CREATE/EVOLVE/REUSE/NO-OP> [--ids <sợi>] [--assets <id>=<DECISION>]` | có `docs/silk/intake/T.json` (`bizcity_native_intake_start@1`, `discovery` có `silk.find` + `silk.dupes`) |
| 3 | open-ketoan | `git add docs/silk/intake/T.json && git commit -m "T: biên nhận intake"` — commit **riêng, trước** mọi commit mã | bước 7 ra `initial_decision.ancestor_of_code = true` |
| 4 | open-pos (chỉ khi có mẫu phía máy mới và P3 đạt) | như bước 2–3 với `--task T-POS` | có `docs/silk/intake/T-POS.json` ở open-pos |
| 5 | repo chủ | Code + test. CREATE: sau commit mã chạy `bizcity tool run silk.new --task T --id <nhóm.tên> --title … --intent … --rule …` (cú pháp `--rule` theo 55 §"Làm một ô việc": luật và nguồn cách nhau bằng dấu gạch đứng); EVOLVE: `silk.evolve`; rồi `silk.index`, `silk.check` | `silk.check` 0 phát hiện |
| 6 | repo chủ | PR: dòng `Silk: <QUYẾT ĐỊNH> <id>[@ver] R0x` + dòng đề xuất "Kế thừa cho OpenKiot: yes/no/unknown — lý do"; `bizcity tool run silk.gate --base origin/dev --head HEAD --pr-body pr.md` | `COVERED` (hoặc `NOT_BUSINESS` với NO-OP); không `MISSING/INVALID/UNKNOWN`; người xét khác người code |
| 7 | repo chủ | `bizcity tool run intake.report --task T --base … --head … --pr <n> --contributor <login> --attribution pr-author --mode native-contributor --runs <run_id> --compare CLEAR --manual <a>,<b>,<c> --review <tệp xét> > native-intake-report.json`, lưu làm artifact lượt `kind: acceptance` | báo cáo `bizcity_native_intake_report@1` hợp lệ |
| 8 | sau merge | Index đã cùng PR; Open BA kéo nguồn ở lượt `daily-scoreboard` (open-ba@9006cca:.github/workflows/daily-scoreboard.yml) — việc của chủ Open BA | sợi có trong thư viện đã ký (cần `sharing: library` + CONSENT) |
| 9 | open-kiot | Người xét Kiot tạo `docs/research/handoff/T.md` (CANDIDATE → READY hoặc DEFERRED) | khoá chống trùng đủ |
| 10 | open-kiot | Khi Kiot làm: `bizcity tool run intake.start --task KIOT-T --ref docs/research/handoff/T.md --target main --query "<ý định>" --decision REUSE --ids hoanganh8389/open-ketoan:<id>` (hoặc EVOLVE); commit riêng trước mã; tệp handoff thu về con trỏ | biên nhận Kiot có id xuyên repo |
| 11 | open-kiot | Viết vector từ test nguồn (đặc tả, không chép mã), `pnpm test`; PR `Silk: REUSE hoanganh8389/open-ketoan:<id>@<ver> R0x` (hoặc Silk Kiot `extends`/`derived_from` khi EVOLVE); gate | lượt PASS trên cây sạch, ghi SHA nguồn + SHA đích |
| 12 | open-kiot | `bizcity tool run silk.maturity --with hoanganh8389/open-ketoan=../open-ketoan`; xoá tệp handoff trong PR này | M4 `proven_cross_repo ≥ 1` (nếu G9 không chặn) |

## 4. Ca đối chứng NO-OP (bắt buộc đi kèm)

Một PR chỉ đổi giao diện / CSS / chữ (vd đổi nhãn nút ở `apps/web` open-ketoan, hoặc theme ở open-pos):
- Bước 2 với `--decision NO-OP`; PR ghi `Silk: NO-OP — <lý do ≥ 8 ký tự, nói vì sao không có tri thức nghiệp vụ mới>`.
- Kỳ vọng gate: `NOT_BUSINESS` (đường không phải nghiệp vụ — open-ketoan chỉ khai `apps/api/src/phan-he/**`, open-ketoan@f17bb61:docs/silk/gate.json) hoặc `COVERED` với NO-OP hợp lệ. **Không** tạo Silk, không tạo handoff. Ra CREATE/EVOLVE ⇒ trượt (`CONTROL_NOT_NOOP`, platform@268df7e:tools/lib/silk-intake-gate.mjs).
- Câu mẫu để nguyên ⇒ `NOOP_PLACEHOLDER` (INVALID) — cũng là trượt.

## 5. Phương án giả lập (khi chưa có phiếu hoặc chưa có quyền)

Dựng hai repo git dùng một lần trong thư mục tạm (không phải repo thật), chạy Platform ở commit `70f8f376`:
1. repo `chu` có một Silk `sales.demo-rule` 0.1.0 `sharing: library`; repo `kiot` chưa có.
2. `kiot`: `silk.mjs intake start --decision REUSE --ids chu/chu:sales.demo-rule`, commit biên nhận, rồi commit mã + test, rồi `intake report`.
3. `silk.mjs maturity --repo chu --with chu/kiot=<dir> --json` ⇒ đọc `M4.proven_cross_repo`.

Mục đích: trả lời G9 trước khi tốn một phiếu thật. Mọi kết quả ghi nhãn **SIMULATION**, không bao giờ tính vào cohort UIU-05b, LL6 hay scoreboard.

## 6. Thành công là gì

Đạt khi **đủ cả**: (a) biên nhận intake ở repo chủ là tổ tiên commit mã đầu; (b) gate repo chủ `COVERED`; (c) Kiot có biên nhận intake riêng REUSE/EVOLVE trỏ `owner/repo:id` đúng version; (d) lượt test Kiot PASS trên cây sạch, ghi SHA nguồn + SHA đích; (e) `silk.maturity` thấy M4 cross-repo; (f) ca đối chứng ra NO-OP. Tạo tệp, tạo Silk, cập nhật index **không phải** LL6. Thiếu (e) vì G9 ⇒ ghi `UNKNOWN`, không ghi đạt.
