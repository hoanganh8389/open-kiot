# 06 — Tám cổng chặn B01–B08: hiện trạng tại nguồn và cách mở

<!-- [2026-12-26 09:39 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — xử lý tám cổng chặn kế thừa open-pos: bằng chứng ở nguồn, việc phải làm, cổng mở khoá, câu cần chủ -->

Mốc nguồn: [00 §5](00-SOURCE-INDEX.md). Nhãn: CODE · CONTRACT · DRAFT · TEST-EXISTS · RUN-VERIFIED · PROPOSED · UNKNOWN. Mọi "Việc phải làm" và "người làm" là **đề xuất** (PROPOSED) cho tới khi chủ dự án trả lời câu Q-R0-x tương ứng. Lane theo `open-ketoan@f17bb61b:docs/dac-ta-nghiep-vu/chia-viec/README.md:9-13`: lane 1 = hoanganh8389 (nền chung, hợp đồng, nâng lõi), lane 2 = H-Joyy / Võ Hoàng (POS, Silk, NT-BH). Lane R của open-silk = phát hành lõi.

## B01 — React 19 (POS) và React 18.3.1 (Kiot, web-shell)

- **Tại nguồn:** POS `react ^19.2.7`, `react-router-dom ^7.18.1`, `vite ^8.1.1`, `typescript ^6.0.3`, `zustand ^5` (7 store), `zod ^4.6.7` (`open-pos@4fe8adbd:react/package.json`, CODE). API chỉ có ở React 19 được dùng **một chỗ**: `useEffectEvent` (`react/src/features/sale/SaleScreen.tsx:1,256`, CODE). `@tgs/pos-core` là TS thuần, không phụ thuộc React. Kiot web: `react 18.3.1`, `vite 5.4.11` (`open-kiot@49cdb738:apps/web/package.json:12-20`). `@bizcity/web-shell` 0.9.15 peer `react: 18.3.1` cứng, không range, không peer react-dom / zod (`open-silk@1fd75d9f:packages/web-shell/package.json:22-24`, CODE). Zod: cả hai đã 4 (`open-kiot@49cdb738:apps/api/package.json:28`).
- **Kết luận:** không cần hai runtime React. Model (`pos-core`, reducer `cartLogic`) dùng làm đặc tả / mã thuần; controller viết lại thành hook React 18 + React Query, không Zustand (ADR-0006 §3, C-08). Ghi chú "zod 3" ở ADR-0006 §3 và C-07 đã lỗi thời.
- **Việc phải làm:** (1) spike đo: chép `pos-core` + `cartLogic` vào thư mục tạm, `tsc --noEmit` với `@types/react 18.3.12` — chỉ làm sau B03; (2) PR sửa ADR-0006 §3 "zod 3" → "zod 4" (open-kiot, nhóm Lõi). PROPOSED.
- **Cổng mở khoá:** `tsc --noEmit -p <spike>` exit 0 trên bản chép với React 18; `grep -rc useEffectEvent apps/web/src` = 0 sau khi có màn bán.
- **Câu cần chủ:** không có câu riêng (đã quyết ở ADR-0006 + C-07); phụ thuộc Q-R0-1.

## B02 — Ghim lõi lệch và đích 0.9.15

- **Tại nguồn:** `opensilk.lock.json` `version: 0.8.1` (`open-kiot@49cdb738:opensilk.lock.json:4-5`, sửa cuối 2026-12-14) ≠ mọi `package.json` + `pnpm-lock.yaml` = 0.9.0 (UIU-08, PR #49 không đụng lock). `tools/kiem-loi.mjs:30-46` so `spec === pin.url` ⇒ `pnpm kiem-loi` sẽ **TRƯỢT** (suy từ mã, chưa chạy). CLI lõi chỉ có `upgrade plan|apply|rollback` (`open-silk@1fd75d9f:packages/cli/src/cli.mjs:54`), **không có `verify`** dù ADR-0019 D1 ghi; `upgrade apply` chỉ sửa chuỗi ghim trong `package.json` / catalog `pnpm-workspace.yaml` (`packages/cli/src/upgrade.mjs:349-356`), **không biết `opensilk.lock.json`**; migration DB nằm ngoài apply (D7). 0.8→0.9.0: một thay đổi phá vỡ (thêm `payroll`); 0.9.0→0.9.15 chỉ cộng thêm; migration lõi tới `0035`. Profile kế thừa `tested_core` 0.9.0..<0.10.0 (`packages/cli/inheritance.json`). Test CLI 30/30 pass (RUN-VERIFIED, [00 §5](00-SOURCE-INDEX.md)).
- **Kết luận:** nâng thẳng lên 0.9.15 trước P3-2; lock phải sửa tay cùng PR (sha256 từ `SHA256SUMS` của v0.9.15).
- **Việc phải làm:** (1) open-kiot, nhóm Lõi: `bizcity upgrade plan --to 0.9.15` → `apply` → `pnpm install` → chạy migration lõi tới 0035 → sửa `opensilk.lock.json` + AGENTS.md:9 + ADR-0003 tiêu đề + CAPABILITY-MAP; (2) open-silk lane R: cho `upgrade` đọc / ghi `opensilk.lock.json`, hoặc Kiot bỏ lock và để `kiem-loi` đọc `pnpm-lock`. PROPOSED.
- **Cổng mở khoá:** `pnpm kiem-loi` in `KẾT LUẬN: FAIL` hôm nay ⇒ `KẾT LUẬN: PASS` sau PR; `node -p "require('./opensilk.lock.json').version"` = `0.9.15`; `grep -c 'releases/download/v0.9.15' pnpm-lock.yaml` > 0 và `grep -c 'v0.9.0/' pnpm-lock.yaml` = 0; `apps/api/test/khung-api.test.ts:77` đổi về "Open Silk 0.9.15".
- **Câu cần chủ:** **Q-R0-4** — nâng Kiot lên 0.9.15 qua `upgrade plan/apply` + sửa tay lock cùng PR; đề nghị lane R cho upgrade biết lock (hoặc Kiot bỏ lock)? Đề xuất: nâng trước P3-2.

## B03 — Giấy phép mã open-pos

- **Tại nguồn:** open-pos không có `LICENSE` ở gốc lẫn `react/`, `react/package.json` không có trường `license`, header `bizgpt-pos.php:3-7` không có `License:`; chỉ `bizcity.app.json` ghi `GPL-2.0-or-later`, `public: false` (CONTRACT). Repo GitHub đang **công khai** (`gh api … --jq .private` = `false`, RUN-VERIFIED 26/12). Chủ dự án **đã chốt** CAU-HOI-P0 Q11 = A "cho phép chép sang open-kiot theo GPL-2.0-or-later" ngày 01/12 (`open-kiot@49cdb738:docs/phases/CAU-HOI-P0.md:21`), nhưng ADR-0006 §5 (`:17`), §"Phải xác minh" (`:21`), [03](03-react-reuse-matrix.md) L-1 và BACKLOG P0-R5 vẫn ghi "chờ".
- **Kết luận:** mâu thuẫn nội bộ, không phải thiếu quyết định. Tới khi nguồn có LICENSE / NOTICE thì coi như chưa có bằng chứng giấy phép tại nguồn ⇒ vẫn **chỉ đặc tả** ([CONFLICTS](CONFLICTS.md) C-20).
- **Việc phải làm:** (1) open-kiot: PR ghi Q11 vào ADR-0006 §5, đóng P0-R5, sửa 03 L-1 (chủ duyệt); (2) open-pos (chủ): thêm `LICENSE` GPL-2.0-or-later + `NOTICE`, trường `license` ở hai `package.json`, dòng `License:` ở header plugin, sửa `public` cho khớp. PROPOSED.
- **Cổng mở khoá:** `git -C open-pos ls-tree --name-only origin/main | grep -c '^LICENSE'` từ 0 ⇒ 1; `gh api repos/hoanganh8389/open-pos/license` từ 404 ⇒ 200; `grep -c "Q11" docs/adr/ADR-0006-*.md` từ 0 ⇒ ≥ 1.
- **Câu cần chủ:** **Q-R0-1** — ghi Q11 vào ADR-0006 và thêm LICENSE GPL-2.0-or-later + NOTICE vào open-pos? Đề xuất: có.

## B04 — Tiền: ba phép tính, Kiot lệch ở hai

- **Tại nguồn:** tái lập bằng `node` trên mã chép nguyên văn (RUN-VERIFIED, exit 0):

| Phép tính | Kiot (retail-kernel) | Ketoan (module pos + lõi) | POS React (pos-core) |
|---|---|---|---|
| Hoàn từng phần 100đ / 3 lần, mỗi lần 1/3 | **33/34/33** (`cumulativeRefunds`, luỹ kế: round(100·k/3) − đã hoàn) | **33/33/34** (`returns.ts#refundFor`: round(dòng·q/bán), lần cuối lấy phần còn) | không tự tính — tiền hoàn do module pos Ketoan trả (pos-core `returns.ts` không có hàm tiền) |
| Trước thuế từ giá gồm thuế 1.104,6đ @10% | gross 1105, **net 1005**, thuế 100 (làm tròn gross về đồng TRƯỚC khi chia, `money.ts:56-62`) | gross 1105, **net 1004**, thuế 101 (chia trên gross CHƯA tròn, `order.ts:51-58`) | **net 1004** (`tax.ts lineAmounts`, chia trên số chưa tròn) |
| Chia 100đ cho 3 phần bằng nhau | chưa có hàm | `allocate` lõi: [34,33,33] (dư cho phần đầu) | `allocateAcrossKeys`: {a:34,b:33,c:33} |

  Nguồn: `open-kiot@49cdb738:packages/retail-kernel/src/money.ts:56-62,81-94`; `open-ketoan@f17bb61b:modules/pos/api/domain/order.ts:51-58`, `modules/pos/api/domain/returns.ts:97-100`; `open-pos@4fe8adbd:react/packages/pos-core/src/tax.ts:27-32`, `promo/apply.ts:19-34`. **Ghi chú làm mới:** ô "POS React — hoàn từng phần" cần sửa một phần: pos-core đúng là không có hàm tiền hoàn, nhưng màn React có hàm xem trước `refundFor` ở `open-pos@4fe8adbd:react/src/features/returns/refund.ts:7-10` (dùng ở `ReturnDialog.tsx:103,288` và mock MSW) với **cùng luật Ketoan** (`Math.round(lineTotal·q/sold)`, lần cuối lấy phần còn) ⇒ 33/33/34. Kết luận dưới không đổi.
- **Kết luận:** Kiot là bên lệch ở cả hai ca; POS và Ketoan trùng nhau. ADR-0011 §2 và header `money.ts:4` ("cùng thuật toán module pos") sai một phần. `roundMoney` (nửa xa số 0) vs `Math.round` (nửa lên) chỉ khác ở số âm. Không sửa expected theo app; viết vector vàng hai ca, gắn `ketoan_differs: true` tới khi chốt ([CONFLICTS](CONFLICTS.md) C-16, C-17).
- **Việc phải làm:** (1) open-kiot: thêm hai fixture vào `tests/golden/` (nhãn `ketoan_differs`), cập nhật Silk `retail.line-money` mục Mâu thuẫn; (2) sau khi chốt: sửa `priceLine` (chia trên số chưa tròn) và/hoặc `cumulativeRefunds`, sửa ADR-0011 §2; (3) chọn luật hoàn chung cho ba repo, ghi vào Silk của cả Kiot và Ketoan (`sales.pos-line-money` R03). PROPOSED.
- **Cổng mở khoá:** `grep -rl ketoan_differs tests/golden | wc -l` từ 0 ⇒ ≥ 2 (trước chốt); sau chốt `priceLine({unitPriceGross:'1104.6',unitQty:'1',taxRate:'10'}).net` = `1004` và vector hoàn ra đúng luật đã chọn, `vitest run packages/retail-kernel` pass, nhãn `ketoan_differs` gỡ.
- **Câu cần chủ:** **Q-R0-2** (tách thuế theo R01 Ketoan, net 1004; cần kế toán trưởng — C-06) — đề xuất: có. **Q-R0-3** (luật hoàn chung: A luật Ketoan từng lần + lần cuối lấy dư / B luật luỹ kế Kiot) — đề xuất: A, trừ khi kế toán chọn B.

## B05 — `payments[]` trong `sale` hay `customer_payment`

- **Tại nguồn:** lõi `ingestDocumentSchema` có **cả hai**: `sale.payments[]` nội tuyến và loại `customer_payment` riêng (`lines[].invoiceDocKey`, `direction in|out`) (`open-silk` contracts `documents.ts`, CONTRACT). Module pos Ketoan: tiền thu tại quầy trong `sale.payments`; phần QR chờ, nợ, ship thu hộ đi `customer_payment` riêng (`open-ketoan@f17bb61b:modules/pos/api/domain/order.ts:133-142`, CODE). Bridge cũng vậy (`open-ketoan-bridge@6138e4b8:includes/class-tgs-acc-mapper.php:303-306`). Chống ghi tiền hai lần: `collectionId` (BL-03, `open-ketoan@f17bb61b:packages/kernel/src/modules/intake/collection.ts:1-24`, mã `IN-BIZ-008/009/010`); có trong `@bizcity/contracts` 0.9.15 (RUN-VERIFIED trên tarball; "The core does not check uniqueness" — kernel Ketoan kiểm). Doc 17 của open-pos (`payments: []` + một `customer_payment` mỗi hình thức) là thiết kế cũ.
- **Kết luận:** ADR-0008 §4 của Kiot đã đúng với mã Ketoan hiện hành; C-03 chỉ còn chờ Kế toán xác nhận chế độ `approve`. Mapper Kiot nên gắn `collectionId` cho mỗi khoản thu ([CONFLICTS](CONFLICTS.md) C-22).
- **Việc phải làm:** open-kiot P4-1: mapper `kiot.sale → sale` với `payments[]` nội tuyến + `collectionId` = id của `kiot_sale_payment`; nợ / QR chờ ⇒ `customer_payment` sau với `invoiceDocKey`. Yêu cầu B02 xong (0.9.15). PROPOSED.
- **Cổng mở khoá:** vector mapper có `payments[].collectionId`; gửi lại cùng `collectionId` qua `customer_payment` cho ra `pending` + `IN-BIZ-008` khi chạy `POST /api/v1/intake/preflight {save:false}` trên tenant thử; `grep -rc collectionId packages apps` từ 0 ⇒ > 0.
- **Câu cần chủ:** **Q-R0-6** — Kế toán xác nhận payments nội tuyến + `collectionId` cho Kiot (đóng C-03).

## B06 — Store Day: phạm vi theo tiền tố docKey

- **Tại nguồn:** `open-ketoan@f17bb61b:packages/kernel/src/modules/store-day/gate.ts:24-30,66-68` lọc theo tiền tố docKey qua `registerStoreDayScope` — **một khe resolver duy nhất**. Resolver duy nhất trả `prefixes: ['pos:']` (`apps/api/src/phan-he/ke-toan/dong-ngay/pham-vi.ts:22`) và **chưa đăng ký ở mã chạy thật** — chỉ trong test (`gate.ts:7-8` "Chưa đăng ký ⇒ cổng không làm gì"); L1-H4 "cần chủ đồng ý, làm sau cùng" (`docs/dac-ta-nghiep-vu/van-hanh-chuoi/BL-30-HOI-TU-LANE-2.md:56,90`). Luôn ghi ngay: mọi `customer_payment`, sale nợ, sale có phần trả bằng hình thức ghi nợ (`payment_methods.is_receivable`, như CONGNO) (`gate.ts:48-64`). **QR không thuộc nhóm này:** đơn TM + QR đủ tiền vẫn bị giữ `SD-HOLD` trừ khi tenant đánh dấu QR là `is_receivable`; định nghĩa "ghi nợ" còn chờ chủ (Q-G6, `gate.ts:50-52`). <!-- [2026-12-26 09:46 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — sửa luật miễn cổng: QR không được miễn, chỉ hình thức ghi nợ --> Silk `sales.pos-store-day-realtime` 0.8.0: spec proposed, implementation partial, R15 chỉ trên `dev`; D-SDRT-1…8 do Võ Hoàng tự quyết 24/12, không phải chủ duyệt. Kiot: 0 dòng về Store Day.
- **Kết luận:** về cơ chế `kiot.sale:` đăng ký được, nhưng phải mở rộng resolver (gộp theo app) vì chỉ có một khe. C-04 (regex khoá app) vẫn mở ([CONFLICTS](CONFLICTS.md) C-19).
- **Việc phải làm:** lane 1 (open-ketoan): resolver gộp nhiều app (`pos:` + `kiot.sale:` + `kiot.sale_return:`), đăng ký sau L1-H4; Kiot: ghi vào ADR-0008 cách hiểu `pending` + `SD-HOLD` (received → closed `da-dong` → transferred → posted) cho máy trạng thái giao. PROPOSED.
- **Cổng mở khoá:** `grep -rn registerStoreDayScope open-ketoan/apps/api/src | grep -v test` từ 0 dòng ⇒ ≥ 1; một test Ketoan với docKey `kiot.sale:<ULID>` nhận `pending` + `SD-HOLD` khi ngày `chua-dong`.
- **Câu cần chủ:** **Q-R0-5** — lane 1 mở resolver theo app, bật cho Kiot chỉ sau UAT? Đề xuất: có, sau L1-H4.

## B07 — Một người ghi cho mỗi shop

- **Tại nguồn:** người ghi hiện tại = module `pos` của Ketoan (React gọi thẳng) + dự phòng WP `POST tgs-pos/v1/fallback-orders` (`open-pos@4fe8adbd:includes/class-tgs-pos-fallback.php`); bridge đẩy `btsoft:<blog>:…` cho WP cũ; POS PHP đã gỡ ([05 §4](05-open-pos-delta-2026-12-26.md)). Ketoan có `bizcity.pos.posting_now_shops` / cờ chế độ (`modules/pos/api/ghi-so.ts:21`) nhưng **không có công tắc "shop này đã chuyển sang Kiot"**. ADR-0010 `legacy → shadow → frozen → kiot` chưa có bảng / mã / test; §4 còn nhắc `kiot_external_ref` đã bị ADR-0004 bỏ; cách tắt module `pos` theo tenant TBD—SOURCE.
- **Kết luận:** cutover P8 phải tắt (a) module `pos` cho tenant/shop và (b) đường fallback WP; không port fallback (ADR-0007, S1).
- **Việc phải làm:** lane 2 + lane 1 (open-ketoan): công tắc theo shop chặn module `pos` nhận đơn mới (trả lỗi có mã); open-kiot: migration `kiot_cutover`, test G28, sửa ADR-0010 §4 sang `entity_links`. PROPOSED.
- **Cổng mở khoá:** `POST /api/v1/m/pos/orders` cho shop đã chuyển trả lỗi có mã (test Ketoan); bảng `kiot_cutover` có trong `db/migrations/02xx`; `grep -c kiot_external_ref docs/adr/ADR-0010-*.md` ⇒ 0.
- **Câu cần chủ:** **Q-R0-10** — công tắc "shop đã chuyển sang Kiot" ở Ketoan: ai làm, ở đâu? Đề xuất: lane 2 + lane 1, trước P8.

## B08 — Khung tri thức (Silk) ở open-pos

- **Tại nguồn:** open-pos có `CLAUDE.md` → `LUAT-TOI-THUONG.md`, `bizcity.app.json`, `docs/canon`, `docs/phases`, `docs/nghiem-thu` (khuôn, không phiếu); **không có** `.github/`, `AGENTS.md`, `docs/silk/`, `LICENSE`. open-pos không có trong `open-ba@9006cca7:library/repos.json`, `tools/sync-sources.mjs` (`SOURCE_REPOS`, dòng 28), `daily-scoreboard.yml`. Platform: gate nhận `domain/**/*.php` + `docs/silk/gate.json` (`bizcity-platform@268df7e6:tools/lib/silk-gate.mjs:18-27`); ký hiệu / library-use / lint chỉ TS/JS. Không có trường "đích kế thừa" / consumer ở receipt intake (`tools/lib/silk-intake-record.mjs:44`), report, frontmatter Silk; không op nào sinh handoff hạ nguồn. `silk.mjs loop` (LL1–LL7) mới hơn pin `70f8f376` ⇒ không gọi được qua `bizcity tool run` ở 0.9.15. UIU-05b ☐, cohort BLOCKED (0/3 contributor).
- **Kết luận:** Kiot không thể ghi `REUSE hoanganh8389/open-pos:<id>` hợp lệ hôm nay (gate ra `REUSE_UNRESOLVED`). Tri thức POS tới Kiot chỉ qua Silk của open-ketoan (`sales.pos-line-money`, `catalog.combo-identity`, `sales.pos-store-day-realtime`) hoặc qua đặc tả trong research.
- **Việc phải làm:** open-ba: thêm open-pos vào `library/repos.json`, `SOURCE_REPOS`, `daily-scoreboard.yml`; open-pos: retrofit `.github/` + `AGENTS.md` + `docs/silk/` chế độ shadow; Platform: trường đích kế thừa (ví dụ `asset_decisions[].targets[]`). PROPOSED.
- **Cổng mở khoá:** `grep -c open-pos open-ba/library/repos.json` từ 0 ⇒ 1; `bizcity tool run silk.find <ý định> --repo ../open-pos` không còn "Repo này chưa có"; `silk.gate` trên PR Kiot có `REUSE hoanganh8389/open-pos:<id>` không ra `REUSE_UNRESOLVED`.
- **Câu cần chủ:** **Q-R0-8** (đưa open-pos vào Open BA + retrofit shadow) — đề xuất: có, shadow trước. **Q-R0-9** (Platform thêm trường đích kế thừa) — đề xuất: thêm vào receipt `asset_decisions[].targets[]` qua PR Platform. Ngoài lề: **Q-R0-7** (route tra trạng thái theo docKey) thuộc khoảng trống intake, xem [04](04-gap-analysis.md) và C-18.

## Tóm tắt

| B-id | Trạng thái | Chặn việc nào (BACKLOG) |
|---|---|---|
| B01 React | PARTIAL (đường đi đã quyết, chưa spike) | P3-2 |
| B02 Ghim lõi | OPEN | P3-2, P4-1…P4-4 (nâng trước), P1-8 (đã bị vượt) |
| B03 Giấy phép | PARTIAL (chủ đã chốt Q11, nguồn chưa có LICENSE) | P0-R5, P3-2 (chép mã) |
| B04 Tiền | OPEN | P4-1 (mapper gửi số), P5 (`kiot.return.*`), P3-3 (bill in số) |
| B05 Thanh toán | RESOLVED-IN-SOURCE (Ketoan + lõi 0.9.15; chờ Kế toán xác nhận) | P4-1, P4-2 |
| B06 Store Day | OPEN | P4-2 (bật gửi thật), P8 |
| B07 Một người ghi | OPEN | P8 |
| B08 Khung Silk open-pos | OPEN | REUSE xuyên repo cho P3-2, P3-3, P5 (không chặn viết mã) |

## Câu bổ sung sau rà chéo
<!-- [2026-12-26 09:46 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — thêm Q-R0-11, Q-R0-12, Q-R0-13 phát hiện khi viết 07, hợp đồng và 08 -->

- **Q-R0-11** (KI-14) Ai duyệt SLO tải cho mốc ERP 10.000 shop (workload, đồng thời, p95, độ trễ hàng đợi, thời gian hồi phục)? Đề xuất: chủ dự án + lane 1 chốt số trước P4-2; không tuyên bố đạt 10k từ test đơn vị.
- **Q-R0-12** (P4-3) Quyền `kiot:ke-toan-gui` và `kiot:cau-hinh-sua` chưa gán cho vai nào (`open-kiot@49cdb73:bizcity.authz.json:114-161`). Đề xuất: gán cho `kiot_quan_ly`, thu ngân không có.
- **Q-R0-13** (B08, Platform) `intake report` loại id có dấu `:` khỏi `knowledge.silks` (`bizcity-platform@268df7e:tools/lib/silk-intake-record.mjs:84`), trong khi M4 xuyên repo đọc version từ chính trường đó (`tools/lib/silk-maturity.mjs:228,236`) ⇒ tái dùng xuyên repo có thể không bao giờ được tính "proven" (đọc mã, CHƯA chạy). Đề xuất: chứng minh bằng ca giả lập rồi mở việc ở bizcity-platform trước khi tính LL6.
