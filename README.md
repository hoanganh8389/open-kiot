# Open-Kiot 2.0

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] INIT — repo Open-Kiot bản TypeScript trên OpenSilk; giai đoạn P0 (kiểm kê nguồn, chưa có mã ứng dụng). -->
<!-- [2026-12-08 12:04 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — chủ 2026-12-07: viết lại theo chuẩn tám mục (opensilk-growth docs/README-STANDARD.vi.md), giọng anh em dev; "Bất biến" và phần kỹ thuật dời xuống sau mục 7; thêm bản tiếng Anh README.en.md -->

**Tiếng Việt** · [English](README.en.md)

<!-- [2026-12-14 08:36 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC-CORE — trợ lý AI chỉ nhận link gốc vẫn thấy trang dẫn -->
**Mở gì trước theo việc cần làm:**

| Việc cần làm | Mở trước |
|---|---|
| Viết **tài liệu nghiệp vụ**, đặc tả, flow, mockup: bán tại quầy, ca bán, khuyến mại, trả hàng, cuối ngày cửa hàng | [AI-DOC-TRUOC-KHI-VIET-TAI-LIEU-NGHIEP-VU/](AI-DOC-TRUOC-KHI-VIET-TAI-LIEU-NGHIEP-VU/README.md) (bắt buộc, có khuôn 20 mục) |
| Sửa mã, viết module | [AGENTS.md](AGENTS.md) |

Không cần biết code. Dán vào ChatGPT hoặc Claude: *"https://github.com/hoanganh8389/open-kiot — Research repo này để tạo tài liệu nghiệp vụ đối chiếu tiền két cuối ca, theo khuôn 20 mục của repo. Thể hiện flow và mockup, bôi đỏ phần cần bổ sung."*

<!-- [2026-12-08 12:04 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 1: mở đầu nói với anh em dev -->
**Phần mềm bán hàng (POS) mã nguồn mở cho chuỗi cửa hàng, viết trên Open Silk: kế toán tắt, quầy vẫn bán.**

Anh em dev làm POS cho cửa hàng đều biết: viết màn bán thì nhanh, cái khó là tiền lẻ làm tròn, bấm hai lần ra hai hoá đơn, mất mạng thì quầy đứng, cuối ngày tiền két không khớp sổ. Open-Kiot giải mấy chuyện đó một lần trong lõi chung, để anh em chỉ viết phần riêng của cửa hàng mình. Mã và dữ liệu nằm trên máy của anh em, AI không phải tốn token dựng lại quyền, danh mục, chứng từ, và một shop cài lên là bán được, không cần chờ nối kế toán.

> Phần mềm bán lẻ (POS) độc lập viết bằng TypeScript trên lõi **OpenSilk** (`@bizcity/*`), PostgreSQL + Kysely, Fastify, React. Open-Kiot làm chủ giao dịch bán, thanh toán, trả hàng và sổ vận hành của cửa hàng. Chứng từ `sale` / `sale_return` gửi sang **Open-Ketoan** sau khi đã lưu; Open-Ketoan là nơi duy nhất định khoản và ghi sổ.

<!-- [2026-12-08 12:23 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — bỏ ghi chú nội bộ khỏi README (chủ 2026-12-08) -->
<!-- [2026-12-26 10:44 PM Johnny Chu - Chu Hoàng Anh] P1-R — lõi 0.9.15 -->
**Đã chạy hôm nay:** khung API trên lõi Open Silk 0.9.15, quyền, động cơ tiền, danh mục cục bộ và lược đồ bán, đều kiểm trên PostgreSQL thật. Tiếp theo trên [ROADMAP](docs/phases/ROADMAP.md): màn thanh toán và gửi chứng từ bán sang Open-Ketoan.

<!-- [2026-12-10 12:45 AM Johnny Chu - Chu Hoàng Anh] RETAIL-KEYWORDS — opensilk-growth registry/keywords.json: retail clusters for this repo (owner retail leadership positioning 2026-12-09) -->
**Trong chuỗi bán lẻ:** Open-Kiot là đầu quầy của luồng **từ đơn hàng đến sổ cái** (order-to-ledger): bán ở cửa hàng, rồi ghi sổ vào [open-ketoan](https://github.com/hoanganh8389/open-ketoan), phần **kế toán bán lẻ mã nguồn mở** (open source retail accounting) của hệ sinh thái. Màn thanh toán và việc ghi sổ sang open-ketoan đang trên ROADMAP, chưa chạy.

<!-- opensilk:campaign:start -->
<p align="center"><a href="https://github.com/hoanganh8389/awesome-kill-saas"><img src="https://raw.githubusercontent.com/hoanganh8389/opensilk-growth/main/brand/kill-saas-now.svg" alt="KILL SAAS NOW. 10 minutes. 90% done. If you want." width="720"></a></p>

**KILL SAAS NOW. 10 minutes. 90% done. If you want.**

**Kill one SaaS. Own your business.**

- **Own your customers** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Own your sales** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Own your numbers** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Own your technology** — [OpenSilk](https://github.com/hoanganh8389/open-silk).

**This repo: Kill Retail SaaS. Own Your Sales.**

<sub>Kill means ending a subscription by choice, after you migrate, back up and accept the result. Keep your SaaS if it is the right choice.</sub>
<!-- opensilk:campaign:end -->

<!-- opensilk:value:start -->
> **AI has intelligence. Silks give it experience.**
>
> **Agent Less. Build More.** Why pay AI to solve the same problem twice?
>
> - **Less Rebuilding:** reuse the OpenSilk foundation.
> - **Less Rewriting:** reuse capabilities from Open BA.
> - **Less Rediscovery:** reuse business knowledge through Silk Threads.
>
> **This repo — Less Rediscovery:** retail pricing and store selling rules.
>
> [Try AgentLess Skill](https://github.com/hoanganh8389/agentless-skill#quick-start) · [OpenSilk](https://github.com/hoanganh8389/open-silk) · [Open BA](https://bizcity.vn/open-library/) · [See the benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks/blob/main/BENCHMARKS.md)
>
> **OpenSilk — The open-source Neuralese framework for accumulating real-world business expertise for AI-built, accounting-connected software.** Open Neuralese, our open semantic standard for helping AI agents find and reuse business knowledge and capabilities, is a draft today. Correct books. Your own data.
<!-- opensilk:value:end -->

## Nỗi đau và vì sao Dual Trust
<!-- [2026-12-08 12:04 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 2: bảng hai trục trích nguyên văn opensilk-growth brand/messaging.json › dualTrust.vi; vai của open-kiot theo docs/phases/ROADMAP.md (S-1…S-6) và ADR-0008, ADR-0011 -->

AI hiện nay có thể tạo ra một ứng dụng bán hàng rất nhanh. Nhưng ứng dụng chạy được chưa chắc đã tính đúng tồn kho, công nợ, giá vốn và lợi nhuận.

| Technical Trust · OpenSilk Core | Business Trust · Business Specs + Open-Kế Toán |
| --- | --- |
| Bảo mật | Chuẩn nghiệp vụ |
| Toàn vẹn dữ liệu | Đúng số liệu tồn kho |
| Phân quyền | Đúng doanh thu, chi phí |
| An toàn giao dịch | Truy vết chứng từ |
| Khả năng nâng cấp | Đối soát sổ sách |
| Khôi phục hệ thống | Kiểm soát kế toán |
| SelfCheck & SelfFix | Căn cứ báo cáo thuế |

<sub>Mọi phép kiểm đều chạy công khai, anh em xem từng cái trên [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md).</sub>

POS là chỗ tiền chạm phần mềm nhiều nhất trong ngày, nên Open-Kiot chia việc rõ:

- **Trục kỹ thuật** lấy từ lõi Open Silk: quyền và vai, tách dữ liệu theo đơn vị bằng RLS, chống gửi lặp theo `Idempotency-Key`, danh mục, chứng từ, ghim bản lõi bằng sha256.
- **Trục nghiệp vụ:** Kiot giữ giao dịch bán của quầy; **Open-Kế Toán là nơi duy nhất ghi sổ**. Tiền không dùng số thực, làm tròn từng dòng, mã thuế và phương thức thanh toán đúng khuôn của Open-Kế Toán ngay từ đầu, nên nối kế toán sau không phải làm lại bảng.


## Tiết kiệm được bao nhiêu
<!-- [2026-12-08 12:04 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 3: bảng thời gian trích opensilk-growth docs/POSITIONING.vi.md (timeTargets), số đo có ngày + nguồn -->

Thời gian tới bản chạy được đầu tiên của quy trình chính (lưu dữ liệu thật, test nghiệm thu qua):

| Loại phần mềm | Từ đầu (ước tính) | OpenSilk, chưa dùng skill (mục tiêu) | OpenSilk + skill (mục tiêu) |
| --- | --- | --- | --- |
| Kế toán doanh nghiệp | 4–8 tuần | 1–2 tuần | 1–3 ngày |
| Quản lý kho | 2–4 tuần | 3–5 ngày | 4–8 giờ |
| Cửa hàng cầm đồ | 3–5 tuần | khoảng 1 tuần | 1–2 ngày |
| Cửa hàng thời trang, quần áo | 3–6 tuần | khoảng 1 tuần | 1–2 ngày |
| CRM chăm sóc khách hàng | 2–4 tuần | 3–5 ngày | 4–8 giờ |
| Một file Excel thành ứng dụng | 1–2 tuần | 1–2 ngày | 1–2 giờ |
| Một tài liệu nghiệp vụ thành ứng dụng đơn giản | 1–2 tuần | khoảng 1 ngày | 10 phút |

Không gồm: đào tạo nhân viên, nhập dữ liệu ban đầu, tích hợp ngân hàng/thuế/vận chuyển, rà soát của kế toán viên, triển khai máy chủ, kiểm soát an toàn trước khi vận hành thật.

Mục tiêu cho bản chạy được đầu tiên của luồng chính, kể cả con số "90%" của Open Silk. Phương pháp và các lượt chạy: [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks).

Số đo thật của repo này (nguồn: [CHANGELOG](CHANGELOG.md), 2026-12-07): **64 / 64 test** đạt trên PostgreSQL thật, `selfcheck` PASS, `kiem-loi` PASS (sha256 của lõi khớp bản phát hành).

<!-- opensilk:scoreboard:start -->
## Vision and scoreboard for AI-built business applications

**Vision:** Anyone can build and own trustworthy software with AI.

**Mission:** Democratize ownership of technology, data and business operations, so people and AI can build, use, replace and upgrade applications independently as one continuous, trusted, self-owned system.

**North Star:** Time and cost to turn a business intent into a correct, safe, verifiable and maintainable result, not lines of code generated.

| North Star metric | D90 target | D365 target |
| --- | ---: | ---: |
| PE03 · Cost per accepted app reduction | ≥ 40 % | ≥ 60 % |
| PE04 · Time to trusted app reduction | ≥ 50 % | ≥ 70 % |
| AD11 · Organic agent selection rate | ≥ 15 % | ≥ 35 % |
| BR03 · Business reuse rate | ≥ 40 % | ≥ 65 % |
| FW01 · Verified learning conversion | ≥ 75 % | ≥ 95 % |
| FW03 · Known error recurrence | ≤ 15 / 1000 runs | ≤ 4 / 1000 runs |
| TR08 · Context continuity task success | ≥ 90 % | ≥ 98 % |
| AP01 · Repeat adoption | ≥ 35 % | ≥ 60 % |
| AP03 · Verified cross-app agent task rate | ≥ 90 % | ≥ 98 % |

<sub>D90 and D365 targets. Live status, evidence and all 59 metrics: [OpenSilk Agent Adoption Scoreboard](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.md) · strategy: [Bizcity Agent-Centric](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md).</sub>
<!-- opensilk:scoreboard:end -->

## Chạy thử nhanh
<!-- [2026-12-08 12:04 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 4: ba lệnh có thật trong package.json / docker-compose.yml; chạy bộ test trên PostgreSQL thật -->

Chạy bộ test (động cơ tiền, quyền, danh mục, lược đồ bán) trên PostgreSQL thật bằng ba lệnh. Cần Node.js 22.12+ và Docker.

```bash
corepack enable pnpm && pnpm install
docker compose up -d db      # PostgreSQL 16 ở 127.0.0.1:55530 (kiot + kiot_test)
pnpm test                    # test chạy trên kiot_test
```

Muốn mở API và màn cấu hình quầy trên trình duyệt: xem [Chạy API và web](#chạy-api-và-web) bên dưới.

## Trụ cột đã có
<!-- [2026-12-08 12:04 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 5: trạng thái theo CHANGELOG.md và docs/phases/ROADMAP.md; ghi rõ cái dùng lại từ Open Silk / open-ketoan -->

| Trụ cột | Lấy từ | Trạng thái | Ở đâu |
| --- | --- | --- | --- |
| Khung API: lỗi chuẩn, đăng nhập, `/health`, `/health/ready`, migrate với vai `kiot_app` không vượt RLS | lõi Open Silk | có | [apps/api](apps/api) |
| Ghim bản lõi bằng sha256, `pnpm kiem-loi` | Kiot + bản phát hành open-silk | có | [opensilk.lock.json](opensilk.lock.json) · [tools](tools) |
| 13 quyền `kiot:*`, vai thu ngân / quản lý, `bizcity.authz.json` | lõi Open Silk (`authzManifest`) | có | [bizcity.authz.json](bizcity.authz.json) |
| Động cơ tiền: bigint, làm tròn từng dòng, hoàn từng phần (luật Kế toán); giá DM14 | Kiot (`retail-kernel`), test theo ví dụ vàng của open-ketoan và hệ cũ | có | [packages/retail-kernel](packages/retail-kernel) · [ADR-0011](docs/adr/ADR-0011-dong-co-tien.md) · [tests/golden](tests/golden) |
| Danh mục cục bộ: hàng, ĐVT, kho, đối tác | lõi Open Silk (`@bizcity/catalog`) | có | [apps/api/src/catalog.ts](apps/api/src/catalog.ts) |
| Lược đồ bán: đơn, dòng, thanh toán, chuyển động kho chỉ thêm, RLS | Kiot, chứng từ theo chuẩn lõi | một phần: đã có lược đồ, action bán dự kiến | [modules/ban-hang](modules/ban-hang) |
| Màn cấu hình quầy `kiot.quay` | lõi Open Silk (`defineEntity`, `@bizcity/web-shell`) | có | [modules/quay](modules/quay) · [apps/web](apps/web) |
| Thanh toán một cửa hàng (P3), cổng kế toán gửi chứng từ sang Open-Kế Toán (P4) | Kiot + hợp đồng open-ketoan | dự kiến | [ROADMAP](docs/phases/ROADMAP.md) |
| Trả hàng, ca, két (P5) · đơn từ Open-Cake (P6) · nhiều shop (P7) · chuyển đổi từ hệ cũ (P8) | | dự kiến | [ROADMAP](docs/phases/ROADMAP.md) |
| Nghiên cứu nguồn, 11 ADR, kịch bản vàng | | có | [docs/research](docs/research/00-SOURCE-INDEX.md) · [docs/adr](docs/adr) |

## Skill đi kèm và cách dùng
<!-- [2026-12-08 12:04 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 6: skill công khai, lệnh cài lấy từ README của từng repo -->

Anh em muốn *build a POS system with Claude Code* (hay Cursor, Codex, Gemini CLI) trên nền có sẵn thay vì từ thư mục trống thì dùng các skill này:

| Skill | Dùng khi | Lệnh / prompt mẫu |
| --- | --- | --- |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | anh em làm bán hàng, kho, mua hàng nối kế toán và muốn AI dùng lại cái đã có | `node tools/opensilk.mjs install-skill --project ../my-pos` rồi hỏi agent: "Lập kế hoạch dùng lại danh mục, chứng từ, quyền của OpenSilk cho POS cửa hàng của tôi" |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | anh em muốn agent biết Open Silk có gì trước khi viết mã | `npx skills add hoanganh8389/opensilk-skills --skill opensilk-start` |
| [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) | bảng hàng hoá, giá, tồn kho đang nằm trong Excel | `npx -y github:hoanganh8389/excel-to-anything extract hang-hoa.xlsx --out .excel-to-anything` |
| [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) | anh em có ảnh chụp phần mềm bán hàng đang dùng và muốn dựng lại màn | `npx skills add hoanganh8389/screenshot-to-anything` rồi: "Dựng lại màn bán hàng theo ảnh chụp này trên OpenSilk" |
| [Clone Everything](https://github.com/hoanganh8389/clone-everything) | anh em có một trang mô tả quy trình bán của cửa hàng | `npx skills add hoanganh8389/clone-everything` rồi: "Dựng ứng dụng từ tài liệu nghiệp vụ docs/ban-hang.md" |

## Các repo liên quan
<!-- [2026-12-08 12:04 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 7: profile core không có khối ecosystem, bảng tay, chỉ repo công khai -->

| Repo | Vai |
| --- | --- |
| [open-silk](https://github.com/hoanganh8389/open-silk) | lõi kỹ thuật `@bizcity/*` mà Open-Kiot chạy trên |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | sổ kế toán, nơi duy nhất ghi sổ chứng từ bán / trả |
| [open-cake](https://github.com/hoanganh8389/open-cake) | CRM web, gửi yêu cầu đặt hàng sang quầy (P6) |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | bộ skill để agent dùng lại phần bán hàng, kho, kế toán |
| [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks) | bằng chứng đo thời gian và token |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | chuẩn README, thông điệp, từ khoá |

---

## Phần kỹ thuật

### Bất biến

1. **Kế toán tắt, quầy vẫn bán.** Bán = một transaction PostgreSQL (đơn + dòng + thanh toán + chuyển động kho + outbox); gửi chứng từ sau commit.
2. **Một giao dịch không mất, không nhân đôi.** Khoá chống trùng theo ý định người bấm; `docKey@version` ổn định; nhận chứng từ (`pending`) khác ghi sổ (`posted`).
3. **Tiền không dùng float.** `numeric(18,2)` trong DB, bigint / chuỗi thập phân trong mã, làm tròn từng dòng ([ADR-0011](docs/adr/ADR-0011-dong-co-tien.md)).
4. **Mỗi dữ liệu một chủ.** Không đọc DB chéo; danh mục `local` hoặc `ketoan` theo từng tenant.
5. **Lõi trước.** Dùng năng lực có sẵn của OpenSilk; thiếu thì đóng góp lên lõi.

### Đọc gì trước

| Tài liệu | Nội dung |
|---|---|
| [docs/brief/](docs/brief/) | Brief nhiệm vụ gốc |
| [docs/research/00-SOURCE-INDEX.md](docs/research/00-SOURCE-INDEX.md) | Nguồn, commit, giới hạn bằng chứng |
| [docs/research/01-legacy-source-inventory.md](docs/research/01-legacy-source-inventory.md) | Hệ cũ đang chạy thế nào (khác brief ở điểm nào) |
| [docs/research/02-retail-business-canon.md](docs/research/02-retail-business-canon.md) | Luật nghiệp vụ bán lẻ, có bằng chứng |
| [docs/research/03-react-reuse-matrix.md](docs/research/03-react-reuse-matrix.md) | Tái dùng React POS |
| [docs/research/04-gap-analysis.md](docs/research/04-gap-analysis.md) | OpenSilk / Ketoan / Cake / Setup đáp ứng gì |
| [docs/research/CONFLICTS.md](docs/research/CONFLICTS.md) | Mâu thuẫn và đề xuất xử lý |
| [docs/adr/](docs/adr/) | ADR-0001…0011 (Chấp nhận 2026-12-01) |
| [docs/phases/CAU-HOI-P0.md](docs/phases/CAU-HOI-P0.md) | **15 câu hỏi chốt P0**, mỗi câu có phương án và đề xuất |
| [docs/phases/ROADMAP.md](docs/phases/ROADMAP.md) · [BACKLOG.md](docs/phases/BACKLOG.md) | Lộ trình P0–P8, từng PR |
| [tests/golden/](tests/golden/) | Kịch bản G01–G30 và fixture vàng |

### Bắt đầu làm

Anh em dev đọc **[docs/HUONG-DAN-DEV.md](docs/HUONG-DAN-DEV.md)** rồi nhận việc ở [BACKLOG §Việc sẵn nhận](docs/phases/BACKLOG.md).

### Chạy API và web

```bash
corepack enable pnpm && pnpm install
docker compose up -d db                 # PostgreSQL 16 ở 127.0.0.1:55530 (kiot + kiot_test)
cp .env.example .env                    # đổi KIOT_DEV_KEY; apps/web/.env.local: VITE_KIOT_DEV_KEY=<cùng khoá>
set -a; . ./.env; set +a
env -u DB_SET_ROLE pnpm api:migrate     # migrate + seed chạy bằng chủ CSDL, không SET ROLE
env -u DB_SET_ROLE pnpm api:seed        # đơn vị giả lập "cua-hang-mau"
pnpm api:dev                            # API http://127.0.0.1:8130 (vai kiot_app, RLS bật)
pnpm web:dev                            # web http://127.0.0.1:5180 — màn "Quầy bán" (cấu hình quầy)
pnpm test                               # test trên kiot_test (PostgreSQL thật)
```

### Kiểm

```bash
pnpm typecheck
pnpm kiem-loi                                                 # ghim lõi open-silk (opensilk.lock.json) + sha256
pnpm core:link ../open-silk                                   # máy dev: chạy Kiot trên bản open-silk cạnh bên (bizcity dev link-core); trả: pnpm core:unlink
node tests/conformance/selfcheck.mjs                          # tài liệu bắt buộc + fixture vàng + thuật toán tiền ADR-0011
node ../bizcity-platform/tools/standard-check.mjs --repo .    # khuôn repo
node ../bizcity-platform/tools/spine-check.mjs --manifest bizcity.app.json
node ../bizcity-platform/tools/users-check.mjs --repo .       # quyền / vai (bizcity.authz.json)
```

### Giấy phép

GPL-2.0-or-later — xem [LICENSE](LICENSE).

<!-- bizcity:silk-value:start -->
## Nghiệp vụ và Silk Thread

Tri thức nghiệp vụ của repo được lập chỉ mục theo Silk ID: quy tắc, mã, test, bằng chứng.

| Chỉ số | Số |
|---|---:|
| Silk ID đã lập chỉ mục | 3 |
| Đã hiện thực (khai theo nguồn) | 1 |
| Hiện thực một phần | 2 |
| Mới có đặc tả | 0 |
| Có báo cáo kiểm thử (tài liệu ghi) | 1 |
| Kiểm chứng bằng run_id | 0 |
| Đã nghiệm thu | 0 |
| Đã giải quyết (kiểm chứng + nghiệm thu) | 0 |

| Silk ID | Nghiệp vụ | Mã | Kiểm | Nghiệm thu |
|---|---|---|---|---|
| [retail.counter-scope](docs/silk/retail.counter-scope.silk.md) | Quầy bán theo chi nhánh và người đứng quầy | partial | none | not-recorded |
| [retail.line-money](docs/silk/retail.line-money.silk.md) | Tiền dòng bán lẻ và hoàn tiền từng phần | implemented | reported | not-recorded |
| [retail.store-cutover](docs/silk/retail.store-cutover.silk.md) | Một người ghi theo cửa hàng khi chuyển từ Open POS | partial | none | not-recorded |

[Danh mục đầy đủ](docs/silk/README.md) · [Index cho máy](docs/silk/index.json)

**Hiệu quả:** chưa đo. Không suy ra tiết kiệm token hay chi phí từ số sợi.
<!-- bizcity:silk-value:end -->

<!-- opensilk:footer:start -->
---

## [KILL SAAS NOW](https://github.com/hoanganh8389/awesome-kill-saas)

**10 minutes. 90% done. If you want.**

Kill one SaaS. Own your business.

- **Own your customers** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Own your sales** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Own your numbers** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Own your technology** — [OpenSilk](https://github.com/hoanganh8389/open-silk).

Start with 90% done. Aim for up to 90% fewer AI tokens.

Tools of the campaign: [Clone Everything](https://github.com/hoanganh8389/clone-everything) · [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) · [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) · [HTML to Anything](https://github.com/hoanganh8389/html-to-anything) · [AgentLess](https://github.com/hoanganh8389/agentless-skill).

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

⭐ [Star OpenSilk on GitHub](https://github.com/hoanganh8389/open-silk) · [Report an issue](https://github.com/hoanganh8389/open-kiot/issues) — Built in the open by the OpenSilk maintainers.

## [Bỏ SaaS chỉ trong 10 phút](https://github.com/hoanganh8389/awesome-kill-saas)

**90% đã xong, nếu bạn muốn.**

Bỏ một SaaS. Làm chủ doanh nghiệp của bạn.

- **Sở hữu khách hàng** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Sở hữu bán hàng** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Sở hữu số liệu** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Sở hữu công nghệ** — [OpenSilk](https://github.com/hoanganh8389/open-silk).

Bắt đầu với 90% đã làm sẵn. Hướng tới giảm đến 90% token AI.

Công cụ của chiến dịch: [Clone Everything](https://github.com/hoanganh8389/clone-everything) · [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) · [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) · [HTML to Anything](https://github.com/hoanganh8389/html-to-anything) · [AgentLess](https://github.com/hoanganh8389/agentless-skill).

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

⭐ [Star OpenSilk trên GitHub](https://github.com/hoanganh8389/open-silk) · [Báo lỗi](https://github.com/hoanganh8389/open-kiot/issues) — Được xây dựng công khai bởi nhóm OpenSilk.
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Contact · Liên hệ:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
