# Handoff NT-BH-144 — Combo giá cố định: bill gom bộ, thuế theo thuế suất, hạn mức theo bộ

<!-- [2026-12-26 09:41 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — thí điểm hồi cứu handoff NT-BH-144 (open-pos #297/#299, open-ketoan #2826); DEFERRED -->

> **Hồi cứu (retrospective) — không giả làm intake trước mã.** Mã đã merge trước khi tệp này được viết; không có biên nhận intake nào cho NT-BH-144 ở open-ketoan (`docs/silk/intake/` có 5 tệp, không tệp nào của NT-BH-144 — open-ketoan@f17bb61) và open-pos chưa có `docs/silk/`. Tệp này chỉ thử khuôn handoff ([README](README.md), [08](../08-continuous-inheritance.md) §4).

## 1. Nguồn

| Repo | PR | SHA merge (đầy đủ) | Merge lúc | Phạm vi |
|---|---|---|---|---|
| open-pos | #297 `feat/pos-combo` | `bda1c6d2355184f7a27bd458a63dfe071b35e8c9` | 2026-12-26 07:06:37Z | thẻ back-office `sale.promo.pool_combo@3` + `sale.promo.combo@2`; tiền do lõi `/api/v1/policies/evaluate` |
| open-pos | #299 `feat/pos-bill-combo` | `4fe8adbd6145e6147c81cdcb69ff260c6ea4639f` | 2026-12-26 07:20:06Z | bill gom bộ, thuế theo thuế suất, hạn mức theo bộ (82 tệp) |
| open-ketoan | #2826 `feat/nt-bh-144-bill-combo` → `dev` | `79226dc839f2723d166ddffde48edd59f4131625` | 2026-12-26 07:19:59Z | combo@2, pool@3, bản chụp đơn `lines[].combo`, hạn mức theo bộ (38 tệp) |
| open-ketoan | #2845 `dev` → `main` | `3406c6fdd48856d501d4912d8dea6ebe333842f8` | 2026-12-26 12:38:06Z | đưa #2826 lên `main` |

Phiếu: open-ketoan@f17bb61:docs/nghiem-thu/ban-hang/NT-BH-144-combo-gia-co-dinh.md (196 dòng; người chốt Võ Hoàng 23–26/12). Dòng trạng thái (:15) ghi "đã code (nhánh `feat/nt-bh-144-bill-combo`, chưa vào dev), chờ nghiệm thu" — **lệch thực tế**: commit test `9ccb20598` là tổ tiên của `origin/dev` và `origin/main` (RUN-VERIFIED `git merge-base --is-ancestor 9ccb20598 origin/main`, exit 0). "Chờ nghiệm thu" vẫn đúng: chưa có biên bản nghiệm thu.
Luật gốc: open-ketoan@f17bb61:docs/rules/RULE-COMBO.md (R-COMBO-2 :31 phiên bản / ảnh chụp, R-COMBO-4 :33 truy vết; "Chưa có mã" ở :5 là tình trạng 17/11).

Test (TEST-EXISTS, không chạy — không có `node_modules`):
- open-pos@4fe8adb:react/src/features/promotions/comboBill.test.ts, `comboLimits.test.ts`; react/src/core/receipt.test.ts
- open-ketoan@f17bb61:modules/pos/test/nt-bh-144-bill-combo.test.ts (62 dòng), `nt-bh-144-han-muc-theo-bo.test.ts` (35), `nt-bh-144-combo-gia-co-dinh-form.test.ts`; apps/api/test/nt-bh-144-bill-combo-pos.test.ts (122), `nt-bh-144-combo-gia-co-dinh.test.ts` (149)

## 2. Tra Silk có sẵn

Op chính thức sẽ chạy ở repo chủ: `bizcity tool run silk.find "combo giá cố định"` và `bizcity tool run silk.dupes "<ý định>"` (qua CLI 0.9.15; **không chạy được ở đây**: chưa cài CLI). Thay vào đó đã chạy chính các lệnh đó bằng Platform ở **đúng commit ghim** (`git archive 70f8f376` vào thư mục tạm, chỉ đọc):

| Lệnh (cwd `_kiot-research`, `P=<tạm>/plat70`) | Exit | Kết quả |
|---|---|---|
| `node $P/tools/silk.mjs find "combo giá cố định" --repo open-ketoan` | 0 | 5 sợi; gần nhất `catalog.combo-identity` (spec-only, ghim b68e8fe61), `pricing.fixed-selling-price` (partial) |
| `node $P/tools/silk.mjs dupes "combo giá cố định nhiều bộ, hạn mức theo bộ, bill gom bộ" --repo open-ketoan` | 0 | "KHÔNG TRÙNG — chưa có sợi nào gần ý định này" |
| `node $P/tools/silk.mjs gate --repo open-ketoan --base c87c8a74… --head 79226dc8… --pr-body <thân PR #2826> --json` | 0 | `COVERED`, `business: true`, tín hiệu: phiếu NT + `modules/pos/api/domain/{promo-limits,promo,schema}.ts`; mã `REUSE_WITHOUT_EVIDENCE` (PR ghi `Silk: REUSE catalog.combo-identity` không kèm version / quy tắc); `rules_touched` `sales.pos-wp-issued-code` R04 |
| `node $P/tools/silk.mjs gate --repo open-pos --base bda1c6d2… --head 4fe8adbd… --pr-body <thân PR #299> --json` | 0 | `NOT_BUSINESS` — open-pos không có `gate.json`, đường React không phải dấu hiệu; PR không có dòng `Silk:` |

Sợi liên quan:
- `catalog.combo-identity` 0.1.0 — `spec: decided`, `implementation: spec-only`, `sharing: library` (open-ketoan@f17bb61:docs/silk/catalog.combo-identity.silk.md:7,13-17). Nói về `combo_id@version#hash`, không nói giá cố định / bill / hạn mức.
- `sales.pos-line-money` 0.1.1 — tiền dòng, tổng đơn (open-ketoan@f17bb61:docs/silk/sales.pos-line-money.silk.md:7,39-40); Kiot đã `extends` sợi này.

## 3. Luật chưng cất (TEST-EXISTS)

| # | Luật | Nguồn mã / test | Chủ đề xuất |
|---|---|---|---|
| L1 | **LUẬT I-0:** ghi combo không đổi tổng, giảm giá, thuế, thanh toán; chứng từ `sale` gửi sổ không mang combo | open-pos@4fe8adb:react/src/features/promotions/comboBill.test.ts:79,175; open-ketoan@f17bb61:modules/pos/test/nt-bh-144-bill-combo.test.ts:44; apps/api/test/nt-bh-144-bill-combo-pos.test.ts:74 | open-ketoan |
| L2 | `lines[].combo` = `{key, code, name, times, qty?, amount?}` chỉ để in / truy vết (R-COMBO-4) | open-pos@4fe8adb:react/openapi/pos.yaml:2708-2713,2732 | open-ketoan (hợp đồng đơn) |
| L3 | Phần dư của dòng (làm tròn thuế / giảm khác) dồn vào **phần bộ cuối** của dòng | open-pos@4fe8adb:react/src/core/receipt.ts:98; comboBill.test.ts:193 | open-pos (bố cục bill) |
| L4 | Thuế in theo thuế suất (> 0, tăng dần); lệch với `taxTotal` dồn vào **thuế suất có tiền thuế lớn nhất** | open-pos@4fe8adb:react/src/core/receipt.ts:106-114; receipt.test.ts:177,192 | open-pos (bố cục bill) |
| L5 | Hạn mức "SL được giảm" đếm **trọn bộ**: `k = min(times, floor(còn / đơn vị một bộ))`, không giảm nửa bộ | open-pos@4fe8adb:react/src/features/promotions/promoLimits.ts:124-150; comboLimits.test.ts:43,58,68; open-ketoan@f17bb61:modules/pos/test/nt-bh-144-han-muc-theo-bo.test.ts:9,18,26 | open-ketoan (máy chủ đếm) |
| L6 | combo sai khuôn ⇒ `VALIDATION_ERROR` chuẩn, không mã riêng | open-ketoan@f17bb61:modules/pos/test/nt-bh-144-bill-combo.test.ts:55; apps/api/test/nt-bh-144-bill-combo-pos.test.ts:115 | open-ketoan |

## 4. Quyết định ứng viên cho repo chủ (đề xuất, không quyết)

- **A (đề xuất 1):** open-ketoan **CREATE** một sợi riêng cho combo giá cố định phía bán (ví dụ id `sales.pos-combo-fixed-price`) gồm L1, L2, L5, L6; `requires: [sales.pos-line-money]`, `related: [catalog.combo-identity]`. Lý do: `dupes` báo không trùng; `catalog.combo-identity` nói định danh / phiên bản combo, khác ý định.
- **B:** open-ketoan **EVOLVE** `catalog.combo-identity` 0.1.0 → 0.2.0, thêm luật ảnh chụp bán; rủi ro trộn hai ý định.
- L3, L4 (bố cục bill) thuộc open-pos — chỉ thành Silk khi open-pos có `docs/silk/` và vào Open BA (Q-R0-8); trước đó giữ ở mục vector dưới đây.
Ai quyết: lane 2 (Võ Hoàng) + chủ, ở PR open-ketoan.

## 5. Khối handoff

```yaml
handoff: NT-BH-144
kind: retrospective            # không phải intake trước mã
dedupe_key: hoanganh8389/open-ketoan + NT-BH-144 + catalog.combo-identity@0.1.0 + hoanganh8389/open-kiot
source:
  rule_owner_repo: hoanganh8389/open-ketoan
  task: NT-BH-144
  sheet: docs/nghiem-thu/ban-hang/NT-BH-144-combo-gia-co-dinh.md@f17bb61b5e5fdc00393f6939e2d70c453d73ec9c
  prs:
    - { repo: hoanganh8389/open-ketoan, pr: 2826, merge_sha: 79226dc839f2723d166ddffde48edd59f4131625, merged_at: "2026-12-26T07:19:59Z", base: dev }
    - { repo: hoanganh8389/open-ketoan, pr: 2845, merge_sha: 3406c6fdd48856d501d4912d8dea6ebe333842f8, merged_at: "2026-12-26T12:38:06Z", base: main }
    - { repo: hoanganh8389/open-pos, pr: 297, merge_sha: bda1c6d2355184f7a27bd458a63dfe071b35e8c9, merged_at: "2026-12-26T07:06:37Z" }
    - { repo: hoanganh8389/open-pos, pr: 299, merge_sha: 4fe8adbd6145e6147c81cdcb69ff260c6ea4639f, merged_at: "2026-12-26T07:20:06Z" }
silk:
  declared_in_pr: "REUSE catalog.combo-identity"   # PR #2826; gate: COVERED + REUSE_WITHOUT_EVIDENCE
  id: hoanganh8389/open-ketoan:catalog.combo-identity
  version: 0.1.0
  state: { spec: decided, implementation: spec-only, verification: none }
  candidate_decision: UNDECIDED  # đề xuất A: CREATE sợi riêng ở open-ketoan (mục 4)
target: hoanganh8389/open-kiot@49cdb7382f39ddbaf1e1abcbd9b3ba164ddda52b
applies: yes                     # bán lẻ có combo; luật tiền theo chủ sổ
status: DEFERRED
reason: Kiot chưa có bộ máy khuyến mại và chưa có bill (P3-3 ☐); khuyến mại tự động là "phase sau" (CAU-HOI-P0 #8 = A)
unlock:
  - open-kiot BACKLOG P3-3 (in hoá đơn 80 mm) xong
  - chủ xếp phase khuyến mại tự động cho Kiot (BACKLOG chưa có hàng nào)
dependencies: [B04 khớp tiền, B03 giấy phép (chỉ khi chép mã; hiện chỉ đặc tả)]
intake: null                     # điền đường dẫn biên nhận Kiot khi bắt đầu; lúc đó tệp này chết
vectors: [NTBH144-V1, NTBH144-V2, NTBH144-V3, NTBH144-V4, NTBH144-V5, NTBH144-V6, NTBH144-V7]
```

Nguồn cho `reason` / `unlock`: open-kiot@49cdb73:docs/phases/BACKLOG.md:73 (P3-3 ☐), :89 (P5 là trả hàng / ca, **không** phải khuyến mại); open-kiot@49cdb73:docs/phases/CAU-HOI-P0.md:18 (#8 khuyến mại = A).

## 6. Vector

| case_id | Nguồn | Kỳ vọng |
|---|---|---|
| NTBH144-V1 | open-pos@4fe8adb:react/src/features/promotions/comboBill.test.ts:79 | cùng giỏ, có / không `combo`: `totals`, `promoDiscount`, `policyRefs` bằng nhau |
| NTBH144-V2 | open-pos@4fe8adb:…/comboBill.test.ts:175 | tổng, giảm, thuế, thanh toán bằng nhau; Σ (thành tiền − giảm) các nhóm = TỔNG THANH TOÁN |
| NTBH144-V3 | open-ketoan@f17bb61:modules/pos/test/nt-bh-144-bill-combo.test.ts:44-46 | đơn tổng 230.000; `subtotal, taxTotal, total, payments, change` bằng đơn không combo; chứng từ sale không mang combo |
| NTBH144-V4 | open-ketoan@f17bb61:apps/api/test/nt-bh-144-bill-combo-pos.test.ts:74 | khách trả 200.000; phiếu bán hai dòng hàng thật, không dòng mã combo |
| NTBH144-V5 | open-pos@4fe8adb:…/comboBill.test.ts:193 | dòng tách hai bộ, lệch 1.000 dồn vào phần cuối; Σ phần = thành tiền dòng |
| NTBH144-V6 | open-pos@4fe8adb:react/src/core/receipt.test.ts:192 | Σ dòng thuế = `taxTotal`; lệch dồn vào thuế suất lớn tiền nhất |
| NTBH144-V7 | open-pos@4fe8adb:…/comboLimits.test.ts:43,58,68; open-ketoan@f17bb61:modules/pos/test/nt-bh-144-han-muc-theo-bo.test.ts:9,18 | 3 khoai + 3 miến = 1 bộ ⇒ SL giảm 1 + 1 (không 6); còn 3, giỏ 2 bộ ⇒ giữ 1 bộ; còn 1, bộ cần 2 ⇒ không bộ nào |

Vector là **đặc tả** cho Kiot (không chép mã open-pos, B03). Kỳ vọng lấy từ assert của test nguồn; khi Kiot làm, mỗi ca phải chạy ra PASS trong lượt test của Kiot mới tính dùng lại.
