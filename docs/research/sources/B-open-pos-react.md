# B — open-pos React POS: P0 reuse audit (read-only)

Repo: `d:/projects/ref-open-pos` (hoanganh8389/open-pos) @ `38c0e824`. Scope: `react/` (excl. node_modules — not installed — and `dist/`), `includes/class-tgs-pos-react-shell.php`, `includes/class-tgs-pos-fallback.php`, `includes/class-tgs-pos-pwa.php`, `pos-sw.js`, `assets/pwa/pos-sw.js`, `manifest.json`, `PLAN_MOBILE_POS_FLOW.md`. Nothing modified.

All `file:line` paths below are relative to `react/` unless prefixed with `../`.

---

## 0. Headline

- The React POS is **not a thin legacy UI**: it is a fairly mature TS app (≈370 src files, 109 unit/contract test files, ~13 Playwright specs, CI) with a pure, tested **money/tax/promo/loyalty core** in a workspace package `@tgs/pos-core` (`packages/pos-core`).
- Money is **integer VND held in JS `number`** (`type Vnd = number`, `packages/pos-core/src/money.ts:3`), rounded with `Math.round` at well-defined points. Intermediate % discounts and VAT back-out use float division. Not decimal-safe, but deliberately and parity-tested against the PHP (`scripts/spike-thue`, `scripts/doi-chieu-*`).
- The browser computes totals/VAT/promo shares for display, **sends `clientTotal`/`clientUnitPrice`/`promoDiscount` and the server (open-ketoan module `pos`) recomputes** (PRICE_CHANGED, promoMismatch). Exception: **fallback mode builds a full Order with client money and POSTs it to WP, which writes it to `local_ledger`** (stock + e-invoice) — the main stop condition.
- React **calls Open-Ketoan directly** (API base = `TGS_POS_API_BASE`, `…/api/v1/m`; Core base without `/m`) with a Bearer JWT obtained from a WP-signed HMAC SSO ticket; plus **WP REST (`tgs-pos/v1/*`, cookie + `wp_rest` nonce)** and **admin-ajax with `blog_id`** for e-invoice/MST/Zalo.
- Stack is **React 19.2 / RR 7 / Vite 8 / TS 6 / zod 4** — newer than the Open-Kiot 2.0 target (React 18). `useEffectEvent` (React 19.2-only) is used in `SaleScreen.tsx:1,228`.
- `PLAN_MOBILE_POS_FLOW.md` is about the **legacy Alpine 2.8.2 PHP page**, not React (its §2–3 principles are still good design guidance).

---

## 1. Stack

| Item | Value | Source |
|---|---|---|
| Language | TypeScript (strict tsc in `build`/`check`), TS ^6.0.3 | `package.json` scripts/devDeps |
| Build | Vite ^8.1.1 (lock 8.1.5) + `@vitejs/plugin-react` ^6, `@tailwindcss/vite`; `build.manifest: true` for WP shell | `vite.config.ts:1-20` |
| UI | React ^19.2.7 (lock 19.2.8), Tailwind 4.3, shadcn (radix-ui 1.8.1 meta pkg, CVA, `cn`), lucide-react, sonner toasts; plus legacy CSS copied from PHP POS (`src/assets/css/pos-*.css`) | `package.json`, `src/components/ui/*`, `src/main.tsx:12-15` |
| Router | react-router-dom ^7.18.1, `createBrowserRouter` w/ lazy pages, basename from `__POS_BOOT__` | `src/app/router.tsx`, `src/app/boot.ts` |
| Server state | @tanstack/react-query ^5.105 | `src/api/hooks/*` |
| Client state | zustand ^5.0.14 (`useCart`, `useSession`, `useFallback`) | `src/features/cart/store.ts`, `src/api/session.ts:19`, `src/features/fallback/store.ts` |
| Local DB | Dexie ^4.4.7 (IndexedDB `tgs-pos`: `cartTabs`, `kv`) | `src/core/db.ts` |
| Validation | zod ^4.6.7 (TBD—SOURCE where used; not traced) | `package.json` |
| Excel | xlsx 0.18.5 (npm; lazy-loaded) | `src/shared/excel.ts`, `src/features/shift/stockExport.ts` |
| Contract | OpenAPI `openapi/pos.yaml` → `src/api/schema.d.ts` (7 339 lines) via openapi-typescript; `src/api/contract.test.ts` (ajv) | `package.json` `gen:api` |
| Mocks | MSW 3 (`src/mocks/**`), compiled out when `VITE_API_MODE=real` | `src/main.tsx:21-24` |
| Tests | Vitest 5 + jsdom + Testing Library (109 `*.test.ts(x)` in src+packages); Playwright: `e2e/` (10 specs, fake API), `e2e-wp/` (WP shell), `e2e-real/` (2 specs, real backend); parity scripts vs PHP in `scripts/` | `.github/workflows/ci.yml` |
| CI | GitHub Actions: `npm ci` → typecheck+lint+test → e2e → e2e:wp (Node 24) | `.github/workflows/ci.yml` |

**Licenses (from `package-lock.json` `license` fields):** react/react-dom/RR/react-query/zustand/zod/sonner/radix-ui/cn/csv-parse/msw/vite/tailwind/shadcn/vitest MIT; dexie, class-variance-authority, html5-qrcode, xlsx, typescript, @playwright/test Apache-2.0; lucide-react ISC. All permissive.

Dependency notes:
- `xlsx@0.18.5` from npm is the last npm release of SheetJS; it has published advisories (prototype pollution / ReDoS — TBD—SOURCE exact CVE ids). Replace (SheetJS CDN build or exceljs) in rewrite.
- `html5-qrcode` is declared but **not imported anywhere** in `src/` (camera scanning not implemented). `csv-parse` only used by `scripts/*.js`.
- **The repo/plugin declares no license**: no `LICENSE` file at root, `bizgpt-pos.php` header has no `License:` line, `react/package.json` is `private` with no `license`. Code reuse (copying) needs owner confirmation — TBD—SOURCE (GitHub repo settings).

---

## 2. Feature / folder map

`src/app/` — bootstrap: `boot.ts` (reads `window.__POS_BOOT__`), `router.tsx` (≈40 lazy routes, no route guards), `providers.tsx`, `shell/` (RootLayout, AppNav, FakeDataBanner), `staleChunk.ts` (auto-reload once on missing chunk after deploy).
`src/api/` — single fetch layer `client.ts`; `orders.ts`; `auth.ts`; `session.ts`; `wpRest.ts`; gateways (`qrGateway.ts`, `customerGateway.ts`, `einvoice.ts`, `einvoiceThaoTac.ts`); back-office adapters with dual WP/Ketoan routing (`khoChuyen*.ts`, `khoTonXuat.ts`, `khoKetoan.ts`, `soKhoKetoan.ts`, `xdcKetoan.ts`, `deNghi*.ts`, `maxRequests.ts`, `thietLap.ts`, `backofficeWp.ts`); `hooks/*` react-query hooks; `schema.d.ts` generated.
`src/core/` — `db.ts` (Dexie), `receipt.ts` (ReceiptModel + HTML, 80 mm), `zBill.ts` (split “Z” lines not sent to tax), `giftTax.ts`, `messages/vi.ts` (error code → Vietnamese).
`packages/pos-core/` — pure TS shared “client/server” logic: `money`, `cart`, `tax`, `einvoice`, `units`, `saleWindow`, `verify`, `split`, `returns`, `promo/*` (engine port of PHP + Core evaluate adapters), `loyalty/*`, `id` (UUIDv7), `hash` (canonical JSON + SHA-256), `errors`, `text`, `version`.

Features (`src/features/`):
| Folder | What it does |
|---|---|
| `sale/` | Main sale screen `SaleScreen.tsx` (layout cloned from legacy PHP compact POS), `legacy/` (ProductSearch, CustomerSearch, CartTable 13 cols, InvoiceTabs, page-tabs host for embedding back-office pages as tabs), `parts/` (toolbar, banners, customer block, payment summary, dialogs), `header/` (logo/menu/staff card from PHP `header` data), `sellNext` (“bán tiếp” — attach a past order’s customer). |
| `cart/` | Pure multi-tab cart reducer `cartLogic.ts` (≤10 tabs, 8 h TTL, tab id = order UUIDv7, lock while checkout attempt), zustand `store.ts`, IndexedDB autosave `cartPersistence.ts`, `stockGuard.ts` (block add beyond known stock across all open tabs). |
| `catalog/` | Full catalog snapshot cached in IndexedDB, versioned by bootstrap (`catalogCache.ts`), local search index (sku/barcode/name) `searchCatalog.ts`, unit conversions `productUnits.ts`. |
| `checkout/` | `checkout.ts` (precheck, `buildDraft`, quick cash amounts, failure classification rejected/uncertain, exchange payment), `useCheckout.ts` (pay/resend/fallback orchestration), `CashDialog`, `SplitDialog`, `QrDialog` (polls WP QR gateway, confirms to Ketoan), `ResultDialog`, `VerifyDialog`, `verifyCart.ts` (fresh stock/price check before pay), `promoQuota.ts`, `useQrReady.ts`. |
| `fallback/` | Offline/“dự phòng” mode: `store.ts` (failure counter, IndexedDB queue, WP save, replay), `localOrder.ts` (build Order locally), `FallbackBanner.tsx` (UI + 20 s replay loop). |
| `promotions/` | Promotion pricing on device and/or via Core `POST /policies/evaluate` (`corePromotions.ts`), `pricing.ts` (PricedTab, draft lines, loyalty-voucher split), promo table/dialog (gift choice), coupons, gift transfer to gift warehouse (`GiftTransferDialog` → Core `/kho/transfers`). |
| `loyalty/` | Customer points panel, preview earn with pos-core engine, redeem rewards. |
| `voucher/` | Shop/brand vouchers per customer (Core module `voucher`), apply after promotions. |
| `customer/`, `customers/` | Add-customer dialog (WP gateway → Core partner upsert); customers list; national customer/order lookup. |
| `receipt/` | `printReceipt.ts` (hidden iframe, measured 80 mm page), `ReceiptPreview.tsx`. |
| `shift/` | Open/close shift (`/pos/shifts/open|close`), shift receipt, end-of-shift stock Excel. |
| `orders/` | Order list with column filters + Excel, detail dialog, “move line to Z bill”. |
| `returns/` | Returns list, `ReturnDialog` (refund/exchange, approval request), refund preview `refund.ts`. |
| `delivery/` | Prepaid delivery orders (ship fee line), list + status updates. |
| `einvoice/` | Viettel e-invoice flow via WP (issue/retry/email/review/adjustments), tax status back-office page. |
| `payments/` | VietinBank transaction list (WP). |
| `qrConfig/` | QR + bill config page (WP, multipart upload). |
| `quy/` | Cash fund (sổ quỹ két) + money transfer vouchers — Core when ready, else WP. |
| `khoChuyen/`, `khoTonXuat/`, `thietLap/` | Warehouse transfers/requests, stock report/ledger/card, adjustment export, stock-max requests, shelf layout — dual WP/Core adapters. |
| `reports/`, `overview/` | Sales reports (server-aggregated) and dashboard. |
| `backoffice/` | Selling policies (Core read), CSKH log, activity log, store settings, shop theme, training (WP). |
| `dev/` | `ApiCheckPage` smoke page. |
| `shared/` | `ui/pos/*` (PosButton/Input/Field/Table), `NumberCell`, `table/columnFilter`, `overlay/ConfirmDialog`, `excel.ts`, page/state helpers. |

---

## 3. Reuse matrix

Strategy key: **reuse** = copy with light edits; **adapt** = keep UX/logic shape, rewire data/API/types; **rewrite** = only keep as spec; **upstream** = move logic server-side (open-ketoan) or into a shared package owned upstream.

| Group | Legacy file(s) | Behavior | 3rd-party | Business logic embedded? | Strategy | Risk |
|---|---|---|---|---|---|---|
| Product search | `features/sale/legacy/LegacyProductSearch.tsx`, `features/catalog/searchCatalog.ts`, `catalogCache.ts`, `useCatalog.ts` | Local index (exact barcode/SKU → prefix → all-words name), ↑/↓/Enter/Esc, multi-pick, stock badges via `/pos/stock` | react-query, Dexie | No money. Catalog snapshot cached per bootstrap version (`useCatalog.ts:16`). Barcode split by `/` (`searchCatalog.ts:12-13`) | **adapt** (search index: reuse; component: restyle, drop legacy CSS classes) | Low. Full snapshot reload (no delta, TODO in `catalogCache.ts`) — size for large catalogs |
| Barcode input | same input, `LegacyProductSearch.tsx:40-56` | Keyboard-wedge scanner: Enter → `findExact` on raw text, no debounce wait; not-found → `onNotFound` + select text | none (html5-qrcode unused) | No | **reuse** logic, **rewrite** UI; add camera scan if needed | Low |
| Cart items | `features/cart/cartLogic.ts`, `store.ts`, `cartPersistence.ts`, `stockGuard.ts`, `sale/legacy/LegacyCartTable.tsx`, `sale/legacy/LegacyInvoiceTabs.tsx` | Multi-tab invoices, units/ratio, gift qty edit, lock during checkout, 300 ms debounced IndexedDB save, flush before send | zustand, Dexie | Line amounts via pos-core `lineAmounts` (`LegacyCartTable.tsx:33`); inline float `Math.round(l.unitPrice*l.qty)` and `%` display (`LegacyCartTable.tsx:43,153`); `canSell` floor math (`:53`) | **reuse** `cartLogic`+persistence (pure, tested); **rewrite** table UI | Medium: InvoiceTab carries domain coupling (promo, loyalty, voucher, exchange, delivery) — slim it |
| Pricing summary | `sale/parts/SalePaymentSummary.tsx`, `SaleScreen.tsx:136-145`, `promotions/pricing.ts`, `pos-core/tax.ts`, `cart.ts` | Total, discount, VAT back-out from VAT-inclusive price, payTotal = total + ship − exchange credit − brand voucher | — | **Yes**: float money in JS number; `netFromGross` `gross/(1+rate/100)` (`pos-core/src/tax.ts:23-24,30`); % discount `(gross*value)/100` (`pos-core/src/cart.ts:24`); `payTotal` (`SaleScreen.tsx:145`) | **adapt**: keep pos-core as *display-only preview* behind a decimal/int-minor-unit API; authoritative totals from server quote | Medium (rounding parity with server must be golden-tested — fixtures exist in `scripts/spike-thue`) |
| Promotions | `features/promotions/*`, `pos-core/src/promo/*` | Core evaluate (`POST {Core}/policies/evaluate`, `corePromotions.ts:147`) or local engine port of PHP; tick/untick programs, gift choice, coupons, quota check, loyalty voucher spread | react-query | **Yes**: share/remainder allocation (`pricing.ts:151-158`, `pos-core/src/promo/apply.ts:20-95`), `promoDiscount` per line sent and “module pos ghi đúng số này” (`pricing.ts:210-212`) | **upstream** engine (Core already evaluates); **adapt** PromotionDialog UX | High: client-sent `promoDiscount`/`promoLots` trusted by server ingest — verify in open-ketoan |
| Customer picker | `sale/legacy/LegacyCustomerSearch.tsx`, `sale/parts/SaleCustomerBlock.tsx`, `customer/AddCustomerDialog.tsx`, `api/customerGateway.ts` | Search `/pos/customers?q`, keyboard nav, inline edit MST/email/address; add customer via WP REST → Core partner upsert | — | Validation only (`customerGateway.ts:98-109`); MST lookup calls **api.vietqr.io directly from browser** (`api/einvoice.ts` ≈l.262) | **adapt** (point add-customer at Core partner API, not WP) | Low-Med (third-party call from browser, PII) |
| Tender / payment | `checkout/CashDialog.tsx`, `SplitDialog.tsx`, `pos-core/src/split.ts`, `checkout.ts:98-102,198-209` | Cash given/change, quick-cash denominations, split across methods with denomination rounding, exchange offset | — | Change `given - total` (`CashDialog.tsx:25`), denom floor (`split.ts:54,63,74`), `quickCashAmounts` (`checkout.ts:98-102`) — integer math, ok | **reuse** split/quick-cash logic; **adapt** dialogs | Low |
| Payment confirmation (QR) | `checkout/QrDialog.tsx`, `api/qrGateway.ts`, `useQrReady.ts` | Order created as `awaiting_payment`; poll WP QR gateway every 3 s (`QrDialog.tsx:29,~84`); confirm to Ketoan `POST /pos/orders/:id/qr/confirm` with deterministic key `qr-confirm-${id}`; renew/cancel | react-query | Calls WP (VietinBank merchant scrape) + Ketoan; WP notifies Ketoan on paid | **adapt** (replace WP gateway with Open-Kiot payment adapter) | Med: two systems must agree on paid state |
| Receipt print | `core/receipt.ts`, `features/receipt/printReceipt.ts`, `ReceiptPreview.tsx`, `core/zBill.ts` | One ReceiptModel → HTML for preview and print; hidden iframe; measured `@page` 80 mm; separate Z bill page; masks phone | — | Formatting only (`formatVnd`); hard-coded hotline/website defaults (`receipt.ts` `DEFAULT_HOTLINE`, `DEFAULT_WEBSITE`) | **reuse** (model + print), parameterize branding | Low |
| Shift | `features/shift/ShiftPage.tsx`, `shiftReceipt.ts`, `stockExport.ts` | Open with opening cash, close with counted cash/diff, force-close with note; idempotent keys; shift receipt; stock Excel | xlsx (lazy) | `diff = counted - expectedCash` display only (`ShiftPage.tsx:90`); server computes expected | **adapt** | Low (xlsx dep) |
| Order lookup | `features/orders/*`, `returns/ReturnsPage.tsx:50`, `customers/CustomerLookupPage.tsx` | Date-range fetch, client-side column filter + footer totals + Excel export; detail; move line to Z | xlsx | Footer sums in browser (display) | **rewrite** as web-shell metadata list (admin screen) | Low |
| Return | `features/returns/ReturnDialog.tsx`, `refund.ts`, `pos-core/src/returns.ts`, exchange in `checkout/useCheckout.ts:48-57` | Pick lines/qty, reason, approval request (`/pos/return-approvals`), refund (`/pos/returns`) or exchange (`/pos/exchanges` atomic return+sale) | — | **Yes**: refund prorate `Math.round(lineTotal*qty/soldQty)` (`returns/refund.ts:10`, comment says server uses same fn); exchange `credit` computed client-side and sent as `doi_tru` payment amount (`useCheckout.ts:248` → `exchangePayment` `checkout.ts:198-209`) | **adapt** UI; **upstream** refund calc (server authoritative) | Med-High: verify server recomputes credit/refund — TBD—SOURCE (open-ketoan module pos) |
| Offline fallback | `features/fallback/*`, `checkout/useCheckout.ts:133-148` | After 3 uncertain failures → fallback; build local Order; queue in IndexedDB; **POST full Order to WP `tgs-pos/v1/fallback-orders` → `local_ledger`**; replay every 20 s to `/pos/orders` with same id+key | Dexie, zustand | **Yes — stop condition**: client money (`localOrder.ts:18,43-46,60`) written to WP ledger by `../includes/class-tgs-pos-fallback.php:45-65` with only “logged in + React enabled” permission (`:31-37`) | **rewrite** (keep idea: same id + idempotency key replay; drop WP ledger write) | High |
| Settings | `backoffice/SettingsPage.tsx`, `ShopThemePage.tsx`, `qrConfig/*`, `thietLap/*` | WP REST `/settings`, `/shop-theme`, `/qr-config`, `/stock-max/*`, `/shelf-layout/*` | — | WP-specific; `shelfFrom(blogId)` (`api/thietLap.ts:81`) | **rewrite** as web-shell metadata screens | Low (just drop) |
| Keyboard shortcuts | `sale/SaleScreen.tsx:229-244`; per-input handlers | F2 product search, F4 customer, F7 QR, F8 split, F9 cash; uses `useEffectEvent` (React 19.2) | — | No | **reuse** mapping; reimplement hook for React 18 (ref-based latest callback) | Low |
| Verify-before-pay (bonus) | `checkout/verifyCart.ts`, `pos-core/src/verify.ts` | Fetch fresh stock, re-apply unit/price/tax from catalog, auto-fix then require re-press; offline → allow | — | Pure, tested | **reuse** | Low |
| Error UX (bonus) | `checkout/checkout.ts:111-143`, `core/messages/vi.ts`, `api/client.ts:211-219` | rejected vs uncertain classification, server `details.reason` → user text | — | No | **reuse** pattern | Low |

---

## 4. API layer

### 4.1 Transport (`src/api/client.ts`)
- Bases: `API_BASE = BOOT.apiBase ?? VITE_API_BASE ?? '/api/v1'` (`client.ts:10`); `KETOAN_MODULE` when base ends in `/m` (`:16`); `CORE_BASE` = base minus `/m` (`:19`). PHP sets `apiBase = TGS_POS_API_BASE` (`../includes/class-tgs-pos-react-shell.php:389`).
- Headers (`client.ts:164-171`): `Accept`, `X-Device-Id` (UUIDv7 in localStorage `tgs_pos_device_id`, `session.ts:37-52`), `Authorization: Bearer <accessToken>` (in-memory only, `session.ts:5`), `X-Branch`, `Idempotency-Key` when provided.
- Body rewriting: `withModuleBranch` injects `branch` query / `branchCode` body for `/pos/*` incl. nested `/pos/exchanges` (`:90-105`); `withWebsiteLast` adds WP legacy counters to `/pos/bootstrap` & `/pos/sequences/reserve` (`:115-134`); `withDeviceId` (`:142-148`); `moduleRoute` remaps loyalty/voucher paths (`:154-162`).
- Envelope `{ok,data,meta}` / `{ok:false,error}`; `Idempotent-Replayed` header surfaced (`:185-200`); Core `details.reason` `POS_*`/`VOUCHER_*` mapped to codes (`:211-219`).
- Errors: network → `ApiError(0,'NETWORK_ERROR')` (`:179-182`); `retryable` = NETWORK_ERROR | IN_PROGRESS | ≥500 (`:38-40`).
- 401 → single shared refresh via `/pos/auth/refresh` (`:221-241`); in Ketoan mode there is **no refresh token** (`auth.ts:15-16`) → user must reload page for a new WP ticket.
- No generic retry; retry only in `submitOrder`.

### 4.2 Auth / nonce / blog
- PHP shell (`../includes/class-tgs-pos-react-shell.php:381-450`) renders `window.__POS_BOOT__` with: `ticket` (HMAC-SHA256 SSO, TTL 60 s `:31`, claims `sub, email, wp_user_id, blog_id, branch_code, perms[], tenant, aud, nonce` `:651-680`), `wpNonce` (`wp_rest`), `posNonce` (`tgs_pos_nonce`), `tmdNonce`, `blogId` (`get_current_blog_id()` `:403`), `ajaxUrl`, `branchCode`, `codeSeq`, header/menu data. `nocache_headers()` (`:137`).
- `main.tsx:29-33` exchanges ticket: Ketoan mode `POST {Core}/auth/wp-sso` (`api/auth.ts:24`), else `POST /pos/auth/exchange` (`auth.ts:20`).
- Perms are decided by PHP filter (`default_perms` `:547-550`: `pos:sell, pos:return, pos:cancel, catalog:read, loyalty:read, voucher:use`, + kho/mua-hang/xdc/quy/de-nghi perms; super admin → `pos:report` `:630-643`) and enforced by Core. React has **no route guards** (`app/router.tsx`); menu visibility comes from PHP header data.
- WP REST calls: cookie + `X-WP-Nonce` (`api/wpRest.ts:32,41`; `qrGateway.ts:36-41`; `customerGateway.ts:136-141`; `fallback/store.ts:46-58`).
- admin-ajax: form body `action, nonce, blog_id` (`api/einvoice.ts:101-109`) — **global blog id from page**.

### 4.3 Endpoint inventory (non-test, non-mock call sites)

Open-Ketoan module `pos` (`API_BASE`, `/api/v1/m`):
| Method | Path | Payload / notes | Idem key | File:line |
|---|---|---|---|---|
| POST | `/pos/auth/exchange` (fake/legacy only) | `{ticket}` anonymous | – | `api/auth.ts:20` |
| POST | `/pos/auth/refresh` | `{refreshToken}` | – | `api/client.ts:229` |
| GET | `/pos/bootstrap` | `branch`, + `lastSale/lastReturn` | – | `api/hooks/index.ts:13` |
| POST | `/pos/sequences/reserve` | body + `deviceId`, website last nos (only seen in client rewriters + schema; caller TBD—SOURCE) | TBD | `api/client.ts:130,144` |
| GET | `/pos/catalog/snapshot` | – | – | `features/catalog/useCatalog.ts:16`, `api/khoKetoan.ts:108` |
| GET | `/pos/catalog/search` | `q` | – | `api/hooks/index.ts:71` (+ deNghi/xdc/kho) |
| GET | `/pos/stock` | `skus`, `scope=gift` | – | `api/hooks/index.ts:97`, `sale/SaleScreen.tsx:179` |
| GET | `/pos/stock/all` | – | – | `features/shift/stockExport.ts:25` |
| GET | `/pos/promotions` | – | – | `api/hooks/index.ts:61` |
| GET | `/pos/promo/quota` | `keys` | – | `sale/SaleScreen.tsx:208` |
| GET | `/pos/customers` | `q` | – | `api/hooks/index.ts:85`, `hooks/backoffice.ts:76` |
| GET | `/pos/customers/lookup`, `/pos/customers/check` | `phone`(,`name`) | – | `api/hooks/backoffice.ts:125,138` |
| GET | `/pos/loyalty/program` → `/loyalty/program` | – | – | `api/hooks/index.ts:27` |
| GET | `/pos/customers/:id/loyalty` → `/loyalty/customers/:id` | – | – | `api/hooks/index.ts:37` |
| GET | `/pos/loyalty/vouchers/:code` → `/loyalty/vouchers/:code` | – | – | `api/hooks/index.ts:46` |
| GET | `/pos/vouchers/customer` → `/voucher/customer` | `phone/customer/code/skus/total` | – | `features/voucher/VoucherPanel.tsx:16` |
| **POST** | **`/pos/orders`** | `OrderDraft` (id UUIDv7, reservedCode, businessDate, shiftId, customer, lines{clientUnitPrice, manualDiscount, policyRef, promoDiscount, promoLots, gift…}, promotionSelections, policyRefs, loyalty, payment, clientTotal, coreVersion, promotionsVersion, vouchers, offlineCreatedAt?) | **yes**, generated once per pay press (`useCheckout.ts:107`), persisted in tab before send (`:46`); retries 500/1000/2000 ms on retryable (`orders.ts:8,19-35`) | `api/orders.ts:27` |
| POST | `/pos/exchanges` | `{id, return, order}` atomic | yes (same key) | `checkout/useCheckout.ts:52` |
| GET | `/pos/orders/:id`, `/pos/orders/:id/returnable`, `/pos/orders/lookup?code` | – | – | `hooks/backoffice.ts:84,92`, `returns/ReturnsPage.tsx:50` |
| POST | `/pos/orders/:id/qr/confirm` | source/note | `qr-confirm-${id}` deterministic | `checkout/QrDialog.tsx:91-95` |
| POST | `/pos/orders/:id/qr/renew`, `/pos/orders/:id/cancel` | `{}` | uuidv7 per click | `QrDialog.tsx:131,146` |
| POST | `/pos/orders/:id/invoice-buyer` | buyer | uuidv7 | `einvoice/sendInBackground.ts:27` |
| POST | `/pos/orders/:id/lines/:lineId/move-to-z` | – | uuidv7 | `orders/OrderDetailDialog.tsx:54` |
| POST | `/pos/returns` | ReturnDraft | `ids.key` | `returns/ReturnDialog.tsx:175` |
| POST | `/pos/return-approvals` | approval body | uuidv7 | `returns/ReturnDialog.tsx:143` |
| GET | `/pos/shifts/current` | – | – | `hooks/backoffice.ts:112` |
| POST | `/pos/shifts/open` | `{openingCash}` | key | `shift/ShiftPage.tsx:202` |
| POST | `/pos/shifts/close` | `{shiftId,countedCash,force?,note?}` | key (useState once) | `shift/ShiftPage.tsx:98` |
| GET/POST | `/pos/deliveries`, `/pos/deliveries/:orderId` | status/q/pageSize; update | TBD | `delivery/DeliveriesPage.tsx:48,155` |
| GET | `/pos/reports/{dashboard,sales-lines,sales-summary,collections,by-category,daily,stock-card}` | from/to | – | `hooks/backoffice.ts:101`, `hooks/reports.ts:64-68`, `khoKetoan.ts:96,162` |

Open-Ketoan Core (`CORE_BASE`, `/api/v1`):
| Method | Path | Idem | File:line |
|---|---|---|---|
| POST | `/auth/wp-sso` `{ticket}` | – | `api/auth.ts:24` |
| POST | `/policies/evaluate` (cart → promos) | – | `promotions/corePromotions.ts:147` |
| GET | `/policies` | – | `api/hooks/wpPages.ts:18` |
| POST | `/kho/transfers` (gift warehouse transfer) | uuidv7 | `api/khoTransfer.ts:38` |
| GET/POST | `/kho/transfers[/:id[/receive|/reject]]` | uuidv7 on POST | `api/khoChuyenKetoan.ts:76,93,118,125` |
| GET/POST/PUT | `/stock/max-requests[...]` | POST uuidv7, PUT/cancel none | `api/maxRequests.ts:88-98` |
| GET | `/purchase/stock-ledger` | – | `api/khoKetoan.ts:25`, `soKhoKetoan.ts:59` |
| GET | `/posting/reasons` | – | `api/xdcKetoan.ts:37` |
| GET | `/cash-fund` etc. via `features/quy/ketoanQuy.ts` | TBD | `features/quy/ketoanQuy.ts` |
| GET/POST | `{API_BASE}/de-nghi-dieu-chuyen/{danh-muc,hang,phieu}`, `/xuat-dieu-chinh/{danh-muc,hang,phieu}` | POST uuidv7 | `api/deNghiKetoan.ts:34-112`, `api/xdcKetoan.ts:32-111` |

WordPress (`/wp-json/tgs-pos/v1/*`, cookie + nonce, no idempotency keys):
- QR gateway `GET /qr/ready`, `POST /qr`, `GET /qr/:id`, `POST /qr/:id/confirm|regenerate`, `DELETE /qr/:id` (`api/qrGateway.ts:56-66`)
- `POST /customers` (`api/customerGateway.ts:136`)
- `POST /fallback-orders` (`features/fallback/store.ts:48`)
- e-invoice: `/einvoice/:saleLedgerId/{issue,retry,email,review,…}`, `/einvoice/sale/:orderId`, `/einvoice/book-close`, `/einvoice/return/...`, `/einvoice/return-adjustment/...` (`api/einvoice.ts`, `api/einvoiceThaoTac.ts:35-52`, `api/backofficeWp.ts:30-33`) — `replacement` and `invoice-date` send a **password in body** (`einvoiceThaoTac.ts:44,46`)
- back-office: `/payments/transactions`, `/qr-config` (multipart), `/settings`, `/shop-theme`, `/training`, `/cskh`, `/activity-log`, `/internal-transfers*`, `/transfer-requests*` (incl. `delete-all` with password `api/khoChuyen.ts:80`), `/stock-report*`, `/stock-ledger`, `/stock-card*`, `/adjustment-export*`, `/stock-max/*`, `/shelf-layout*`, `/cash-fund*`, `/cash-transfers*` (`api/thietLap.ts`, `api/khoTonXuat.ts`, `api/khoChuyen.ts`, `api/deNghi.ts`, `features/quy/api.ts:30-43`, `api/hooks/wpPages.ts`)
- admin-ajax: `tgs_pos_lookup_tax_code`, `tgs_pos_cache_tax_code`, `tgs_pos_sale_bill_zalo_notify` (with `blog_id`) (`api/einvoice.ts:101-109,~266,~313`)
- External: `https://api.vietqr.io/v2/business/:mst` directly from browser (`api/einvoice.ts` ~l.262 of file).

**Does React call Open-Ketoan directly?** Yes — every sale write (`/pos/orders`, returns, shifts, exchanges) goes browser → Ketoan module `pos` with a Core JWT; Core endpoints for promotions, policies, warehouse, cash fund. WP remains in the loop for e-invoice, QR, add-customer, fallback, and legacy back-office.

---

## 5. Offline / fallback

Persisted:
- IndexedDB `tgs-pos` (Dexie v1): `cartTabs` (all open invoice tabs, incl. `checkoutAttempt {idempotencyKey, draft, startedAt}`), `kv` (`cart.activeId`, `catalog.snapshot`, `fallbackQueue`) — `core/db.ts:8-21`, `cart/cartPersistence.ts:8-31`, `catalog/useCatalog.ts:16-27`, `fallback/store.ts:15,33-39`.
- localStorage: `tgs_pos_device_id` only (`api/session.ts:37-52`). sessionStorage: stale-chunk reload marker (`app/staleChunk.ts:27,42`). JWT never persisted.

Checkout durability: key + draft written to IndexedDB **before** request leaves (`useCheckout.ts:44-46` `flushCart`); tab locked while attempt exists (`cartLogic.ts` `isLocked`); “uncertain” failure keeps key and offers Resend with identical bytes (`checkout.ts:104-109`, `useCheckout.ts:158-161`). Server returns `IDEMPOTENCY_MISMATCH` if body differs; `requestHash` canonical JSON exists in pos-core (`packages/pos-core/src/hash.ts`) — client-side use TBD—SOURCE.

Fallback mode (`features/fallback/store.ts`):
- Trigger: `FAIL_LIMIT = 3` consecutive uncertain failures (`:14,67-72`) or manual toggle (`FallbackBanner.tsx`). Load on mount → if queue non-empty, mode on (`:108-116`).
- Restrictions in fallback: no exchange, no QR/credit, no vouchers, no delivery (`useCheckout.ts:98-103`).
- Sell: `buildLocalOrder` (client money, `localOrder.ts`) → enqueue `{key, draft+offlineCreatedAt, order, wpSaved, tries, queuedAt}` (`useCheckout.ts:133-148`, `store.ts:76-80`, dedupe by `draft.id`) → `saveToWp` POST full `order` (`store.ts:46-58`) → reset tab, print as normal. Code = reserved code or `DP<last8 of uuid>` (`localOrder.ts:46`).
- Replay: every 20 s while queue non-empty (`FallbackBanner.tsx:10,22`) + “Gửi lại ngay”; sequential `submitOrder(q.draft, q.key, {retryDelaysMs: []})` (`store.ts:82-106`); stop on retryable error; non-retryable rejection is **kept in queue for manual handling** with no UI to resolve it beyond banner count; `tries` increment not persisted (`store.ts:96` sets state without `persist`). Single-flight via `replaying` flag per tab only — multiple browser tabs can replay concurrently (safe because same id+key; server dedupes).
- Correlation: order id = tab id (UUIDv7), same Idempotency-Key, `offlineCreatedAt`; WP mirror row keyed `pg:<uuid>` and later overwritten by official mirror (`../includes/class-tgs-pos-fallback.php:3-13`).

Service worker:
- React shell (`render_shell`) **does not register any SW** and prints no manifest. MSW worker only in fake builds (`mocks/browser.ts:23`, PHP `serve_mock_worker`).
- Legacy PHP page registers `assets/pwa/pos-sw.js` with scope `/` (`../includes/class-tgs-pos-pwa.php:46-68`, called from `../templates/front/pos-layout-tailwind.php:139`). If previously installed on a device it controls `/pos/` too: navigations network-only, offline → static “Mất mạng” page (no cached HTML), static plugin assets cache-first (`../assets/pwa/pos-sw.js`). ⇒ **React app cannot cold-start offline**; fallback only works if the tab is already open.
- Root `../pos-sw.js` (older: cache-first all JS/CSS, network-first HTML with HTML caching) is registered from the legacy template line 13641 at the plugin-folder scope; does not control `/pos/`. Treat as dead; caching HTML that embeds tickets/nonces would be unsafe if ever widened.
- `../manifest.json` (root) is a legacy manifest (`start_url /pos/`, icons under `assets/images`); active one is `assets/pwa/manifest.json`.

---

## 6. Money math in the browser (all JS `number`)

| Where | What | Float? |
|---|---|---|
| `packages/pos-core/src/money.ts:3-8` | `Vnd = number`, `toVnd = Math.round` | integer by convention, IEEE double |
| `packages/pos-core/src/cart.ts:12-14` | `lineGross = round(unitPrice*qty)` | qty may be fractional? (units; TBD) |
| `packages/pos-core/src/cart.ts:20-26` | `%` discount `(gross*value)/100`, unrounded `lineNetExact` | **float** intermediate |
| `packages/pos-core/src/tax.ts:23-24,27-32` | VAT back-out `round(gross/(1+rate/100))`, tax = gross − net | **float division** |
| `packages/pos-core/src/tax.ts:37-47` | `cartTotals` sums per-line net/tax/gross | integer sums |
| `packages/pos-core/src/tax.ts:56-58,74-88` | e-invoice unit price 2 decimals, `phpRound` w/ `toPrecision(15)` | **float, decimals** |
| `packages/pos-core/src/promo/apply.ts:20-95` | promo shares floor + remainder, `Math.round(num(discount_amount))` | float→int |
| `src/features/promotions/pricing.ts:151-158` | loyalty voucher spread; recomputes `%` inline | **float** |
| `src/features/voucher/shopVoucher.ts:41-49,69` | voucher base/shares, `floor(x*pct/100+0.5)` | **float** |
| `src/features/returns/refund.ts:7-11` | refund prorate `round(lineTotal*qty/soldQty)` | float→int |
| `src/features/sale/legacy/LegacyCartTable.tsx:43,53,153` | display discount, sellable qty, % label | float display |
| `src/features/sale/SaleScreen.tsx:139-145` | `brandPaid` sum, `payTotal = max(0, total+ship−credit−brandPaid)` | integer |
| `src/features/checkout/checkout.ts:90,98-102,198-209` | `clientTotal`, quick cash `ceil`, exchange cash/offset | integer |
| `src/features/checkout/CashDialog.tsx:25` | change | integer |
| `packages/pos-core/src/split.ts:54,63,74` | denomination floor/round | integer |
| `src/features/fallback/localOrder.ts:18,43-46,60` | **authoritative-looking** local Order subtotal/tax/total/change | integer after float tax |
| `packages/pos-core/src/loyalty/engine.ts:154,174,193` | points `floor(total/unit)*rate`, `+1e-9` epsilon | float |
| `src/features/loyalty/formatPoints.ts:4` | points 2-dp | float |

Mitigation already present: parity suites vs PHP (`packages/pos-core/src/*.legacy.test.ts`, `promo/ruleContract.golden.test.ts`, `scripts/spike-thue/*`, `scripts/doi-chieu-*`). Rewrite should keep pos-core as preview only, port tests as golden fixtures for the server, and move VAT/promo allocation authority to the server (decimal).

---

## 7. Stop conditions

| # | Condition | Evidence | Severity |
|---|---|---|---|
| S1 | **Accounting write from client-computed money** | Fallback: `features/fallback/localOrder.ts:12-68` builds Order (amounts, tax, total, change) → `fallback/store.ts:46-58` POST `tgs-pos/v1/fallback-orders` → `../includes/class-tgs-pos-fallback.php:45-65` `TGS_POS_Order_Mapper::to_mirror` + `TGS_POS_Ledger_Mirror::apply` writes `local_ledger` (stock deduct, e-invoice same day). Permission = logged-in + React enabled (`:31-37`), no POS permission check, no server price recompute. | **Stop — do not port** |
| S2 | Client-sent discount amounts trusted downstream | `promotions/pricing.ts:210-214` sends `promoDiscount`, `promoLots`, `lotPlan` (“module pos ghi đúng số này, cửa nạp kiểm lại”); exchange `credit` → `doi_tru` amount (`useCheckout.ts:248`, `checkout.ts:198-209`). Server-side validation TBD—SOURCE (open-ketoan). | Verify before reuse |
| S3 | Float money | §6 (pos-core tax/cart/promo; voucher; pricing) | Adapt: preview-only |
| S4 | Global blog_id / WP coupling | `app/boot.ts:24` `blogId`; `api/einvoice.ts:103` posts `blog_id` to admin-ajax; `api/thietLap.ts:81` `/shelf-layout/from/:blogId`; PHP ticket claim `blog_id` (`../includes/class-tgs-pos-react-shell.php:666`) and `$wpdb->blogs` query (`:510`) | Drop in rewrite (tenant/branch from session) |
| S5 | Fixed WP REST / admin-ajax calls | `api/wpRest.ts`, `api/einvoice.ts:101-109`, `qrGateway.ts`, `customerGateway.ts`, `fallback/store.ts`, `features/quy/api.ts:31-33` (cash-fund entries/settings always WP even in Ketoan mode), all `thietLap`/`kho*`/`backofficeWp` WP fallbacks | Rewrite adapters |
| S6 | Direct SQL | None in React. PHP shell: `$wpdb->get_var(... {$wpdb->blogs} ...)` (`react-shell.php:510`), fallback `pending()` raw query on `tgs_pos_mirror` (`class-tgs-pos-fallback.php:67-76`) | N/A for UI reuse |
| S7 | Client-side-only permission | React has no route guards (`app/router.tsx`); authorization is server-side (Core perms from ticket; WP `permission_callback`). Visibility of menus comes from PHP header. Risky spots: WP endpoints whose permission_callback is only “logged in” (S1; others TBD—SOURCE per route), passwords for destructive WP ops sent in JSON body (`api/khoChuyen.ts:80`, `api/einvoiceThaoTac.ts:44,46`). | Medium |
| S8 | Browser-direct third-party | `https://api.vietqr.io/v2/business/:mst` (`api/einvoice.ts` ~262) | Low |
| S9 | Offline cold start impossible | §5 SW | Design gap |
| S10 | React 19-only API | `useEffectEvent` `sale/SaleScreen.tsx:1,228` | Trivial port |
| S11 | No license on source | §1 | Legal check before copy |

Not found (good): no `eval`, no JWT in storage, no posting/journal logic in browser beyond S1; reports are server-aggregated (`features/reports/salesFacts.ts` header).

---

## 8. Recommendations for Open-Kiot 2.0

1. **Take as-is (after license confirmation):** `pos-core` `split`, `units`, `verify`, `id` (UUIDv7), `hash`, `errors`, `text`; `cartLogic` + `cartPersistence` (Dexie) + `stockGuard`; `searchCatalog`; `receipt` + `printReceipt`; `checkout.ts` `classifyFailure`/`quickCashAmounts`; `orders.ts` retry-with-same-key pattern; keyboard map F2/F4/F7/F8/F9.
2. **Keep as preview + golden tests, move authority upstream:** `tax.ts`, `cart.ts`, `promo/*`, `loyalty/*`, `returns.ts`, voucher spread — server (decimal) is the source; client shows estimates, server quote reconciles.
3. **Rewrite:** fallback (offline queue OK; no WP ledger; server-assigned final numbers), all WP/admin-ajax adapters, QR gateway, e-invoice dialogs (route via Open-Kiot backend), back-office pages → web-shell metadata.
4. **Add:** real offline shell (SW precache of app shell, never cache HTML with secrets), camera scan if needed, permission-aware UI from session claims, int-minor-unit/decimal money type.
