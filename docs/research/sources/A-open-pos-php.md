# A — open-pos (legacy WordPress POS) PHP + jQuery/Alpine JS audit

Repo: `d:/projects/ref-open-pos` (github hoanganh8389/open-pos), commit `38c0e824`, branch `main`, read-only.
Plugin root = repo root. Path mapping used for the brief: `pos/functions/...` → `functions/...`; `ajax/...` → `functions/ajax/...`; `includes/...` stays `includes/...`; there is also a separate legacy `include/` folder (`include/class-tmdpos-init.php` loads the AJAX classes). Main plugin file: `bizgpt-pos.php` (docs mention `tgs_pos.php`, which does not exist).
Scope: PHP and legacy JS under `assets/js/`. The `react/` folder is not covered here.
Audit date: 2026-12-01.

> **HEADLINE (read first):** since **2026-11-26** the PHP checkout path described below **cannot run in production any more**:
> - `TGS_POS_React_Shell::engine()` always returns `'react'` (`includes/class-tgs-pos-react-shell.php:64-67`).
> - So `TGS_POS_Write_Fence::active()` is true for every shop (`includes/class-tgs-pos-write-fence.php:46-52`).
> - `close_ajax()` answers `tgs_pos_save_order` (and 21 other write actions) with HTTP 409 `moved_to_api` (`write-fence.php:28-33, 204-215`).
> - Any SQL INSERT/UPDATE/DELETE on `local_ledger` rows of type 10/11/7/8, or on their type-2/3 children, is replaced by an empty string unless the mirror is writing (`write-fence.php:55-78, 94-148`).
> - `/pos/` renders the React shell. A shop with no accounting connection gets a 503 "not connected" page (`react-shell.php:120-146, 155`).
>
> The PHP checkout is therefore the **reference semantics** (golden behaviour and data shape of `local_ledger*`), not a live code path. The live WP-side write paths today are `ledger-mirror` (HMAC), `ketoan-events` (HMAC webhook) and `fallback-orders` (cookie + REST nonce).

---

## 1. Docs index

Dates are the git last-commit dates (`git log -1 --date=short`) plus the in-document date or version where one is stated. "Code/test?" means whether matching code or a test exists in this repo.

| File | Date / version | Status | Scope | Superseded by | Code / test? |
|---|---|---|---|---|---|
| `CLAUDE.md` | 1 line | active | only `@LUAT-TOI-THUONG.md` | — | — |
| `LUAT-TOI-THUONG.md` | 23/11/2026 (P-0 ý 4) | **active, highest rule** | Three-layer roles: open-pos stands alone ← tsm (buffer data) ← bridge ← open-ketoan; every call to tsm needs a fallback; I-0: do not change the sale flow, sale logic or ledger | — (conflicts with the 26/11 React-only switch, see §7) | code: `includes/class-tgs-pos-catalog-table.php`, `includes/tsm-fallback/`; test `tests/test-tat-tsm-wp.php` |
| `README.md` | 2026-12 (#97) | active | One line: "POS WP multisite, each blog = one shop = one open-ketoan tenant; **must** run with open-ketoan via bridge" + OpenSilk footer | — | — |
| `HUONG_DAN_IMPLEMENT.md` | git 2026-07-27 | historical how-to | Simple product search (refers to `tgs_pos.php`, which does not exist) | `SIMPLE_SEARCH_SOLUTION.md` / implemented | `assets/js/pos-product-simple-search.js` |
| `SIMPLE_SEARCH_SOLUTION.md` | 2026-07-27 | historical | RAM product search | — | same JS |
| `PLAN_MOBILE_POS_FLOW.md` | 24/08/2026 | "P0–P4 built, waiting for test-server trial" | Mobile/tablet sale flow | React (26/11) | `assets/js/pos-mobile-flow.js`, `includes/class-tgs-pos-mobile-v2.php` |
| `PLAN_TAX_GIFT_PARENT_LINK_UNDER24.md` | 2026-09-10 | plan, implemented | Gift ↔ parent line link for the under-24-month milk tax rule | — | order-handler `line_is_under24_danger_gift` (:148-212) |
| `REALTIME_INVENTORY_README.md` | 2026-07-15 | descriptive | Realtime stock | — | `includes/class-tgs-pos-realtime-inventory*.php` |
| `docs/BUY_ANY_LOWEST_GIFT_HANDOFF.md` | 2026-09-06 | handoff | "Buy N, cheapest one free"; selling_policy type 15 | — | JS `pos-promotion.js` (`buy_any_lowest_gift`); the rule engine lives in the external `tgs_selling_policy` plugin |
| `docs/CONG_HTSOFT_RA_DON.md` | 2026-10-01 | describes a guard | Server asks HTsoft for price/tax before issuing an order | — | **Referenced file `functions/class-tgs-pos-htsoft-price-guard.php` NOT FOUND.** Only JS still handles `htsoft_price_mismatch` (`pos-order.js:773`) |
| `docs/DATABASE_ANALYSIS.md` | 2026-07-01, DB v1.1.28 | **stale** | Table list of `tgs_shop_management` | — | Says "local_ledger_type = 0: sale" (:190), which contradicts the code (sale = 10) |
| `docs/DONG_BO_CHUYEN_KHO_NOI_BO_HTSOFT.md` | 14/09/2026 | design | Internal stock transfer with HTsoft | — | transfer services |
| `docs/GIA_VA_DON_VI_TINH.md` | v1.0 13/08/2026, rule changed 13/09 and 29/09 | **active, key** | Price source = price list per website; UoM from `unit_base`; company price fallback; VAT-inclusive `unit_price`; §7.1 tax invoice in sale UoM | — | `functions/class-tgs-pos-price-list.php`; test `tests/test-price-rules.php` |
| `docs/HOAN-HANG-VA-DOI-TRU.md` | 2026-08-21 | active | Two kinds of return: plain return and exchange (offset) | — | return / exchange services |
| `docs/INTEGRATION_GUIDE.md` | v1.0 2026-07-01 | legacy | Hook into tgs-pos-sync to push to Hub | — | `includes/class-tgs-pos-sync-integration.php` (logs only) |
| `docs/KE_HOACH_CACHE_RUNTIME_DUNG_CHUNG.md` | 28-29/09/2026 | stage 1 + part of stage 2 done | Runtime cache | — | `includes/cache/class-tgs-pos-cache.php` |
| `docs/KE_HOACH_GATEWAY_HTSOFT_TAILSCALE.md`, `docs/ke-hoach-tailscale-gateway-htsoft.md` | 2026-10-06 | infra plan | Tailscale gateway | — | — |
| `docs/MIGRATION_INDEPENDENT.md` | v2.0 2026-07-01 | historical | POS independent of tsm | LUAT P-0 | — |
| `docs/MOI_TRUONG_REDIS_CACHE.md` | 29/09/2026 | infra | Redis | — | — |
| `docs/NO-CHUAN-NEN.md` | 2026-11-25 (generated) | active debt list | Missing README/CHANGELOG/LICENSE/authz manifest | — | — |
| `docs/POS_EXCHANGE_RETURN_FLOW.md` | v1.0, git 2026-07-22 | proposal (no diacritics) | Exchange/return UI; return window = 3 working days | `HOAN-HANG-VA-DOI-TRU.md` | `functions/ajax/class-tgs-pos-ajax-return.php:93-150` |
| `docs/TGS_POS_SYNC_DOCUMENTATION.md`, `docs/TGS_POS_SYNC_TECHNICAL.md` | v1.0 2026-07-01 | legacy | Local-first sync to Hub | ke-hoach-react-api | — |
| `docs/bill-z-va-hang-tang.md` | updated 16/09/2026 | **active, key** | Bill Z (non-tax gifts): three fixed rules | — | order-handler :17-90, :494-505, :985-1127 |
| `docs/canon/README.md` | 2026-11-25 | active | Canon + `bizcity_spine@1`; `doc_ref pos.*` on write | — | **`doc_ref` / `txn_id` NOT FOUND in PHP code** |
| `docs/giao-dien-ban-hang.md`, `docs/giao-dien-man-cho.md` | 2026-08-22 | UI | Layout breakpoints, idle screen | — | — |
| `docs/global-product-flow.md` | 2026-07-01 | partly stale | Global catalog payload | GIA_VA_DON_VI_TINH (price source changed 13/08) | global-products |
| `docs/hoan-hang-va-hoa-don-dieu-chinh.md` | 09/2026 | active | Return → downward adjustment invoice; goods and money first, tax after | — | `tax_adjustment` path |
| `docs/ma-phieu-ban-tuan-tu.md` | 2026-10-09 | **superseded (code format)** | Sequential sale code | `ma-phieu-hai-che-do.md` | `includes/class-tgs-pos-sale-code.php` |
| `docs/ma-phieu-hai-che-do.md` | from 09/10/2026 | active | Sale/return code, two modes per shop; bill Z = parent code + "Z" | — | `TGS_POS_Sale_Code`; test `tests/test-sale-code-bt.php` |
| `docs/phieu-noi-bo.md` | 2026-08-14 | active | Internal vouchers (transfer = 4 vouchers + 2 lines) | — | internal-transfer service |
| `docs/pwa-app-dien-thoai.md` | 2026-08-30 | active | PWA | — | `includes/class-tgs-pos-pwa.php` |
| `docs/tgs-cron-hosting.md` | 03/10/2026 | infra | Cron host | — | `functions/class-tgs-pos-cron-api.php` |
| `docs/thu-thap-qr-shop.md` | 2026-08-23 | active | Collect shop QR / bank accounts | — | `includes/class-tgs-pos-qr-config.php` |
| `docs/tailieu*.text` (3 files) | 2026-07 to 10 | raw reference | Viettel e-invoice / company texts | — | — |
| `docs/ke-hoach-react-api/00-README.md` | survey 23-26/10, git 2026-11-06 | plan ("Chưa có dòng code nào" = no code written yet, now outdated) | React + API, sales data in the accounting PG DB (D1, D17) | — | React shell, mirror |
| `.../01`–`15` | 27-29/10/2026 | plan | Current state, screen survey, target architecture, PG model, API contract, React, WP integration, migration, open questions, tests, fake API, appendices, accounting reconciliation | — | partial |
| `.../16-che-do-du-phong.md` | decided 30/10/2026 | **decided** | Single writer: normally only PG writes, WP holds a mirror; fallback when accounting is down | — | `includes/class-tgs-pos-fallback.php`, `ledger-mirror.php`; test `tests/test-fallback-mapper.php` |
| `.../17-anh-xa-don-ban-chung-tu-ke-toan.md` | 02/11/2026 | for accounting to confirm | POS order → accounting vouchers | — | — |
| `.../18`, `.../19` | 02-03/11/2026 | sent to accounting | Accounting to-do list; loyalty points | — | `includes/class-tgs-pos-loyalty-push.php` |
| `.../20-hop-dong-ban-sao-local-ledger.md` | 2026-11-06 | **active contract** | Exact shape of `local_ledger*` that the PHP POS wrote; mirror must match | — | `includes/class-tgs-pos-order-mapper.php`; test `tests/test-fallback-mapper.php` |
| `docs/phases/PHASE-001-POS-BANG-THEO-BLOG/*` (README, 00, 10, 40, 70, 95, evidence/*) | 21-24/11/2026 | README: "B0 docs, no code" (21/11). Evidence shows SW1-8, SW1-8a/b, SW1-10 coded on 23-24/11. Status tracked in open-setup `OKT/40-CHECKLIST` (external) | Per-blog catalog / price tables via `tgs_catalog_table()`; tsm-off fallback | ADR-OKT-1 (external) | `includes/class-tgs-pos-catalog-table.php`, `tgs-catalog-table-fallback.php`; tests `test-catalog-table-wp.php`, `test-d002-7-ten-bang-wp.php`, `test-cache-gia-theo-blog-wp.php`, `test-tat-tsm-wp.php` |
| `docs/phases/BANG-VIEC.md`, `bang-viec.json` | generated 2026-11-25 | generated | 13 P001 tasks, all "tracked in another repo" | — | — |
| **PHASE-002-LAT-DOC-MOT-DON-BAN** | — | **NOT FOUND in this repo.** `tests/setup-lat-doc.php` (2026-11-26) refers to "open-pos-backend PHASE-002, bước L0", so it lives in open-pos-backend (tsm) | — | — | `tests/setup-lat-doc.php` |
| ADRs | — | **None in repo.** ADR-OKT-1 / D002-6 / D002-7 live in bizcity-open-setup (external links) | — | — | — |
| `nghiep-vu` docs | — | **NOT FOUND.** `docs/nghiem-thu/` (acceptance) has only README + template; "Chưa có phiếu" (no tickets) | — | — | — |
| `docs/reviews/README.md` | 2026-11-25 | template | — | — | — |

---

## 2. Source inventory

Confidence = how sure the description is, based on code actually read.

| File | Responsibility | Entry point | DB tables | Events / hooks | Business rules (short) | Conf. | Tests |
|---|---|---|---|---|---|---|---|
| `functions/class-tgs-pos-order-handler.php` (2246 l.) | Creates one POS sale = sale voucher (10) + receipts (7) + stock-out (2) + items, optional bill Z child; all inside one MySQL transaction | `TGS_POS_Order_Handler::create_order($args)` :288, called from `TGS_POS_Ajax_Order::commit_pos_sale` :1038 | `{prefix}local_ledger`, `_meta`, `_item`, `_person`; `tgs_catalog_table('product')` (= `{base}global_product_name` when flag is global); `{base}global_product_name` (hard-coded :410); `wp_global_product_lots` (hard-coded :1963, :2124) | filters `tgs_pos_min_sale_total`, `tgs_pos_enforce_stock_on_create`, `tgs_pos_promo_split_code_suffix`, `tgs_pos_order_item_extra_meta`; actions `tgs_after_order_create` :684, `tgs_sale_completed` :803 (both after COMMIT) | min total 1000; stock lock + aggregated shortage check; tax only from catalog; KCT; bill Z split; customer upsert; sequential code finalised at write time; auto-approve | high | **none** (no test for checkout or money) |
| `functions/ajax/class-tgs-pos-ajax-order.php` (10242 l.) | All order AJAX: save_order, QR polling commit, payments add, list/detail, customers, promotions check, coupon, points | `wp_ajax_tgs_pos_save_order` → `save_order()` :165; `check_payment_status()` :9075; 25 other actions :98-158 | same as above + `{prefix}global_loyalty_log`; TTCK payment tables (external plugin) | filters `tgs_pos_validate_order_products` :280; actions `tgs_pos_credit_sale_written` :718, `tgs_pos_commit_return_order` (via exchange) :1327 | Server recomputes the total; split payment must match; only 1 bank row; credit sale; checkout_token replay; QR defer | high (main path), med (reports) | none |
| `functions/class-tgs-pos-money.php` | Single money formula (line, discount, refund, total) | static helpers | — | — | see §5 | high | **none** (no unit test) |
| `functions/class-tgs-pos-price-list.php` (1032 l.) | Price per website price list, UoM, company fallback, "main item" rule | `pricing_for_skus` :815, `configs_for_skus` :209, `resolve_unit_prices` :333 | `global_htsoft_price_list`, `_price_list_blog`, `_stock_convert`, `_unit_base` (via `tgs_catalog_table`), product `is_main` | `tgs_catalog_changed` → `flush_cache` | DM14 rule; price list unit_price = **VAT-inclusive price of the whole UoM** | high | `tests/test-price-rules.php` (pure, 10 cases) |
| `functions/class-tgs-pos-global-products.php` (1651 l.) | Catalog read, search, lots, HSD children, under-24 milk | `get_all_products_for_search` :1458, `search_products` :396, `product_to_pos` :1135 | `tgs_catalog_table('product'\|'cat')`, `wp_global_product_lots`, `{base}global_milk_under24m`, `wp_global_selling_policy`, `{blog}local_ledger_item` (SKU set) | object cache `tgs_pos_all_products_v9_<blog>_<policy>` (60 s) | Price only from price list; `tax_missing` flag; SKU list = SKUs that appear in this blog's ledger | high | via catalog-table tests |
| `includes/class-tgs-pos-catalog-table.php` + `tgs-catalog-table-fallback.php` | Fallback `tgs_catalog_table()` when tsm is off; cache invalidation | `plugins_loaded` priority 0 | network tables map :27-34 | listens to `tgs_catalog_changed`, `tgs_catalog_store_changed` | **`tgs_catalog_source` NOT FOUND**; the real flag is **`tgs_catalog_store`** (global \| local, owned by tsm) | high | `test-catalog-table-wp.php`, `test-tat-tsm-wp.php` |
| `includes/class-tgs-pos-fallback.php` (79 l.) | React fallback: accounting down → write order straight into `local_ledger` as `fallback_order` | `POST/GET /wp-json/tgs-pos/v1/fallback-orders` | via mirror | `tgs_pos_fallback_order_received` | Logged-in user + is_react; resend = overwrite | high | `test-fallback-mapper.php` |
| `includes/class-tgs-pos-ledger-mirror.php` (514 l.) | One-way PG → `local_ledger*` mirror, upsert by `pg:<uuid>` + role, keeps ids | `POST /wp-json/tgs-pos/v1/ledger-mirror` (HMAC `X-TGS-Signature`) and `apply()` | `local_ledger`, `_item`, `_meta`, `_person`, `{prefix}tgs_pos_mirror` (DDL :469-478) | `tgs_pos_ledger_mirrored`; detaches the `query` filter `TGS_Acc_Events::on_query` (bridge) while writing | Version monotonic; fallback always yields to official; line ids reused by product | high | `test-ledger-mirror.php`, `test-mirror-giu-dong.php` |
| `includes/class-tgs-pos-order-mapper.php` (429 l.) | React `Order` JSON → mirror document (legacy shape) | `to_mirror()` :26 | catalog, `tgs_pos_mirror`, `local_ledger` | — | Unknown SKU → 422; price back-computed from VAT-inclusive unitPrice | high | `test-fallback-mapper.php` |
| `includes/class-tgs-pos-ketoan-events.php` (273 l.) | Accounting webhook → mirror | `POST /wp-json/tgs-pos/v1/ketoan-events` (HMAC `Bizcity-Signature`) | `{base}tgs_pos_ketoan_inbox` (DDL :237-249) | — | Types `pos.order.recorded`, `pos.order.cancelled`, `pos.return.recorded` (queued only); idempotent by event id; scans all sites by branch code | high | none dedicated |
| `includes/class-tgs-pos-write-fence.php` | Blocks legacy writes to sales vouchers | `query` filter priority 5; `admin_init` | `local_ledger*` | — | see headline | high | `test-hang-rao-co-dong.php`, `test-ledger-mirror.php` |
| `includes/class-tgs-pos-react-shell.php` | React-only engine, SSO ticket, branch code | `template_redirect` priority 5 | options | — | engine always `react` (26/11) | high | `test-mac-dinh-react.php` |
| `functions/class-tgs-pos-return-service.php` (1215 l.) | Plain return / exchange return voucher (11) + items (type 3) | action `tgs_pos_commit_return_order` → `commit()` :594; `prepare()` :262 | `local_ledger*`, lots | `tgs_pos_return_committed` (after COMMIT), filter `tgs_pos_return_create_payment_out` (default false) | Cumulative refund rounding; tax prorated from stored tax; over-return blocked; idempotency key | high | none |
| `functions/class-tgs-pos-return-payment.php` | Payment voucher type 8 for a return ("CNBL"), auto after a plain return | `tgs_pos_return_committed` priority 30; AJAX `tgs_pos_return_payment_*` | `local_ledger` 8 | filter `tgs_pos_return_auto_refund` | Skips exchanges; shift "Ca sáng" (morning) if before 13:00 else "Ca chiều" (afternoon) | med | none |
| `functions/ajax/class-tgs-pos-ajax-return.php` | Return AJAX + 3-working-day window | `tgs_pos_prepare_return_order`, `tgs_pos_commit_return_order` | — | filters `tgs_pos_return_allowed_working_days` (3), `tgs_pos_return_working_weekdays` | Window check on prepare and commit; plain return blocked for "staff" position | high | none |
| `functions/class-tgs-pos-exchange-return-service.php` | Exchange flow helpers (own window check :136) | `functions/ajax/class-tgs-pos-ajax-exchange-return.php` | — | — | — | med | none |
| `includes/class-tgs-pos-sale-code.php` (2242 l.) | Sale / receipt / payment / return code sequences, hole reuse, lock | `final_sale_code` :697, `peek` :811, `to_split_code` :1186, `generate_return_code` :1350 | options `tgs_pos_sale_seq*`, `local_ledger` | — | Code finalised at write time; failed order releases its number | med | `test-sale-code-bt.php` |
| `includes/class-tgs-pos-sale-guard.php` | Sale hours (06:30–22:15 default) + mobile ban | `check()` :117 | — | filters `tgs_pos_sale_window`, `tgs_pos_mobile_sale_allowed`; action `tgs_pos_sale_blocked` | — | high | none |
| `includes/class-tgs-pos-payment-method.php` | Payment method catalog → receipt key / group | `receipt_code()` :186 | `{base}htsoft_hinhthuctt` | — | cash / transfer / card / qr / doi_tru / voucher_20k / voucher_37k / voucher / `httt_*` / `ttck_up_*` | high | none |
| `functions/class-tgs-pos-gift-tax-guard.php` | Gift must be a non-tax SKU (warn or block) | `offenders()`, `mode()` | site option `tgs_pos_gift_tax_mode` | — | default `warn` | med | none |
| `includes/class-tgs-pos-gift-order-gate.php`, `features/manual-promotion-fallback/*`, `functions/class-tgs-pos-material-policy.php` | Validators on `tgs_pos_validate_order_products` (priorities 10/20/99) | filter | — | — | Gift approval gate; retail material whitelist | med | none |
| `functions/class-tgs-pos-cash-fund-service.php` | Shop till fund ("quỹ két") | AJAX / REST | `{prefix}local_cash_fund_entry` (DDL :147-170) | — | Cash = receipts whose method is not in `non_cash_keys` | med | `test-quy-rest.php` |
| `functions/ajax/class-tgs-pos-ajax-shift-close.php` | Forced shift close: logging only | `wp_ajax_tgs_pos_shift_close_forced` | — | `tgs_pos_shift_close_forced` | Requires typing "ok" | high | none |
| `includes/class-tgs-pos-permission.php` | POS access check | `current_user_can_use_pos()` :138 | user meta | — | Access granted to any user with `read` | high | none |
| `includes/tsm-fallback/class-tgs-item-variant.php` | Fallback `TGS_Item_Variant` (`sends_tax`, `is_internal`) | — | product table | — | Internal variant never sends tax | med | `test-tat-tsm-wp.php` |
| `assets/js/pos-order.js` (2522 l.) | Checkout entry, cash modal, payload builder, print | `submitOrder()` :26, `processSubmitOrder()` :709, `saveOrderToServer()` :945, `printReceipt()` :1343, `ghiThuSau()` :302 | AJAX `tgs_pos_save_order`, `tgs_pos_check_dup_sale` | — | see §3 / §5 | high | none |
| `assets/js/pos-cart.js` (2782 l.) | Cart totals | `getTotalWithTax()` :2754, `getTotalTax()` :2737, `getCartItemPromotionDiscount()` :1137 | — | — | Per-line rounding | high | none |
| `assets/js/pos-keyboard.js` | Function-key shortcuts | :20-80 | — | — | F1–F10 | high | — |
| `assets/js/pos-barcode.js`, `tgs-barcode-scanner.js` | Keyboard-wedge scanner + camera scanner | `handleBarcodeKeydown()` :654 | AJAX `tgs_pos_search_by_lot_barcode` | — | <50 ms between keys = scan; Enter on empty box = checkout | high | — |
| `assets/js/pos-persistence.js`, `pos-tab-sync.js` | Multi-tab carts (hold / park) in localStorage | `_STORAGE_KEY = "tgs_pos_cart_state"` :6 | — | — | — | med | — |
| `assets/js/pos-promotion.js` (5944 l.) | Applies promotion results from server (`buy_x_get_y`, `buy_any_lowest_gift`, `fixed_bundle`) | — | — | — | Rule evaluation is in the external `tgs_selling_policy` plugin | low (rules not in repo) | — |
| `assets/js/pos-split-payment.js`, `pos-payment.js` | Multi-payment modal, QR modal, after-payment review | — | — | — | — | med | — |

---

## 3. Business rules

Legend: **H** = high, **M** = medium, **L** = low confidence. "TBD—SOURCE" = could not be confirmed from this repo.

### Checkout / voucher structure

| Id | Rule | Evidence | Conf. |
|---|---|---|---|
| BR-01 | One PHP sale writes, in one MySQL `START TRANSACTION`…`COMMIT`: customer upsert → sale voucher `local_ledger_type=10` (+ meta) → receipt(s) `type=7` (+ meta each, `parent_id = sale`) → stock-out `type=2` (`parent_id = sale`) + `local_ledger_item` rows (`local_ledger_item_type=2`) → `local_ledger_item_id` JSON copied to the sale and receipts → applied promotions → second meta (close) → auto-approve (`status=4`, `approver_status=1`) → payment snapshot → sale source / export reason → optional bill Z child. Any exception → ROLLBACK. | order-handler.php:508-658, 1294-1426, 1431-1545, 1550-1955, 1986-2115 | H |
| BR-02 | Voucher types used: 10 = sale, 7 = receipt, 2 = stock-out, 11 = customer return, 3 = return item type (an item type on the type-11 voucher, not a separate voucher), 8 = payment (refund). | order-handler.php:1388, :1463, :1562; return-service.php:52-70; docs/ke-hoach-react-api/20 §0.1 | H |
| BR-03 | Hooks fire **after COMMIT**: `tgs_after_order_create` once per order (with `promo_split` info), then `tgs_sale_completed` (ZNS / loyalty contract; listener errors are swallowed). | order-handler.php:657-709, 743-843 | H |
| BR-04 | Accounting handoff is **not** a PHP call. The comment says vouchers reach accounting via `tgs_accounting_bridge`. The mirror code shows the bridge listens on the WP `query` filter `TGS_Acc_Events::on_query`, i.e. it sniffs SQL writes, at priority 9999 according to the write-fence comment. Bridge code is not in this repo. | order-handler.php:657; ledger-mirror.php:488-511; write-fence.php:40 | M (bridge internals TBD—SOURCE) |
| BR-05 | Minimum sale total = 1000 VND (filter `tgs_pos_min_sale_total`; 0 disables), checked on `round(total)`. Bill Z is exempt (it is created separately). | order-handler.php:283-298 | H |
| BR-06 | Stock: per-blog `GET_LOCK('tgs_pos_stock_<blog>', 15)`. Quantities of **all** lines (sale + gift) are summed per SKU in base units and compared with ledger stock. Shortage → `insufficient_stock` error listing each SKU. Emergency bypass: filter `tgs_pos_enforce_stock_on_create` = false. Tolerance 0.0005. | order-handler.php:313-417 | H |
| BR-07 | Tax rate comes **only** from catalog `global_product_tax`. NULL or '' → the order is blocked (server gate before any write, and again in the handler). 0 is a valid rate. A client `tax_amount` is accepted only if the client `tax_percent` equals the catalog rate (|Δ| < 1e-5); otherwise tax is recomputed. | ajax-order.php:315-327, 4374-4463; order-handler.php:1738-1781 | H |
| BR-08 | KCT ("không chịu thuế", not subject to VAT) is distinct from 0%: when `global_product_is_kct=1`, tax_percent is forced to 0 and `local_ledger_item_is_kct=1`. | order-handler.php:1761-1764, 1898 | H |
| BR-09 | A product id missing from the catalog blocks the order at the AJAX gate ("không có trong danh mục" = not in catalog); the handler alone would silently `continue`. | ajax-order.php:4444-4450; order-handler.php:1681-1683 | H |
| BR-10 | The server ignores the client total. It rebuilds the total from lines (§5 F-3); a difference ≥ 1 is only logged. The rebuilt total drives the payment plan and receipts. | ajax-order.php:338-367 | H |
| BR-11 | Internal-variant SKUs ("mã Z", `TGS_Item_Variant::is_internal`) are forced to 0 VND: price, discount and tax set to 0; `is_gift=1`, `gift_type=1`. | ajax-order.php:4499-4538 | H |
| BR-12 | **Bill Z split.** Lines whose SKU does not send tax (`!sends_tax`), or 0 VND gifts of under-24-month milk (line-scope gift whose parent is resolved and is an under-24 SKU; legacy: the gift SKU itself is under-24 and not a manual pending gift), go to a child sale `<code>Z` **only if** the promo lines' money ≤ 0. Bill Z is a full voucher set: type 10 with `parent_id = main sale`, its own type 2, no receipt when total = 0, auto-approved, same sale source. A duplicate Z code → error and rollback. If all lines go to Z, the main bill is created empty on purpose. | order-handler.php:61-212, 470-505, 629-655, 985-1127 | H |
| BR-13 | Gift tax guard: a gift must use a non-tax SKU. Mode `block` → error `gift_needs_no_tax_code`; default `warn` → the order is recorded and a warning returned. | order-handler.php:299-309; gift-tax-guard.php:22-28 | M |
| BR-14 | Gift lines: `discount_type=percent`, `discount_value=100`, `discount_amount = price×qty`; `local_ledger_item_gift_type=1`. Gift quantity is in **base units** = `unit_qty × unit_ratio`; with lot barcodes, base qty = number of barcodes. Gift qty is capped at stock remaining after previous lines of the same SKU (gift silently dropped if stock ≤ 0). | order-handler.php:1690-1694; ajax-order.php:831-1007 | H |
| BR-15 | Material policy re-validates the whole payload, including gifts, just before the handler. | ajax-order.php:1012-1017 | M |

### Codes and idempotency

| Id | Rule | Evidence | Conf. |
|---|---|---|---|
| BR-16 | Sale code is **provisional** until write. `save_order` only `peek()`s. `create_order` calls `TGS_POS_Sale_Code::final_sale_code()` (lock + hole reuse, up to 50 attempts) and re-checks for duplicates among type-10 vouchers (≤ 20 retries via `generate()`). `code_reassigned` is returned. A failed commit releases the sequence number. | ajax-order.php:465-487, 675-685; order-handler.php:520-567; sale-code.php:697-740 | H |
| BR-17 | Receipt code `{shop}T{n}`, payment code `{shop}C{n}` (12 chars) via `TGS_POS_Sale_Code`. Fallback otherwise `PREFIX+ymd+_blog_+seq4`. Stock-out **PX** always uses the fallback: `PX{date('ymd')}_{blog}_{seq4}`, next seq = MAX(code LIKE 'PXymd%') + 1, **no lock**. | order-handler.php:2166-2216 | H |
| BR-18 | Idempotency (PHP): `checkout_token` (A-Z0-9_:- only, uppercase, 12–120 chars) is stored in sale meta. Replay → existing order returned with `idempotent_replay=true` (LIKE search on meta JSON). The check happens after validation and **outside any lock**. | ajax-order.php:220, 421-426, 3283-3338 | H |
| BR-19 | A QR pending payment is reused only if the total (2 dp) and the payment-plan fingerprint match; otherwise the old TTCK payment is cancelled and a new QR is created. | ajax-order.php:445-460, 3381-3413 | H |
| BR-20 | Mirror idempotency: `pg:<uuid>` + role; `version ≤ stored` → skip. A `fallback_order` always yields to the official `order` version. Line ids are reused by product in order (keeps Viettel invoice links). Roles missing in a newer version → soft delete. | ledger-mirror.php:171-306 | H |
| BR-21 | Webhook idempotency: inbox row by event id. Status applied / skipped / queued → replay response. Data errors still return 5xx so Core keeps the event "dead" for replay. HMAC `t=<s>,v1=<hex>`, skew ≤ 300 s. | ketoan-events.php:56-111 | H |

### Payments

| Id | Rule | Evidence | Conf. |
|---|---|---|---|
| BR-22 | Single cash payment: the receipt amount = **actual received** = customer given − change chosen by staff (not the total) when cash was entered. With nothing entered, receipt = total. Non-cash methods: receipt = total. | ajax-order.php:374-377, 1573-1604 | H |
| BR-23 | Split payment (multi-payment): rows with amount ≤ 0 dropped; at most **one** bank / QR gateway row (`ttck_up_*`); Σ rows must equal the total within ±1 VND; gateway rows become `pending_payment_receipts`, the others `initial_receipts`; payment_method `split`, label "Hỗn hợp". | ajax-order.php:1477-1554 | H |
| BR-24 | Method → receipt key from `TGS_POS_Payment_Method`: cash→cash; transfer / bank_transfer / qr / `ttck_up_*`→bank_transfer; card→card; voucher*→voucher (denominations 20000 / 37000); doi_tru→doi_tru; `httt_<id>` → voucher if the HTsoft name contains "voucher", else bank_transfer. `ttck_up_*` label is normalised to "QR VTB CT". Receipt meta keeps both `receipt_method` and `receipt_method_source`. | payment-method.php:55-235; order-handler.php:1502-1513, 2218-2245 | H |
| BR-25 | QR (TTCK) flow: when a gateway row exists, the sale is **not written**. A TTCK payment is created (expires in 300 s, `bill_code` = the code shown on the tab) and `sale_args` are stored as the TTCK payload. Commit happens on `check_payment_status` when paid **or** when staff press `force_commit` (manual confirm → Zalo notification), under a runtime lock (option-based, 120 s). Expired QR → no commit; "Tạo mã mới" (new code) regenerates. | ajax-order.php:523-670, 9075-9259 | H |
| BR-26 | Credit sale ("Ghi (thu sau)" = record, collect later): plan cleared, method `debt`, meta `credit_sale=1`; action `tgs_pos_credit_sale_written`. Because `initial_receipts` is empty, `create_receipts` still writes **one 0 VND "Phiếu thu mặc định" (default receipt) with method cash**. Later collection via `tgs_pos_add_order_payment(_multi)`. | ajax-order.php:230, 406-419, 711-729; order-handler.php:1366-1370, 1440-1475 | H |
| BR-27 | Cash rounding UI: the suggested "customer gives" is rounded **up** to 1,000; suggested change is rounded **down** to 1,000; the invoice total stays unrounded (e.g. 345,222). The JS only blocks when given < due. The server notes "Thu thiếu X" (under-collected) or "Thu dôi X" (over-collected) in the snapshot. | pos-order.js:371-519; order-handler.php:902-937 | H |
| BR-28 | Payment snapshot `local_ledger_advance_meta.pos_payment` = {total_amount, customer_paid, change_amount (≤ paid), actual_received, balance_diff, method, receipts…}, merged into existing JSON. | order-handler.php:863-971 | H |
| BR-29 | Exchange offset ("đối trừ"): `pending_exchange` → the return (type 11) is committed **first** in `commit_pos_sale`, then a receipt row `{method:'doi_tru', amount: refund_total, label:'Đối trừ công nợ', offset_netting:1, offset_return_ledger_id}` is prepended. All receipt labels get " (đối trừ)". The plan for the new sale only covers the difference `max(0, round(total − quoted_refund))`. No payment voucher (8) for exchanges. | ajax-order.php:240-254, 390-394, 804-825, 1290-1459; return-payment.php:315-317 | H |

### Price, UoM, promotions, lots

| Id | Rule | Evidence | Conf. |
|---|---|---|---|
| BR-30 | **Price source**: website → `price_list_blog` (one list per blog) → otherwise the list with `is_default=1`. Only from the price list; never `global_product_price`. No config → price 0 / not sellable. | price-list.php:1-18, 97-160; global-products.php:1147-1162 | H |
| BR-31 | **Main item rule (DM14, v2 29/09)**: `is_main=1` → company list (`is_company_default=1`) only: exact UoM → converted from the company UoM with the largest ratio → otherwise no price (null); **never** branch price. Normal item: branch exact → branch converted → company exact → company converted. Converted price = round(base × ratio, 4), base = price ÷ ratio of the largest-ratio priced UoM. A declared 0 with nothing to derive from stays 0. | price-list.php:310-385; tests/test-price-rules.php | H |
| BR-32 | Price list `unit_price` = **VAT-inclusive** price of the whole UoM. POS `price` = after-tax; `price_before_tax = round(price/(1+tax/100), 4)` for display. | global-products.php:1154-1217; GIA_VA_DON_VI_TINH.md §3.3 | H |
| BR-33 | UoM: `quantity` stored in the smallest unit; `unit_quantity` / `unit_ratio` / `unit_name` = sale UoM; a ratio in (0,1) is inverted; ratio ≤ 0 → 1. Gifts without a UoM get the base UoM of the `unit_base` table. Server normalises UoM names (`TGS_POS_Unit_Normalizer`). E-invoice is issued in the **sale UoM** (Viettel plugin, external). | order-handler.php:1799-1827; ajax-order.php:296-301; GIA_VA_DON_VI_TINH.md §7.1 | H |
| BR-34 | Promotion rules (3+1 = `buy_x_get_y`, `buy_any_lowest_gift` type 15, `fixed_bundle`, coupons, vouchers) are evaluated by the **external `tgs_selling_policy` plugin** (`tgs_selling_policy_get_applicable_promotions`). The POS only applies results, validates the gift pool (`validate_shared_gift_pool_quantities`), resolves gift / discount conflicts, and claims / releases voucher usage around the write. The header `local_ledger_discount = floor(Σ calculated_result.discount_amount)` (excluding loyalty_points), i.e. **VAT-inclusive**. | ajax-order.php:344-359, 1024-1047, 2787-2806, 9302-9445 | M (rule internals TBD—SOURCE) |
| BR-35 | Lots: `lot_barcodes` → ids in `wp_global_product_lots`; `list_product_lots` JSON on the item; on approve, those lots get `global_product_lot_status = 0`. A return reactivates lots. HSD batches are "children" (`global_product_parent_sku`). FEFO / expiry enforcement at sale: **TBD—SOURCE** (not found in the checkout path). | order-handler.php:1960-1981, 2120-2151; return-service.php:1023-1025, 1136+ | M |

### Customer, returns, other

| Id | Rule | Evidence | Conf. |
|---|---|---|---|
| BR-36 | Customer: match by `tgs_person_id` (type 2, not deleted) → by cleaned phone (digits only, `84xxxxxxxxx` → `0xxxxxxxxx`; SQL strips `' . - space` and backtick) → no phone and name "Khách lẻ" (walk-in) → singleton `CUS-GUEST` → otherwise create (code = phone or `CUS-<8 random digits>`). Existing customers get email / address / tax code updated when provided, and dirty phones cleaned. | order-handler.php:1136-1289 | H |
| BR-37 | Return money: ratio = min(1, qty_ret/qty_sold); discount prorated; refund is **cumulative-rounded** (see §5 F-7); tax = stored tax × ratio; over-return (> remaining + 0.001) blocked; duplicate source line blocked; prices taken from the original line, never from the client. | return-service.php:665-861 | H |
| BR-38 | Return window: 3 working days (filters), deadline 23:59:59. Checked in `ajax-return` prepare and commit, and in the exchange service. **Not re-checked** in the `save_order` + `pending_exchange` path. | ajax-return.php:93-150, 219, 320; exchange-return-service.php:136; ajax-order.php:1290-1378 | M |
| BR-39 | A plain return (not an exchange) is blocked for users whose staff position is "staff" (message: "dành cho kế toán", i.e. for accountants only). | return-permission.php:30-66; ajax-return.php:209-210, 305-306 | H |
| BR-40 | Plain return → auto payment voucher type 8 "CNBL" for the remaining debt (cash, "Ca sáng" before 13:00 / "Ca chiều" after); filter `tgs_pos_return_auto_refund`. The in-transaction payment voucher in return-service is off by default (`tgs_pos_return_create_payment_out` = false). | return-payment.php:164-167, 306-345; return-service.php:1036-1091 | M |
| BR-41 | Cancel / void a POS order: **NOT FOUND in PHP**. No cancel endpoint exists. Only accounting's `pos.order.cancelled` event → mirror soft delete (`is_deleted=1`). | ketoan-events.php:134-138, 157; ledger-mirror.php:220-221 | H |
| BR-42 | Hold / park: multiple invoice tabs (F4 = new tab) persisted in `localStorage['tgs_pos_cart_state']`, with cross-tab sync. No server-side parked order. | pos-keyboard.js:44-48; pos-persistence.js:6 | M |
| BR-43 | Shifts: **no cash-count shift open / close in PHP**. Only "Chốt ca" (shift close) checks unsent e-invoices client-side; forcing it requires typing "ok" and only fires `tgs_pos_shift_close_forced`. The till fund is a separate ledger (`local_cash_fund_entry`, opening date, company float…). | ajax-shift-close.php:1-58; cash-fund-service.php:118-232 | H |
| BR-44 | Sale hours: 06:30–22:15 site time by default; mobile allowed by default; overnight windows supported; checked first in `save_order` and not at QR confirm. | sale-guard.php:1-156; ajax-order.php:266-278 | H |
| BR-45 | Duplicate-sale warning: before saving, the JS asks `tgs_pos_check_dup_sale` for a recent sale with the same total; the user must confirm (memoised 120 s). | pos-order.js:219-300; ajax-dup-sale-guard.php:23-112 | M |
| BR-46 | Print: `printReceipt()` → `TGSReceiptTemplate.printHtmlInFrame` (iframe); `tgs_pos_mark_order_printed` sets meta `pos_printed=1`. The bill reads the saved `payment_snapshot`. F8 prints while the receipt modal is open. | pos-order.js:1343-1460; pos-receipt-template.js:1413; ajax-order.php:8794-8866, 692-709 | M |
| BR-47 | Keyboard: F1 product search, F2 customer, F3 quick submit, F4 new tab, F8 print, F9 clear cart (with confirm), F10 dashboard, Enter / Escape on the top modal. Scanner: keys < 50 ms apart = scan; Enter with a code = add first local match; **Enter on an empty search box = start checkout**. | pos-keyboard.js:20-80; pos-barcode.js:654-700 | H |
| BR-48 | Permissions: `save_order` checks **only** the nonce `tmd_pos_nonce` (no capability). `current_user_can_use_pos()` returns true for any user with `read` when the site-permission module is off or not matched. `check_payment_status` and `regenerate_payment_qr` accept any logged-in user even with a stale nonce, including `force_commit`. | ajax-order.php:165-167, 9075-9089, 9268-9273; permission.php:91-98, 138-189 | H |
| BR-49 | Loyalty after the sale (redeem, earn, issue / consume vouchers) runs after the write, is deduplicated via `{prefix}global_loyalty_log` per sale, and never fails the order. The ZNS payload computes `earned_points = floor(round(total)/1000)` (display only). | ajax-order.php:1123-1279; order-handler.php:799-800 | M |
| BR-50 | Catalog flag `tgs_catalog_store` (global \| local), set by tsm: global → network tables `{base}global_*`, local → per-blog tables. tsm off → fallback returns network tables. **`tgs_catalog_source local|ketoan` does not exist in this repo**; React's catalog source was planned as P001-P3 (not implemented here). | catalog-table.php:1-94; PHASE-001 00-MASTER-PLAN P001-9 | H |

---

## 4. Checkout call graph (legacy PHP path, reference semantics)

```
[UI] Pay button / F3 / Enter on empty search box / split modal
 └─ pos-order.js submitOrder() :26
     ├─ giftApprovalCheckoutGate()         (pos-gift-approval.js)
     ├─ flushPromotionSelectionSync()
     ├─ ensureCartTaxDeclared()            (block if a line has tax_missing)
     ├─ ensureCartReady({force})           (pos-cart-verify.js → live=1 HTsoft price/tax/stock check, auto-fix UoM/qty/price)
     ├─ ensureMinSaleTotal()               (:190, 1000 VND)
     ├─ confirmNotDuplicateSale()          (:219 → AJAX tgs_pos_check_dup_sale)
     ├─ split → openSplitPaymentModal()  |  cash → openCashInputModal() (:536; round-up suggestion)
     └─ processSubmitOrder() :709
         └─ saveOrderToServer() :945   [exchange → submitExchangeReturn()]
             builds products[] (VAT-inclusive → pre-tax per line, §5 F-1), FormData action=tgs_pos_save_order
             fields: items, products, total, payment_method, credit_sale, cash, change, customer_cash_given,
             customer_cash_change, receipt_no, customer_*, tgs_person_id, checkout_token, order_note, sale_source,
             export_reason, split_payments, discount, applied_promotions, gift_products, gift_product_lots,
             points_used, selected_rewards, htsoft_* (import mode)
[WP] admin-ajax.php
 ├─ (since 26/11) TGS_POS_Write_Fence::close_ajax() admin_init:0 → 409 moved_to_api   ← STOPS HERE TODAY
 └─ TGS_POS_Ajax_Order::save_order() :165
     ├─ check_ajax_referer('tmd_pos_nonce')
     ├─ TGS_POS_Sale_Guard::check()                     (hours / mobile)
     ├─ apply_filters('tgs_pos_validate_order_products')  (manual-promo 10, gift-order-gate 20, material-policy 99)
     ├─ force_promo_split_lines_free()                    (internal SKU → 0 VND gift)
     ├─ TGS_POS_Unit_Normalizer::normalize_units()
     ├─ get_catalog_tax_map() + find_products_missing_catalog_tax()  → error missing_product_tax
     ├─ calculate_order_total_from_products()             (server total)
     ├─ validate_shared_gift_pool_quantities(); resolve_gift_discount_conflicts(); discount = floor(Σ promo)
     ├─ build_payment_plan()  (+credit_sale override; exchange → plan for the difference only)
     ├─ checkout_token replay?  → find_sale_by_checkout_token / pending QR match / TTCK cancel
     ├─ sale_code = TGS_POS_Sale_Code::peek()             (provisional)
     ├─ customer prefill from local_ledger_person
     ├─ gateway? → TTCK_API::create_payment(300 s) → TTCK_API::set_payload() → respond requires_qr_payment (NO DB write)
     │        later: check_payment_status() → acquire_runtime_lock('qr_commit_<id>')
     │               → prepare_payment_plan_for_immediate_commit() → commit_pos_sale() → mark_payload_committed()
     │               → sync_pending_online_payment()
     └─ commit_pos_sale() :796
         ├─ pending_exchange? → do_action_ref_array('tgs_pos_commit_return_order')
         │        → TGS_POS_Return_Service::commit()  [own TX: type 11 + items type 3] → apply_exchange_netting_leg()
         ├─ merge gift_products into products_data (base qty, stock cap, lots)
         ├─ TGS_POS_Material_Policy::validate_retail_order_products()
         ├─ tgs_selling_policy_claim_voucher_usage()
         ├─ TGS_POS_Order_Handler::create_order() :288
         │    ├─ min_sale_total; Gift_Tax_Guard (block | warn)
         │    ├─ create_order_guarded(): GET_LOCK('tgs_pos_stock_<blog>') + stock_shortages()
         │    └─ create_order_unlocked():
         │         ensure_ledger_item_columns() (may ALTER TABLE)
         │         split main / promo (bill Z)
         │         START TRANSACTION
         │          1 handle_customer()            → local_ledger_person INSERT/UPDATE
         │            final_sale_code() + duplicate loop
         │          2 create_sale_ledger()         → local_ledger_meta INSERT; local_ledger INSERT type 10 (status 0); mark_used(seq)
         │          3 create_receipts()            → per receipt: meta INSERT + local_ledger INSERT type 7
         │          4 create_export_ledger()       → local_ledger INSERT type 2 + local_ledger_item INSERT × n (type 2); UPDATE item_id JSON
         │          5 update_ledger_items()        → UPDATE sale + receipts local_ledger_item_id
         │          6 save_applied_promotions()    → UPDATE applied_policies(_meta)
         │          7 close_sale_order()           → new meta INSERT (merged), UPDATE meta_id
         │          8 auto_approve_pos_order()     → UPDATE status=4 / approver=1 ×(sale, export, receipts); UPDATE wp_global_product_lots status=0
         │          8b save_payment_snapshot()     → UPDATE advance_meta.pos_payment
         │          8c Sale_Source / Export_Reason → UPDATE advance_meta
         │          9 create_promo_split_order()   → same set for <code>Z (parent_id = sale)
         │         COMMIT     ← every INSERT/UPDATE above also passes the WP 'query' filter, where
         │                      tgs_accounting_bridge (TGS_Acc_Events::on_query, external) captures the vouchers
         │         do_action('tgs_after_order_create') → TGS_POS_Sync_Integration::log_order_create
         │         fire_sale_completed() → do_action('tgs_sale_completed')   (Zalo ZNS, loyalty…)
         │       finally RELEASE_LOCK
         ├─ on error: release voucher claims; save_order releases the sale sequence
         ├─ invalidate_dashboard_cache(); apply_loyalty_after_sale() (merge_order_meta)
         └─ response {order_id, sale_code, code_reassigned, promo_split, payment_*, exchange_*, loyalty…,
                     next_sale_code, payment_snapshot}
[UI] receipt modal → after-payment Viettel review (pos-payment.js) → printReceipt() → tgs_pos_mark_order_printed
```

**Current React path (for contrast; the React side is covered by the other agent):**
- Normal: React → accounting API (PG) → accounting `pos.order.recorded` webhook → `POST /tgs-pos/v1/ketoan-events` → `Order_Mapper::to_mirror` → `Ledger_Mirror::apply` (TX, bridge detached) → `tgs_pos_ledger_mirrored`.
- Alternatively, accounting posts mirror documents to `POST /tgs-pos/v1/ledger-mirror`.
- Fallback: React → `POST /tgs-pos/v1/fallback-orders` → same mapper / mirror with entity `fallback_order`.

---

## 5. Money / tax / rounding (exact formulas)

All arithmetic is PHP `float` or JS `Number`. No decimal / bcmath library is used anywhere. DB column types for `local_ledger*` money columns are defined in tsm, not here: **TBD—SOURCE**. Only `local_cash_fund_entry.amount` is `DECIMAL(18,2)` (cash-fund-service.php:153).

**F-0 Core line model** (`TGS_POS_Money::line`, money.php:65-91). Inputs: qty (base units), price (pre-discount, **pre-tax**, per base unit), discount (whole line, pre-tax), tax_pct.
```
truoc_ck = qty × price
sau_ck   = truoc_ck − discount
thue     = sau_ck × tax_pct / 100            (tax on the discounted amount)
thanh_tien = sau_ck + thue
don_gia_gui_thue = sau_ck / qty (0 if qty = 0)
don_gia_sau_thue = price × (1 + tax_pct/100)
ck_phan_tram = discount / truoc_ck × 100
lam_tron_dong(x) = round((float)x, 0)        (PHP round = half away from zero)
```
Rule: **round each line, then sum** (money.php:37-52; `total()` :244-264 gives `thanh_tien_dong = Σ round(thanh_tien)`).

**F-1 Client VAT-inclusive → pre-tax per line** (pos-order.js:1049-1112, normal items):
```
divisor = 1 + tax/100
lineTotalWithTax      = Math.round(priceWithTax × qty)
lineDiscountWithTax   = Math.round(promotionDiscount(item))
finalLineTotalWithTax = max(0, lineTotalWithTax − lineDiscountWithTax)
derivedPriceBeforeTax = tax>0 ? Math.round(priceWithTax / divisor) : priceWithTax     ← integer VND
priceBeforeTax = DB priceBeforeTax if |round(dbPBT×divisor) − round(priceWithTax)| ≤ 2 else derived
subtotalNoVatBeforeDiscount = Math.round(priceBeforeTax × qty)
subtotalNoVat = tax>0 ? min(subtotalNoVatBeforeDiscount, Math.round(finalLineTotalWithTax / divisor)) : finalLineTotalWithTax
taxAmount     = tax>0 ? max(0, finalLineTotalWithTax − subtotalNoVat) : 0      ← tax absorbs the remainder
discount_amount (pre-tax) = max(0, subtotalNoVatBeforeDiscount − subtotalNoVat)
price_after_discount = subtotalNoVat / qty
discount_type = discount>0 ? ('vnd_line' if fixed_bundle else 'vnd') : ''
```
HTsoft import lines (pos-order.js:1010-1047):
```
pbt = round(pwt/divisor)
pad = round(pbt×(1−ck/100))
disc = round(pbt×ck/100) × qty
tax = round(pad×tax/100×qty)
```
Cart `getTotalWithTax()` (pos-cart.js:2754-2762) = Σ line gross − promo / manual discounts. In **HTsoft import mode the total is rounded UP to 100** (`roundUpToHundred`). Cart tax = Σ(lineGross − round(lineGrossBeforeTax)) (pos-cart.js:2737-2744).

**F-2 Server line acceptance** (order-handler.php:1686-1781): if `discount_amount ≤ 0` and `discount_value > 0`, then `discount_amount = discount_to_amount(qty, price, value, type)`:
- `percent`: q×p×v/100
- `vnd_line`: v
- other / `vnd`: v×q
- clamped to [0, q×p] (money.php:129-150)

`price_after_discount` = payload value if present, else p×(1−v/100) for percent or p−v. `tax_amount` = payload if its rate matches the catalog, else `line.thue`.

**F-3 Server order total** (ajax-order.php:4540-4603; also used for bill Z `sum_products_amount` order-handler.php:221-253):
```
for each non-gift line with id>0, qty>0:
  discount = min(discount_amount or discount_to_amount(...), price×qty)
  tax% = catalog tax (fallback payload)
  tax_amount = payload tax_amount if payload tax% == catalog tax% else line.thue
  total += round(price×qty − discount + tax_amount)
total = round(total)
```
Net effect: with the client of F-1, `round(price×qty − (price×qty − subtotalNoVat) + (finalWithTax − subtotalNoVat)) = finalLineTotalWithTax`, so the server total equals the sum of VAT-inclusive line totals.

**F-4 Payment checks.** Split: `|Σrows − total| < 1` (ajax-order.php:1518). QR reuse: totals compared at 2 dp (:3385-3388). Cash receipt = max(0, given − change) (:376).
Snapshot (order-handler.php:884-944):
```
total = round(total); paid = round(given) or (cash_received or total)
change = clamp(round(change), 0, paid)
actual = max(0, paid − change)
balance_diff = actual − total
```

**F-5 Mirror / React mapping** (order-mapper.php:197-246), per line:
```
ratio = max(1, unitRatio)
qty_base = unitQty × ratio
tax = KCT ? 0 : taxRate
price = round(unitPrice / (1+tax/100) / ratio, 4)                 ← pre-tax per base unit, 4 dp
discount = gift ? round(price×qty_base, 2) : max(0, round(price×qty_base − amount, 2))   (amount = pre-tax line after discount)
price_after_discount = round(amount/qty_base, 4)
tax_amount = taxAmount (not rounded)
```
Header:
- `local_ledger_total_amount = round(order.total)`
- `local_ledger_discount = floor(Σ line.promotions.amount)` (VAT-inclusive)
- stock-out total = whole order total including the bill-Z part (:126-127)

**F-6 Price-list conversion** (price-list.php:333-385, 960-967): `base = price/ratio` of the largest-ratio priced UoM; derived UoM price = `round(base × ratio, 4)`. Display `price_before_tax = round(price/(1+tax/100), 4)` (global-products.php:1215-1217).

**F-7 Refund** (return-service.php:775-861):
```
ratio = min(1, qty_ret/qty_src)
ret_discount = src_discount × ratio
sale_line_total = stored_tax>0 ? round(src.sau_ck + stored_tax) : round(src.thanh_tien)
refunded_before = round(sale_line_total × prev_qty/qty_src)
refunded_after  = round(sale_line_total × next_qty/qty_src)
refund_line = max(0, refunded_after − refunded_before)          ← cumulative: the last partial return absorbs the remainder
refund_tax = stored_tax>0 ? stored_tax × ratio : line.thue    (not rounded)
total_return_amount = Σ refund_line
```
Exchange refund_total = round(total_return_amount) (ajax-order.php:1336).
`TGS_POS_Money::refund()` (money.php:212-231) is a **different**, simpler formula (thanh_tien × qty_ret/qty_sold, no rounding, tax recomputed). Return-service deliberately does not use it for storage.

**F-8 Where pre-tax is computed:** client (F-1, integer-rounded price) for legacy PHP; mapper (F-5, 4 dp) for React / mirror. The DB stores only five money columns per line: `quantity, price (pre-tax), local_ledger_item_discount_amount (pre-tax, whole line), local_ledger_item_tax_percent, local_ledger_item_tax_amount`, plus legacy `local_ledger_item_price_after_discount` (order-handler.php:1880-1910).

**Float hazards seen:**
- Tolerances used: 0.0005 (stock, order-handler.php:408), 0.001 (over-return), 1e-5 (tax match), 1e-9 (mirror matching).
- `fmt_qty` prints up to 3 decimals.
- Lot-based gift `gift_sale_qty = count/ratio` can be fractional.
- `price` in the mirror is stored with 4 dp, while the legacy client stored integer VND, so the two paths write different `price` values for the same sale.

---

## 6. Golden fixture candidates

| # | Source | Input | Expected |
|---|---|---|---|
| G-1 | tests/test-price-rules.php:44-75 (10 cases, pure function) | UoM structure Hộp ×1, Lốc_4 ×4, Thùng_24 ×24; e.g. main item, shop {Hộp 7500}, company {Lốc_4 32000} | {Hộp 8000, Lốc_4 32000, Thùng_24 192000}; normal item, shop {Lốc_4 30000}, company {Hộp 8000} → {7500, 30000, 180000}; main item, company empty → all null; main item, company Hộp=0 → {0, null, null}; normal item, shop Hộp=0, company Lốc_4 32000 → {8000, 32000, 192000} |
| G-2 | tests/test-fallback-mapper.php:29-49, 85-112 | Line: 2 × Hộp, unitPrice 108000 (VAT 8%), promo 10800 → amount 190000, taxAmount 15200; zBill 1 gift; split payment cash 100000 + qr 105200 | sale type 10 total 205200, status 4, source_id `pg:<uuid>`, title `Phiếu bán hàng <code> \| KM: Giảm 5%`; receipt_1 = 100000 cash; receipt_2 = 105200 `bank_transfer` "QR VTB CT"; receipt code 12 chars starting `BTT`; stock-out `PX\d{6}_<blog>_\d{4}` total 205200; item qty 2, price 100000, discount 10000 (pre-tax), tax 15200; zsale total 0, parent = sale, gift_type 1; resend → same ids, 6 rows; official order replaces fallback keeping ids; late fallback → skipped |
| G-3 | money.php:40-45 (comment) | Lines 46000 + 36000 + 36000 + 64000 VAT-inclusive (8%) | Round-per-line total = 182000 (sum-then-round gave 182001) |
| G-4 | money.php:40-41 | 23000 per Lốc of 3 cans; VAT 8% | 7666.6667 per can; pre-tax 23000/1.08 = 21296.2963 (client F-1 rounds to 21296) |
| G-5 | return-service.php:820-825 | Line total 1,330,000, qty 3, returned 1 + 1 + 1 | Refunds 443333, 443334, 443333 (cumulative: round(1330000×1/3)=443333, round(×2/3)=886667 → 443334, 1330000−886667 = 443333); total 1,330,000 (not 1,329,999) |
| G-6 | return-service.php:796-800; money.php:206-211 | Line 450,000 with 20,000 discount (VAT-inclusive) | Full refund = 430,000 (anchored on stored tax; tax recompute gave 429,999) |
| G-7 | order-handler.php:902-915; ajax-order.php:1573-1591 | Invoice 345,222, customer gives 346,000, staff change 0 | Cash receipt 346,000; snapshot actual_received 346,000, balance_diff +778, note "Thu dôi 778 so với hoá đơn." |
| G-8 | pos-order.js:422-424 | Invoice 757,778, given 800,000 | Suggested change 42,222 (`getCashChangeSuggestion`), or 42,000 via `getSuggestedChangeAmount` (floor to 1,000) — two helpers disagree, see §7 |
| G-9 | ajax-order.php:700-702 | Invoice 0, given 100,000, change 10,000 | Bill must show change 10,000 and cash 90,000 (from snapshot) |
| G-10 | ajax-order.php:435-437 | Split 22,222 cash + 427,778 QR, then re-split 45,000 + 405,000 | Fingerprint differs → old QR cancelled, new QR for 405,000 |
| G-11 | order-handler.php:266-270; ajax-order.php:955-959 | Sell 8 vỉ (= 32 hộp) + gift 2 hộp of the same SKU 211132001, stock 33 | Blocked: need 34 > 33 (aggregated). In the gift merge the gift is capped to 1 |
| G-12 | ajax-order.php:4492-4493 | Line Q00120119Z priced 74,074 (80,000 incl. VAT) | Forced to 0 VND gift, goes to bill Z |
| G-13 | pos-order.js:1080-1085 | Sell 980,000 incl. 8%; stale DB pre-tax price 760,000 | Must store 907,407 pre-tax + 72,593 tax (not 703,704 + 276,296) |
| G-14 | sale-code / docs/ma-phieu-hai-che-do.md | `26001AA20505` | Bill Z `26001AA20505Z`; return codes `{shop}.A{5}` / `{shop}.Z{n}Z` |
| G-15 | docs/ke-hoach-react-api/20 §1-§4 | — | Full column contract for sale / receipt / export / zsale / return / refund rows (shape fixture) |

No PHP unit test covers `TGS_POS_Money`, `calculate_order_total_from_products` or `create_order`. G-3 to G-13 are documented examples in comments, not executed tests.

---

## 7. Risks, surprises and conflicts with the brief

1. **PHP checkout is disabled.** Since 26/11/2026 every shop is React-only. `save_order` returns 409 `moved_to_api`, and SQL writes to sales vouchers are blanked by the write fence. Any "port the PHP checkout" plan must treat it as reference semantics only (react-shell.php:64-67, write-fence.php:46-52, 204-215; bizgpt-pos.php:311-313).
2. **The brief's assumption is confirmed, with nuance.**
   - Legacy PHP path: writes `local_ledger*` first in one MySQL transaction, and the accounting bridge picks the writes up by sniffing SQL through the WP `query` filter (`TGS_Acc_Events::on_query`). It is not a PHP hook call (ledger-mirror.php:488-511).
   - React path, per docs 16: accounting (PG) is the **single writer**. WP gets a one-way mirror through `ketoan-events` / `ledger-mirror`. Only when accounting is down does React post to `/fallback-orders`, which writes `local_ledger` directly; the official version later overwrites it, keeping the ids.
3. **Conflict with LUAT-TOI-THUONG P-0 ý 4** ("open-pos stands alone; bridge never writes into POS").
   - React-only + `render_not_connected` (HTTP 503) means a blog without accounting **cannot sell at all**; only the fallback exists, and it presupposes a React client.
   - `ketoan-events` lets accounting write into `local_ledger` directly, not via tsm.
   - `bizcity.app.json` and the canon promise `doc_ref pos.*` on write, but `doc_ref` / `txn_id` appear nowhere in the PHP code.
4. **Brief's `tgs_catalog_source local|ketoan` does not exist.** The real flag is `tgs_catalog_store` (global \| local, owned by tsm). The React "ketoan" catalog source is only planned (P001-9 / P3).
5. **Brief's voucher list is right but incomplete.**
   - Type 3 is an **item type** on the type-11 voucher, not a separate stock-in voucher.
   - Type 8 (refund payment) is written outside the return transaction by a hook, and never for exchanges.
   - Credit sales still create a 0 VND "default receipt" (type 7, cash).
6. **Money basis inconsistencies.**
   - Header `local_ledger_discount` is VAT-inclusive (floor of promo amounts), while item `discount_amount` is pre-tax.
   - Legacy client stores integer-rounded pre-tax `price`; the mapper stores 4 dp.
   - `TGS_POS_Money::refund()` differs from the refund actually stored.
   - JS has two change helpers (exact vs floor-to-1,000). The JS comment at pos-order.js:426-433 says "receipt = invoice total, change not editable", while the server (ajax-order.php:1573-1591) records actual received. The comments contradict each other.
   - JS allows 0 VND orders (pos-order.js:504-507) but the server min is 1,000 (order-handler.php:283-298).
7. **Concurrency / idempotency gaps.**
   - The `checkout_token` replay check is not under a lock (two concurrent posts can both pass); the stock `GET_LOCK` serialises only when enforcement is on.
   - PX code = MAX+1 with no lock and uses PHP `date()` instead of site time.
   - The QR commit lock is an `add_option` pseudo-lock.
   - Mirror idempotency, by contrast, is solid (`SELECT … FOR UPDATE` on `tgs_pos_mirror`).
8. **Security.**
   - `save_order` checks the nonce only.
   - POS access = any user with `read`.
   - `check_payment_status` with `force_commit` (manual "đã thanh toán", i.e. "paid") works for any logged-in user even with an invalid nonce.
   - PHASE-001 notes three AJAX handlers `switch_to_blog($_REQUEST['blog_id'])` before checking permissions (ajax-return:42, ajax-exchange-return:28, ajax-policy-stats:30).
   - `ketoan-events` picks the shop by scanning **all sites** for a branch code.
9. **Hard-coded `wp_` tables** in the checkout: `wp_global_product_lots` (order-handler.php:1963, 2124), `{base}global_product_name` (:410), `wp_global_selling_policy`. DDL runs from request paths: `ensure_ledger_item_columns` ALTER, `ALTER TABLE … local_ledger_person_tax_code` (ajax-order.php:91), `CREATE TABLE` for the inbox and mirror tables.
10. **External dependencies hold core rules not present in the repo:** promotions (`tgs_selling_policy`), loyalty (`tgs_loyalty_points`), QR / TTCK (`thanh-toan-chuyen-khoan`), e-invoice (`tgs-viettel-invoice`), accounting bridge, tsm (`TGS_Item_Variant` has a fallback; `TGS_Global_Transfer` is only guarded in places). The HTsoft price guard file named in docs is missing, although the JS still handles `htsoft_price_mismatch`.
11. **Exchange via `save_order` skips the server-side 3-working-day return window** (it is checked only in ajax-return and the exchange service). Return quantity in base units can produce fractional sale-UoM quantities (documented as intended).
12. **No void / cancel in PHP, no cash-count shifts, no server-side parked orders.** These need explicit specification for the rewrite. Today's "cancel" exists only as accounting's `pos.order.cancelled` → mirror soft delete.
13. **Tests:** none for checkout, money, payment plan, returns or splits. Most tests are integration scripts against a live LocalWP DB (blog 2), not CI-runnable. Pure tests: `test-price-rules.php`, `test-promo-migrate.php`, `test-de-nghi-uu-tien-ton.php`, `test-qr-relay.php`.
14. **Stale docs:**
    - DATABASE_ANALYSIS says sale = type 0.
    - HUONG_DAN / SIMPLE_SEARCH reference a nonexistent `tgs_pos.php`.
    - `ke-hoach-react-api/00` says "no code written".
    - PHASE-001 README says "no code", but SW1-8/SW1-10 code is merged.
    - Comments still say "SKU suffix Z" while the rule is now variant-based (`TGS_Item_Variant::sends_tax` / `is_internal`).
