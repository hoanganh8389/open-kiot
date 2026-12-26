# Open-Kiot 2.0

<!-- [2026-12-08 12:04 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — owner 2026-12-07: English edition of the README, same eight sections and voice as README.md (Vietnamese stays the primary document) -->

[Tiếng Việt](README.md) · **English**

<!-- [2026-12-14 08:36 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC-CORE — entry for assistants that only get the repo link -->
**Where to start:**

| You want to | Open first |
|---|---|
| Get a **business specification**, flow or mockup: counter sales, shifts, promotions, returns, store day-end | [AI-DOC-TRUOC-KHI-VIET-TAI-LIEU-NGHIEP-VU/](AI-DOC-TRUOC-KHI-VIET-TAI-LIEU-NGHIEP-VU/README.md) (required; 20-section template, [English edition](https://github.com/hoanganh8389/open-silk/blob/main/skills/business-specification/TEMPLATE.md)) |
| Change the code | [AGENTS.md](AGENTS.md) |

No code needed. Paste into ChatGPT or Claude: *"https://github.com/hoanganh8389/open-kiot — research this repo and write a business specification to cash count at shift close, using the repo's 20-section template. Show the flow and mockups, and mark what is missing in red."*

**An open-source point-of-sale (POS) for store chains, built on Open Silk: the till keeps selling when accounting is offline.**

If you have built a POS for a shop, you know the selling screen is the easy part. The hard part is rounding money, a double click that makes two receipts, a till that freezes when the network drops, and a cash drawer that does not match the books at the end of the day. Open-Kiot solves those once, in a shared core, so you write only what is specific to your store. The code and the data stay on your machines, your AI does not burn tokens rebuilding permissions, catalogs and documents, and a shop can install it and sell without waiting for accounting to be connected.

> A standalone retail POS written in TypeScript on the **OpenSilk** core (`@bizcity/*`), PostgreSQL + Kysely, Fastify, React. Open-Kiot owns the store's sales, payments, returns and operating log. `sale` / `sale_return` documents go to **Open-Ketoan** after they are saved; Open-Ketoan is the only place that assigns accounts and posts to the ledger.

<!-- [2026-12-08 12:23 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — bỏ ghi chú nội bộ khỏi README (chủ 2026-12-08) -->
<!-- [2026-12-26 10:44 PM Johnny Chu - Chu Hoàng Anh] P1-R — core 0.9.15 -->
**What runs today:** the API on the Open Silk core 0.9.15, permissions, the money engine, a local catalog and the sales schema, all tested on real PostgreSQL. Next on the [ROADMAP](docs/phases/ROADMAP.md) (Vietnamese): the checkout screen and sending sales documents to Open-Ketoan.

<!-- [2026-12-10 12:45 AM Johnny Chu - Chu Hoàng Anh] RETAIL-KEYWORDS — opensilk-growth registry/keywords.json: retail clusters for this repo (owner retail leadership positioning 2026-12-09) -->
**In a retail chain:** Open-Kiot is the till end of **order-to-ledger**: sell in the store, then post to [open-ketoan](https://github.com/hoanganh8389/open-ketoan), the **open source retail accounting** part of the ecosystem. Checkout and posting to open-ketoan are on the ROADMAP, not running yet.

## The pain, and why Dual Trust

AI can build a sales app very fast. But an app that runs is not necessarily correct about stock, debt, cost of goods and profit.

| Technical Trust · OpenSilk Core | Business Trust · Business Specs + Open-Kế Toán |
| --- | --- |
| Security | Business standards |
| Data integrity | Correct stock figures |
| Permissions | Correct revenue and expenses |
| Transaction safety | Document traceability |
| Upgradability | Ledger reconciliation |
| System recovery | Accounting controls |
| SelfCheck & SelfFix | Basis for tax reports |

<sub>Every check runs in the open: see each one on the [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md).</sub>

A POS is where money touches software most often in a day, so Open-Kiot splits the work clearly:

- **Technical side** comes from the Open Silk core: roles and permissions, per-tenant isolation with row-level security, duplicate-submit protection with `Idempotency-Key`, catalog, documents, and the core version pinned by sha256.
- **Business side:** Kiot owns the till's sales; **Open-Kế Toán is the only place that posts to the ledger**. Money never uses floats, rounding is per line, and tax codes and payment methods follow Open-Kế Toán's shapes from day one, so connecting accounting later does not mean redoing tables.


## How much time you save

Time to a first working version of the main workflow (real persistence, acceptance tests passing):

| Software | From scratch (estimate) | OpenSilk, no skill (target) | OpenSilk + skill (target) |
| --- | --- | --- | --- |
| Business accounting | 4–8 weeks | 1–2 weeks | 1–3 days |
| Inventory management | 2–4 weeks | 3–5 days | 4–8 hours |
| Pawn shop | 3–5 weeks | about 1 week | 1–2 days |
| Fashion and clothing store | 3–6 weeks | about 1 week | 1–2 days |
| CRM and customer care | 2–4 weeks | 3–5 days | 4–8 hours |
| One Excel file into an app | 1–2 weeks | 1–2 days | 1–2 hours |
| One business document into a simple app | 1–2 weeks | about 1 day | 10 minutes |

Not included: staff training, initial data entry, bank/tax/shipping integrations, accountant review, server deployment, safety controls before real operations.

Targets for the first working version of the main workflow, Open Silk's "90%" included. Method and runs: [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks).

Measured in this repo (source: [CHANGELOG](CHANGELOG.md), 2026-12-07): **64 / 64 tests** pass on real PostgreSQL, `selfcheck` PASS, `kiem-loi` PASS (the core's sha256 matches the release).

## Quick start

Run the test suite (money engine, permissions, catalog, sales schema) on real PostgreSQL in three commands. You need Node.js 22.12+ and Docker.

```bash
corepack enable pnpm && pnpm install
docker compose up -d db      # PostgreSQL 16 on 127.0.0.1:55530 (kiot + kiot_test)
pnpm test                    # tests run on kiot_test
```

To open the API and the till configuration screen in a browser, see [Run the API and web](#run-the-api-and-web) below.

## Pillars already in place

| Pillar | Comes from | Status | Where |
| --- | --- | --- | --- |
| API skeleton: standard errors, sign-in, `/health`, `/health/ready`, migrations with a `kiot_app` role that cannot bypass RLS | Open Silk core | shipped | [apps/api](apps/api) |
| Core version pinned by sha256, `pnpm kiem-loi` | Kiot + open-silk releases | shipped | [opensilk.lock.json](opensilk.lock.json) · [tools](tools) |
| 13 `kiot:*` permissions, cashier / manager roles, `bizcity.authz.json` | Open Silk core (`authzManifest`) | shipped | [bizcity.authz.json](bizcity.authz.json) |
| Money engine: bigint, per-line rounding, partial refunds (accounting rule); DM14 pricing | Kiot (`retail-kernel`), tested against open-ketoan's golden examples and the legacy system | shipped | [packages/retail-kernel](packages/retail-kernel) · [ADR-0011](docs/adr/ADR-0011-dong-co-tien.md) · [tests/golden](tests/golden) |
| Local catalog: items, units, warehouses, partners | Open Silk core (`@bizcity/catalog`) | shipped | [apps/api/src/catalog.ts](apps/api/src/catalog.ts) |
| Sales schema: sale, lines, payments, append-only stock moves, RLS | Kiot, documents per the core standard | partial: schema shipped, sale action planned | [modules/ban-hang](modules/ban-hang) |
| Till configuration screen `kiot.quay` | Open Silk core (`defineEntity`, `@bizcity/web-shell`) | shipped | [modules/quay](modules/quay) · [apps/web](apps/web) |
| Single-store checkout (P3), accounting gate sending documents to Open-Kế Toán (P4) | Kiot + open-ketoan contracts | planned | [ROADMAP](docs/phases/ROADMAP.md) |
| Returns, shifts, cash drawer (P5) · orders from Open-Cake (P6) · multi-store (P7) · migration from the legacy system (P8) | | planned | [ROADMAP](docs/phases/ROADMAP.md) |
| Source research, 11 ADRs, golden scenarios | | shipped | [docs/research](docs/research/00-SOURCE-INDEX.md) · [docs/adr](docs/adr) |

## Skills and how to use them

If you want to build a POS system with Claude Code (or Cursor, Codex, Gemini CLI) on a foundation instead of a blank folder, use these:

| Skill | Use it when | Command / sample prompt |
| --- | --- | --- |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | you build sales, stock or purchasing tied to accounting and want the agent to reuse what exists | `node tools/opensilk.mjs install-skill --project ../my-pos`, then ask: "Plan how to reuse OpenSilk's catalog, documents and permissions for my store POS" |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | you want the agent to know what Open Silk has before it writes code | `npx skills add hoanganh8389/opensilk-skills --skill opensilk-start` |
| [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) | your items, prices and stock live in Excel | `npx -y github:hoanganh8389/excel-to-anything extract items.xlsx --out .excel-to-anything` |
| [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) | you have screenshots of the POS you use today and want to rebuild its screens | `npx skills add hoanganh8389/screenshot-to-anything`, then: "Rebuild this checkout screen on OpenSilk from the screenshot" |
| [Clone Everything](https://github.com/hoanganh8389/clone-everything) | you have one page describing how your store sells | `npx skills add hoanganh8389/clone-everything`, then: "Build the app from the business document docs/sales.md" |

## Related repositories

| Repository | Role |
| --- | --- |
| [open-silk](https://github.com/hoanganh8389/open-silk) | the `@bizcity/*` technical core Open-Kiot runs on |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | the accounting ledger, the only place sales / returns are posted |
| [open-cake](https://github.com/hoanganh8389/open-cake) | web CRM, sends order requests to the till (P6) |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | skill kit so agents reuse sales, stock and accounting parts |
| [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks) | evidence for time and token measurements |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | README standard, messaging, keywords |

---

## Technical details

### Invariants

1. **Accounting offline, the till still sells.** A sale is one PostgreSQL transaction (order + lines + payments + stock moves + outbox); documents are sent after commit.
2. **No sale is lost or duplicated.** The dedup key follows the cashier's intent; `docKey@version` is stable; a document received (`pending`) is not the same as posted (`posted`).
3. **Money never uses floats.** `numeric(18,2)` in the database, bigint / decimal strings in code, rounding per line ([ADR-0011](docs/adr/ADR-0011-dong-co-tien.md)).
4. **Every piece of data has one owner.** No cross-database reads; the catalog is `local` or `ketoan` per tenant.
5. **Core first.** Use what OpenSilk already has; contribute to the core when it is missing.

### Read first (documents are in Vietnamese)

| Document | Content |
|---|---|
| [docs/brief/](docs/brief/) | original task brief |
| [docs/research/00-SOURCE-INDEX.md](docs/research/00-SOURCE-INDEX.md) | sources, commits, limits of the evidence |
| [docs/research/02-retail-business-canon.md](docs/research/02-retail-business-canon.md) | retail business rules, with evidence |
| [docs/research/04-gap-analysis.md](docs/research/04-gap-analysis.md) | what OpenSilk / Ketoan / Cake / Setup already cover |
| [docs/adr/](docs/adr/) | ADR-0001…0011 (accepted 2026-12-01) |
| [docs/phases/ROADMAP.md](docs/phases/ROADMAP.md) · [BACKLOG.md](docs/phases/BACKLOG.md) | roadmap P0–P8, PR by PR |
| [docs/HUONG-DAN-DEV.md](docs/HUONG-DAN-DEV.md) | developer handbook |
| [tests/golden/](tests/golden/) | scenarios G01–G30 and golden fixtures |

### Run the API and web

```bash
corepack enable pnpm && pnpm install
docker compose up -d db                 # PostgreSQL 16 on 127.0.0.1:55530 (kiot + kiot_test)
cp .env.example .env                    # change KIOT_DEV_KEY; apps/web/.env.local: VITE_KIOT_DEV_KEY=<same key>
set -a; . ./.env; set +a
env -u DB_SET_ROLE pnpm api:migrate     # migrate + seed run as the database owner, no SET ROLE
env -u DB_SET_ROLE pnpm api:seed        # mock tenant "cua-hang-mau"
pnpm api:dev                            # API http://127.0.0.1:8130 (role kiot_app, RLS on)
pnpm web:dev                            # web http://127.0.0.1:5180 — "Quầy bán" (till configuration)
pnpm test                               # tests on kiot_test (real PostgreSQL)
```

### Checks

```bash
pnpm typecheck
pnpm kiem-loi                                                 # open-silk core pin (opensilk.lock.json) + sha256
pnpm core:link ../open-silk                                   # dev machine: run Kiot on a sibling open-silk checkout; undo: pnpm core:unlink
node tests/conformance/selfcheck.mjs                          # required docs + golden fixtures + ADR-0011 money algorithm
node ../bizcity-platform/tools/standard-check.mjs --repo .    # repo layout
node ../bizcity-platform/tools/spine-check.mjs --manifest bizcity.app.json
node ../bizcity-platform/tools/users-check.mjs --repo .       # permissions / roles (bizcity.authz.json)
```

### License

GPL-2.0-or-later, see [LICENSE](LICENSE).

---

## [Clone Everything](https://github.com/hoanganh8389/clone-everything)

<!-- [2026-12-22 02:28 PM Johnny Chu - Chu Hoàng Anh] KSN — chủ 2026-12-22: "10 phút" / "90% đã xong" là tuyên bố, bỏ (target) / (mục tiêu) -->
**Start with 90% done.**

One Business Document. One App. 10 Minutes.

- 90% of the foundation ready (target).
- Focus on your unique business logic.
- Build with trust.
- Connect applications by design.
- Own your code. Own your data.

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

⭐ [Star OpenSilk on GitHub](https://github.com/hoanganh8389/open-silk) · [Report an issue](https://github.com/hoanganh8389/open-kiot/issues) — Built in the open by the OpenSilk maintainers.

<sub>The 90% figure is a design target, not a measured result.</sub>

**Contact · Liên hệ:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)

<!-- bizcity:silk-value:start -->
## Business capabilities and Silk Threads

No Silk Thread yet and no capability inventory: the number of capabilities is UNKNOWN, not zero.

**Efficiency:** not measured. Thread counts say nothing about token or cost savings.
<!-- bizcity:silk-value:end -->
