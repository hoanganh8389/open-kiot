# E — Open-Ketoan API, Bizcity standards, OKT program, Open-Cake order_request
Research for Open-Kiot 2.0 (TypeScript POS). Read-only. Snapshots:
- `OK` = `scratchpad/src/open-ketoan` (origin/main bc8fa950)
- `PL` = `scratchpad/src/bizcity-platform` (9db07f6)
- `OS` = `scratchpad/src/bizcity-open-setup` (f6eb063)
- `CK` = `d:/projects/open-cake` (89cf459)

Classification tags: **[impl+test]** implemented and covered by a test · **[impl]** implemented, no test seen ·
**[contract]** accepted/stable written contract · **[draft]** draft/proposed status in the doc · **[proposed]** planned, no code.

---

## 1. Open-Ketoan intake API (sale / sale_return)

### 1.1 Transport, auth, scopes
| Item | Source | Class |
|---|---|---|
| Base `https://<host>/api/v1`, JSON UTF-8 | OK docs/api/01-quy-uoc.md:7,10 | contract |
| Auth for integrations: header `X-Api-Key: <key>`; one key = one tenant (đơn vị); documents land in the key's tenant | 01-quy-uoc.md:8; code OK packages/platform/src/core/auth.ts:288-312 (`resolveAuth`, key must be >10 chars, hashed lookup in `api_keys`, revoked excluded) | impl+test |
| UI users use `Authorization: Bearer <jwt>` (not for integrations) | auth.ts:15-16, 317 | impl |
| Scopes: `documents:write` (send/cancel/read docs), `reports:read`, `catalog:write` | 01-quy-uoc.md:9 | contract |
| Regular key prefix `kt_`; installation key prefix `okti_` | auth.ts:368-369 | impl+test |
| **App keys** (key with `app_key`, ADR-0011 level 2): may only write via `POST /documents`, `/documents/batch`, `/documents/submit`, `/documents/cancel`, `/apps/ticket/exchange`; every other write route → 403 | auth.ts:350-363 (`APP_WRITE_ROUTES`, `assertAppRoute`) | impl |
| **App keys must own their docKeys**: docKey must match `^([a-z][a-z0-9-]*):\S+$` with group 1 = app id, and `sourceSystem` is forced to the app id | OK packages/platform/src/core/actions.ts:241, 248-253 (`ownDocument`); applied at document.service.ts:390, 532, 953; preflight finding `IN-BIZ-003` preflight.ts:176-177 | impl |
| Optional header `X-Preflight-Guard` (guard from a prior preflight; config changed → re-preflight, `IN-GUARD-001`) | OK packages/kernel/src/modules/documents/document.routes.ts:93-97 | impl |
| Live OpenAPI at `https://<host>/api/docs` | docs/api/README.md:46 | impl |

### 1.2 Endpoints
| Endpoint | Behaviour | Source | Class |
|---|---|---|---|
| `POST /api/v1/documents` | one doc; body is raw record, validated inside the intake door so rejected docs are kept in the intake pool; returns `ok(IngestResult)` HTTP 200 | document.routes.ts:83-99; test OK apps/api/test/api-examples.test.ts:53-61 (expects 200 + `posted` in auto mode) | impl+test |
| `POST /api/v1/documents/batch` | `{documents:[…]}`, **min 1, max 200**; each processed independently, invalid doc → `status:"error"` in its slot (no 4xx for whole batch); `meta` = count per status | contracts packages/contracts/src/documents.ts:408-410; route document.routes.ts:102-110; service document.service.ts:622-636; test api-examples.test.ts:78-85 (`['posted','error']`) | impl+test |
| `POST /api/v1/documents/cancel` `{docKey, reason}` | user → reverses entries; **API key → only flags "Chờ huỷ" (cancel requested) in ACC14, returns `{requested:true, reversed:0}`**; accountant completes | document.routes.ts:239-255 (`core.document.cancel`, reason 1–500 chars); test api-examples.test.ts:69-76 | impl+test |
| `GET /api/v1/documents?search=<docKey>` / `?status=error` | status lookup by sender | docs/api/README.md:50-54; route document.routes.ts:113-131 (status enum pending/posted/error/cancelled/auto) | impl |
| `POST /api/v1/intake/preflight` `{document, save?=false, post?=true, guard?}` | L1–L4 findings + score + `guard`; L5 = trial posting rolled back (rate-limited 3 s / 20 per min per actor); writes nothing unless `save` (trial kept 7 days); permission `documents:write` | OK packages/kernel/src/modules/intake/intake.routes.ts:9, 106-120 | impl |
| `GET /api/v1/intake/:id` (+ `/patch`, `/resubmit`, `/accept`, `/dismiss`) | rejected-doc pool; re-sending same docKey auto-closes the pool item | intake.routes.ts:86, 130-164; 01-quy-uoc.md:88 | impl |
| `GET /api/v1/tenant` | tenant info: `code, name, tax_code, address, phone, settings` (any authenticated caller) — used by OKT SC-2 to verify key→tenant | OK apps/api/src/modules/system/system.routes.ts:106-113 | impl (not documented in docs/api) |
| Catalog read: `GET /branches`, `/tax-codes`, `/posting/payment-methods`, `/posting/reasons`, `/partners`, `/products`, `/warehouses`, `/bank-accounts` | codes the doc must match | docs/api/09-danh-muc.md:7-14; PL docs/standard/BIZCITY-MASTER-DATA-v1.md §1 | contract |
| Catalog write: `POST /branches`, `PUT /partners/:code`, `PUT /partners` (≤1000), `PUT /products` (≤2000), `PUT /products/:sku` | `catalog:write` | 09-danh-muc.md:7,11,13 | contract |
| Catalog feed: `GET /catalog/feed/meta?since=`, `/catalog/feed/products?after=&limit≤5000`, `/catalog/feed/prices?after=&limit≤20000` | needs `catalog:read` | OK apps/api/src/modules/catalog/catalog.routes.ts:121-137 | impl |
| Spine changefeed: `GET /api/v1/sync/:axis?since=&limit≤1000` + `/digest`, axis ∈ items/partners/branches; cursor `<updated_at ISO>|<id>`; tombstones included | OK apps/api/src/modules/sync/sync.routes.ts:5-6, 24; test apps/api/test/spine-changefeed.test.ts; PL MASTER-DATA-v1.md §3.1 | impl+test |
| Partner balances `GET /partners/:code/balances?asOf=&branchCode=` | | 09-danh-muc.md:28 | contract |
| `GET /api/v1/inventory/availability` (stock read, scope `stock:read`) | **NOT implemented** (grep finds nothing); LD-KT-1/2 ☐ | PL docs/phases/PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md:15-16 | proposed |
| `GET /api/v1/stock/levels` | exists but is **min/max stock settings** (mua-hang.ton-max), not on-hand; OKT SC-12 references it | OK apps/api/src/phan-he/mua-hang/ton-max-routes.ts:6, 44 | impl (semantics ≠ stock read) |

### 1.3 Response statuses and HTTP semantics
Envelope success `{ ok:true, data:{ docKey, version, status, entryIds? } }` (01-quy-uoc.md:70-72). `IngestResult` adds `kept`, `updated`, `reversed`, `error{code,message}`, `intakeId` (contracts documents.ts:413-427).

| status | Meaning / sender action | Source |
|---|---|---|
| `pending` | stored, awaiting accountant at ACC14 (default posting mode `approve` for every doc type) → mark sent | 01-quy-uoc.md:76; documents.ts:439-441 (`postingModesSchema` default `approve`) |
| `posted` | doc type set to `auto` → posted immediately → mark sent | 01-quy-uoc.md:77 |
| `unchanged` | same docKey + same version already `posted`/`pending` → mark sent | 01-quy-uoc.md:78; code document.service.ts:423-425 (note: if existing row is `error`, same version is re-processed, not `unchanged`) |
| `error` | received but not postable (missing config, locked period `PERIOD_LOCKED`…) → mark sent; accountant fixes and re-posts in ACC14; resend is safe | 01-quy-uoc.md:79; 08-sua-huy.md:30 |

| HTTP | code | When | Source |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` (+ `error.details[]`, `error.intake{id,attempt,score,findings,url}`) | schema/totals wrong, unknown branch → doc NOT accepted, fix and resend | 01-quy-uoc.md:83-92; totals document.service.ts:110-112 |
| 401 | `UNAUTHORIZED` | missing/bad key; revoked installation key; `X-OKT-Install` mismatch | 01-quy-uoc.md:93; pos-installation.md:34 |
| 403 | `FORBIDDEN` | missing scope; installation key with blog pending/unknown/required (`details.reason` = `BLOG_NOT_LINKED` / `BLOG_UNKNOWN` / `BLOG_REQUIRED`) | 01-quy-uoc.md:94; pos-installation.md:29-33 |
| 409 | `CONFLICT` | version lower than stored | 01-quy-uoc.md:95; code document.service.ts:420-421 |
| 409 | `PERIOD_LOCKED` | cancel in locked month (sending into a locked month gives `status:"error"` instead) | 01-quy-uoc.md:96; 08-sua-huy.md:30-31 |
| 500 | `INTERNAL_ERROR` | retry later | 01-quy-uoc.md:97 |

In **batch**, per-doc failures (incl. 409 conflict / validation) become `status:"error"` with `error.code` + `intakeId` inside a 200 response (document.service.ts:626-633).

### 1.4 docKey / version rules
- `docKey` string 3–160 (trimmed), "unique, never changes" per tenant; suggested `<system>:<branch>:<type>:<id>` e.g. `pos:CN01:sale:3058` (01-quy-uoc.md:48; contracts documents.ts:118). **[contract, impl]**
- `version` int ≥1, default 1; bump whenever content changes (01-quy-uoc.md:49; documents.ts:119). Same version resend → `unchanged`; higher version → old entries reversed and new ones posted when (re)posted; lower → 409 (08-sua-huy.md:9-13). In `approve` mode the new version waits at ACC14 for re-posting (documents.ts:6-8 header comment). Recommended sender practice: store version + content hash, bump on change (08-sua-huy.md:15). **[impl+test]** (`unchanged` tested api-examples.test.ts:64-67)
- Resend on network failure "y nguyên" is safe (01-quy-uoc.md:103-105).
- App keys only: docKey must start `<appId>:` (see 1.1). **[impl]**
- Tension with platform SPINE 1.2: `doc_ref` = `<module>.<type>:<id>` and "`docKey` = `doc_ref` of the source" (PL BIZCITY-SPINE-v1.md §2 row document). A SPINE-shaped key like `pos.order:8812` **fails** the app-key regex (dot not allowed before the first colon) and docKey max is 160 vs doc_ref id ≤ 200. OKT/bridge in practice uses `btsoft:{blog}:sale:{id}` (OS 82:20; 70-SCOREBOARD:105). → Decide prefix before coding.

### 1.5 Money, rounding, VAT (price incl. VAT → amountBeforeTax + taxAmount)
- Money is a JSON number in VND, rounded exactly as on the invoice; Ketoan **does not recompute tax**, only checks sums (01-quy-uoc.md:38; README.md:31; documents.ts:9-10). **[contract]**
- Checks (sale/sale_return/purchase/purchase_return): Σ`lines.amountBeforeTax` = `totals.beforeTax` (IN-SUM-001), Σ`lines.taxAmount` = `totals.tax` (IN-SUM-006), `beforeTax + tax = total` (IN-SUM-005). Equality is to the cent: `moneyEquals` compares `Math.round(x*100)` (document.service.ts:90-107; packages/contracts/src/money.ts:15-17, 39-41). **[impl+test]**
- No check of Σ`payments.amount` vs `totals.total` was found in `totalsProblems` or preflight (searched `payments` in preflight.ts — none). Do not rely on Ketoan to catch payment mismatches. (Observation; not exhaustive of all posting code.)
- Reference VAT-split algorithm in Ketoan's own in-process POS module (`modules/pos`): per line `gross = round(unitPrice*qty − discount)`, `net = round(exact/(1+rate/100))`, `tax = gross − net`; `roundMoney` = round half away from zero to 1 đồng (OK modules/pos/api/domain/order.ts:43-51; packages/contracts/src/money.ts:50-53). Example check: 430 000 / 1.08 = 398 148.15 → net 398 148, tax 31 852 = ban-hang.json. **[impl]**
- OKT invariant I-5 "one money function": shelf price incl. VAT, line sent pre-VAT + tax, totals exact, qty in base UoM; test against `vi-du/ban-hang.json`, `ban-noi-bo.json`, `tra-hang-ban.json` (OS 00-ADR-OKT-1.md:63). Scoreboard C1 level 4 with one real order (11 000 → 10 000 + 1 000) (OS 70-SCOREBOARD-KET-NOI.md:95). **[contract]**
- Tax codes: sale `KCT, R00, R05, R08, R10` (02-ban-hang.md:47; 09-danh-muc.md:8). `R8` is invalid (02:82). Hard deadline: old code `8` not postable from 2027 → must send `R08` (OS 10-ROADMAP.md:32). 3.5 % has no code (`R04` doesn't exist) (70-SCOREBOARD:52,158).
- Qty: schema `qty` number = **smallest unit** ("quy về đơn vị nhỏ nhất"), optional `unitQty`, `unitRatio` informational (documents.ts:70-74). SPINE 1.2 wants qty as **decimal string** ≤4 dp (PL SPINE §3.1 R-SPINE-11) — Ketoan intake schema takes a **number**. Mismatch between platform wire standard and Ketoan intake.

### 1.6 sale schema (code: packages/contracts/src/documents.ts)
- Base fields 117-152: `docKey`, `version`, `branchCode`(1-32), `docNo`(1-64), `docDate` (YYYY-MM-DD or ISO; date part used), `reasonCode`, `description`(≤1000), `internalOnly`, `partner{code(1-64),name,taxCode,address,email,phone}` (22-29), `employee{code,name}`, `contract`, `invoice` (33-47: `no` 1-32, `serial`, `form`, `date`, `status` valid|replaced|adjusted|cancelled, `provider`, `lookupCode`, `relation`, `relatedInvoiceNo`, buyer*), `dueDate`, `sourceSystem` (default `external`, ≤32), `sourceRef{type,id,label,url}`, `extra`, `policyRefs`.
- Line 63-98: `lineKey` (1-64, required), `sku` (≤64, default ''), `itemId` (ULID, optional), `name`, `unit`, `qty`, `unitQty`, `unitRatio`, `unitPrice`, `amountBeforeTax` (required), `discount`, `taxCode` (required), `taxAmount` (default 0), `warehouseCode`, `isGift`, `excludeFromCost`, `lotNo`, `expDate`, `note`, `policyRef`, `cost`.
- `saleDocumentSchema` 154-166: `lines` **min 0** max 2000, `payments[]` (`methodCode`, `amount`, `reference`, `paidAt`) default [], **`offsets[{docKey, amount>0}]`** default [], `totals{beforeTax,tax,total}`.
- `saleReturnDocumentSchema` 168-177: `originalDocKey` optional ≤160, `lines` **min 1**, `payments` = money refunded to customer, `totals`. **No `offsets` on returns.**

### 1.7 Returns: payments vs offsets
- `sale_return.payments` = cash actually paid back to the customer (03-tra-hang-ban.md:12; documents.ts:174). Positive amounts/qty (03:11). `docDate` = return date (03:13). Posting: Dr 52131 / Cr 1311; Dr 33311 / Cr 1311; refund Dr 1311 / Cr cash (03:19-22).
- **Exchange (đổi trả)** is expressed on the **new `sale`** via `offsets:[{docKey:<sale_return docKey>, amount}]` — "not real money", no cash entry; AR between the return and the new sale is offset; customer pays only the difference with a real payment (documents.ts:158-164; kernel document.service.ts:471-472, 515; debt.service.ts:270-291). **[impl]** OKT scoreboard G2 "offsets not turned into real money" level 2, untested (70-SCOREBOARD:111).
- **Doc mismatch:** `offsets` is not documented anywhere in docs/api (grep: no hit). Also undocumented there: `itemId`, `unitQty`/`unitRatio`, `sourceRef`, `excludeFromCost`, `contract`.

### 1.8 Other doc ↔ code mismatches
| # | Doc says | Code does | Refs |
|---|---|---|---|
| M1 | 08-sua-huy: cancel returns `{reversed:n}` and removes doc from reports | With an API key, cancel only requests ("Chờ huỷ"), returns `{requested:true, reversed:0}`; accountant completes | 08-sua-huy.md:26 vs document.routes.ts:249-251, api-examples.test.ts:69-76 |
| M2 | 02-ban-hang: `lines` ✓ required (implicit ≥1) | sale `lines` min 0 (return min 1) | 02:41 vs documents.ts:157 |
| M3 | `offsets` absent from docs | present on sale | §1.7 |
| M4 | 01-quy-uoc lists scope `catalog:write` only for catalog | feed and sync routes require `catalog:read` | catalog.routes.ts:122,128,134 |
| M5 | `GET /tenant` not in docs/api | exists, used by OKT SC-2 | system.routes.ts:106 |
| M6 | ADR-0037 §3: unknown blog → `404 BLOG_UNKNOWN` | 403 + `reason:BLOG_UNKNOWN` (ADR's own "Thi hành" table records the deviation) | ADR-0037:48 vs :82; pos-installation.md:31 |
| M7 | OS 82 §3 K-4/K-5 name routes `/api/v1/installation/blogs`, `/installation/ping` | implemented as `/api/v1/pos-installation/blogs`, `/pos-installation/ping` | OS 82:120-121 vs auth.ts:371-375 |
| M8 | 82 §5 matrix: multi-store column all ☐ | ADR-0037 says implemented (#580) and bridge 0.6.0 matrix "0 sai" (OKT-SET-4) | OS 82:138-150 vs OK docs/adr/ADR-0037…md:6 (stale matrix) |

### 1.9 Examples (verbatim)
`OK docs/api/vi-du/ban-hang.json`:
```json
{
  "docType": "sale",
  "docKey": "pos:CN01:sale:3058",
  "version": 1,
  "branchCode": "CN01",
  "docNo": "CN01AA20515",
  "docDate": "2026-10-09",
  "description": "Bán hàng tại quầy",
  "partner": {
    "code": "0912345678",
    "name": "Nguyễn Văn A",
    "taxCode": "0101234567",
    "address": "12 Lê Lợi, Lào Cai"
  },
  "invoice": {
    "no": "0054969",
    "serial": "C26TNH",
    "form": "1",
    "date": "2026-10-09",
    "status": "valid",
    "buyerLegalName": "Công ty TNHH A",
    "buyerTaxCode": "0101234567"
  },
  "lines": [
    {
      "lineKey": "7062",
      "sku": "SUA400",
      "name": "Sữa bột 400g",
      "unit": "Lon",
      "qty": 1,
      "unitPrice": 398148,
      "amountBeforeTax": 398148,
      "discount": 0,
      "taxCode": "R08",
      "taxAmount": 31852
    },
    {
      "lineKey": "7063",
      "sku": "QT01",
      "name": "Quà tặng kèm",
      "unit": "Cái",
      "qty": 1,
      "amountBeforeTax": 0,
      "taxCode": "R08",
      "taxAmount": 0,
      "isGift": true
    }
  ],
  "payments": [
    {
      "methodCode": "TM",
      "amount": 230000,
      "reference": "PT0002"
    },
    {
      "methodCode": "QR",
      "amount": 200000,
      "reference": "FT26282123456"
    }
  ],
  "totals": {
    "beforeTax": 398148,
    "tax": 31852,
    "total": 430000
  }
}
```
`OK docs/api/vi-du/tra-hang-ban.json` (only return example; no `tra-hang` file uses `offsets`):
```json
{
  "docType": "sale_return",
  "docKey": "pos:CN01:return:118",
  "version": 1,
  "branchCode": "CN01",
  "docNo": "CN01TL00118",
  "docDate": "2026-10-11",
  "originalDocKey": "pos:CN01:sale:3058",
  "partner": {
    "code": "0912345678",
    "name": "Nguyễn Văn A"
  },
  "lines": [
    {
      "lineKey": "1",
      "sku": "SUA400",
      "name": "Sữa bột 400g",
      "unit": "Lon",
      "qty": 1,
      "amountBeforeTax": 398148,
      "taxCode": "R08",
      "taxAmount": 31852
    }
  ],
  "payments": [
    {
      "methodCode": "TM",
      "amount": 430000
    }
  ],
  "totals": {
    "beforeTax": 398148,
    "tax": 31852,
    "total": 430000
  }
}
```
Other examples present: ban-noi-bo, chuyen-kho-da-xuat/-da-nhan, chuyen-tien, dieu-chinh-kho-giam/-tang, huy-chung-tu, nhap-mua, nop-tien-ngan-hang, thu-tien-khach, tra-hang-ncc, tra-tien-ncc (docs/api/vi-du/).

Codes used by the examples (payment methods `TM, CK, QR, POS, VOUCHER, CONGNO, DOI_TRU`; reasons sale `XBA`, internal sale `XCN`, return `NTH1`) — 02:54; 09-danh-muc.md:9-10. Walk-in partner `KHACH-LE` (MASTER-DATA-v1.md §2). Internal sale to branch: `reasonCode:"XCN"`, `partner.code:"CN-<branch>"` (02:72-77).

### 1.10 Tests using ban-hang.json
- OK apps/api/test/api-examples.test.ts:14-29, 44-90 — every `vi-du/*.json` must pass `ingestDocumentSchema` and post (`posted`) via X-Api-Key in auto mode; resend ban-hang → `unchanged`; cancel via API key → `requested`; batch good+bad → `['posted','error']`. **[impl+test]**
- OK packages/cli/test/module-accounting.test.mjs:188-195 — module CLI check `AC-6 ban-hang.json` (module examples dir must use docKey prefixed with module id). **[impl+test]**

### 1.11 R-OKT-CONN (OK docs/rules/RULE-OPEN-POS-CONNECTION.md) — **Accepted 2026-11-21, "chưa có mã"** (line 8) **[contract]**
- P-0 supreme rule (lines 25-35): (1) bizcity.vn multisite → each blog its own tenant + own API key; (2) self-host multi-store → **one installation key** for the network, each blog its own tenant; (3) legal entity belongs to the **book (sổ)**, never inferred from `tenant_id`. Deployment model must be declared (`TGS_ACC_DEPLOYMENT`), never guessed.
- R-OKT-CONN-1…12 (lines 47-58), key ones for a POS: -1 per-shop catalog source `local|ketoan`; -2 "connected" = bridge on + key per declared model + last health check (`GET /catalog/feed/meta`) OK, cached 60 s; -4 when `ketoan`, master fields read-only in POS; -6 one blog = one shop = one tenant, duplicate tenant = broken; -8 new codes are pushed to Ketoan with `Idempotency-Key`; **-11 till keeps selling when Ketoan is off; documents sent after commit, never inside the sale transaction; resend never duplicates**; -12 per-shop pause, then catch-up in order.
- Ketoan obligations (60-68): tenant-scoped feeds; non-duplicating feed paging; tenant per shop (✅ ADR-0037); accept late/duplicate sale docs, missing stock → flag not reject.

### 1.12 ADR-0037 installation key (OK docs/adr/ADR-0037-khoa-cai-dat-open-pos-moi-blog-mot-tenant.md) — **Accepted 2026-11-23, implemented (#580, migration 0180)** (line 6) **[impl+test]**
- `X-Api-Key: okti_…` + `X-OKT-Blog: <positive int>` (+ recommended `X-OKT-Install: inst_…`) → request runs in the tenant the blog was linked to (pos-installation.md:12-13; auth.ts:367-411).
- Flow: owner tenant creates key `POST /api/v1/pos-installations` (key shown once, needs `Idempotency-Key`, user login with `settings:write`); bridge registers blogs `POST /api/v1/pos-installation/blogs` (≤500, gets 8-char `linkCode`, 24 h); accountant logged into target book redeems `POST /api/v1/pos-installations/link`; one tenant ↔ one blog (UNIQUE) (pos-installation.md:18-23, 39-80).
- Installation-only routes without `X-OKT-Blog`: GET/POST `/pos-installation/blogs`, POST `/pos-installation/ping` (auth.ts:371-375). Regular keys ping via `POST /api/v1/connection/ping` (pos-installation.md:60-68).
- Tests: OK apps/api/test/pos-installation.test.ts:29-129 (create once, register/pending, BLOG_REQUIRED, link, isolation, ping, revoke → 401).
- **Note:** the whole mechanism is keyed by **WordPress blog id**. A non-WordPress TS POS would either use a regular per-tenant `kt_` key, or would need to present an integer "blog" id — no non-WP variant exists.

---

## 2. bizcity-platform `docs/standard` (PL)

| Standard | Version / status | Source line | Class |
|---|---|---|---|
| README / standard map | 1.0.0 **Chấp nhận** 2026-11-25 | README.md:5 | contract |
| SPINE `bizcity_spine@1` | 1.2.0 (2026-11-28) — **Chấp nhận** (owner approved 2026-11-24) | BIZCITY-SPINE-v1.md:6 | contract |
| DOCUMENT `bizcity_document@1` | **1.5.0-draft · Đề xuất** | BIZCITY-DOCUMENT-v1.md:11 | draft |
| MASTER-DATA `bizcity_master_data@1` | 1.2.0 · **Ổn định** | BIZCITY-MASTER-DATA-v1.md:10 | contract |
| ORDER-FLOW `bizcity_order_flow@1` | **1.0.0-draft · Nháp** (design closed Q-ORD-1..8) | BIZCITY-ORDER-FLOW-v1.md:5 | draft |
| WEB | 1.0.0 **Chấp nhận** 2026-11-25 | BIZCITY-WEB-v1.md:5 | contract |
| TESTING | 1.0.0 **Chấp nhận** 2026-11-25 | BIZCITY-TESTING-v1.md:5 | contract |
| DELIVERY | 1.0.0 **Chấp nhận** 2026-11-25 | BIZCITY-DELIVERY-v1.md:5 | contract |
| SITE-PROVISIONING `bizcity_site_provisioning@1` | 1.0.0 · Ổn định (license key `biz-…` not coded) | BIZCITY-SITE-PROVISIONING-v1.md:6-9 | contract (impl in open-ketoan) |

### 2.1 SPINE — rules an app must follow
- Eight identity axes (§2): `site` slug `^[a-z][a-z0-9-]{2,29}$` (owner open-setup); `tenant` code same regex, `tenant ↔ blog_id` 1:1, chain = many tenants, `tenant_id` bigint never on the wire; `sub` = `wp:<n>` (fallback `biz:…` for machine accounts); `item_id` ULID `^[0-9A-HJKMNP-TV-Z]{26}$` owned by Ketoan, **no item auto-creation from documents**; `uom` = owner's unit name (Unicode, `^[^\s]{1,20}$`) + `ratio`; `branch_code` `^[A-Z0-9_.-]{1,20}$`; `partner.code` `^[A-Za-z0-9_.-]{1,40}$` (Ketoan owns; open-cake sends verified phone → `CAKE-<contact_id>` → `KHACH-LE`); `contact_id` ULID owned by open-cake — other apps carry evidence identities, never self-minted contact_id; `doc_ref` `^[a-z][a-z0-9-]*\.[a-z][a-z0-9_-]*:[A-Za-z0-9_.:-]{1,200}$` immutable, owned by issuing app, each version has `version` + `content_hash`; `docKey` = `doc_ref` of source; cross links in `document_links(from,to,role)`.
- `*Ref` four shapes (§3): `{id}`, `{code, as_of}`, `{identity{kind,value,proof}}` (contact only), `{local, code}`. R-SPINE-1 never invent ids you don't own; R-SPINE-2 owner resolves, mismatch held+reported; R-SPINE-3 store resolved id + code snapshot; R-SPINE-4 codes versioned with validity dates.
- QtyLine §3.1: `qty` decimal string in smallest unit; `unit/unitQty/unitRatio` display only, `qty = unitQty × unitRatio` checked; money numeric(18,2).
- Four table kinds §4: owner / replica (read-only owner columns, local cols in `entity_meta "<app>.*"`) / **outbox** (`doc_ref, tenant, seq, payload, attempts, next_at, delivered_at`; R-SPINE-7 doc_ref minted at write time offline; send with `Idempotency-Key = <doc_ref>@<version>`) / reconcile (R-SPINE-8 `RC-SPINE-<axis>` finding, never overwrite). R-SPINE-9 late binding of local catalog; unbound lines must not reach the ledger. R-SPINE-10 owner wins owner columns.
- Manifest §5: `bizcity.app.json` at repo root, schema `bizcity_app@1`, `axes.owns/uses/replica/local`, `sync`, `contracts`; rules: owns∩uses=∅, standard axes owned only by their owner, replica⊆uses, local⊆uses + reconcile.
- Conformance §6: SC-SPINE-1/2 (`node tools/spine-check.mjs`), SC-SPINE-4/5 (`tools/spine-contract.mjs`, profile `ledger`, `--allow-write` on test instance only); SC-SPINE-3, -6 not yet. Levels C1 = SC-SPINE-1,2,4; C2 = +3,5; C3 = +6 + MCP.

### 2.2 DOCUMENT (draft 1.5.0)
- `docRef` = `<key>.<type>:<id>`, used as `docKey` when submitting (suffix allowed: `hop-dong.installment:118:payment`) (§3, line 30). Links roles `source, reverses, replaces, settles, attachesTo, ledger, applies, uses` (line 32). Header columns `doc_no` (via `nextNumber`), `doc_date`, `branch_code`, `status`, `version`, `posted_version`; lines keyed by stable `line_key` (§4). Six status groups `draft, pending, approved, in_progress, done, cancelled` (§5). Rules STD-DOC-1…9 (lines 122-130): ledger only via submit/cancel with docKey from docRef; every content change bumps version + snapshot; edit after approve = resubmit same docKey higher version.

### 2.3 MASTER-DATA (stable 1.2.0)
- Codes are identifiers, not FKs; Ketoan resolves code→id by source and document date (§2). Walk-in `KHACH-LE`, supplier `NCC-LE`; payment-method code normalisation (`QR VTB CT` → `QR-VTB-CT`). Pull catalog periodically / on unknown code; unknown code never loses the fact (R-MD-5). Changefeed/digest at `/api/v1/sync/:axis` (§3.1).

### 2.4 ORDER-FLOW (draft 1.0.0) — relevant if Open-Kiot receives CRM orders
- Owners: order request = CRM (`cake.order_request:<ULID>`); pending order / sale / shipment = **POS** (`pos.order_request:<id>`, `pos.order:<id>`, `pos.shipment:<id>`); ledger = Ketoan (`ledger.event:<docKey>`) (§1).
- Receiver API is defined **as WordPress REST**: `POST /wp-json/open-pos/v1/order-requests` → `202 {status, posRef, expiresAt}`; `POST …/order-requests/cancel` (only when pending); `GET …/order-requests?docRefs=` (§3). Headers: `Authorization: Bearer opb_…` (per-blog app key, scope `order_request:write`), `Idempotency-Key: <docRef>@<version>`, `Bizcity-Signature: t=<unix>,v1=<hex HMAC-SHA256(secret,"<t>.<body>")>` skew ≤300 s, `traceparent`.
- Rules R-STD-ORD-5…19: always into pending queue; idempotent replay → same posRef, same key different body → `409 IDEMPOTENCY_CONFLICT`; higher version while pending replaces content; after confirmed → `409 ORD-LOCKED`; unknown item → `422 ORD-ITEM-UNKNOWN`, no auto-create; tenant mismatch → `403 ORD-TENANT-MISMATCH`; foreign branch → `403 ORD-BRANCH-FORBIDDEN`; body containing `tenantId/siteId/contactId` → 400; customer by `partner.code`, **never contact_id**; `proposedPrice` advisory, POS price wins; bad signature → 401; no PII in logs.
- State machine pending→confirmed→shipped→delivered (+ rejected/expired/cancelled/returned); expiry default 72 h; **revenue recognised only at hand-over to carrier / counter pickup** using the POS's existing sale path; multiple shipments → one sale each; return → `sale_return` with `originalDocKey`; COD → `customer_payment`; no stock hold in wave 1 (§4).
- POS → CRM events (`bizcity_event@1`, signed webhook, `Idempotency-Key` = event id): `pos.order_request.received|rejected|expired`, `pos.order.confirmed|shipped|delivered|returned|cancelled` (§5). Reconcile RC-ORDER-1..3 (§6). Checks SC-ORD-1..4 via `node tools/order-flow-check.mjs` (`--profile receiver --allow-write`, `--profile stock`, `--self-test`) (§7). Machine schema PL schema/order/order-flow.schema.json; `orderRequest.required` = docRef, version, tenant, branchCode, channel, customer, lines, payment, shipping, createdBy.
- Status of the cross-repo tasks: platform PHASE-001 CHECKLIST.md:15-38 — all LD-KT, LD-OPB, LD-OP, LD-BR ☐; LD-CAKE ☐ (stale vs open-cake ◐, see §4).

### 2.5 WEB (accepted) — key rules
React 18 + Vite + react-query + react-router; no Redux/Zustand/Electron (line 7). R-WEBARCH-1…6 (view never fetches; controller = one hook per screen; model = pure code with zod types shared with server; no business rules on web; one shared client adds `Idempotency-Key`, throws `ApiError{code,message,hint,reason,requestId}`; mock adapter of same client) (lines 29-34). R-WEB-1…15: URL is the location source; query keys `['<app>', site, resource, params]`; four states (loading/empty/error/forbidden); writes in sheets, no alert/confirm; blocked buttons explain why (R-BLOCK); ErrorBoundary per screen; virtualised lists + cursor paging; i18n files; tokens only, text ≥15 px, buttons ≥44 px; files <200 lines; keyboard + aria (lines 40-51).

### 2.6 TESTING (accepted)
Four lanes MANIFEST / HOUSE / diagnostics / CONTRACT (§1). R-STD-TEST-1 one static selfcheck command `node tests/conformance/selfcheck.mjs` with exit code; baseline ratchet; `--self-test`. Tests on **real PostgreSQL**, test DB name must contain `test`, fresh tenant per run, ledger invariants afterAll, no `.only/.skip`, through real HTTP; cross-repo tests use the other side's real artefacts; bug fix = red test first (§3). Evidence block in PR (R-QG-6) (§4). GitHub CI is blocked by billing since 2026-11-22 → local run + evidence block (§5). Node app minimum: selfcheck + PG tests + `spine-check` + `standard-check`; `spine-contract` before connecting to another app (§6).

### 2.7 DELIVERY (accepted)
Lifecycle: acceptance sheet `docs/nghiem-thu/<module>/NT-<CODE>-<n>-<name>.md` must be **Đã chốt** before coding (R-STD-DLV-2); closed status keywords Nháp/Đã chốt/Đang làm/Chờ nghiệm thu/Đạt/Chưa đạt/Huỷ; tests whose `describe` starts with the sheet code (SC-DLV-4); PR evidence block; BAN-GIAO.md on handover; `docs/nghiem-thu/README.md` + `_MAU.md` required (R-STD-DLV-1); waiting >14 days is stale. Check `node tools/delivery-check.mjs --repo <dir>` (SC-DLV-1..8) (lines 7-60).

Conformance commands summary: `node tools/spine-check.mjs [--manifest]`, `node tools/spine-contract.mjs --target …`, `node tools/standard-check.mjs --repo <dir>`, `node tools/order-flow-check.mjs`, `node tools/delivery-check.mjs --repo <dir>`, repo `node tests/conformance/selfcheck.mjs`.

---

## 3. bizcity-open-setup — OKT program (OS docs/chuong-trinh/OKT/)

- README: open-setup is the **coordination hub** for open-pos ⇄ open-ketoan (canon, roadmap, single status checklist `40-CHECKLIST.md`); holds no code of the program; five repos open-setup, open-pos, open-pos-backend, open-ketoan-bridge, open-ketoan; priority on conflict: R-OKT-CONN > 00-ADR-OKT-1 > other OKT files > per-repo phase docs (README.md:7-55). **[contract]**
- 00-ADR-OKT-1: **Accepted 2026-11-21** (line 7). Title says "tám bất biến" but §2 is "Chín bất biến" I-0…I-8 (lines 1, 51).
  - §0 P-0 (lines 21-38): bizcity = key per blog, blog=tenant; self-host = one network key, each blog its own tenant (Q-OKT-7 = a); legal entity = book, not tenant; **P-0 ý 4 three layers**: open-pos stands alone ← tsm (open-pos-backend, buffer data) ← bridge ← open-ketoan; one-way dependency, every upward call needs a fallback.
  - I-0 keep sale flow, sale logic and ledger unchanged; additions only outside the checkout path; failures never block a sale (line 57).
  - I-1 one blog = one shop = one tenant, model declared not guessed (59). I-2 one writer per data type per blog (`tgs_catalog_source`) (60). I-3 Ketoan off → till still sells, no lost orders, send after commit (61). I-4 store stable target codes/ids, never infer from names/phones; docKey immutable, content change → version (62). I-5 one money function (VAT split, rounding, base UoM) (63). I-6 observe before enabling (logs, queue counts, pending>24h, reconcile, alerts) (64). I-7 done = run evidence (65). I-8 self-check always green per blog→tenant pair via the real API path (66).
  - D002-1…8 (72-79): target till = POS React with fallback; legacy POS kept as offline path; forbidden-to-edit file list (D002-6); `bizcity-open-kiot` **stopped/archived** (D001-17, line 91).
- 10-ROADMAP: milestones L (23/11–04/12) → M1 (07–18/12) → M2 (21/12–01/01) → M3 (04–15/01) → **M4 pilot 18/01–29/01** (1–3 real shops, 10 days no reconcile drift) → rollout of 92 blogs from 01/02 (lines 18-26). Hard deadlines: tax mapping + Ketoan tax code replacing `8` by **2026-12-31**; tenant per shop + auto posting of POS docs before pilot (30-33). **[proposed/plan]**
- 70-SCOREBOARD: **57.6 % (23/11 05:00) vs pilot threshold 72.5 %** → legacy pilot **not reached / not started** (line 5, history 193-205). Domain translator table (46-60): sale = POS doc 10 + issue 2 + receipt 7 → `sale` + `customer_payment` (receipt `invoiceDocKey`); return doc 11 → `sale_return`; exchange → `offsets`; bill Z → `internalOnly`.
- 75-LUAT-TU-KIEM (I-8 spec) — checks (lines 27-40):
  - SC-0 offline: repo tests + `--check=I0` (every PR)
  - SC-1 blog config per P-0 model (key / installation key + linked blog)
  - SC-2 tenant identity: `GET /api/v1/tenant` code == stored `tgs_acc_tenant_code`
  - SC-3 one tenant ↔ one blog (duplicate → auto-pause; legacy shared key only yellow)
  - SC-4 key permissions: `GET catalog/feed/meta`, `GET documents?search=`, `POST intake/preflight {save:false}`
  - SC-5 payment methods (30 days) map to `GET posting/payment-methods`
  - SC-6 tax codes map to `GET tax-codes`
  - SC-7 branch in `GET branches`, warehouses `GET warehouses`
  - SC-8 reasons in `GET posting/reasons`, employees exist
  - SC-9 build last N real orders via real mapper → `POST intake/preflight {save:false}`, no `block`
  - SC-10 queue/status: oldest group ≥6 days fail (7-day limit), pending>24 h warn
  - SC-11 clock skew vs `feed/meta` serverTime (>5 min fail)
  - SC-12 stock top-50 SKU WP ↔ `GET stock/levels` (warn only)
  - (00-ADR line 66 also cites SC-0b "declared model" from 81/82.) Command `wp tgs-acc selfcheck --shop=<id>|--all [--format=json]`, exit 0/1/2 (75:56-61). Self-check never writes to Ketoan or POS ledger (75:42). **[contract; implemented in the WordPress bridge per scoreboard, not in TS]**
- 81: P-0 cross-check; profile must be declared (`TGS_ACC_DEPLOYMENT`); documents a live bug where SC-3 auto-paused whole self-host chain with shared key (fix OKT-TOPO-8); five mandatory self-questions (bizcity? multi-store? single site? guessing? misleading demo?) (lines 12-82).
- 82: three models share **one blog = one tenant = one book** (line 9-19); Ketoan tasks K-1…K-7, bridge B-1…B-8, test matrix §5 (stale — see M8), roadmap S0–S5.
- **Provisioning for TS apps:** open-setup's code is a **Python/Frappe Site Manager** (`apps/bizcity_site_manager`) that calls Open-Ketoan's Provisioning API `bizcity_site_provisioning@1` at `/_sites/v1` with `Authorization: Bearer prov_…`, async jobs (202 + jobId), mandatory `Idempotency-Key`; functions health/get/list sites, create_site, suspend/resume/backup/delete, reset owner password, set_license (OS apps/bizcity_site_manager/bizcity_site_manager/provisioning.py:1-36, 92-133; README.md). It exposes Frappe REST for bizcity-llm-router: `create_site`, `slug_available`, `sites_of`, `reset_owner_password`, `job_status` (api.py:47-141). Tests: fake provisioning server + `test_provisioning.py`, `test_relay.py` (pure Python). Ketoan side implemented + tested (OK apps/api/src/modules/sites/provisioning.routes.ts; tests site-provisioning-{api,lifecycle,paging,trial}.test.ts). Manifest says open-setup **owns axis `tenant`** (OS bizcity.app.json). PHASE-001 README still says "Chưa có mã app" (OS docs/phases/PHASE-001-CONG-TU-TAO-KE-TOAN/README.md:7) though W1 code exists — stale.
  - **There is no generic provisioning API for arbitrary TS apps** (no endpoint that creates a POS tenant/site or issues POS keys). What exists provisions **Open-Ketoan sites** only. **[impl+test for Ketoan sites; proposed/absent for other apps]**

---

## 4. Open-Cake (CK @ 89cf459)

- **order_request is implemented on the CRM side** (PHASE-010 ◐, 2026-11-28): "S010-1,2,3,5,6,7,8 có mã, kiểm với cửa hàng giả + Kế Toán giả (`orders.http.test`); **chưa chạy với open-pos-backend PHASE-003 và open-ketoan PHASE-042 thật**" (CK docs/phases/PHASE-010-TRUC-CHUNG-TU-MASTER-DATA/README.md:5; CHECKLIST.md:10-17). **[impl+test against fakes]**
- Storage: migration CK db/migrations/0105_order_requests.sql (`order_requests` with `contact_id text NOT NULL` line 7, `order_request_events` line 38, `pos_links` line 50).
- Outbound (CRM → POS) CK apps/api/src/orders/clients.ts:42-56 and service.ts: `POST <baseUrl>/wp-json/open-pos/v1/order-requests` (path **hard-coded** `POS_PATH`, line 42), headers `Authorization: Bearer <opb_ key>`, `Idempotency-Key: cake.order_request:<ULID>@<version>`, `Bizcity-Signature` HMAC (signBody line 31), 8 s timeout. 202 → `sent` + store `posRef`/`expiresAt`; 4xx → back to draft with error; network/5xx → `queued`, retried (`retryQueuedOrders`) (service.ts ~113-147). Cancel `POST …/order-requests/cancel`; RC-ORDER-1 reconcile `GET …?docRefs=` after 15 min, resend with same key (service.ts ~153-185). POS key + secret stored AES-256-GCM (`CAKE_SECRET_KEY`) (clients.ts:10-28).
- Payload (service.ts payloadOf ~87-111): `docRef`, `version`, `tenant` (tenant **code**), `branchCode`, `channel` (zalo|facebook|website|phone|other), `customer{partner{code}, identity{kind:'phone', value:'sha256:…', proof:'channel'}?, name, shipTo?}`, `lines[{line, item{id?(ULID ext_id), code: sku}, uom, qty(number), proposedPrice, note?}]`, `payment{method}`, `shipping{method, preferredCarrier?}`, `note?`, `createdBy{sub: 'biz:user-<id>' | 'biz:open-cake'}` (note: `biz:` not `wp:`).
- Inbound (POS → CRM): `POST /ingress/v1/pos-events` (no session; tenant from event `tenant`; signature verified with pair secret; dedupe by event id; never moves status backwards; each event = touch `kind=document`) (CK apps/api/src/orders/pos-events.ts:1-25; link.ts:12).
- Stock read from Ketoan: `GET /api/v1/inventory/availability` with `CAKE_OKT_API_KEY` env — endpoint **does not exist yet** in Ketoan (clients.ts:58-69; see §1.2).
- contact_id model: `contact_id` ULID owned by open-cake; identities in `contact_identities` (channel, external_id, confidence `proven`, `valid_to`); partner code = verified phone → `CAKE-<contact_id>`; contact_id is **not** sent to POS (service.ts customerOf ~45-52; SPINE §2; ORDER-FLOW R-STD-ORD-10). Manifest owns `contact, touch, document` (CK bizcity.app.json).
- Tests: CK apps/api/test/orders.http.test.ts:21-233 — `describe.skipIf(!url)` (needs DB URL): stock read cache, draft pricing + send + idempotent resend, queued retry, signed events (bad sig 401, ordering, dedupe, no regress), RC-ORDER-1, partner balances, cancel. **[impl+test, fakes only]**
- Implication for Open-Kiot 2.0: the receiver contract today is a **WordPress path** (`/wp-json/open-pos/v1/...`) and per-blog `opb_` key owned by open-pos-backend (Q-ORD-1, Q-ORD-7). A TS POS can be targeted only by configuring `baseUrl` so that `<baseUrl>/wp-json/open-pos/v1/order-requests` resolves — or by changing the standard/cake. No POS-side receiver exists yet anywhere (LD-OPB-1…7 ☐).

---

## 5. Things to decide before coding Open-Kiot 2.0 (derived, not invented)
1. docKey shape: Ketoan suggestion `pos:<branch>:sale:<id>` / OKT practice `btsoft:{blog}:…` vs SPINE `pos.order:<id>` (fails app-key prefix regex if Open-Kiot uses an app key).
2. Auth model: regular `kt_` per-tenant key vs `okti_` + `X-OKT-Blog` (WordPress blog id only) vs app key (`ADR-0011`, docKey must start `<appId>:`).
3. qty as number (Ketoan intake) vs decimal string (SPINE 1.2).
4. Exchange = `offsets` on the new sale (undocumented in docs/api, only in schema); returns use `payments` for real refunds.
5. Default posting mode is `approve` → expect `pending`, not `posted`; API-key cancel only requests.
6. Order-request receiver path is WP-shaped and not built on the POS side; Ketoan stock availability endpoint not built.
7. Tax code `R08` etc. (old `8` invalid from 2027); no code for 3.5 %.
