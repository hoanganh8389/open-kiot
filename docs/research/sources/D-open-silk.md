# D — OpenSilk core survey for scaffolding "Open-Kiot 2.0" (TypeScript)

Read-only survey. Sources:
- `OS` = open-silk snapshot of origin/main 74cc12d (2026-12-01), `C:/Users/Admin/AppData/Local/Temp/claude/c98e22e41d3dd174/c51e5008-a609-4800-8d9d-22f61ef3fffc/scratchpad/src/open-silk`
- `CAKE` = `d:/projects/open-cake` @ 89cf459 (main)
- `KT` = open-ketoan snapshot `.../scratchpad/src/open-ketoan`
- `BP` = bizcity-platform snapshot `.../scratchpad/src/bizcity-platform` (standards + checkers)
- `ERPKIT` = `d:/projects/opensilk-erp-kit` @ d9c3311
- GitHub releases checked live with `gh release list -R hoanganh8389/open-silk`.

Status legend: **IT** = implemented + tested (test file in `pnpm test`) · **IU** = implemented, no core test · **DC** = draft contract / partial · **P** = proposed (doc only, no code).

---

## 0. Headline findings (read this first)

1. **There is no `@bizcity/server` package and no `create-app` CLI.** Packages are exactly six: contracts, accounting-contracts, platform, module-sdk, catalog, web-shell (`OS/tools/dong-goi.mjs:23` `PACKAGES = [...]`). `@bizcity/server` is listed as "(S003)" in `OS/docs/ARCHITECTURE.md:20` and as unfinished work item #4 in `OS/docs/KERNEL.md:111` ("`@bizcity/server` + CLI scaffold"). An app wires Fastify itself using platform building blocks (`registerRequestContext`, `registerErrorHandler`, `authPlugin`, `mountActions`) — see `OS/examples/app.mjs:89-122` (the minimal official skeleton) and `CAKE/apps/api/src/server.ts:43-91`.
2. **Pinning = GitHub Release tarball URLs**, no npm registry. Latest release is **v0.7.7** (maintenance line `release/0.7`, zod 3). `main` (74cc12d, version still "0.7.4" in package.json) has already moved to **zod 4.6.7 / kysely 0.28.20 / fastify-type-provider-zod 7** and is **unreleased** (`OS/CHANGELOG.md` "Lưu ý khi nâng — ĐỔI PHỤ THUỘC", `OS/packages/platform/package.json`). A new app must pin a release and match its shared deps exactly: zod 3.25.76 · kysely 0.27.4 · fastify 5.12.8 · fastify-type-provider-zod 4.0.2 (v0.7.7 release notes).
3. **open-cake is not a "golden path" app**: it predates the declarative framework, has its own contracts / action runtime (`CAKE/apps/api/src/runtime.ts`) and is mid-migration onto core `defineAction` via a bridge behind env flag `CAKE_CORE_RUNTIME` (`CAKE/apps/api/src/core-bridge.ts:5-9`). Mirror its **packaging, migration, DB-role, Docker** wiring — but write business code the way `OS/examples/*/module.mjs` does (defineEntity/defineScreen/defineAction).
4. **open-ketoan does NOT consume the release**: it has its own in-repo `@bizcity/platform` 0.1.0, `@bizcity/kernel`, `@bizcity/module-sdk` 1.0.0 (npm workspaces) — `KT/apps/api/package.json:21-24`, `KT/packages/platform/package.json:3`. Its switch to open-silk 0.7.7 is planned, not done (`OS/docs/phases/PHASE-004-CORE-DOC-LAP/60-DANH-GIA-TIEN-DO-TACH.md:12-14`).
5. **opensilk-erp-kit has no app template** — only `opensilk.json` (pins v0.7.0 tarballs **with sha256**) + `tools/opensilk.mjs` (`plan|deps|fetch|verify|install-skill`) + a skill. Useful idea: sha256-pin the tarballs (cake's pnpm-lock has only `resolution: {tarball: …}` with no integrity, `CAKE/pnpm-lock.yaml:401-403`).

---

## 1. Version, packages, release, pinning

| Item | Evidence |
|---|---|
| Root `open-core` version 0.7.4, `packageManager pnpm@9.15.9`, node ≥22.12 | `OS/package.json:4,8,10` |
| All 6 packages at 0.7.4 (R-CORE-1: one version for all, enforced by `tools/kiem-khung.mjs`) | `OS/packages/*/package.json`; `OS/AGENTS.md:41` |
| Packages are `"private": true`; published only as release `.tgz` | `OS/packages/platform/package.json:5`; `OS/tools/dong-goi.mjs:1-5` ("phát hành bằng Release … không cần tổ chức / token; đổi sang registry sau chỉ sửa dòng phiên bản ở app") |
| Pack rewrites inter-`@bizcity/*` deps to URLs of the **same** release and strips the `development` export condition | `OS/tools/dong-goi.mjs:52-68` |
| Platform exports `./*` → `dist/*.js` (subpath imports like `@bizcity/platform/core/actions`) | `OS/packages/platform/package.json:7-13` |
| Install snippet (README) | `OS/README.md:130-138` |
| Release list: v0.7.7 Latest (2026-12-01), 0.7.6, 0.7.5, 0.7.4 … | `gh release list` |
| 0.7.5/0.7.6 broken for open-ketoan; **0.7.7 = the good 0.7 line build**; `main` = zod4, 51 new type errors for ketoan | `OS/docs/phases/PHASE-004-CORE-DOC-LAP/60-DANH-GIA-TIEN-DO-TACH.md:18-28` |
| v0.7.7 shared deps: zod 3.25.76 · kysely 0.27.4 · fastify 5.12.8 · fastify-type-provider-zod 4.0.2; assets: contracts, accounting-contracts, platform, module-sdk, catalog, web-shell | `gh release view v0.7.7` |
| CHANGELOG sections 0.3.0 … 0.7.4 + "Chưa phát hành" (main) | `OS/CHANGELOG.md:3,103,153,…` |
| Stability policy: tag + tgz, app pins by URL; breaking ⇒ forward file + codemod `tools/doi-nguon/` + "Lưu ý khi nâng" | `OS/docs/KERNEL.md:94-104` |
| Stable-to-1.0 surfaces: defineAction/defineListAction, documentSpine+workflow, ports, register*; **defineEntity/defineScreen/defineDocumentScreen/defineModule "đang hình thành" (may change before 1.0)** | `OS/docs/KERNEL.md:63-72`; R-CORE-2 `OS/AGENTS.md:42` |

**open-cake exactly** (`CAKE/apps/api/package.json`, `CAKE/apps/web/package.json`):
```json
// apps/api
"@bizcity/contracts": "https://github.com/hoanganh8389/open-silk/releases/download/v0.7.4/bizcity-contracts-0.7.4.tgz",
"@bizcity/platform":  "https://github.com/hoanganh8389/open-silk/releases/download/v0.7.4/bizcity-platform-0.7.4.tgz",
"fastify": "5.12.8", "kysely": "0.27.4", "pg": "8.13.1", "zod": "3.25.76"
// apps/web
"@bizcity/web-shell": "https://github.com/hoanganh8389/open-silk/releases/download/v0.7.4/bizcity-web-shell-0.7.4.tgz",
"react": "18.3.1", "react-dom": "18.3.1", vite 5.4.11, @vitejs/plugin-react 4.3.3
```
Root: pnpm workspace `packages/*` + `apps/*` (`CAKE/pnpm-workspace.yaml`), TS 5.6.3, vitest 2.1.5, `@types/node 20.17.6` (`CAKE/package.json`). It does **not** use module-sdk or catalog. Imports used (count): `db/client` 22, `core/auth` 11, `core/http` 6, `core/request-context` 5, `core/roles` 4, `core/tracing` 3, `core/security/password` 3, `db/migrate` 2, `core/metrics`, `core/logger`, `core/errors`, `core/actions` 2, `inspect/actions`, `db/types`, `db/site`, `db/paths`, `core/security/tokens`, `core/security/role-assignments`, `core/document-spine`, `core/about`, `config/env`.

---

## 2. App skeleton, manifest, layout, modules, migrations, DB, tenant/RLS

### 2.1 Template / examples
- **No create-app / template in open-silk.** Official skeleton = `OS/examples/` ("đường vàng"): `app.mjs` (build Fastify app: migrations core-then-app, tenant, dev API key, authPlugin, mountActions, route table for web), `server.mjs` (dev-only static server, refuses without `VI_DU_DEV=1`, binds 127.0.0.1), modules `so-tai-san` (23 lines), `don-xin-nghi` (44 lines), `nhan-vien`, `web/` (React UMD + import map, no bundler). `OS/examples/README.md:1-41`. Status **IT**: `OS/packages/web-shell/test/app-mau.test.mjs`, `app-mau-http.test.mjs`. Caveat: examples are not in the pnpm workspace and import `../../packages/platform/dist/...` + `_deps.mjs` hack (`OS/examples/README.md:38`).
- open-ketoan has `KT/templates/starter-module` (for its own stack, not the released core).
- Standard `bizcity_app_skeleton@1` 1.1.0 **Accepted**: folder layout `apps/api` (Fastify+zod), `apps/web` (React 18 + Vite), `packages/contracts`, `packages/<axis>-kernel`, `modules/<key>/`, `db/migrations/NNNN_*.sql`, `tests/conformance/`, `docker/`, `docs/{00-CANON.md,canon/README.md,phases/CLAIMS.md}` — `BP/docs/standard/BIZCITY-APP-SKELETON-v1.md:22-44`. Five questions to answer before coding (append-only ledger, axis ID, used axes, doc_ref types, single ingress) — same file :14-20. Rules R-STD-1..9 (pin core by version, never fork; import contracts not copy; `@bizcity-layer` tag per file; module never imports other module or writes kernel tables; one function = one action `<app>.<entity>.<verb>`; English identifiers, Vietnamese text).

### 2.2 `bizcity.app.json` (`bizcity_app@1`)
Schema `BP/schema/spine/app-manifest.schema.json`: required `schema, id, name, repo, runtime, license, paid, axes, contracts`; optional `public, version, sync{pull_via,push_via,outbox,reconcile}, docs{canon,public}, notes(≤500)`. `axes` = `{owns, uses, replica?, local?}` (each `^[a-z][a-z0-9_]{1,30}$`), `runtime ∈ node-ts|wordpress-php|php|python|other`, contracts `^bizcity_[a-z_]+@N(-draft)?$`. Validated by `BP/tools/spine-check.mjs --manifest` (SC-SPINE-1). Example: `CAKE/bizcity.app.json` (owns contact,touch,document; uses tenant,user,item,uom,branch,partner; replica/local item,uom; sync via open-ketoan). Also cake has `bizcity.authz.json` (`bizcity_authz_manifest@1`) generated by `pnpm authz:manifest`.

### 2.3 Module registration
- **Golden path (examples):** plain ES module exporting `defineEntity` + `defineScreen` + optional `defineAction`; permissions via `registerModulePermissions('vidu', [{ key: 'vidu:duyet-nghi', label, risk }])` (`OS/examples/don-xin-nghi/module.mjs:31`); app collects `Object.values(Entity.actions)` + custom actions + `screensMetaAction, menuMetaAction, aboutMetaAction` and calls `mountActions(app, ACTIONS)` (`OS/examples/app.mjs:31,62`). **IT.**
- `defineAction` (`OS/packages/platform/src/core/actions.ts:369`): id, title, permission, effect read|write, idempotency required|natural|none (write+none throws, :372 STD-ACT-4), sideEffects, zod input/output, `expose: { http: {method,path}, mcp }`, evidence `{objectType, objectId}`, handler(ctx, input) with `ctx.data.tx`, `ctx.tenant.id`, `ctx.actor`, `ctx.can`, `ctx.meta`, `ctx.documents`, `ctx.afterCommit` (0.7.4). **IT** (`actions-runtime.test.mjs`, `action-negative.test.mjs`).
- `defineModule` (`@bizcity/module-sdk`, `OS/packages/module-sdk/src/index.ts:86-142`): manifest, requires {core, modules}, entities, screens, settings, permissions, migrations, lifecycle; `planModules`. module-sdk is the curated facade (defineAction, defineSubscriber, defineHook, Errors, workflow, z, sql, money helpers, `docRef()`). Status: **IU/DC** — "đang hình thành" (`KERNEL.md:69`); test `module-sdk.test.mjs`, `module-lifecycle.test.mjs` exist; open-cake does not use it.
- Ports: `definePort / providePort / ctx.port` for cross-domain calls (`KERNEL.md:68`), test `ports.test.mjs` **IT**.

### 2.4 Migrations
- Runner `runMigrations(log, { sources: [{name, dir}, …], hooks })` merges **all sources and sorts by file name**; same filename in two sources ⇒ abort; each file in its own tx; `schema_migrations` with `source` (`OS/packages/platform/src/db/migrate.ts:10-17,84-97`). Hooks: `beforeApply, afterApply, isApplied, coveredBy, deferred, runLast` (:30-48). `pendingMigrations(pool, {sources})` for readiness. **IT** (`migrate.test.mjs` 13/13 per v0.7.7 notes).
- Core migrations ship inside the platform package: `PLATFORM_MIGRATIONS_DIR` = `packages/platform/db/migrations` (`OS/packages/platform/src/db/paths.ts:30`), currently `0001…0016` (`0001_platform_nen_tang.sql` … `0016_platform_loi_moi_chuyen_chu.sql`). (`OS/migrations/core/` is only a README.)
- **Ordering trap L-06**: app file `0001_app.sql` would run before core `0001`; app must use a number range after core's (`OS/docs/LOI-DA-GAP.md:25`). Ranges in use: core `00xx`, open-cake `01xx` (`CAKE/db/migrations/0101…0109`), @bizcity/catalog `09xx` (`OS/docs/phases/CLAIMS.md:73`), examples `9xxx`. ⇒ Kiot should claim an unused range (e.g. `02xx`–`08xx` or `1xxx`) and register it.
- Migration rules: core migrations add-only; app DB not auto-changed on core upgrade (`KERNEL.md:102`); R-CORE-3 (`AGENTS.md:43`).
- open-cake: `MIGRATION_SOURCES = [{name:'platform', dir: PLATFORM_MIGRATIONS_DIR}, {name:'cake', dir: db/migrations}]`, run by a separate compose job, API only checks `/health/ready` → 503 if pending (`CAKE/apps/api/src/migrate.ts:14-16,47-53`; `server.ts:55-59`).

### 2.5 Kysely / DB / tenancy / RLS
- One shared Kysely `db` + `pool` from `@bizcity/platform/db/client` (`DATABASE_URL`); numeric/int8 stay strings, date stays `YYYY-MM-DD` (`OS/packages/platform/src/db/client.ts:28-35`). App tables typed by declaration merging: `declare module '@bizcity/platform/db/types' { interface AppDatabase { … } }` (`OS/packages/platform/src/db/types.ts:440-474`; used in `CAKE/apps/api/src/db-types.ts:84`). **IT.**
- RLS: every connection does `set_config('bizcity.tenant_id', …)` (+ optional `SET ROLE` via `DB_SET_ROLE`) (`client.ts:59-61`); app tables use `ENABLE` + `FORCE ROW LEVEL SECURITY` + policy `bizcity_tenant_visible(tenant_id)` (function in core `0001_platform_nen_tang.sql:3192`; example `OS/examples/so-tai-san/migrations/9001_vidu_tai_san.sql`). Superuser bypasses RLS ⇒ cake creates a NOLOGIN app role and API runs `DB_SET_ROLE=cake_app` (`CAKE/apps/api/src/migrate.ts:18-30`, `docker-compose.yml` api env). **IT** (`nen-tang.test.mjs`).
- **One DB per app per instance** (`OS/docs/ARCHITECTURE.md:63`); multi-site mode resolves site by Host before auth, 404 `SITE_NOT_FOUND`, schema gate 503 (`OS/packages/platform/src/core/request-context.ts:71-95`; `db/site*.ts`). **IU/IT** (`role-cache-site.test.mjs`).
- Tenant ↔ blog_id 1:1; chain of stores = many tenants; branch/warehouse/department = `branches` tree inside tenant (`OS/AGENTS.md:18`).

---

## 3. Server runtime

| Capability | Where | Status |
|---|---|---|
| Fastify 5.12.8 (dep of platform), app constructs it | `OS/packages/platform/package.json` deps; `OS/examples/app.mjs:110-115` | IT |
| zod type provider must be set for `mountActions` (`setValidatorCompiler/SerializerCompiler`) — L-05 | `OS/examples/app.mjs:111-112`. open-cake doesn't use it and self-registers routes (`CAKE/server.ts:72-75` comment) | IT |
| Request id / correlation: `registerRequestContext` (AsyncLocalStorage; `x-correlation-id` echoed; `x-chi-nhanh` work branch; site by Host in multi mode) | `OS/packages/platform/src/core/request-context.ts:61-95` | IT |
| Error envelope `{ ok:false, error:{code,message,details,requestId} }`: `registerErrorHandler` (`core/http.ts`), `Errors.*`, `AppError` | `core/errors.ts`, `core/http.ts` | IT (`zod-issue-texts.test.mjs`) |
| Auth: `authPlugin` — JWT session or API key (`registerApiKeyResolver({prefix, resolve})`); all `/api/v1/*` and `/mcp` need auth unless route `config.public`; public routes read session optionally (L-01, 0.7.4) | `OS/packages/platform/src/core/auth.ts:368-429` | IT (`api-key-resolver.test.mjs`, `session-state.test.mjs`) — SSO "◐ test SSO ở lõi" (`PROGRESS.md`) |
| Permission registry: core `PERMISSIONS`, `registerModulePermissions(module, [{key:'<m>:<verb>', label, risk}])`, `registerRoles`, `registerApiScopes`, `rolePermissions`, implied perms, `requirePermission(...)` preHandler, document-type perms `registerDocumentType` | `auth.ts:41-165,447`; `core/roles.ts` | IT (`roles.test.mjs`, `authz-manifest.test.mjs`) |
| Idempotency server side: header `Idempotency-Key` 8–128 chars; write+`required` without key ⇒ VALIDATION; row in `action_requests` in the **same tx** as handler; replay with same hash ⇒ stored response + `meta.idempotency:'replayed'`; different input ⇒ `IDEMPOTENCY_CONFLICT`; different actor ⇒ conflict; dry-run `?dryRun=1` not recorded | `OS/packages/platform/src/core/actions.ts:21-23,463-510,751-752` | IT |
| Evidence: `audit_logs` hash chain (`chain_seq, prev_hash, hash`), `meta.receipt` | `0001_platform_nen_tang.sql:17-41`; `core/audit.ts` | IT |
| Observability: pino logger (`core/logger.ts`, `installProcessHandlers`), OTel `initTracing`, metrics `bizcity_actions_total`, Bàn soi `core.inspect.*` (dev only) | `CAKE/server.ts:93-95`; ADR-0006 | IT |
| MCP: actions carry `expose.mcp` and are put in a registry (`registerActions`), but **no `/mcp` JSON-RPC server in core packages** (no `tools/list` anywhere in `platform/src`) | `actions.ts:704-710` | DC |
| `/api/v1/setup/*` + four-step hub setup "belongs to core" (R-CORE-5) — **no such routes in platform/src** | `OS/AGENTS.md:23`; grep empty | P |
| `@bizcity/server` (site-by-Host server, defineAction ⇒ REST+MCP, `/_sites/v1`) | `ARCHITECTURE.md:20`, `KERNEL.md:111` | P |

---

## 4. Entity / View framework

- **`defineEntity`** (`OS/packages/platform/src/entity/entity.ts:173`): classes `config | record | master | replica | document | ledger` (:75); **auto-write (create/update/archive/import) only for `config` and `record`** (`WRITABLE`, :77); other classes must NOT declare `permissions.write` (SC-ENT-1, :202-205) — master ⇒ owner's own actions, document ⇒ documentSpine, ledger ⇒ ledger port. Always generated: `list, export, get, activities, note` (:96, :320). App owns the table (core never creates it, ADR-0001 D2): required columns `id` identity, `tenant_id`, `created_by`, `updated_at`, `archived_at` when `lifecycle:'archive'` (:7-9). Field kinds: `text, code, number, money, bool, enum, date, ref` (:23); options `unique, search, sort, list, aliases, scale, sensitive, valueLabels, pattern, upper, display, to`. Not yet: `extendEntity` storage `meta/extension` partially (`entity-extend.test.mjs` exists), `registerField/Relation/Validator` (:10). **IT** (`entity*.test.mjs`, `screen.test.mjs`) but "đang hình thành" API.
- **Money/number in defineEntity:** input accepts finite number or plain decimal string, `checkDecimal` rejects blank/hex/exponent/over-scale/>15 significant digits; **output JSON is still a JS number** (`entity.ts:116-128`; `decimalFromDb` :235). `money` default scale 2. ADR-0009 (number vs string on the wire) is **Proposed, awaiting owner** (`OS/docs/adr/ADR-0009-so-thap-phan-tren-day.md:5`); list totals `sum(...)::float8` not fixed. KERNEL.md:110 lists "exact decimal/qty" as pre-1.0 work. ⇒ **For retail money/qty, keep columns numeric(18,2)/(18,4) and do arithmetic with `toCents`/strings; do not trust float sums.**
- **`defineScreen`** (`entity/screen.ts:87`): entity, views list|form|detail, searchable, filters, actions (verbs or action defs), bulk, import, export, activities, menu {group,label,order}. Metadata served by `screensMetaAction` / `menuMetaAction` (`screen.ts:196,206`) filtered by caller's permissions. **IT.**
- **`defineDocumentScreen`** (`entity/document-screen.ts:31`): for a `defineDocumentType` with workflow; list via `core.document.list`, detail + activities + document chain + allowed workflow buttons; actions `core.document.detail/.transition/.note`; create must be the app's own action. **IT** (`document-screen.test.mjs`).
- **web-shell** (`OS/packages/web-shell/src`): `ListScreen, FormSheet, DetailScreen, EditForm, ScreenRenderer, DocumentDetail, EntityActivities, MyTasks, NotificationBell, RefPicker` (`components.tsx:30-439`); `slots.tsx` (`SlotRegistry`, `registerSlotWidget`, `Slot`, shell slots `shell:header:trailing`, `shell:footer:before`, per-screen slots `slotId(view, key, pos)`); `field-kinds.ts` (decimal kept as **string**, Vietnamese grouping by string ops, `checkDecimalField`, `registerFieldKind`); `ui-kit` (tokens of `bizcity_ux@1`, `PinDisplay/PinInput`), `footer`, `inspector-bar`, `dashboard`, `authority-*` screens. React 18.3.1 peer, no bundler requirement (ADR-0005). **IT** (`packages/web-shell/test/*.test.mjs`).
- **action-client `createHttpCall(routes, opts)`** — **yes, a NEW Idempotency-Key per call**: default `opts.idempotencyKey ?? (() => crypto.randomUUID())` (`OS/packages/web-shell/src/action-client.ts:56`) and `'idempotency-key': key()` on every write (:62); doc: "một lần bấm = một khoá; app tự đưa khoá khi cần gửi lại đúng khoá cũ" (:15). Consequence: an automatic retry after a network error re-sends with a fresh key ⇒ not deduplicated. For POS checkout, Kiot must pass a key generator bound to the user intent (e.g. per-cart UUID stored with the draft) rather than rely on the default. Route table comes from the app (`examples/app.mjs:66-67`, `/vi-du/tuyen`; cake `/api/v1/system/core-routes`). open-cake's own client does the same (`CAKE/packages/action-client/src/client.ts:52`, `http.ts:38`) but accepts `callOpts.idempotencyKey`.

---

## 5. Document spine, audit, outbox/inbox/delivery, secrets, jobs, money

| Capability | Evidence | Status |
|---|---|---|
| Tables `business_documents`, `document_versions` (`content_hash`), `document_links`, `document_attachments`, `document_sequences`, `document_signatures` (0001) + `document_activities` (0005) | `packages/platform/db/migrations/0001_platform_nen_tang.sql:392,579,723,802,821,887`; `0005…:29` | IT |
| `doc_ref` = `<module>.<type>:<id>`; DB CHECK `^[a-z][a-z0-9-]*\.[a-z][a-z0-9_-]*:[^\s]{1,200}$`; wire form (spine 1.2) `SPINE_DOC_REF_RE` id `[A-Za-z0-9_.:-]{1,200}`; send with `Idempotency-Key = <doc_ref>@<version>` + traceparent | `0001…:418`; `packages/contracts/src/doc-refs.ts:12`, `spine.ts:5-15`; `AGENTS.md:20` | IT (`spine-refs.test.mjs`) |
| `defineDocumentType({type, label, series, workflow | mirror})` — exactly one of workflow (core numbers `<series>-<year>-<n>` and holds status) or mirror (app holds status, calls `mirror()` after each write); `documentSpine.create/update/transition/mirror`; header money + FX frozen when leaving draft; `assertLinesTotal` | `OS/packages/platform/src/core/document-spine.ts:17-60,98,143` | IT (`document-spine.test.mjs`, `workflow.test.mjs`) |
| Workflow YAML `<module>.<type>.workflow.yaml`, `loadWorkflow/parseWorkflow`, 6 status groups | `core/workflow.ts`; module-sdk re-export | IT |
| `audit_logs` hash chain + evidence export | `0001…:17`; `core/audit.ts`, `core/evidence-export.ts` | IT |
| In-process outbox: `emitEvent(trx, …)` → `event_outbox` + one `event_deliveries` per subscriber in caller's tx; `defineSubscriber`, `dispatchOnce`, retry/dead, `replayEvents`, retention 90 d, `tickClock` clock events (Asia/Ho_Chi_Minh), `startEventRuntime(log)` = the only allowed timer (SC-EVT-1) | `core/events.ts:20-22,115-504` | IT (`event-engine-spec.test.mjs`, `documents-events.test.mjs`) |
| Cross-instance delivery (PHASE-002 S002-4): `registerPeer` / `registerOutboundChannel` (lanes, lease, jittered backoff, circuit breaker per target), signed `bizcity_sync@1` inbound `mountSyncInbound` / `receiveDelivery`, `event_inbox` dedupe (same id ⇒ old receipt; same id different body ⇒ 409 + quarantine), mailbox actions (list/open/retry/reopen) | `core/peer-delivery.ts:63-356`, `core/sync-inbound.ts:25-122`, `core/sync-inbox.ts`, `core/sync-mailbox.ts:48-170`; migrations 0012–0015 | **IT for 4a–4e** (checklist ☑ with PRs #123 #128 #130 #139 #142 #143 #151; `peer-delivery.test.mjs`, `peer-circuit.test.mjs`, `sync-inbound.test.mjs`, `sync-mailbox.test.mjs`, `hai-ban-cai.test.mjs`, `ba-ban-cai.test.mjs` — explicitly *fixture* two/three processes + DBs) — `OS/docs/phases/PHASE-002-DONG-DU-LIEU-XUYEN-APP/CHECKLIST.md:12-17` |
| …but parent S002-4 still ☐, **S002-3 changefeed `registerSyncFeed` ☐, S002-5 `core.trace.lookup` ☐, S002-6 ☐, S002-7 (open-cake on shared path) ☐, S002-7b "app declares send/receive via SDK, no own transport" ☐**; acceptance T08, T10, T15, T16, T19, T20 ☐; ADR-0003 status **Proposed** (accepted when `bizcity_sync@1` 0.1 merges + evidence) | same CHECKLIST:11,18-22,31-56; `ADR-0003…md:5` | **DC** — transport works in fixtures; no app uses it in production; no SDK-level declaration yet |
| Secrets: AES-256-GCM envelope per tenant, master key `BIZCITY_SECRETS_KEY`, `registerModuleSecrets`, `secretsFor(conn, …)`, rotate, `secrets:read:<module>` perm; tables `tenant_secret_keys`, `tenant_secrets` (0004) | `core/secrets.ts:2-7,30-311` | **IU** (no secrets test in `platform/test`; PROGRESS "◐ test ở lõi") |
| Jobs / scheduler: only outbox subscribers + `tickClock`; **no `registerJob/registerSchedule`** (grep empty) | `ARCHITECTURE.md:42` (S003-11) | DC (subscribers IT; generic jobs P). Note open-cake uses raw `setInterval` (`CAKE/server.ts:97-101`) — violates SC-EVT-1; don't copy |
| Settings: `registerModuleSettings`, scope ladder `install→site→tenant→branch→user` + `registerSettingScopes`, versioned `setting_values`, `getSetting/setSetting/settingHistory` | `core/settings.ts:97-451` | IT (`nen-tang.test.mjs`, `hooks-w24.test.mjs`) |
| Cache `defineCache` (scoped, ADR-0007) | `cache/cache.ts` | IT (`cache.test.mjs`) |
| Files/attachments: `documents` attachments ≤15 MB on disk (`DATA_DIR`) | `core/documents.ts:47,157-191` | IU (cake keeps own S3 storage) |
| Notifications, activities, tasks (`entity_activities`, `entity_tasks`, `notification_*`) | 0009–0011; `entity/collab.ts`, `core/notify*.ts` | IT (`entity-activities.test.mjs`, `notify-rules.test.mjs`, `collab.test.mjs`) |
| Money helpers (`@bizcity/contracts`): `toCents/fromCents/sumMoney/roundDong/moneyEquals/roundMoney/allocate/schedule/currencyDigits/toBaseAmount`, BASE_CURRENCY VND; decimal: `checkDecimal`, `normalizeDecimal`, `decimalFromDb`, `MONEY_SCALE=2`, `DECIMAL_MAX_DIGITS=15`; invariants `assertLinesTotal/assertBalanced/assertAllocation` | `packages/contracts/src/money.ts:15-144`, `decimal.ts:19-80`; module-sdk re-exports `:55-63` | IT (`decimal.test.mjs`, `money-invariants.test.mjs`, `tools/kiem-tien.mjs`) — money is JS number (≤15 sig digits) by contract `R-MONEY` |

---

## 6. Master data machinery

| Capability | Evidence | Status |
|---|---|---|
| Boundary: core keeps identity contract (`item_id` ULID, versioned codes, smallest UoM, `EntityRef`), invariants MD-1…5, `masterdata` port; **core never creates catalog tables nor SQL-reads `branches/warehouses/items`**; open-ketoan is owner; others keep replicas keyed by `item_id`; proposals = doc `catalog.proposal` | R-CORE-9 `OS/AGENTS.md:26`; ADR-0001, ADR-0002 | IT (contract) |
| `newId(kind)` ULID, `entityLinks` (cross-instance id map, table `entity_links`), `dataAuthority` (table `data_authority`, one owner per axis) | `core/master-data.ts:43-259`; migration 0007 | IT (`master-data.test.mjs`, `masterdata-port.test.mjs`, `ulid-vectors.test.mjs`) |
| Authority switch (freeze ⇒ 4-digit pairing PIN ⇒ accept ⇒ activate; epoch; decline/reissue/follow) as actions `AUTHORITY_ACTIONS` + `DataAuthorityScreen` in web-shell | `entity/authority.ts:40-171`; `core/handover.ts`; migration 0016; `OS/CHANGELOG.md:9-35` | IT on **main only** (0016 + `core.authority.accept {axis,pairingToken}` contract changed after 0.7.4 — **not in v0.7.4 / 0.7.7 release as-is**; 0.7.4 had the older accept contract). `core.authority.records` "chưa có trên main" (`CHANGELOG.md:6`) ⇒ mapping step DC |
| Replica receiver: `syncReceiver` applies one `bizcity_sync@1` page in caller tx: `decideApply` (pure, vectors), `sync_inbox`, `sync_quarantine`, cursor advances in same tx (`sync_cursors`), stop at quarantine, `onApply(tx, tenantId, row, action)` hook to project into app tables | `core/sync/receiver.ts:1-30`; migration 0014; `docs/DONG-BO-PHIA-NHAN.md` | IT (`sync-receiver.test.mjs`, `sync-vectors.test.mjs`, `ban-chieu-thu-ba.test.mjs`) |
| Feed producer (snapshot + cursor) `registerSyncFeed` | S002-3 ☐ | **P** |
| Reconciliation with digest/hash | PROGRESS "Đối soát có băm ☐"; no digest code (grep) | **P** |
| `@bizcity/catalog` — neutral catalog modules for standalone apps (category, item+codes+uom, organization, warehouse, partner), class `master`, migrations `09xx` per part, enable per instance: `catalogModule({instance, parts})`, `catalogMigrationSources(parts)`; "Kế toán không cài gói này" | `OS/packages/catalog/src/index.ts:1-34`, `item.ts:32`, `catalog/migrations/*` | IT (`catalog.test.mjs`, `item-uom.test.mjs`, `don-vi-kho-doi-tac.test.mjs`) — highly relevant for Kiot running standalone |

---

## 7. Conformance / selfcheck an app must pass

| Check | What | Where |
|---|---|---|
| `node <bizcity-platform>/tools/standard-check.mjs --repo <app>` | SC-STD-1 canon pointer (`docs/canon/README.md` → open-hub canon + standard map), SC-STD-2 README/AGENTS(CLAUDE)/CHANGELOG/LICENSE/`docs/phases/CLAIMS.md`/`docs/NO-CHUAN-NEN.md`, SC-STD-3 repo declares its check command (`tests/conformance/selfcheck.mjs` or `test` script), SC-STD-4 "Lõi trước" block in AGENTS.md (`<!-- bizcity:loi-truoc@1 -->`), SC-STD-REL-1 changelog/version, SC-SEC-P1; levels S0–S2 | `BP/tools/standard-check.mjs:1-30`; `BP/docs/standard/BIZCITY-APP-SKELETON-v1.md:94-104` |
| `tools/spine-check.mjs --manifest` | `bizcity.app.json` valid (SC-SPINE-1) | BP |
| `tools/delivery-check.mjs --repo` | **`bizcity_delivery@1` is about acceptance workflow, not data delivery**: `docs/nghiem-thu/` tickets NT-…, `BANG-VIEC`, reviews, `BAN-GIAO.md` (SC-DLV-1..8). Accepted 1.0.0 | `BP/docs/standard/BIZCITY-DELIVERY-v1.md:1-30`; `BP/tools/delivery-check.mjs` |
| `list-check`, `sync-check`, `order-flow-check`, `users-check`, `failure-check` | vectors for `bizcity_list@1`, `bizcity_sync@1`, order flow, users… | `BP/tools/*.mjs` |
| App's own `tests/conformance/selfcheck.mjs` + `baseline.json` (empty) | cake: SC-CAKE-1 append-only triggers, SC-CAKE-6 no channel secrets columns, SC-CAKE-7 every tenant table ENABLE+FORCE RLS… | `CAKE/tests/conformance/selfcheck.mjs:1-40` |
| Core-side matrix: `pnpm run ma-tran -- --cake … --ketoan …` | open-silk compiles/runs real apps against changed core (K-1). Kiot would be added later | `OS/AGENTS.md:52`, `OS/tools/ma-tran-app.mjs` |
| No `pnpm conformance` script exists in open-silk or open-cake (cake: `pnpm selfcheck`) | `OS/package.json` scripts; `CAKE/package.json` | — |

---

## 8. Kernel rules / canon that constrain app design

From `OS/AGENTS.md`, `OS/docs/KERNEL.md`, `OS/docs/ARCHITECTURE.md`, `OS/docs/ECOSYSTEM.md`, BP skeleton standard:

1. **Qty in smallest unit** (ratio 1); `unit/unitQty/unitRatio` display only; qty `numeric(18,4)`, ratio `(18,6)`, money `(18,2)` (`AGENTS.md:17`).
2. **tenant ↔ blog_id 1:1**; store chain = many tenants; branches/warehouses = `branches` tree in tenant (`:18`).
3. `contact_id ↔ partner.code` (SPINE §4); `item_id` ULID immutable (`:19`).
4. **Documents**: `doc_ref <module>.<type>:<id>` + version + content_hash, core's four tables + `document_links`, workflow YAML `<module>.<type>.workflow.yaml`; outbound with `Idempotency-Key = <doc_ref>@<version>` + traceparent (`:20`).
5. Roles, settings, meta/soft records, files, API, MCP, hub four-step setup, cache, inspector: **use core's, don't rebuild** (`:21`); R-CORE-4: missing pillar ⇒ add to core, not app (`:22`); R-CORE-5 setup screens are core's (`:23`).
6. **R-CORE-7**: REST from `defineAction/defineListAction` (`bizcity_list@1`: `q`, `f.<col>.<op>`, `sort`, cursor, export csv/xlsx/json/ndjson), React via web-shell (`:24`).
7. **R-CORE-8**: core owns document infrastructure; app owns document types + business rules; two apps exchange via identity + events + documents, **never read each other's DB** (`:25`).
8. **R-CORE-9**: catalog — core keeps frame, accounting keeps data; replicas by `item_id`; proposals as `catalog.proposal` documents (`:26`).
9. **R-CORE-10 core-first wheel**: before writing anything generic, search core; else path A (PR to core, label `rut-len-loi`), B (`src/core-candidate/` with `@bizcity-core-candidate` header, no hard-coded business strings), C (business). PR template box "Lõi hay app?" (`:27,56-75`).
10. R-CORE-6 agent scope: app declares scope dims via `registerAgentScope` (`:28`).
11. R-PLAT-2: app plugs in only via `register*`, migration `sources`+`hooks`, `AppDatabase` merging (`:36`). R-PLAT-4: R-SIG change stamps `[YYYY-MM-DD HH:MM AM/PM Johnny Chu - Chu Hoàng Anh] <CODE> — …`, no agent/model name, CHANGELOG (`:38`). R-PLAT-6: make implicit state machines explicit as pure functions with vectors (`:40`).
12. KERNEL K-5 **one door**: every write through `defineAction` (validation, permission, idempotency, evidence, events) (`KERNEL.md:54`); K-7 isolation by default (RLS, no site ⇒ no query) (`:56`); K-8 data has an owner, IDs immutable (`:57`); SC-EVT-1 only `startEventRuntime` may own timers (`events.ts:21-22`); SC-ENT-1 no auto-write for master/replica/document/ledger (`entity.ts:202-205`).
13. Skeleton std: one append-only ledger per app with single ingress function; `@bizcity-layer` tag per file; module doesn't import other modules or write kernel tables; action id `<app>.<entity>.<verb>`; English identifiers + Vietnamese messages; destructive CLI needs `--dry-run`; `KẾT LUẬN: PASS/FAIL` + exit code (`BIZCITY-APP-SKELETON-v1.md:14-58,82-87`).
14. Data API: no surface to SQL-read core tables or other app DBs (`KERNEL.md:74`). (open-cake's evidence route reads `audit_logs` directly — `CAKE/server.ts:66-70` — tolerated legacy, not a model.)
15. App migration numbers must sort after core and be unique per source (L-06, D-PLAT-5).

---

## 9. Capability classification (summary)

| Capability | Status |
|---|---|
| Release tarballs, one version for all packages | IT (process) |
| defineAction + idempotency + evidence + mountActions | IT |
| defineListAction / `bizcity_list@1` | IT (`list-action.test.mjs`) |
| defineEntity (config/record auto-write), defineScreen, web-shell List/Form/Detail/ScreenRenderer, slots, field-kinds | IT (API still "forming") |
| defineDocumentType / documentSpine / defineDocumentScreen / workflow YAML | IT |
| defineModule / module-sdk | IU→DC (forming; unused by cake) |
| Auth (JWT/API key), permission registry, roles, RLS, request context | IT (SSO tests ◐) |
| Multi-site per Host | IT/IU |
| Migrations multi-source | IT |
| Outbox + subscribers + clock | IT |
| Cross-app delivery (peer, inbox, quarantine, mailbox, breaker) | IT in fixtures; contract/ADR draft; SDK declaration (S002-7b) P |
| Changefeed producer, reconciliation digest, trace lookup | P |
| Replica receiver (`syncReceiver`) | IT |
| Data authority + handover (PIN) | IT on main, changed after 0.7.4 ⇒ DC for a pinned release |
| @bizcity/catalog neutral master data | IT |
| Secrets | IU |
| Generic jobs/scheduler (`registerJob`) | P |
| MCP server endpoint | DC (registry only) |
| `/api/v1/setup/*` four steps, `@bizcity/server`, CLI scaffold | P |
| Exact decimal on wire (ADR-0009) | P (number ≤15 digits today) |

---

## 10. Recommended minimal scaffold for Open-Kiot 2.0 (mirrors open-cake's real wiring + examples' golden path)

### 10.1 Pin choice
- **Pin v0.7.7** (latest Release; same API as 0.7.4 plus migration-runner fixes `runLast`; zod 3). Alternative: v0.7.4 to be byte-identical with open-cake. Do **not** build on `main` (zod 4, unreleased); plan a separate bump to 0.8 when released (zod 4 changes listed in `OS/CHANGELOG.md` "ĐỔI PHỤ THUỘC").
- Pin all `@bizcity/*` at the same version (R-CORE-1); pin shared deps to the exact versions the release uses; add sha256 of each tgz in a small `opensilk.lock.json` (as ERPKIT does) and verify in CI, since pnpm-lock stores no integrity for URL tarballs.

### 10.2 File tree
```text
open-kiot/
├── bizcity.app.json            # bizcity_app@1 (see 10.4)
├── bizcity.authz.json          # generated (like cake: pnpm authz:manifest)
├── AGENTS.md  CLAUDE.md        # include <!-- bizcity:loi-truoc@1 --> block verbatim (SC-STD-4)
├── README.md  CHANGELOG.md  LICENSE  TRADEMARK.md
├── package.json  pnpm-workspace.yaml  pnpm-lock.yaml  tsconfig.base.json  vitest.config.ts
├── opensilk.lock.json          # url + sha256 per @bizcity tgz (optional, recommended)
├── apps/
│   ├── api/
│   │   ├── package.json  tsconfig.json
│   │   └── src/
│   │       ├── server.ts       # buildApp(): Fastify + zod compilers + registerRequestContext + registerErrorHandler
│   │       │                   #   + register perms/roles + authPlugin + mountActions(ALL_ACTIONS) + health/ready
│   │       ├── migrate.ts      # MIGRATION_SOURCES = [platform, (catalog parts), kiot]; ensureAppRole(kiot_app)
│   │       ├── db-types.ts     # declare module '@bizcity/platform/db/types' { interface AppDatabase {...} }
│   │       ├── authz.ts        # registerModulePermissions('kiot', [...]) / registerRoles
│   │       └── runtime.ts      # startEventRuntime(log) — no setInterval (SC-EVT-1)
│   └── web/                    # React 18 + Vite; createHttpCall(routes,{idempotencyKey: intentKey}); ScreenRenderer
├── modules/
│   ├── pos/                    # sale document type (defineDocumentType workflow or mirror) + checkout defineAction
│   │   ├── module.ts           # defineEntity/defineScreen/defineAction (golden path)
│   │   ├── kiot.sale.workflow.yaml
│   │   └── migrations/02xx_*.sql (or keep all in db/migrations)
│   └── ...                     # price-list (record), shift/cash-drawer (record), promotions (config)
├── packages/
│   ├── contracts/              # kiot-only zod (import base from @bizcity/contracts, never copy — R-STD-2)
│   └── retail-kernel/          # append-only sales ledger + single ingress fn; no HTTP, no SQL
├── db/migrations/              # 0201_kiot_….sql … (range claimed; must sort AFTER core 00xx; not 01xx (cake), not 09xx (catalog))
├── tests/conformance/selfcheck.mjs + baseline.json   # RLS ENABLE+FORCE on every tenant table, append-only triggers, no float money
├── docker/ api.Dockerfile  web.Dockerfile ; docker-compose.yml (db, db-migrate job, api with DB_SET_ROLE=kiot_app, web)
└── docs/ 00-CANON.md  canon/README.md  NO-CHUAN-NEN.md  phases/{README.md,CLAIMS.md}
```

### 10.3 package.json deps (v0.7.7)
```jsonc
// root package.json
{ "name": "open-kiot", "private": true, "type": "module", "license": "GPL-2.0-or-later",
  "packageManager": "pnpm@9.15.9", "engines": { "node": ">=22.12" },
  "scripts": { "test": "vitest run", "typecheck": "…", "selfcheck": "node tests/conformance/selfcheck.mjs" },
  "devDependencies": { "@types/node": "20.17.6", "typescript": "5.6.3", "vitest": "2.1.5" } }

// apps/api/package.json
"dependencies": {
  "@bizcity/contracts":  "https://github.com/hoanganh8389/open-silk/releases/download/v0.7.7/bizcity-contracts-0.7.7.tgz",
  "@bizcity/platform":   "https://github.com/hoanganh8389/open-silk/releases/download/v0.7.7/bizcity-platform-0.7.7.tgz",
  "@bizcity/module-sdk": "https://github.com/hoanganh8389/open-silk/releases/download/v0.7.7/bizcity-module-sdk-0.7.7.tgz",
  "@bizcity/catalog":    "https://github.com/hoanganh8389/open-silk/releases/download/v0.7.7/bizcity-catalog-0.7.7.tgz",   // only if Kiot runs standalone catalog
  "@open-kiot/contracts": "workspace:*", "@open-kiot/retail-kernel": "workspace:*",
  "fastify": "5.12.8", "fastify-type-provider-zod": "4.0.2", "kysely": "0.27.4", "pg": "8.13.1", "zod": "3.25.76" },
"devDependencies": { "@types/pg": "8.11.10" }

// apps/web/package.json
"dependencies": {
  "@bizcity/web-shell": "https://github.com/hoanganh8389/open-silk/releases/download/v0.7.7/bizcity-web-shell-0.7.7.tgz",
  "react": "18.3.1", "react-dom": "18.3.1" },
"devDependencies": { "@vitejs/plugin-react": "4.3.3", "vite": "5.4.11" }
```
`pnpm-workspace.yaml`: `packages: ["packages/*", "apps/*", "modules/*"]`. Upgrade = change version in URLs + reinstall (`--frozen-lockfile` in Docker as cake does, `CAKE/docker/api.Dockerfile:15-20`).

### 10.4 bizcity.app.json sketch
```json
{ "schema": "bizcity_app@1", "id": "open-kiot", "name": "Open Kiot (bán lẻ, bản TypeScript)", "repo": "hoanganh8389/open-kiot",
  "runtime": "node-ts", "license": "GPL-2.0-or-later", "paid": false, "version": "0.1.0",
  "axes": { "owns": ["sale", "document"], "uses": ["tenant", "user", "item", "uom", "branch", "partner", "contact"],
            "replica": ["item", "uom", "partner"], "local": ["item", "uom"] },
  "sync": { "pull_via": "open-ketoan", "push_via": "open-ketoan", "outbox": ["sale"], "reconcile": ["RC-SPINE-item", "RC-SPINE-uom"] },
  "contracts": ["bizcity_spine@1", "bizcity_master_data@1"], "docs": { "canon": "docs/canon/README.md" } }
```
(Axis/contract names for retail must be checked against `BP/docs/standard` before use; `sale` axis is a placeholder.)

### 10.5 Wiring checklist (what to reuse, not rebuild)
- Server bootstrap = `OS/examples/app.mjs:89-122` translated to TS with `@bizcity/platform/…` imports, plus cake's health/ready + `installProcessHandlers` + `initTracing`; replace dev API key with real `authPlugin` session/SSO.
- Writes: only via `defineAction` (`idempotency:'required'`); POS client passes a stable per-intent key; server already dedupes in `action_requests`.
- Catalog: standalone ⇒ `@bizcity/catalog` parts (`catalogModule`, `catalogMigrationSources`); connected ⇒ replica via `syncReceiver` + `onApply`, ownership via `data_authority`. Never create own items/uom tables from scratch.
- Sales documents: `defineDocumentType` (+ `defineDocumentScreen`) with app-owned line tables keyed by `doc_ref`; numbering via core sequences.
- Cross-app (to open-ketoan): `emitEvent` in tx + `registerPeer`; treat as draft (fixture-tested, ADR-0003 Proposed, S002-7b SDK not ready).
- Background: `startEventRuntime` + `defineSubscriber` + clock events; no `setInterval`.
- Money: `numeric(18,2)` / qty `numeric(18,4)` in smallest unit; arithmetic with `toCents` / string decimals; web via `fmtDecimal` (string).
- Generic gaps found while building ⇒ R-CORE-10 path A/B (`src/core-candidate/`).
