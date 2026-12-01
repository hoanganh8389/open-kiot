# C — P0 source audit: open-pos-backend (tsm) + open-ketoan-bridge

Read-only audit for the Open-Kiot 2.0 TypeScript POS rewrite. Nothing in either repo was modified.

- (a) `d:/projects/ref-open-pos-backend` @ `0db92873` (2026-12-01) — WordPress plugin `tgs_shop_management` ("tsm").
- (b) `d:/projects/ref-open-ketoan-bridge` @ `928fc58` (2026-12-01) — WordPress plugin `tgs_accounting_bridge` / open-ketoan-bridge.

Citations use `file:line` relative to the repo root. `A:` = open-pos-backend, `B:` = bridge. Anything I could not confirm in source is marked **TBD—SOURCE**.

---

## 0. Governing rules (read first)

Both repos have `CLAUDE.md`, which contains only `@LUAT-TOI-THUONG.md`, and an identical `LUAT-TOI-THUONG.md` ("Supreme law P-0", owner, 23/11/2026).

| ID | Rule | Evidence |
|---|---|---|
| P-0.1 | bizcity.vn multisite: **each blog = one accounting tenant, per-blog API key** | A:LUAT-TOI-THUONG.md:10, B:LUAT-TOI-THUONG.md:10 |
| P-0.2 | Self-host chain: **one open-ketoan, one shared install key (`okti_…`), each blog its own tenant**; one site = one shop = one tenant | :11 |
| P-0.3 | **Legal entity belongs to the book, not to tenant_id.** tenant_id is only a technical isolation key. Never derive the entity, its name or its MST from the key or the blog id | :12, B:LUAT:34 |
| P-0.4 | The deployment model must be **declared** (`TGS_ACC_DEPLOYMENT` → Settings choice → single site). Never guess it | :14, B:includes/class-tgs-acc-profile.php:4-12 |
| P-0 ý4 | Three layers, with one-way dependency **open-pos ← tsm ← bridge ← open-ketoan**. The POS must still sell with tsm off; tsm must still accept manual input with the bridge off. The bridge writes into tsm tables and never directly into POS sale flow | :18-27 |
| I-0 | Bridge reads the POS ledger read-only. It never writes to the POS sale ledger, except the mirror path (§4.10) | B:includes/class-tgs-acc-source-pos.php:7 |
| I-5 | One money formula, copied from POS `TGS_POS_BCTK_Sales_Service::sales()` | B:class-tgs-acc-source-pos.php:13-16 |

**Implication for the rewrite.** The new system must model `deployment profile ∈ {bizcity, chain, single}` explicitly, and must model shop = tenant = book, with the legal entity on the book.

---

## 1. Docs index

The README of (a) is the stock template boilerplate ("Your Name", v1.0.0), so it is useless as a spec. The README of (b) is one line plus the OpenSilk footer.

### (a) open-pos-backend `docs/`

| File | Title (short) | Date | Status / notes |
|---|---|---|---|
| docs/NO-CHUAN-NEN.md | Foundation debt (tsm) | 2026-11-25 | debt list |
| docs/canon/README.md | Cross-app canon for tsm | 2026-11-24 | pointer to canon |
| docs/gia-va-don-vi-tinh.md | **Price & UoM — `TGS_Price_List`** | 2026-08-13 | v1.0. Core for price resolution |
| docs/ma-hang-so-va-bien-the.md | **Numeric SKU, child items, Variant field, send-to-tax** | — | normative |
| docs/lo-hang-xuyen-suot.md | **Lots end-to-end (WP ↔ accounting)** | 10/11/2026 | normative: lots owned by accounting |
| docs/mo-hinh-tien-va-bang-local-ledger-item.md | Money model & `local_ledger_item` | 08/09/2026 | normative money model |
| docs/mo-hinh-danh-muc-san-pham.md | Category ↔ product model (HTsoft standard) | 09/09/2026 | |
| docs/duong-dan-danh-muc.md | Category path | 09/09/2026 | |
| docs/quan-ly-thue-suat.md | Tax-rate management | 2026-09-05 | R00/R05/R08/R10/KCT |
| docs/global-product-api.md | Global product API | — | |
| docs/lich-su-mua-hang-toan-he-thong.md | Cross-shop customer purchase history | 25/08/2026 | |
| docs/huong-dan-thay-doi-database.md | DB change guide | — | |
| docs/dankymua_htsoft_purchase_analysis_task.md, docs/plans/* | HTsoft purchase analysis, max-stock plugin | — | legacy plans |
| docs/reports/bao-cao-tong-hop-he-thong-kho-tgs.* | Warehouse system summary report | — | md/docx/pdf/html |
| docs/nghiem-thu/README.md, _MAU.md | Acceptance-ticket template | 2026-11-25 | |
| docs/nghiem-thu/danh-muc/NT-DM-001 | SKU prefix by level-3 group | 2026-11-26 | acceptance ticket |
| docs/nghiem-thu/danh-muc/NT-DM-002 | Group SKU code on group form (GRP-BLOCK-005/6/7) | 2026-11-26 | acceptance ticket |
| docs/nghiem-thu/gia/NT-GIA-001 | Self-managed shop price list | 2026-11-26 | acceptance ticket |
| docs/nghiem-thu/he-thong/NT-HT-001 | Buffer data mode api/local/global | 2026-11-26 | acceptance ticket |
| docs/phases/BANG-VIEC.md + bang-viec.json | Task board | 2026-11-25 | status lives in open-setup |
| docs/phases/PHASE-001-DANH-MUC-THEO-SITE-DONG-BO-KETOAN/* (00…95, archive 26-28, lanes, evidence ~40 files) | Per-site catalog + ketoan sync | 2026-11-20 → 26 | SW1–SW4 smallwins. Archive 26/27/28 = superseded decisions of 21-22/11 |
| docs/phases/PHASE-002-LAT-DOC-MOT-DON-BAN/* (00 ADR, 10, 20, **21**, 30, 40, evidence) | Vertical slice: one sale from till to ledger | 2026-11-21/22 | README status "📄 tài liệu (S0)". **21 = S002-17 design: merge payments into sale (not implemented in bridge, see R-B14)** |

### (b) open-ketoan-bridge `docs/`

| File | Title | Date | Notes |
|---|---|---|---|
| docs/LUONG-BAN-HANG-SANG-KE-TOAN.md | **From one POS sale to the accounting books** | 10/10/2026 | Example JSON at :135-152. **Stale vs code** on `payments` (R-B14) |
| docs/CAU-HINH-KET-NOI.md | Connection config — four cases | 2026-11-21 | |
| docs/MO-RONG.md | Accounting gate — team guide | 17/10/2026 | |
| docs/NO-CHUAN-NEN.md | Foundation debt | 2026-11-25 | |
| docs/canon/README.md | Canon pointer | 2026-11-24 | |
| docs/nghiem-thu/* | Acceptance template | 2026-11-25 | |
| docs/phases/PHASE-001-KET-NOI-THEO-BLOG/{00,10,40,70,95,README} | Per-blog connection, one blog = one tenant | 2026-11-21 | |
| …/evidence/*.md (21 files) | b001-c4 per-shop lock, OKT-CAU-DAO breaker, H2 warehouses, H4 reconcile, I3 till-doesn't-wait, SC-1, SC-2 daily, SET-2/3 install key, TOPO-2/8/9, TRACE, MD3 code map, SW2-1/2-2, SW3-4, SW4b-1/2 | 2026-11-21 → 25 | run evidence |

---

## 2. Source inventory

Confidence: H = read the code; M = read the header plus partial code; L = name or header only.

### (a) open-pos-backend

| File | Responsibility | Entry | Tables | Events / hooks | Rules | Conf | Tests |
|---|---|---|---|---|---|---|---|
| database/class-tgs-database.php | All DDL (≈80 CREATE), migration runner, global-DDL lock | `activate`, `maybe_auto_upgrade`, `create_tables`:131 | all (§3) | admin_init | R-A01 global DDL once per version + 10-min site-transient lock :187-217 | H | — |
| database/migrations/*.php (≈75) | Incremental ALTERs | `run_migrations`:444 | various | — | drop-variant migration **commented out** :487 | M | — |
| run-migration.php | Manual one-off migration (`add_index_to_global_product_name`) | HTTP direct, `manage_options` :11 | global_product_name | — | — | H | — |
| includes/class-tgs-constants.php | Table-name constants, ledger/person/item type enums | define() | — | — | ledger types :598-660 | H | — |
| includes/class-tgs-shop-site.php | Single/multisite wrapper (same API as bridge `TGS_Acc_Site`) | static | — | — | R-A10 no direct multisite calls | H | tests/shop-site-test.php, ms0-census-test.php |
| includes/class-tgs-work-blog.php + mu-plugin/tgs-work-blog.php | "Working branch": cookie `tgs_wb` → `switch_to_blog` at boot | mu-plugin boot | — | — | signed cookie, only blogs the user belongs to :1-17 | M | — |
| includes/class-tgs-permission-helper.php | Delegates to **external** plugin `tgs_permission_system` | `can($fn,$action)` :74 | (external) | — | function codes NHAPGIA/MUAHANG/NHAPKHO :101-108 | H | — |
| functions/class-tgs-catalog-store.php | `tgs_catalog_table($kind,$blog)` — global vs per-blog catalog tables | `TGS_Catalog_Store::table`:72 | 6 kinds :34-41 | `tgs_catalog_store_changed`, `wp_initialize_site` | R-A02, R-A03 | H | tests/catalog-store-wp-test.php |
| functions/class-tgs-catalog-source.php | Catalog **master** per blog `local\|ketoan`, write gate | `tgs_catalog_source`:29, `tgs_catalog_write_gate`:198 | options | `tgs_catalog_source_changed`, filters `tgs_okt_connected`, `tgs_catalog_source_default` | R-A04, R-A05 | H | test-catalog-source-gate-wp.php, test-catalog-source-admin-wp.php |
| functions/class-tgs-data-mode.php | Buffer read mode `api\|local\|global` per blog | `TGS_Data_Mode` | options | — | NT-HT-001 :1-30 | M | test-data-mode-wp.php |
| functions/class-tgs-price-list.php | Price-list resolution, UoM configs, base price | `current_id`:102 | price_list, price_list_blog, stock_convert | — | R-A06 | H | test-catalog-price-wp.php |
| functions/class-tgs-shop-price-lists.php | Self-managed shop price lists (SW2-0e) | `lists/create/rename/set_active/set_unit_price` | catalog price tables via `tgs_catalog_table` | `user_has_cap` (cap `tgs_catalog_site_edit`) :37-50 | no delete of price lists (Q7) | M | test-shop-price-lists-wp.php |
| functions/class-tgs-catalog-{sku,group-code,rules,standard,readiness,migrate,price}.php | SKU generation from group tree, H-1…H-19 product standard, readiness score, network→blog copy | various | catalog tables | `TGS_Catalog_Rules::changed` | H-rules (doc 16) | L–M | many test-catalog-*-wp.php |
| functions/class-tgs-item-variant.php | `item_id`, variant, send-to-tax, edit lock | `item_id($sku)`, `edit_lock_reason`, `ticket_tax_path` | global_product_name | — | R-A08 | M | — |
| functions/class-tgs-tax-code.php | Tax code parse R00/05/08/10/KCT | static | — | — | R-A09 :10-17 | H | — |
| functions/class-tgs-okt-map.php | Per-blog map `local_code → remote_code` (method/reason/tax) | `TGS_Okt_Map` | `{prefix}tgs_okt_map` | — | admin rows never overwritten by auto :9-13 | H | tests/okt-map-test.php |
| functions/class-tgs-data-warehouses.php | Warehouse zone by data mode | static | `{prefix}local_warehouse_zone` | — | default zone sort_order ≥100 :8-14 | M | — |
| functions/class-tgs-global-product-source.php | Product read API, **stock derived from ledger** | `get_stock_for_skus`:880 | local_ledger(_item) | — | R-A11 | H | test-product-source-table-wp.php |
| functions/class-tgs-global-transfer.php | Two-leg global transfer | — | wp_global_transfer(_item) | `tgs_global_transfer_changed` | — | L | — |
| functions/api/class-tgs-api-{sales,products,customers,lots,global-lots,return,customer-insights}.php | REST for POS / apps | REST | ledger, catalog, person | — | — | L | — |
| functions/ajax/*.php (≈30) | Admin AJAX (product, price, ticket, tax, supplier…) | wp_ajax_* | — | — | base `check_permission` :10-19 | M | — |
| tools/golden/*.sh/.php | Golden cases G1–G4, G17, SW4 | CLI | — | — | — | M | itself |

### (b) open-ketoan-bridge

| File | Responsibility | Entry | Tables read (POS) / written | Events | Rules | Conf | Tests |
|---|---|---|---|---|---|---|---|
| includes/class-tgs-acc-mapper.php | POS row → accounting doc JSON | `sale`:214, `sale_return`:262, `export_adjust`:347, `supplier_doc`:437, `global_transfer`:546, `adjustment`:626, `cash_transfer`:678, `payment`:715 | — | filters `tgs_acc_method_map`, `tgs_acc_method_label_code` | R-B01…R-B08 | H | source-pos-test.php, code-map-test.php |
| includes/class-tgs-acc-source.php | Read POS ledger for every doc type; branch code | `sale_rows`:70, `payment_rows`:260, `supplier_doc_rows`:328, `export_adjust_rows`:390, `global_transfer_rows`:488, `adjustment_rows`:562, `deleted_keys`:626, `offsets_by_sale`:730, `branch_of_blog`:201 | §4.9 | filter `tgs_acc_sale_source`, `tgs_acc_branch_code` | approved-only, not-mirror | H | source-pos-test.php |
| includes/class-tgs-acc-source-pos.php | Sale/return straight from `{prefix}local_ledger*` | `sale_rows`:53, `return_rows`:73, `line_money`:100 | local_ledger, local_ledger_item, local_ledger_person, wp_users, global_product_name | — | I-0, I-5 | H | source-pos-test.php |
| includes/class-tgs-acc-pusher.php | Build → hash → version → batch send → cancel; status pull | `build`:34, `send`:380, `cancel`:462, `check_branch`:514, `refresh_status`:564 | writes push_log | — | R-B09…R-B12 | H | status-test.php |
| includes/class-tgs-acc-push-log.php | Send journal (= queue state) | `save`:218, `set_status`:209, `cancel_keys`:137 | `{base}tgs_acc_push_log`, `_tax`, `tgs_acc_push_run` | — | DELIVERED :164 | H | status-test.php |
| includes/class-tgs-acc-events.php | Realtime capture via `query` filter; JSONL event + retry files; breaker; pause | `on_query`:255, `flush`:451, `retry`:703, `pause`:840, `resume`:880 | files `uploads/tgs-acc-events/YYYY/MM/*.jsonl` | `tgs_acc/event`, `tgs_global_transfer_changed`, cron `tgs_acc_events_retry`, `tgs_acc_status_pull` | R-B13 | H | breaker-test, i3-test, pause-cli-test, retry-blog-gone-wp-test |
| includes/class-tgs-acc-gate.php | Pull gate: ERP pulls `GET /wp-json/tgs-acc/v1/pending` | `pending`:193, `acknowledge`:246 | push_log | REST | Bearer gate key | H | — |
| includes/class-tgs-acc-api-client.php | HTTP client, headers, error mapping | `request`:312, `for_blog`:375 | — | — | R-B15 | H | status-test, config-test |
| includes/class-tgs-acc-install.php | Install key `okti_`, `X-OKT-Blog`, register/ping blogs | `key`:52, `headers`:85, `register`:198 | site option `tgs_acc_install` | cron ping 5 min | hold if not linked | H | install-test.php |
| includes/class-tgs-acc-config.php / -profile.php / -blog-keys.php | URL/key per blog, key_mode own/install/legacy/none, deployment profile | `key_mode`:164, `Profile::current` | options | — | P-0.4 | M | config-test, profile-test, blog-keys-wp-test |
| includes/class-tgs-acc-selfcheck.php | SC-0b…SC-12 self-check, auto-pause | `run`:51, `enforce`:310, `daily` | options | cron 02:30 | §5.6 | H | selfcheck-test, sc2-test, selfcheck-live |
| includes/class-tgs-acc-reconcile.php | WP ↔ ERP docs and stock per SKU (read-only) | `TGS_Acc_Reconcile` | build + API | — | SIGN :36 | M | reconcile-test.php |
| includes/class-tgs-acc-code-map.php | Apply tsm `tgs_okt_map` before hashing | `apply`:30 | `{prefix}tgs_okt_map` | — | idempotent | H | code-map-test.php |
| includes/class-tgs-acc-warehouse-sync.php | Warehouses from ERP → `local_warehouse_zone`; normalize line warehouseCode | `normalize`, `sync` | `{prefix}local_warehouse_zone` | cron hourly | unknown code dropped → ERP default | M | warehouse-sync-test.php |
| includes/class-tgs-acc-catalog-sync.php | Pull catalog feed into tsm catalog tables; write lock | `sync`:296, `product_row`:607, `apply_units`:665, `apply_prices`:710 | §3.4 | cron 5 min, REST `catalog-changed`, filters `tgs_okt_connected`, `tgs_catalog_source_default`, `tgs_catalog_readonly` | R-A07 | H | catalog-dryrun-wp-test, catalog-event-wp-test, catalog-source-wp-test |
| includes/class-tgs-acc-catalog.php | API catalogue (all endpoints, doc types, keys) | `all()`:22 | — | filter `tgs_acc_bridge_api_catalog` | contract summary | H | — |
| includes/class-tgs-acc-ledger-mirror.php, -trade-mapper.php, -ketoan-events.php | Reverse path: accounting-made sale/return → POS `local_ledger` copy (`source_id = 'pg:<id>'`) | — | writes local_ledger* | — | not re-sent | M | mirror-giu-dong-wp-test |
| includes/class-tgs-acc-{switch,tenant-prepare,catalog-dryrun,branch-sync,supplier-sync,trace,connection,embed,lists,admin,cli}.php | Source switch local→ketoan, tenant prepare, dry-run, UI, CLI | — | — | — | — | L | switch-wp-test, tenant-prepare-wp-test, trace-test, connection-wp-test |
| tools/{day-ke-toan,doi-chieu-ke-toan,danh-muc-hang,htsoft-chi-doc,xuat-tai-san-cu}.php | CLI push, reconcile, catalog import/pull | CLI | — | — | — | L | — |

---

## 3. Legacy ERD (text)

### 3.1 Tenancy: blog ↔ shop ↔ tenant ↔ branch ↔ warehouse

- **Two table scopes.**
  - `{base_prefix}global_*` = one network-wide copy (e.g. `wp_global_product_name`).
  - `{prefix}` = per blog (e.g. `wp_95_local_ledger`).
  - Evidence: A:database/class-tgs-database.php:180-187, A:includes/class-tgs-constants.php:93-351.
- **Shop = WordPress blog (`blog_id`).** Each blog has its own ledger (`{prefix}local_ledger*`).
- **Shop code.**
  - `wp_blogs.tgs_site_code` is an extra column on the WP core table. It is read by A:functions/class-tgs-global-transfer.php:114, A:admin-views/pages/book-close.php:25-30 and B:class-tgs-acc-catalog-sync.php (`blog_codes`).
  - **Who creates the column is TBD—SOURCE**: there is no ALTER in either repo.
  - It doubles as "Kho" (default warehouse) when the blog is not connected: A:class-tgs-data-warehouses.php:13.
  - Also `wp_global_deployment_shops(tgs_site_code UNIQUE, blog_id, is_active)` A:class-tgs-database.php:2795-2819, and `wp_global_vat_shops` :2906.
- **Accounting branch code** (`branchCode`) is resolved in this order (B:class-tgs-acc-source.php:186-235):
  1. `TGS_ACC_BRANCH_CODES[blog]` constant
  2. blog option `tgs_acc_branch_code` (≤32 chars)
  3. site option `tgs_multisite_hierarchy_data.sites[blog].htsoft_srid` → `wp_htsoft_chinhanh.TEN`
  4. tgs-bc-tk site code
  5. blogname
- **Tenant.**
  - The tenant is never stored as the truth. It is read from `GET /api/v1/tenant` (B:selfcheck.php:101-120).
  - Admin confirms it into blog option `tgs_acc_tenant_code` (:27). The map `tgs_acc_tenant_map` is used by SC-3 (:28).
  - tsm exposes `tgs_tenant_of_blog()` for display only: A:functions/class-tgs-catalog-source.php:168-175.
- **Key per blog** (`key_mode`, B:class-tgs-acc-config.php:164-174), checked in this order:
  1. `own` — per-blog key
  2. `install` — chain profile plus install key, sent with `X-OKT-Blog`
  3. `legacy` — network shared key
  4. `none`
- **Warehouse.**
  - `{prefix}local_warehouse_zone(id, zone_code UNIQUE, zone_name, sort_order, is_deleted)` A:class-tgs-database.php:1132-1151.
  - It is a copy of ERP warehouses (DM12) for the connected branch. The default warehouse is at sort_order 100 (A:class-tgs-data-warehouses.php:8-25).
  - Line-level `local_ledger_item.local_ledger_item_warehouse_zone` (:1046).

### 3.2 Catalog: product, variant, UoM, barcode, group

| Table (scope) | Key columns | Cite |
|---|---|---|
| `wp_global_product_name` (network; also per-blog clone `{prefix}tgs_catalog_product`) | PK `global_product_name_id`, **UNIQUE `global_product_sku`**, `global_product_name`, `global_product_unit` (base UoM), `global_product_barcode_main` VARCHAR(500) (single main barcode), `global_product_special_barcode`, `global_product_price`/`_tax`/`_price_after_tax` (**not** used for selling price, see R-A06), `global_product_is_kct`, `global_product_is_main`, `global_product_htsoft_type` (5 = purchase-only, no sale), `global_product_htsoft_bit1` (export-adjust), `global_product_cat_id`, `global_product_category_path`, `global_product_parent_sku` (= **HSD child code, not ERP family**), `global_product_hsd`, `id_sync_api`, `global_product_item_id` VARCHAR(26) ULID, `global_product_parent_item_id`, `global_product_variant` ('normal'), `global_product_send_tax` (1), `is_deleted`, `global_blog_id` | A:class-tgs-database.php:879-944 (item_id :922, send_tax :925, UNIQUE :927) |
| `{prefix}local_product_name` (per blog, **legacy**; "no longer a read source") | `local_product_name_id`, `global_product_name_id`, per-blog name/status/price/tax/sku/unit, `is_under_24m` | :825-877, comment :874-878 |
| `wp_global_product_cat` (network; per-blog `{prefix}tgs_catalog_cat`) | PK id, `global_product_cat_code`, `_name`, `_path` (`\`-joined), `_parent_id`, `blog_id_active` (default −1), `id_sync_api` (= ERP group code when not numeric), plus `global_product_cat_sku_code` VARCHAR(20) (migration 2026_11_24 / EXTRA) | :1253-1281; A:class-tgs-catalog-store.php:51-53 |
| `{prefix}local_product_cat` | per-blog legacy cat (screen removed in SW1-4c) | :682-699 |
| `wp_global_htsoft_unit_base` (network; per-blog `tgs_catalog_unit`) | **UoM master per SKU:** `global_product_sku` (utf8mb4_bin), `convert_unit`, `convert_to_htsoft` (= ratio to smallest unit), `convert_from_tgs` (=1), `is_default_unit`, `unit_weight_kg`, `unit_price` (not authoritative). UNIQUE(sku, unit) | :799-823 |
| Variants | Variant tables were dropped by migration 2026_06_01, which is **commented out** in the runner (:487). The current model is a numeric parent/child SKU with `variant` field (normal/internal/clip/expiry/program/share/promo/legacy) | A:database/migrations/2026_11_09_000100…:3-8; A:docs/ma-hang-so-va-bien-the.md:7-14 |
| `wp_global_milk_under24m` | SKU list where promotions are blocked (milk for under-24-month infants) | migration 2026_05_07; bridge `apply_milk` B:catalog-sync.php:695 |
| `wp_global_product_sci_mapping`, `wp_global_supplier_product` | supplier mapping (SKU-based since 2026_06_06) | migrations |

### 3.3 Prices (branch vs company)

| Table | Key columns | Cite |
|---|---|---|
| `wp_global_htsoft_price_list` | `price_list_code` UNIQUE, `price_list_name`, `price_list_status`, `is_default`, `is_company_default`, `htsoft_pricegroup_id` | :737-761 |
| `wp_global_htsoft_price_list_blog` | **UNIQUE(blog_id)** → `global_htsoft_price_list_id`. One price list per website | :768-791 |
| `wp_global_htsoft_stock_convert` | **price rows**: `price_list_id × global_product_sku × convert_unit` UNIQUE, `unit_price` (VAT-inclusive, per that UoM), `convert_to_htsoft` (ratio copied from unit_base), `is_default_unit`, `default_unit_overridden`, `note_overridden` | :701-731 |

**Resolution** (A:functions/class-tgs-price-list.php:102-156):
1. Take the `price_list_blog` row for the blog.
2. If there is none, take the list with `is_default=1` (lowest id).
3. If there is none, 0.

**Base price** (docs/gia-va-don-vi-tinh.md:80-82):
1. Use `unit_price` of the ratio=1 row.
2. Otherwise use the first priced row ÷ ratio.
3. Otherwise 0. **Never fall back to `global_product_price`.**

On the ERP side, a branch with no explicit assignment gets the company list; an unknown branch keeps its current list: B:catalog-sync.php:420-458.

### 3.4 Catalog tables per blog (`tgs_catalog_table`)

The `KINDS` map in A:class-tgs-catalog-store.php:34-41 pairs each global table with a per-blog table:

| Kind | Global table | Per-blog table |
|---|---|---|
| product | global_product_name | tgs_catalog_product |
| cat | global_product_cat | tgs_catalog_cat |
| price_list | global_htsoft_price_list | tgs_catalog_price_list |
| price_list_blog | global_htsoft_price_list_blog | tgs_catalog_price_list_blog |
| price | global_htsoft_stock_convert | tgs_catalog_price |
| unit | global_htsoft_unit_base | tgs_catalog_unit |

- Per-blog tables are created with `CREATE TABLE … LIKE` the global table (:110). Global columns added later are copied over (:116-128).
- Extra per-blog product columns are `source` ('local'), `erp_synced_at`, and `erp_hash` CHAR(40) (:44-49).

### 3.5 Tax

- Columns `global_product_tax` (%) and `global_product_is_kct`.
- The code layer is `TGS_Tax_Code`. Unknown or blank becomes R00 (A:class-tgs-tax-code.php:10-17).
- Line-level `local_ledger_item_tax_percent`, `_is_kct`, `_tax_amount`, `_tax_amount_before_discount` (:994-1048).
- Separate VAT shop list: `wp_global_vat_shops` (:2906).

### 3.6 Customers, staff, persons

- `{prefix}local_ledger_person` (:653-680) has:
  - `local_ledger_person_type` (1 supplier, 2 customer, 3 employee, 4 partner; A:constants.php:581-595)
  - code, name, phone, email, tax_code, address, baby_birthdate, `global_ledger_person_id`, `htsoft_khid`, `user_wp_id`
- `wp_global_customer_directory` (:3098-3140): network customer index keyed by **normalized phone** (UNIQUE), with rollups `shops_json`, `order_count`, `total_spent`.
- `wp_global_customer_purchase` (migration 2026_08_25).
- Staff are WP users. On documents, the employee is `user_login` (B:mapper.php:170-184).
- `wp_global_supplier` holds suppliers (unique supplier code since 2026_06_11).

### 3.7 Ledger (documents) and stock

`{prefix}local_ledger` (:946-992):
- `local_ledger_id`, `local_ledger_code`, `local_ledger_code_source`
- `local_ledger_type` (enum below), `local_ledger_parent_id`, `local_ledger_ticket_date`
- `local_ledger_person_id`, `local_ledger_meta_id` → `{prefix}local_ledger_meta(local_ledger_meta_value JSON)`
- `local_ledger_status`, **`local_ledger_approver_status`** (1 approved, 2 rejected; :967), `local_ledger_total_amount`, `local_ledger_discount`
- `local_ledger_source_id` (`'pg:<id>'` = mirror from accounting; :980), `local_ledger_advance_meta` JSON (export_reason.code, invoice…), `local_ledger_software_source`, `supplier_id`, `is_deleted`

**Types** (A:includes/class-tgs-constants.php:598-660):

| Code | Meaning |
|---|---|
| 1 | purchase/stock-in |
| 2 | export (sale's child stock-out; or export-adjust when no parent) |
| 3 | return |
| 4 | transfer |
| 5 | adjustment |
| 6 | damage |
| 7 | receipt (thu) |
| 8 | payment (chi) |
| 9 | purchase order |
| **10** | **sale order** (spawns child type 2) |
| **11** | **customer return** |
| 16 | supplier return |
| 20 | identifier generate |
| 21 | product edit / inventory adjustment |

Bill Z (internal, not sent to tax) = a type-10 child of a type-10 sale, with code suffix "Z" (B:source-pos.php:266-279).

`{prefix}local_ledger_item` (:994-1050):
- `local_ledger_id`, `local_ledger_item_type` (1 import, 2 export, 9 PO; A:global-product-source.php:18-20), `local_product_sku`, `global_product_name_id`
- `quantity` (**smallest UoM**), `local_ledger_item_unit_quantity`, `_unit_ratio` DECIMAL(15,4), `_unit_name`
- `price` (**pre-tax per smallest unit**), `local_ledger_item_discount_amount` (pre-tax, whole line), `_tax_percent`, `_is_kct`, `_tax_amount`, `_gift_type`
- `lot_code`, `exp_date`, `batch_id`, `list_product_lots` JSON, `_warehouse_zone`, `selling_policy_id`, `batch_cost_breakdown` JSON

**Stock** has no balance table. It is SUM over `local_ledger_item` joined to `local_ledger`:
- approved = `actual_stock`; plus projected, pending and rejected deltas
- import is `+|qty|`, export is `−|qty|`
- type-9 items are excluded
- Evidence: A:class-tgs-global-product-source.php:880-952. Global transfer stock is added by `add_global_transfer_stock`.

**Lots and expiry.**
- `wp_global_product_lots` (:1178-1250) is the per-unit identifier/barcode lot registry: `global_product_lot_barcode`, `lot_code`, `mfg_date`, `exp_date`, `source_blog_id`, `to_blog_id`, active flags, `batch_id`, `identifier_ledger_id`.
- `wp_global_batch` / `_movement` (:1656-1745) hold costing batches.
- Per the normative doc, **lots are owned by accounting** (`item_lots`). WP only writes the lot number on the line, and an empty lot means "earliest expiry first" on the ERP side (A:docs/lo-hang-xuyen-suot.md:8-16).

**Min/max per shop**: `wp_global_sku_stock_config(product_sku, blog_id UNIQUE, site_type 0 shop/1 warehouse, min_qty, max_qty, is_active)` (:1481-1506).

**Payment methods**: `wp_global_payment_method(pm_name UNIQUE, via_bank, via_qrcode, bank_id, discount_rate, …)` (:2094-2125), plus `wp_global_bank`, `wp_global_money_voucher` and related tables.

**Code map**: `{prefix}tgs_okt_map(map_kind method|reason|tax, local_code utf8mb4_bin, remote_code, map_source auto|admin, tenant_code, used_count)` UNIQUE(kind, local_code) (:4050-4069).

### 3.8 Bridge-owned tables / files

- `{base}tgs_acc_push_log` and `{base}tgs_acc_push_log_tax`: `blog_id`, `doc_key` **UNIQUE** VARCHAR(160), `doc_type`, `doc_no`, `doc_date`, `version`, `content_hash` CHAR(32), `status` VARCHAR(16), `message`, `pushed_at` (B:class-tgs-acc-push-log.php:61-79).
- `{base}tgs_acc_push_run`: per-run summary (:81-101), keeps the last 5000 runs (:262-266).
- **The retry queue is not a table.** It is JSONL files `wp-content/uploads/tgs-acc-events/YYYY/MM/YYYY-MM-DD.jsonl` and `.retry.jsonl` (B:class-tgs-acc-events.php:14-23).
- Options:
  - per blog: `tgs_acc_paused`, `tgs_acc_paused_reason`, `tgs_acc_breaker`, `tgs_acc_tenant_code`, `tgs_acc_branch_code`, `tgs_acc_sale_source`
  - network: `tgs_acc_install`, `tgs_acc_paused_map`, `tgs_acc_catalog_cursor`, `tgs_acc_known_branches`

---

## 4. Business rules (IDs + evidence)

### Catalog / master data (A)

| ID | Rule | Evidence |
|---|---|---|
| R-A01 | Global DDL runs once per DB_VERSION with a network lock. Without it, about 70 shops ALTER the same table at once and the network stalls | A:class-tgs-database.php:191-217 |
| R-A02 | `tgs_catalog_store` per blog ∈ {global (default), local} decides **which table set to read/write**. Switching to `local` is refused if the blog's product table is empty, unless `--force` | A:class-tgs-catalog-store.php:64-69, 181-201 |
| R-A03 | **New sites default to `local`** (filter `tgs_catalog_new_site_store`) | :160-174 |
| R-A04 | `tgs_catalog_source` per blog ∈ {local (default), ketoan} = **who is master**. It is separate from store. Every change is logged (≤50 rows: user, from/to, via, reason) and audit-logged | A:class-tgs-catalog-source.php:29-109 |
| R-A05 | Write gate: if source = ketoan, block groups `erp` (items, groups, UoM, barcode), `price` and `tax` **in every connection state**, with HTTP 403 `tgs_catalog_source_ketoan`. The bridge pull path writes tables directly, bypassing the gate. Escape hatch: filter `tgs_catalog_write_gate_allow` | :191-218 |
| R-A05b | Switching ketoan → local needs `manage_network_options` (multisite) or `manage_options` (single site). Switching local → ketoan only after the bridge returns ready: connected, map built, codes matched, full pull, zero diff | :111-139 |
| R-A06 | Selling price always comes from the price list of the blog's assigned list (or the default list). `global_product_price*` is never used for sale price. Every stock_convert query **must** filter `price_list_id`, or ratios get overwritten across lists | A:docs/gia-va-don-vi-tinh.md:21-24, 80-82; A:class-tgs-price-list.php:102-156 |
| R-A06b | Exactly one `is_default_unit` per (list, SKU). It is set by an admin and **code must not guess** it | docs/gia-va-don-vi-tinh.md:39-41 |
| R-A07 | Ketoan-mastered sync (bridge) is described in §5.8 | B:catalog-sync.php |
| R-A08 | SKU is numeric. Identity is `item_id` (ULID, issued by ERP); variant lives in a field, not a suffix. `send_tax` is the only basis for tax split: Internal variant is always 0; a 0đ line not sent to tax goes to bill Z. The send_tax/variant field is locked once the code has movements | A:docs/ma-hang-so-va-bien-the.md:7-35; B:catalog-sync.php:494-505 (bridge forces send_tax=0 for `internal`) |
| R-A08b | Tax path per stock ticket reason: NMH9/NTR9/NTT9/NVT9 must all be non-tax SKUs; NMH1/3/4, NTR1, NTT1, NVT1/4 must be tax SKUs; XTA/XTA3 must be non-tax (warn or block per switch) | A:docs/ma-hang-so-va-bien-the.md:37-46 |
| R-A09 | Tax code parse: blank or unknown → R00. KCT → is_kct=1. 0/5/8/10 → R00/R05/R08/R10 | A:class-tgs-tax-code.php:10-17 |
| R-A10 | No direct multisite calls; go through `TGS_Shop_Site` (single-site safe) | A:includes/class-tgs-shop-site.php:1-14; A:LUAT:35 |
| R-A11 | Stock = SUM of approved ledger items; there is no stored balance | A:class-tgs-global-product-source.php:880-952 |
| R-A12 | Lots are owned by accounting. Line lot left empty → ERP picks earliest expiry (same expiry: FIFO). Over-selling a lot goes to the "no-number lot". Costing is monthly weighted average | A:docs/lo-hang-xuyen-suot.md:8-26 |
| R-A13 | Price list cap: `unit_price` ≤ 9,999,999,999,999.99; price lists are not deletable | A:class-tgs-shop-price-lists.php:39-40, header :17 |

### Bridge (B)

| ID | Rule | Evidence |
|---|---|---|
| R-B01 | Only **approved** (`local_ledger_approver_status=1`), not-deleted, **not-mirror** (`local_ledger_source_id NOT LIKE 'pg:%'`) documents are selected. Date window = ticket_date in range **OR** updated_at in range | B:source-pos.php:140-166; B:source.php:144-158 |
| R-B02 | Sale lines come from the **child type-2** ledger of the type-10 sale. Return lines sit on the type-11 itself | B:source-pos.php:8-10, 169-205 |
| R-B03 | Line money (I-5), from B:source-pos.php:100-130: `consumer = round(price·qty − discount + tax_amount)`; `dg_sale = round(price·ratio·(1+pct/100))`; `ck_sale = max(0, round(dg_sale·qty/ratio − consumer))`; `total = max(0, round(dg_sale·qty/ratio − ck_sale))`. If pct>0, `before` = Viettel `api_line_amounts` (else `round(qty·price − discount)`) and `tax = total − before`. Otherwise `before = total`, `tax = 0`. Amounts are whole đồng | B:source-pos.php:100-130 |
| R-B04 | All amounts are positive; docType gives the direction | B:mapper.php:95, 103-104; doc :167 |
| R-B05 | Tax code: KCT → 'KCT'; numeric → 'R' + 2-digit rounded; unknown → R08 if tax>0 else KCT | B:mapper.php:77-86 |
| R-B06 | `qty` is in smallest UoM; `unit` = base unit (`dvt_goc`); `unitQty`/`unitRatio` = sale UoM (ratio ≥1) | B:mapper.php:111-116 |
| R-B07 | Partner code = customer phone. Without one, ERP attaches "Khách lẻ" (walk-in). Employee code = WP `user_login` | B:mapper.php:151-184 |
| R-B08 | Bill Z: `internalOnly=true`, no invoice block | B:mapper.php:226, 248 |
| R-B09 | Hash = `md5(json_encode(doc without version))` computed **before** `sourceRef` decoration | B:pusher.php:24-28, 388-390 |
| R-B10 | Version: unchanged hash and delivered → skip; changed hash → prev+1; previous error with same hash → same version | B:pusher.php:393-398 |
| R-B11 | Code map (method/reason/tax) is applied **before** hashing, so fixing the map bumps the version and resends | B:class-tgs-acc-code-map.php:5-9; pusher.php:146-149 |
| R-B12 | Branch must exist before send. An explicit code is only checked (error if missing); an auto code calls `ensure_branch` and creates the branch. The result is cached in site option | B:pusher.php:506-552 |
| R-B13 | Realtime capture hooks the WP `query` filter on INSERT/UPDATE/DELETE into `local_ledger`, `local_ledger_item`, `global_cash_transfer`. More than 2000 refs per request becomes "bulk" and is not auto-sent | B:events.php:5-14, 43, 255-337 |
| R-B14 | `sale.payments` is **always `[]`**. Each receipt (type 7, parent type 10) or refund (type 8, parent 11) becomes its own `customer_payment` doc. Technical offset receipts (`doi_tru`/`offset_netting`) become `offsets[]` on the sale | B:mapper.php:209-229, 715-749; source.php:284-300, 730-760 |
| R-B15 | All ERP responses use `{ok, data, meta} \| {ok:false, error:{code,message,details}}`. Non-JSON → `ketoan_bad_response` | B:api-client.php:5, 337-366 |
| R-B16 | Export-adjust: 0đ → `stock_adjustment` decrease with `purposeCode` from `PURPOSE_OF_REASON`; priced → internal `sale` | B:mapper.php:320-338, 347-430 |
| R-B17 | Transfer and stock adjustment carry qty only (amount 0); ERP values them at monthly average cost | B:catalog.php:173, 191 |
| R-B18 | Deleted or unapproved docs are never auto-voided at ERP. ERP puts them in "Chờ huỷ" (awaiting void) and voids with negative entries | B:catalog.php:241-246; pusher.php:458-487 |

---

## 5. Bridge contract and state machine

### 5.1 Document envelope (sale)

Built by B:mapper.php:214-256.

```
docType 'sale' | docKey 'btsoft:{blog}:sale:{sale_id}' | version (int, set at send)
branchCode  = TGS_Acc_Source::branch_of_blog(blog) ?: ma_shop
docNo       = local_ledger_code ; docDate = Y-m-d of COALESCE(ticket_date, created_at)
description = 'Bán hàng {docNo}[ — note]' ; internalOnly = is_z ; sourceSystem 'btsoft'
lines[]     (see 5.2) ; payments [] ; totals {beforeTax, tax, total} = Σ lines, round 2
extra       {blogId, saleId, vatState, userId}
reasonCode  only if export_reason ∉ {'', 'XBA'}            (:236-238)
partner     {code=phone, name, taxCode, address, email, phone} (filtered empty)
employee    {code=user_login, name}
invoice     {no, serial, form, date, status valid|replaced|cancelled, provider 'viettel', buyer*} only if so_hd and not Z
offsets[]   {docKey 'btsoft:{blog}:return:{rid}', amount}
sourceRef   added by Pusher::decorate {type 'sale_order', id, label} (pusher.php:227-243)
```

**sale_return** (B:mapper.php:262-300):
- `docKey 'btsoft:{blog}:return:{return_id ?: sale_id}'`
- `originalDocKey 'btsoft:{blog}:sale:{sale_id}'` only if sale_id>0
- `invoice.relation='adjusts'`

**customer_payment** (B:mapper.php:715-749):
- docKey `'btsoft:{blog}:receipt:{id}'`, or `:refund:` for type 8
- `methodCode`, `direction` (in|out)
- `lines[{lineKey:'l1', amount, invoiceDocKey: sale|return docKey}]`, `totals.total`
- `partner {code: phone}`
- `sourceRef`
- Skipped if amount = 0 or there is no shop code

Other docKeys:
- `purchase:{id}`, `supplier-return:{id}` (B:mapper.php:474)
- `gt-out|gt-in:{transfer_id}` (:546-620)
- `adjust:{id}`, `export-adjust:{id}`
- `cash_transfer:{ct_id}` (:678-713)

Full list with keys: B:class-tgs-acc-catalog.php:62-285.

### 5.2 Line

From B:mapper.php:96-138:

| Field | Source |
|---|---|
| `lineKey` | `local_ledger_item_id` as a string (fallback `'i'+index`); also used to tag warehouse (pusher.php:165-209) |
| `sku` | `local_product_sku` |
| `itemId` | `TGS_Item_Variant::item_id(sku)`; omitted if empty |
| `name` | `global_product_name`, or the name cache on the item |
| `unit` | base unit |
| `qty` | `abs(sl_dvcb)` (smallest UoM) |
| `unitQty`, `unitRatio` | sale UoM quantity and ratio |
| `unitPrice` | pre-tax, post-discount, per smallest unit, round 2 |
| `amountBeforeTax` | `abs` |
| `discount` | `abs(discount_amount)` |
| `taxCode` | per R-B05 |
| `taxAmount` | `abs` |
| `warehouseCode` | line `warehouse_zone`, else ''. Then `TGS_Acc_Warehouse_Sync::normalize` drops any code that is not a warehouse of the branch |
| `isGift` | `gift_type` not in {'', '0'} |
| `lotNo` | `lot_code` |
| `note` | line note |
| `expDate` | only if a valid Y-m-d and not 0000-00-00 |

### 5.3 Payments

In code today, `sale.payments` stays empty (R-B14). The doc example in B:docs/LUONG-BAN-HANG-SANG-KE-TOAN.md:149 shows `payments:[{methodCode:'TM', amount:200000, reference:'PT000777'}]`. That is the **design** (S002-17, A:docs/phases/PHASE-002…/21-THIET-KE-GOP-TIEN-SALE-PAYMENTS.md), with a per-blog flag `tgs_acc_sale_payments_inline`, and **it is not implemented**: grep `inline` in B:includes → none.

Method code (B:mapper.php:21-71):
1. A non-cash payment that has a receipt label uses the label slug (`'QR VTB CT' → QR-VTB-CT`).
2. Otherwise use the map: cash/tien_mat→TM; qr/vietqr→QR; card/pos/visa→POS; transfer/bank→CK; voucher→VOUCHER; debt/credit/cong_no→CONGNO.
3. Common labels map as: TIEN-MAT→TM, CHUYEN-KHOAN→CK, CONG-NO→CONGNO, DOI-TRU-CONG-NO→DOI_TRU.
4. Anything else → uppercase slug.

The source is `local_ledger_meta.receipt_method | payment_method`, plus `payment_method_label` (B:source.php:284-300).

### 5.4 Transport, headers, auth

- **Push.** `POST {url}/api/v1/documents/batch {documents:[…]}`. Chunks of 100 (pusher BATCH :21); the client says ≤200 (api-client.php:120).
- Other endpoints:
  - `POST /api/v1/documents/cancel {docKey, reason}`
  - `GET /api/v1/documents?search=docKey`
  - `GET /api/v1/branches`, `POST /api/v1/branches {code, name, externalRef 'blog:{id}'}`
  - `GET /api/v1/tenant`, `/api/v1/system/health` (no key), `/api/v1/posting/payment-methods`, `/api/v1/posting/reasons`, `/api/v1/tax-codes`
  - `POST /api/v1/intake/preflight {document, save:false, post:true}`
  - `GET /api/v1/catalog/feed/{meta,products,prices}`, `POST /api/v1/catalog/import`
  - `/api/v1/pos-installation/{blogs,ping}`
  - `/api/v1/partners`, `/upsert`
  - `/api/v1/inventory/items`, `/api/v1/reports/sales-summary|sales-payments`
- **Headers** (api-client.php:317-325): `X-Api-Key: <key>`, `Accept: application/json`, `Content-Type: application/json` on body.
  - Chain profile adds `X-OKT-Blog: {blog_id}` and `X-OKT-Install: inst_…` if known (install.php:85-92).
  - The install key is `okti_…` (install.php:30), from `TGS_KETOAN_INSTALL_KEY` or network option `install_key` (:52-59).
  - A per-blog own key beats the install key (config.php:164-174).
- **Timeouts.** Default 60 s (config `timeout`). Realtime is 5 s (`REALTIME_TIMEOUT` events.php:103). `quick_get` is 8 s (api-client.php:177).
- **Pull gate** (ERP pulls):
  - `GET /wp-json/tgs-acc/v1/pending?from&to&cursor&blogs|shops[&consumer=tax]` with `Authorization: Bearer <gate key>`
  - The gate key is `TGS_ACC_GATE_KEY`, or an auto-generated `gate_` + 32 chars (gate.php:46-60). A wrong key gets 401 (:130).
  - One shop per page. Response: `{documents, cancelled[{docKey,reason}], nextCursor, blog, failedBuild}` (:193-243).
  - Ack: `POST {received[{docKey,version,status}], cancelled[], rejected[{docKey,message}]}`, or `GET ?ack=<json>` when POST is blocked (:196-200, 246-280).
  - A bad date range gets 400; no source gets 503 (:204, 207).
  - Paused blogs are excluded from the gate (:139-142).

### 5.5 Push-log state machine

States in `tgs_acc_push_log.status`:

| State | Meaning |
|---|---|
| (none) | never sent |
| gate | exposed on the pull gate, awaiting ack (gate.php:232-235) |
| pending | ERP accepted, awaiting posting (ERP `pending` or `unchanged`; pusher.php:443-446) |
| posted | ERP posted |
| error | transport or ERP rejection. **Hash is not stored on ERP rejection**, so it is resent. Transport errors keep the hash, so the same version is reused (pusher.php:428-431, 447-448) |
| remote_error | ERP accepted but posting failed. **Not auto-resent** (push-log.php:157-164) |
| cancelled | cancel acknowledged, or ERP voided |

Transitions:

| From | Event | To | Evidence |
|---|---|---|---|
| — / error / changed hash | send → ERP `posted` | posted | pusher.php:445 |
| — / error / changed | send → ERP `pending`\|`unchanged` | pending | :445 |
| any | send → ERP `error` / per-doc error | error (hash '') | :445-452 |
| any | batch WP_Error (transport) | error (hash kept); `transport++` → trips breaker | :425-434; events.php:551 |
| — | gate exposes | gate | gate.php:232-235 |
| gate\|error | ack received posted / other | posted / pending | gate.php:257-264 |
| any | ack rejected | error | gate.php:274-279 |
| pending (same version) | status pull: ERP posted & postedVersion ≥ mine | posted | pusher.php:588-590 |
| pending | status pull: ERP error | remote_error ("Kế toán: …") | :591-594 |
| pending | status pull: ERP cancelled | cancelled | :595-597 |
| pending | not found / still pending / older postedVersion | pending | :582-600; status-test.php:173-174 |
| posted\|pending\|remote_error\|error\|gate | doc gone from source → cancel API ok | cancelled | push-log.php:128-154; pusher.php:483 |
| … | cancel API 404 | cancelled ("ERP chưa có") | pusher.php:474-478 |
| delivered + same hash | rebuild | skipped (no send) | pusher.php:393-396 |

`set_status` only updates the row where version = mine AND status='pending', so it never overwrites a newer version (push-log.php:208-216). Separate journals exist for the internal book and the tax book (`consumer=tax`) (push-log.php:11-44).

### 5.6 Retry, backoff, breaker, pause, hold

Retry queue (events.php:20-23, 703-764):
- JSONL `.retry.jsonl`; state = last row per `rid`; closed on `done` or `gave_up`.
- Cron runs every minute. Per run: lock 120 s, at most 50 groups or 50 s.
- **Backoff** `next = now + 60·min(60, 2^min(6, n−1))` s, i.e. 1, 2, 4, 8, 16, 32, 60 min (:760).
- **Give up** after `RETRY_MAX=30` (:45, :757-758). Window 7 days (`RETRY_DAYS`), extended to the earliest pause start, max 90 days (:44, 53, 864-875).
- Blog deleted from the network → `gave_up` 'blog_gone' (:723-730).

Circuit breaker per blog (events.php:100-139):
- Opens on a transport failure for 2 → 4 → 8 → 15 min (cap 900 s).
- Groups are queued while it is open; it is reset on success.
- Test: B:tests/breaker-test.php:24-43.

Pause per shop (`tgs_acc_paused` option = since timestamp):
- Events are still logged. The shop is not sent, not retried (`n` not incremented), excluded from the gate, and has no status pull (events.php:46-54, 732-735, 833-856).
- `resume` re-queues open groups due now, preserving the original `t` order (:880-903).
- Self-check can auto-pause on SC-2 mismatch or SC-3 shared tenant, with reason `selfcheck: …` (selfcheck.php:310-333).
- A blog on the shared legacy key is **not** auto-paused for SC-3 (B:LUAT:33; selfcheck.php:136-141).

Hold (chain, blog not yet linked): ERP error `details.reason ∈ {BLOG_NOT_LINKED, BLOG_UNKNOWN}` → install status pending/unknown → the group is held, not counted as an attempt (api-client.php:355-360; install.php:33-34, 116-119; events.php:517, 734-739, 754).

### 5.7 Self-check SC-0b…SC-12

B:class-tgs-acc-selfcheck.php:10-15, 51-300.

| Check | What it verifies |
|---|---|
| SC-0b | deployment profile declared |
| SC-1 | config: key and URL per mode; chain requires the blog to be linked; revoked = fail |
| SC-2 | `/tenant` identity vs confirmed `tgs_acc_tenant_code` (mismatch = fail → auto-pause) |
| SC-3 | one tenant ↔ one blog |
| SC-4 | key scopes (feed, documents, preflight) |
| SC-5 | payment methods ⊂ tenant list (warn if `tgs_okt_map` missing) |
| SC-6 | tax codes |
| SC-7 | branch and warehouses / default warehouse |
| SC-8 | reasons |
| SC-9 | preflight of 5 real docs, sales first, newest first |
| SC-10 | queue age (warn 3 d, fail 6 d), pending >24 h, breaker, event-dir writable, main-site cron lateness (fail > 6 h) |
| SC-11 | clock skew (warn 60 s, fail 300 s) |
| SC-12 | reconcile docs and stock (max warn) |

The daily cron runs at 02:30.

### 5.8 Catalog pull (ketoan-mastered)

B:class-tgs-acc-catalog-sync.php.

- **Enable.** `TGS_ACC_CATALOG_FROM_ERP` constant, else enabled when the network or any blog is ready (:239-264). Cron every 5 min, plus `POST /wp-json/tgs-acc/v1/catalog-changed` to pull now (:198-237).
- **Cursor.** Site option `tgs_acc_catalog_cursor {meta: ISO, products, prices}`. Bumping `CURSOR_VERSION` (now 'v3') forces a full re-pull (:51-56, 313-316). Lock 600 s; a `DIRTY` flag triggers one more pass (:303-311, 376-381).
- **Feeds.**
  - meta (`priceLists`, `branches`, `knownBranches`, `groups`, `tombstones`, `serverTime`)
  - products, paged by `after`, limit 1000, max 500 pages
  - prices, limit 5000
  - Evidence :326-354.

**Master fields overwritten from ERP** (product_row :607-660):
- name, barcode_main, base unit (the ratio=1 unit), thumbnail, description
- is_main, is_kct, htsoft_bit1 (`exportAdjust`), htsoft_type = 5 if `noSale`
- `global_product_is_under_24m` (**column absent in tsm schema → silently dropped**, R-X3), status (isActive)
- item_id, parent_item_id, variant, send_tax (forced 0 for internal)
- cat_id and category_path (only when the group changes or the path is empty)
- Tax is **not** synced (`SYNC_TAX=false` :67-70)

Other feed handling:
- **Units**: the whole set per SKU is replaced; units missing from the feed are soft-deleted (:665-693).
- **Prices**: `unit_price`, ratio from unit_base, `default_unit_overridden` (:710-750). Then `refresh_price_rows` recomputes ratio and default unit per list (:756-790).
- **Groups**: insert only, never rename. The id equals the code when it is numeric and free, else `id_sync_api` = code (:473-511).
- **Tombstones**: product/unit/price/price_list are soft-deleted; groups are never deleted (:514-548).
- **Skip rule**: a new SKU with no units is not created ("not shown at POS") (:569-572).
- **Upsert** writes only changed columns, string-compared with a float tolerance of 0.0005, and drops columns missing from the table with a note (:1034-1076).
- **Target tables.** `self::t()` resolves to `tgs_catalog_table(kind, $scope)` only when `$scope` is set, else the **network global tables** (:950-962).
  - `source_default` returns `ketoan` only for blogs with store=global (:154-165).
  - The per-blog puller `TGS_Acc_Catalog_Pull` **does not exist yet** (A:class-tgs-data-mode.php:21-23).
- **Lock.** If source=ketoan, `tgs_catalog_readonly` and `tgs_price_edit_locked` are set and AJAX writes to catalog tables are blocked, except the tax screens (:131-142, 167-196; TAX_ACTIONS :79).

**Per-shop overlay vs master**:
- Per-shop rows that exist:
  - `price_list_blog` (which list a blog uses; maps branchCode = `wp_blogs.tgs_site_code` → list)
  - `global_sku_stock_config` (min/max per blog×SKU, A:database:1481-1506; not touched by the bridge)
  - `global_product_cat.blog_id_active`
  - per-blog `source`, `erp_synced_at`, `erp_hash` on `tgs_catalog_product` (A:catalog-store.php:44-49)
  - `default_unit_overridden` / `note_overridden` per price list (A:database:713-715)
- **Per-shop enabled flag / display name / sort order overlay on a ketoan-mastered item: TBD—SOURCE (not found).** Only the legacy `{prefix}local_product_name` had per-blog name/status, and it is no longer read.

### 5.9 What the bridge reads from the POS DB (contract to replace)

| Table | Columns used | Purpose | Cite |
|---|---|---|---|
| `{p}local_ledger` | local_ledger_id, _type, _parent_id, _code, _code_source, _ticket_date, created_at, updated_at, _note, user_id, _person_id, _meta_id, _total_amount, _approver_status, is_deleted, _source_id, _advance_meta (export_reason.code, invoice, import_reason), _item_id JSON, _payment_due_date, supplier_id, _title | headers of every doc type, deleted keys, events | B:source-pos.php:153-166; source.php:100, 270-283, 345-354, 399-407, 572-578, 626-660 |
| `{p}local_ledger_item` | item_id, local_ledger_id, local_product_sku, global_product_name_id, quantity, price, _unit_quantity, _unit_ratio, _unit_name, _discount_amount, _tax_percent, _is_kct, _tax_amount, _gift_type, _warehouse_zone, lot_code, exp_date, _note, _product_name_cache, is_deleted | lines | source-pos.php:185-205; source.php:453-472, 599-602; pusher.php:186-188 |
| `{p}local_ledger_meta` | local_ledger_meta_value JSON (receipt_method, payment_method, payment_method_label, offset_netting, split_multi_parent_receipt_id, payment_receipts[], edit_type) | payments, offsets, adjustments | source.php:278, 284-300, 741-758 |
| `{p}local_ledger_person` | phone, name | partner | source-pos.php:157, 161 |
| `wp_users` | display_name, user_login | employee | source-pos.php:158, 162; mapper.php:176-183 |
| `wp_global_product_name` | name, unit, item_id (via TGS_Item_Variant) | line name / base unit / itemId | source-pos.php:183-193 |
| `wp_global_supplier` | supplier fields | purchase partner | source.php:365 |
| `wp_global_po_adjustment` | po_code, note, request_blog_id, intent | export-adjust reason | source.php:416-421 |
| `wp_global_transfer`, `_item` | header and lines, from/to_blog_id, export/import status, import_approved_at, zones, lot_no, exp_date | transfer legs | source.php:488-560 |
| `wp_global_cash_transfer` | ct_id, issuer_blog_id, transfer_date, amounts, bank and reason codes | cash transfer | source.php:663-; mapper.php:678-713 |
| `wp_blogs.tgs_site_code`, site option `tgs_multisite_hierarchy_data`, `wp_htsoft_chinhanh(SRID, TEN)` | branch code | branch | source.php:201-235; catalog-sync.php:964-976 |
| `{p}tgs_okt_map` | local→remote codes | code translation | code-map.php |
| `{p}local_warehouse_zone` | zone_code | warehouse (written by the bridge) | warehouse-sync.php |
| `{p}tgs_pos_mirror` | mirror state, shared with tgs_pos | reverse mirror | ledger-mirror.php:7 |

Optional upstream: the tgs-bc-tk plugin `TGS_BCTK_Ajax::vat_rows_for_export` is the preferred sale source when present (B:source.php:34-66). POS-ledger source is **off by default per blog** (`tgs_acc_sale_source='pos'`).

### 5.10 HTTP / error handling summary

- ERP envelope `ok:false` → `WP_Error(code, message[+details JSON], {status: http, reason})` (api-client.php:349-361).
- Network failure → `WP_Error` (transport) → breaker.
- Cancel 404 → treated as cancelled.
- Gate: 401 wrong key, 400 bad range, 503 no source.
- Write gate in tsm: 403 `tgs_catalog_source_ketoan`.
- ERP per-doc statuses consumed: `posted`, `pending`, `unchanged`, `error` (pusher.php:441-452). From status pull: `posted` (+postedVersion), `error` (+errorMessage), `cancelled`, other (pusher.php:586-600).
- Not handled explicitly: 409 version conflicts (ERP "older version rejected", per doc :175-178). They come back as a per-doc `error` → resend loop with the same hash. **TBD—SOURCE** for the exact ERP code.

---

## 6. Golden-fixture candidates

| # | Fixture | Location | Expected |
|---|---|---|---|
| G-1 | `line_money(1, 10000, 0, 10, 1000, 1)` | B:tests/source-pos-test.php:134-135 | before 10000, tax 1000, total 11000 |
| G-2 | `line_money(3, 23148.15, 0, 8, 5555.556, 1)` (shelf 25,000 incl. 8%) | :137-139 | total 75000; before 69444; tax 5556 |
| G-3 | `line_money(12, 9259.26, 1000, 8, 8808.8896, 6)` (2 × Lốc_6, discount 1000) | :141-143 | total 118920; before 110111; tax 8809 |
| G-4 | `line_money(2, 5000, 0, 0, 0, 1)` | :144-145 | before 10000, tax 0, total 10000 |
| G-5 | Sale fixture: sales 101 (main), 102 (Z child), 103 (unapproved); items 5001/5002/5003 | :163-194 | only [101,102]; docKey `btsoft:2:sale:101`; docNo `02011AA00012`; line1 [3, 69444, 5556, R08]; line2 qty 12, unitQty 2, ratio 6, warehouse KHO1, discount 1000; totals `{beforeTax:179555, tax:14365, total:193920}`; partner `{code:'0901234567', name:'Chị Lan'}`; employee `{code:'thungan7', name:'Thu ngân 7'}`; no invoice; Z → internalOnly true, isGift true |
| G-6 | Return 201 → sale 101 | :196-201 | docKey `btsoft:2:return:201`; originalDocKey `btsoft:2:sale:101`; line [23148, 1852] |
| G-7 | Read-only invariant | :203-208 | 0 write queries |
| G-8 | Doc example sale JSON (stale `payments`) | B:docs/LUONG-BAN-HANG-SANG-KE-TOAN.md:135-152 | blog 95, sale 12345, R08 185185+14815=200000, payments TM 200000 ref PT000777 |
| G-9 | Push-log transitions | B:tests/status-test.php:136-176 | pending/posted/unchanged→pending/error (hash ''); skip 3 delivered; remote_error not resent; status pull tallies [1,1,1,2,1] |
| G-10 | Client per blog | status-test.php:184-186 | own key vs legacy vs not ready |
| G-11 | Breaker 2/4/8/15 min | B:tests/breaker-test.php:24-43 | as listed |
| G-12 | Code map | B:tests/code-map-test.php:22-91 | QR-VTB-CT→QR, TM kept, XTA→XTA1.4, R04 unmapped kept, idempotent; auto calls the 4 APIs in order; 401 → no write |
| G-13 | Realtime enable per blog | B:tests/i3-test.php:48-53 | — |
| G-14 | Tax code map | B:mapper.php:77-86; A:class-tgs-tax-code.php:10-17 | 'KCT', 8→R08, 3.5→R04, null+tax>0→R08 (bridge) vs blank→R00 (tsm parse) |
| G-15 | Method map table | B:mapper.php:23-30, 68 | — |
| G-16 | PURPOSE_OF_REASON table (10 pairs) | B:mapper.php:320-331 | — |
| G-17 | Catalog golden cases G1–G4, G17 (remove bridge → POS still sells), SW4 (readiness 100%, dryRun 0 errors) | A:tools/golden/*.sh/.php | — |
| G-18 | Retry backoff | B:events.php:760 | n=1..7 → 1, 2, 4, 8, 16, 32, 60 min; gave_up at n>30 |
| G-19 | Price resolution | A:class-tgs-price-list.php:131-152 | blog row → default list → 0 |
| G-20 | Stock formula | A:global-product-source.php:906-952 | — |

---

## 7. Risks and conflicts

| ID | Risk / conflict | Evidence |
|---|---|---|
| R-X1 | **Doc vs code on `payments`.** The doc shows payments inside the sale; the code always sends `[]` plus separate `customer_payment` docs. The S002-17 merge design (flag `tgs_acc_sale_payments_inline`) is unimplemented. The new system must choose one model and handle the B1 double-count trap | B:docs/LUONG…:149; B:mapper.php:218, 229; A:PHASE-002/21:1-35 |
| R-X2 | **Catalog pull writes network-global tables**, while new sites default to `store=local` (per-blog tables). No per-blog puller exists, so local blogs never receive ketoan data and `source_default` keeps them `local` | A:catalog-store.php:160-174; B:catalog-sync.php:154-165, 950-962; A:data-mode.php:21-23 |
| R-X3 | Bridge writes `global_product_is_under_24m`, but tsm `global_product_name` has no such column. `upsert` silently drops it (note only). Milk flag is tracked via `wp_global_milk_under24m` instead | B:catalog-sync.php:490 vs A:database:879-944; upsert :1040-1048 |
| R-X4 | Tax is not synced from ERP (`SYNC_TAX=false`; 449 SKUs differed on 22/10). The POS invoice tax remains WP-mastered even for ketoan blogs, while tsm's write gate blocks the `tax` group for source=ketoan. The bridge exempts only the 2 tax AJAX actions | B:catalog-sync.php:63-79; A:catalog-source.php:201 |
| R-X5 | Different default tax code inference: tsm parse blank→R00; bridge unknown→R08 if tax>0 else KCT | A:tax-code.php:10-17; B:mapper.php:77-86 |
| R-X6 | Event capture by regex on SQL `query` filter. Unusual UPDATEs (JOIN/alias) are silently skipped; more than 2000 refs per request becomes bulk with no auto-send. The new system needs an explicit outbox | B:events.php:255-306, 43 |
| R-X7 | Queue lives in JSONL files under uploads. A non-writable dir loses the queue (SC-10 fail). Not transactional with the ledger write | B:events.php:365-393; selfcheck.php:269-271 |
| R-X8 | Hash covers `extra.userId`, `vatState`, description text, and so on. Cosmetic changes bump the version. Hash = md5 of PHP `json_encode` (key order-dependent) | B:pusher.php:24-28 |
| R-X9 | `docKey` prefix `btsoft:` with WP `blog_id` and local auto-increment ids. Ids are not globally unique outside a blog, and the key is coupled to WP ids. The rewrite must keep the docKey format for continuity with the existing ERP ledger, or migrate it. **TBD—owner decision** | B:mapper.php:221 |
| R-X10 | `wp_blogs.tgs_site_code` is an added column on a WP core table; its creator is outside both repos (**TBD—SOURCE**). It is used both as branch code and as default warehouse | §3.1 |
| R-X11 | Permission model is external (`tgs_permission_system` plugin, function codes like NHAPGIA/MUAHANG/NHAPKHO × view/add/edit/delete). Its schema is **TBD—SOURCE**. Most AJAX checks only `manage_options \|\| manage_woocommerce \|\| edit_posts`. Custom caps: `tgs_catalog_site_edit` (granted to site admins by filter), `tgs_approve_ticket`, `tgs_manage_permissions` | A:permission-helper.php:23-84; A:ajax-base.php:10-19; A:shop-price-lists.php:37-50 |
| R-X12 | Sale source: the preferred path depends on the external tgs-bc-tk plugin (Viettel VAT rows); the POS ledger path is off by default. Money for the POS path depends on `TGS_Viettel_Invoice_Flow_Service::api_line_amounts` if present (external), else a simpler formula. Results may differ by environment | B:source.php:40-66; source-pos.php:117-123 |
| R-X13 | Selling price stored VAT-inclusive per UoM; ledger stores pre-tax per smallest unit. Rounding chain (JS strips VAT to 2 decimals) is reproduced in `line_money`. The rewrite must preserve it exactly (I-5) or diverge from issued invoices | A:docs/gia-va-don-vi-tinh.md:33-37; B:source-pos.php:100-130 |
| R-X14 | Variant tables drop migration is commented out, so old variant tables/columns may still exist in prod DBs. **TBD—SOURCE** for the actual prod schema | A:database/class-tgs-database.php:487 |
| R-X15 | Legacy `{prefix}local_product_name` still created and holds per-blog data. Its role is "legacy, not read", but `local_ledger_item.local_product_name_id` and lots still reference it | A:database:825-877, 1004, 1184 |
| R-X16 | README of open-pos-backend is template boilerplate, so do not use it as a spec. There are many PHASE docs; status of record lives in a third repo (open-setup), which was not audited | A:README.md:1-243 |
