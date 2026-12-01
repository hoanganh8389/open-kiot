# OPEN-KIOT 2.0 — Research, đặc tả kiến trúc và lộ trình chuyển Open-POS sang TypeScript trên OpenSilk

> **Ngày lập:** 2026-12-01  
> **Đối tượng:** Claude Code / nhóm kỹ thuật Open-Kiot  
> **Trạng thái:** Brief nghiên cứu + phương án kiến trúc đích + kế hoạch triển khai **cần được xác minh ở repo nguồn trước khi code**  
> **Phạm vi:** Open-POS WordPress/PHP + React hiện hữu → ứng dụng bán lẻ độc lập **Open-Kiot (TypeScript, React, PostgreSQL, OpenSilk)**; liên thông Open-Cake, Open-Ketoan, Bizcity Open Setup.

---

## 0. Yêu cầu trực tiếp cho Claude — đọc đầu tiên

**Hãy đóng vai Principal Retail Software Architect + Staff TypeScript Engineer + Business Domain Translator + Migration Engineer.** Có kinh nghiệm POS nhiều cửa hàng, kế toán bán lẻ Việt Nam, PostgreSQL transaction, React, WordPress plugin và hệ thống event-driven theo hợp đồng.

**Mục tiêu:** nghiên cứu thực tế repo `open-pos` (PHP plugin, POS cũ và POS React), `open-pos-backend` và `open-ketoan-bridge`, **trích xuất nghiệp vụ đã chạy** để thiết kế và thực hiện theo từng phase một ứng dụng độc lập **Open-Kiot 2.0** sử dụng core **OpenSilk**, không sao chép 1:1 mã PHP. Tận dụng phần React POS sẵn có trong giới hạn tái sử dụng hợp lý; danh sách/form/chi tiết quản trị chuyển sang **View Framework của OpenSilk**. Open-Kiot sở hữu giao dịch bán, lưu cục bộ và phát chứng từ; **Open-Ketoan là nơi duy nhất quyết định định khoản và ghi sổ kế toán**. Tích hợp Open-Cake và mô hình cấp phát site từ Open-Setup.

**Không bắt đầu bằng việc chuyển source PHP sang TypeScript từng file.** Thực hiện tuần tự:

1. Đọc CANON, hợp đồng và bản triển khai mới nhất. Lập bảng **fact / inferred / proposed / unverified**.
2. Mở **source được cấp quyền** của `open-pos` và `open-pos-backend`; census nghiệp vụ, bảng, API, React view, PHP controller, test và lộ trình checkout/ledger. Không thấy file thì báo **chưa kiểm chứng**; tuyệt đối không tự bịa.
3. Dựng **Retail Domain Contract** và ma trận **Legacy Behavior → OpenSilk Capability → Open-Kiot Domain → Test**; đóng băng golden cases trước khi viết lại.
4. Viết ADR chọn **single local transaction + transactional outbox** cho Open-Kiot mới; giữ nguyên Open-POS cũ trong thời gian chuyển đổi (không phá I-0).
5. Lập backlog theo phase, xác định đầu ra/acceptance criteria/test và dependency theo repo. Sau khi có baseline xanh mới code lát dọc đầu tiên.
6. Mọi tuyên bố “đã xong” phải gắn commit, test chạy lại được, kết quả kiểm trên PostgreSQL thật, bằng chứng API và ảnh thao tác POS.

**Quy tắc ưu tiên:** (a) bảo toàn giao dịch, tiền, kho, hoàn/đổi, dấu vết và quyền; (b) tự bán được khi *kế toán* tắt; (c) một chủ mỗi dữ liệu; (d) chia rõ vận hành bán hàng và ghi sổ; (e) không tái triển khai một năng lực đã có ở OpenSilk; (f) tương thích với hợp đồng chính thức, không viết cầu nối riêng khi core đã có một đường dùng chung.

---

## 1. Mức độ nghiên cứu và giới hạn bằng chứng

**Đã kiểm trực tiếp trên GitHub công khai, ngày 2026-12-01:**

| Nguồn | Tiếp cận | Bằng chứng xác nhận | Vai trò |
|---|---|---|---|
| `hoanganh8389/open-silk` | Đọc README, package.json, tài liệu kiến trúc, source View Framework và module-sdk | `package.json` tại `main` ghi **0.7.4**; `@bizcity/web-shell` có `ListScreen`, `FormSheet`, `DetailScreen`, `ScreenRenderer`; `defineScreen`, `defineDocumentScreen` có source | Runtime và UI framework đích |
| `hoanganh8389/open-ketoan` | README, rule kết nối, API bán hàng/trả hàng, ADR installation key, JSON mẫu | API nhận `sale`, `sale_return`, `docKey` + `version`, trạng thái `pending`/`posted`/`unchanged`/`error` | Hệ thống kế toán sở hữu posting |
| `hoanganh8389/bizcity-open-setup` | README, bộ ADR/roadmap/scoreboard chương trình OKT | Mô tả chi tiết luồng PHP POS, React fallback, catalog, tenant topology, luồng bridge và selfcheck | Tài liệu phân tích hệ cũ; Open-Setup cung cấp provisioning cho TS mới |
| `hoanganh8389/bizcity-platform` | Chuẩn SPINE, DOCUMENT, ORDER-FLOW, WEB, MASTER-DATA, TESTING, DELIVERY | Contract cấp hệ, quy tắc ownership, đường CRM→POS→Kế toán, cấu trúc M/V/C React | Chuẩn conformance |
| `hoanganh8389/open-cake` | README, package.json | App CRM web TypeScript, trục `contact_id`, yêu cầu đặt hàng và tương tác khách hàng | Nguồn yêu cầu đặt hàng / khách hàng |
| `hoanganh8389/open-ketoan-bridge` | README | PHP bridge hiện hữu đẩy chứng từ POS→kế toán; là cầu nối chuyển tiếp | Adapter legacy |
| `hoanganh8389/open-pos` | **Không đọc trực tiếp được** (404 / không có quyền trong phiên nghiên cứu) | Tên repo + đường dẫn source chỉ được xác nhận **gián tiếp qua ADR/scoreboard đã công khai** | Claude **bắt buộc** mở source riêng tư |
| `hoanganh8389/open-pos-backend` | **Không đọc trực tiếp được** | Nghiệp vụ/đường PHP từ tài liệu điều phối công khai; chưa kiểm các file thực tế | Claude **bắt buộc** mở source riêng tư |
| `hoanganh8389/bizcity-open-kiot` | **Không đọc trực tiếp được**; tài liệu OKT ghi bản cũ đã archive ngày 21/11 | Không dùng bản cũ làm mã gốc mặc định | Khởi tạo ứng dụng TypeScript mới sau khi chọn repo đích |

**Hệ quả quan trọng:** đây là đặc tả có nghiên cứu bằng chứng từ **mã OpenSilk + Open-Ketoan + chuẩn công khai** và **tài liệu nghiệp vụ hệ POS**, **chưa phải audit toàn bộ PHP/React của Open-POS**. Những chỗ ghi `TBD—SOURCE` là trách nhiệm bắt buộc của Claude trước khi phát triển. Đừng đánh đồng tài liệu dự kiến với code đã chạy.

### 1.1 Thứ tự ưu tiên khi tài liệu mâu thuẫn

1. **Chuẩn cấp hệ đã được chấp nhận ở `bizcity-platform`** và luật kernel hiện hành.
2. **API, schema, behavior thực thi mới nhất có test** của `open-silk` và `open-ketoan`.
3. **R-OKT-CONN** của `open-ketoan`, **P-0** và **ADR-OKT-1** trong `bizcity-open-setup` (đối với hệ POS/PHP hiện hành).
4. Tài liệu phase ở các repo POS/PHP và tài liệu cũ (có thể đã superseded).
5. Brief này là **kiến trúc đề xuất cho ứng dụng TS mới**, không tự ý sửa quy tắc sản xuất cũ.

**Không bê nguyên mô hình tenant cũ để áp đặt vào Open-Kiot mới.** Mô hình mới cần map từ `site_instance`, `tenant_id`, `shop_id`, `book_id`, `legacy_blog_id` dựa trên contracts, có bảng ánh xạ **tường minh**. Không bao giờ suy pháp nhân từ `tenant_id`; dữ liệu pháp nhân thuộc sổ kế toán (`book`) theo P-0.

---

## 2. Tầm nhìn sản phẩm và ranh giới trách nhiệm

> **Một phần mềm bán hàng độc lập, bán nhanh và tin cậy. Kết nối kế toán và CRM tự nhiên bằng cùng chuẩn OpenSilk. Không cần tự viết lại user, quyền, danh mục, chứng từ, view, outbox/inbox và audit.**

### 2.1 Bounded Context / Data Authority

| Miền | **Chủ ghi** | Open-Kiot chịu trách nhiệm | Tuyệt đối không làm |
|---|---|---|---|
| **Giao dịch POS / Retail Transaction** | **Open-Kiot** | Đơn bán, dòng hàng, giảm giá, thu tiền, đổi trả, ca bán, hoá đơn POS/biên nhận; trạng thái bán và sổ vận hành | Giao quyền chủ giao dịch cho Open-Ketoan hoặc ghi thẳng DB Kế toán |
| **Master Data Framework** | **OpenSilk giữ cơ chế**; **chủ dữ liệu theo chính sách từng trục** | Bản chiếu local cho sản phẩm, nhóm, barcode, UoM, giá, thuế; nếu `local` thì POS là chủ; nếu `ketoan` thì kế toán là chủ trường gốc | Dùng tên/SĐT/SKU đang thay đổi làm định danh bất biến; cho hai app sửa một trường nguồn |
| **Document Framework** | **OpenSilk giữ cơ chế**; Open-Kiot làm chủ loại `pos.sale`, `pos.sale_return`, ... | `doc_ref`, version, links, workflow POS, trace, audit | Viết thêm một bộ `business_documents` độc lập trùng nhân hoặc sửa document theo SQL xuyên app |
| **Kế toán / GL / thuế / giá vốn kế toán** | **Open-Ketoan** | Gửi chứng từ đúng contract; lưu kết quả tiếp nhận, posting, lỗi, đối soát | Tự định khoản Nợ/Có, tự ghi `ledger_*` của kế toán, lấy `received` = `posted` |
| **Khách hàng / Contact 360** | **Open-Cake** khi đã chọn là chủ | Lưu `contact_id`, mã tham chiếu khách, snapshot khi bán; có thể bán cho khách lẻ không có Cake | Tự làm CRM omnichannel mới trong POS, coi điện thoại là định danh duy nhất |
| **Đơn yêu cầu đa kênh** | **Open-Cake** sở hữu *order request*; **Open-Kiot** sở hữu *sales order* sau chấp nhận | Nhận đơn chờ, kiểm khả năng thực hiện, xác nhận bán/huỷ, trả trạng thái | Hạch toán yêu cầu đặt hàng như doanh thu đã ghi nhận |
| **Site / Workspace / Instance** | **Bizcity Open Setup** cấp instance; app giữ registry/router runtime được chuẩn cho phép | Mỗi instance DB riêng, mỗi cửa hàng/tenant đúng phạm vi, nâng cấp/migration | Dùng Frappe như máy bán/DB POS hoặc thay quyền site bằng blog ID tự đoán |
| **Tồn kho vận hành POS** | Open-Kiot giữ chứng cứ bán, xuất/hoàn và snapshot cho POS; Authority tồn chính thức tuỳ kiến trúc kho/Kế toán | Không âm thầm mất chuyển động kho, kiểm tồn trước bán theo chính sách | Tự nhận là WMS/accounting costing source of truth nếu không có ADR |

**Lựa chọn kiến trúc đích:** Open-Kiot mới có **một đường bán duy nhất**: lưu giao dịch và sổ vận hành vào PostgreSQL của POS **trong một transaction**, sau commit gửi chứng từ qua cơ chế delivery chung hoặc adapter `open-ketoan` hiện hành. Đây là thiết kế **mới**, không đồng nghĩa sửa hành vi POS React/PHP cũ đang sản xuất.

### 2.2 Sơ đồ kết nối

```mermaid
flowchart LR
  C[Open-Cake: khách / order request] -- contracts + inbox --> P[Open-Kiot TS: POS + Retail Transaction]
  U[Thu ngân: React POS] --> P
  S[Open-Setup: provision instance] -. cấp DB, domain, secrets .-> P
  P -- PostgreSQL TX: sale + lines + payments + operational movements + outbox --> DB[(DB POS riêng)]
  DB --> W[OpenSilk Delivery Worker]
  W -- Document Contract / REST --> K[Open-Ketoan: intake, preflight, posting]
  K -- receipt / status / catalog feed --> P
  P -- sale status / fulfillment events --> C
  O[OpenSilk Kernel: auth / views / doc / master data / audit / sync] -. chung các contract/cơ chế .-> P
```

**Quan hệ dữ liệu:** Mỗi ứng dụng/instance có PostgreSQL riêng. Không join DB chéo. Mọi trao đổi qua **REST + hợp đồng chuẩn + PostgreSQL transactional outbox/inbox**; không bắt buộc NATS. Source of truth là DB của chủ, còn replica phải lưu owner + cursor/digest + thời điểm áp dụng. `received` chỉ là biên nhận kỹ thuật; `posted` là kết quả nghiệp vụ từ kế toán.

---

## 3. Phải trích xuất chính xác nghiệp vụ từ Open-POS PHP/React

### 3.1 Source census — Claude phải mở và tạo sơ đồ call graph thực tế

Các đường sau được **ADR-OKT-1** nêu; **chưa kiểm trực tiếp trên repository tư nhân**:

| Nhóm | Legacy path được tài liệu nêu | Phải đọc / báo cáo |
|---|---|---|
| Giao dịch PHP | `pos/functions/class-tgs-pos-order-handler.php` | Các bước checkout, transaction, loại phiếu, side effects |
| API PHP | `pos/functions/ajax/class-tgs-pos-ajax-order.php` | Request/response, validation, auth, idempotency, thông báo lỗi |
| JS bán cũ | `pos/assets/js/pos-order.js` | Giỏ hàng, event UI, thao tác bàn phím, barcode, in |
| Bảng giá | `pos/functions/class-tgs-pos-price-list.php` | Quy tắc giá, thuế, chiết khấu, khuyến mại, giá thiếu chi nhánh |
| React checkout | `pos/react/src/features/checkout/*` | Components có thể tái sử dụng, controller, state, nghiệp vụ lẫn vào view |
| React API | `pos/react/src/api/orders.ts` | Endpoint, payload, lỗi, retry |
| React fallback | `pos/react/src/features/fallback/*` | Persist trên máy, pending queue, replay, chống trùng |
| PHP fallback | `pos/includes/class-tgs-pos-fallback.php` | Máy lưu dự phòng, phục hồi đơn, mã tương quan |
| Mirror React | `pos/includes/class-tgs-pos-ledger-mirror.php` | POS local operational ledger ghi theo luồng React |
| Mapper / event | `pos/includes/class-tgs-pos-order-mapper.php`, `pos/includes/class-tgs-pos-ketoan-events.php` | Ánh xạ dòng bán, phiếu, mối liên hệ POS→kế toán |
| Danh mục hàng | `pos/functions/class-tgs-pos-global-products.php` | Bộ đọc danh mục/giá và bản local của từng shop |
| Backend catalog | Repo `open-pos-backend` / plugin `tgs_shop_management` | Các bảng sản phẩm, biến thể, ĐVT, barcode, nhóm, kho, giá, thuế, khách, nhân sự và quyền |
| Bridge | Repo `open-ketoan-bridge` | Mapper `docKey`/`version`, preflight, queue, retry, reconcile, pause per shop, lỗi và tenant mapping |

**Deliverable P0A:** `docs/research/01-legacy-source-inventory.md` có bảng `file → responsibility → entry point → DB tables → events → business rules → confidence → tests`. Đi sâu tới hàm thực tế và vị trí file/line; một đoạn tìm kiếm nguồn không đủ để tuyên bố đã hiểu flow.

### 3.2 Các quy tắc nghiệp vụ ĐÃ XÁC NHẬN TỪ TÀI LIỆU OKT

| # | Legacy behavior / yêu cầu bất biến | Ý nghĩa cho bản TS |
|---|---|---|
| R01 | POS PHP cũ ghi `local_ledger*` trước, bridge gửi sau commit | Bản mới commit sale + operational ledger + outbox nguyên tử; không phụ thuộc API kế toán trong checkout |
| R02 | POS React legacy từng ghi theo luồng Kế toán (D1) với fallback trên máy + WordPress | **Chỉ là đặc tính cần audit/parity**, không làm thành đường bán song song trong bản TS mới |
| R03 | Hệ cũ có loại phiếu bán `10`, xuất `2`, thu `7`; hoàn `11` | So sánh theo nghĩa nghiệp vụ/golden ledger; định nghĩa semantic TS rõ thay vì copy mã phiếu vô thức |
| R04 | Giá trưng bày **đã gồm VAT**, chứng từ kế toán gửi dòng **trước VAT** + `taxAmount`; làm tròn đúng tới đồng theo mẫu | Chỉ một money engine deterministic, không dùng float JS, snapshot mỗi sale line |
| R05 | Thanh toán nhiều hình thức (`TM`, `QR`, `CK`, POS…), khoản thanh toán thực tế khác `offsets` đổi/trả | Lưu `sale_payments` có ID bất biến, trạng thái thanh toán và reference; không nhân đôi thu khi retry |
| R06 | Khuyến mại/quà tặng, hàng 3+1 và SKU có ĐVT quy đổi, lô/HSD | Snapshot chương trình + gift flag; conversion theo base unit; khuyến mãi là test bắt buộc trước pilot |
| R07 | Danh mục từng shop có `tgs_catalog_source = local | ketoan`; `ketoan` là master, `local` là bản sao | Data Authority Registry/owner switch; offline không được tự chuyển từ `ketoan` sang `local` |
| R08 | Có trường vận hành riêng mỗi shop (bật bán, tên hiển thị, thứ tự, min/max) | Tách master fields vs shop overlays; không ghi đè chủ dữ liệu |
| R09 | Quy tắc giá (DM14) gán chi nhánh: không có giá riêng thì dùng giá công ty | Đưa vào projection của bảng giá/Price Resolver theo đúng policy được xác nhận |
| R10 | Định danh `item_id`, `lineKey`, `docKey`, mã phương thức, kho, chi nhánh, lý do phải lưu; **không suy từ nhãn** | Explicit mapping tables + validation gate |
| R11 | Một blog = một shop = một tenant trong P-0; selfhost một khoá installation có thể ánh xạ nhiều blog thành **tenant riêng** | Migration registry riêng; không nhận `tenantId` chưa được server xác thực từ client |
| R12 | Về Kế toán có `pending`, `posted`, `unchanged`, `error`; `error` có thể là đã nhận nhưng chưa ghi sổ | Hai state machines: sale operational và accounting delivery/posting |
| R13 | Tắt bridge, backend quản trị hoặc Kế toán thì quầy PHP cũ vẫn bán | Test fault-injection, down/up không mất/nhân bản giao dịch |
| R14 | Từng cặp shop↔tenant phải selfcheck (SC-0…12); sai/trùng tenant thì dừng **gửi** nhưng không chặn bán | Health gate bắt buộc trước bật đồng bộ, không dùng chung kết quả selfcheck qua cửa hàng |
| R15 | Trả hàng phải tham chiếu đơn gốc, số lượng/giá trị trả dương; chứng từ vào kỳ **ngày trả** | Sổ vận hành và kế toán theo return doc riêng, refund vs đổi trừ riêng |
| R16 | Data source có thể đổi `local → ketoan`; chuyển `ketoan → local` là khôi phục có người duyệt và nhật ký | Authority handover có epoch/cursor/reconciliation và audit |

**Deliverable P0B:** `docs/research/02-retail-business-canon.md` trích xuất **100% nghiệp vụ có mã/test**: luồng mở/đóng ca, tạo/giữ/sửa/huỷ đơn, bán thu ngay/bán nợ, đơn đa kênh, phiếu hoàn/đổi, trả tiền, giảm giá/khuyến mại, giá theo chi nhánh/khách, thuế, kho/lô/HSD, kiểm hàng, in hoá đơn/receipt, chiết khấu, bảo mật và cập nhật danh mục. Mỗi luật gắn file:line trong source hoặc đánh dấu `TBD—SOURCE`.

### 3.3 Tài liệu gốc phải nghiên cứu thêm trong repo riêng tư

Claude phải liệt kê và đọc toàn bộ `README`, `CLAUDE.md`, `AGENTS.md`, `docs/`, `docs/phases/`, `docs/nghiep-vu/`, `docs/adr/`, `docs/contracts/`, `tests/`, `schema/`, `migrations/`, React source. Chú ý các bản `PHASE-001-POS-BANG-THEO-BLOG`, `PHASE-002-LAT-DOC-MOT-DON-BAN` được chương trình OKT tham chiếu. **So sánh document version/date/ADR ưu tiên trước khi đưa ra quyết định.** Xuất index: `file | phiên bản/ngày | trạng thái | phạm vi | dẫn chứng | thay thế bởi | có mã/test?`.

---

## 4. Thiết kế Open-Kiot TypeScript/React/PostgreSQL trên OpenSilk

### 4.1 Tech stack mục tiêu

- **Node.js ≥ 22**, **TypeScript**, **pnpm**, module packages theo quy ước OpenSilk.
- **Fastify / REST runtime từ `@bizcity/server`**; định nghĩa domain action qua `@bizcity/module-sdk` + `defineAction` của OpenSilk thay vì dựng một API/auth/permission framework khác.
- **PostgreSQL**, **Kysely + SQL migrations**; transaction ACID, `UNIQUE`/FK/check, khóa cạnh tranh và isolation đúng từng use case, RLS/tenant scope theo OpenSilk; **không Prisma**.
- **React 18 + Vite**; quản trị dùng `@bizcity/web-shell`, React Query/router theo `bizcity_web@1`; checkout là màn nghiệp vụ chuyên dụng (reuse các component của React POS cũ sau audit).
- `@bizcity/contracts`, `@bizcity/platform`, `@bizcity/module-sdk`, `@bizcity/web-shell` theo **cùng release pin** đã qua compatibility matrix với Open-Ketoan và Open-Cake; `0.7.4` chỉ là baseline quan sát, không cố định mãi.
- **Money:** số tiền/SL dưới dạng decimal string hoặc số nguyên scaled trong model/DB `NUMERIC`; API adapter sang schema kế toán hiện hữu phải kiểm tính chính xác round-trip. Không dùng JS `number` cho cộng/trừ tiền, VAT, giảm giá, chia dư.
- **No mandatory broker.** Outbox/inbox PostgreSQL + REST, retries có backoff, idempotency, replay, reconciliation, DLQ/quarantine và trace theo core. Chỉ thêm NATS nếu có ADR/bằng chứng cần thiết.

### 4.2 Khung module đề xuất

```text
open-kiot/
├─ apps/
│  ├─ api/                  # OpenSilk server, REST/MCP, site resolution
│  ├─ web/                  # React POS terminal + admin shell
│  └─ worker/               # nếu runtime chưa cấp worker dùng chung: adapter mỏng
├─ modules/
│  ├─ retail-sales/         # cart snapshot -> sale -> line -> cancel / return
│  ├─ retail-payments/      # multi tender, cash drawer, refund, settlement
│  ├─ retail-shifts/        # register / opening / closing / reconciliation
│  ├─ retail-catalog/       # local master / replica / item, barcode, UoM, pricing
│  ├─ retail-inventory/     # operational movements, availability cache, reservations
│  ├─ retail-order-intake/  # Open-Cake pending order request -> accepted sale
│  └─ retail-integration/   # ports: accounting, crm, printer, migration
├─ packages/
│  └─ retail-contracts/    # POS-owned business schemas + event payloads
├─ migrations/             # APP-only; core migrations from pinned OpenSilk
├─ tests/                  # unit, DB integration, contract, conformance, golden E2E
├─ docs/
│  ├─ research/
│  ├─ adr/
│  ├─ contracts/
│  ├─ phases/
│  ├─ nghiem-thu/
│  ├─ evidence/
│  ├─ architecture/
│  └─ migration/
├─ AGENTS.md
├─ CLAUDE.md
└─ bizcity.app.json
```

**Các package/subfolder chính xác phải điều chỉnh theo app skeleton thực có trong OpenSilk**. Không tạo module/route song song chỉ để đủ sơ đồ.

### 4.3 Entity/DB đề xuất — KHÔNG lặp bảng OpenSilk

| Nhóm bảng APP (tên tạm `kiot_*`) | Primary key / bắt buộc | Invariants |
|---|---|---|
| `kiot_shop`, `kiot_terminal`, `kiot_register`, `kiot_shift` | ULID/UUID, `site_instance_id`, `tenant_id`, `shop_id`, scopes | Terminal/ca thuộc đúng một cửa hàng; chống 2 ca mở bất hợp lệ trên 1 quầy |
| `kiot_sale`, `kiot_sale_line` | `sale_id` bất biến, `line_id`, `doc_ref`, `doc_version`, local biz state | Tổng = tính lại từ dòng, snapshot thuế/giá/khuyến mại, unique order request nhận |
| `kiot_sale_payment`, `kiot_refund`, `kiot_return`, `kiot_return_line` | immutable `payment_id`, refund id, origin link | Không thu/refund trùng; không hoàn vượt qty/amount gốc |
| `kiot_operational_movement` | movement id, original line ref, `item_id`, base_qty, warehouse | Append-only vận hành; dữ liệu không thay sổ kế toán |
| `kiot_catalog_projection`, `kiot_shop_price`, `kiot_shop_item_overlay` | owner ID / revision, `item_id`, barcode/UoM | Một source owner; không ghi đè data master kế toán; giá đã snapshot trên sale |
| `kiot_external_identity_map`, `kiot_source_reference` | `(source_system, source_instance, external_id, entity_type)` unique | Giữ ánh xạ blog/id PHP cũ và Cake contact/order request, không suy theo nhãn |
| `kiot_accounting_delivery_state`, `kiot_reconciliation` | `(sale_doc_ref, version, destination)` unique | Phân biệt `received` / `pending` / `posted`, lưu biên nhận, lỗi và công cụ sửa |
| `kiot_connector_configuration` / mapping | per instance/shop, encrypted secrets via core | Không tự lưu plaintext credentials nếu OpenSilk có secrets |

**Ưu tiên dùng bảng chung của OpenSilk** cho: users/roles/permissions, `business_documents`/versions/links/attachments, `audit_logs`, outbox/inbox/delivery, jobs, settings, secrets, tenant/site. Nếu app phải thêm bảng cho queue or trace, cần ADR xác nhận core **chưa** có khả năng tương đương. Tên bảng là gợi ý, không phải migration đã được duyệt.

### 4.4 Một lần bán = một transaction local + phát sự kiện sau commit

```mermaid
sequenceDiagram
  participant UI as React Checkout
  participant API as Open-Kiot API (defineAction)
  participant PG as POS PostgreSQL
  participant W as OpenSilk Outbox Worker
  participant K as Open-Ketoan API
  UI->>API: Confirm sale + stable checkout idempotency key
  API->>PG: BEGIN; validate; lock stock/shift as needed
  API->>PG: INSERT sale, lines, payments, operational movements, document version, outbox
  API->>PG: COMMIT
  API-->>UI: SALE_CONFIRMED (POS); accounting_sync=QUEUED
  W->>K: preflight / documents intake with stable docKey@version
  K-->>W: received/pending/posted/unchanged/error
  W->>PG: Persist attempt + receipt (idempotent)
  Note over UI,K: Kế toán tắt: cashier vẫn bán, POS queue vẫn bền. “received” chưa là “posted”.
```

**Các bất biến hành vi:**

- Không HTTP tới Open-Ketoan bên trong transaction giữ lock của checkout; không để timeout kế toán roll back bán.
- Sale confirmation phải có **Idempotency-Key ổn định cho cùng một thao tác checkout**, kể cả trình duyệt retry hoặc ấn hai lần. `createHttpCall` của web-shell tự sinh key mới cho **mỗi lần bấm ghi**; màn checkout **phải** quản key ổn định riêng, không chỉ dựa vào mặc định này.
- `doc_ref`/`docKey` bất biến theo **sale identity + source instance**, `version` tăng khi chỉnh trước posting; sau posting chỉ adjustment/reversal/return theo hợp đồng, không update ledger đã ghi.
- Outbox được ghi **cùng transaction** với sale. Delivery at-least-once, receiver idempotent; không hứa exactly-once transport.
- `accounts_sync_status` và `sale_status` là **hai trục riêng**. `sale_confirmed` không đồng nghĩa `accounting_posted`.
- Một lỗi nhận chứng từ có thể là: *rejected (chưa nhận)*, *accepted pending*, *accepted error*, *posted*, *unchanged*, *timeout unknown*. Retry/mapping theo từng trạng thái, không xoá sale.
- Một kế toán thu hồi key / sai tenant / trùng mapping → **pause sending per shop**, cảnh báo, vẫn bán và giữ queue.
- Return giữ `originalDocKey`, `original sale line`, quantity and refund intent; `offsets`/voucher không biến thành tiền thật.

### 4.5 Domain state machines (đề xuất)

**Sale business:** `draft → confirmed → paid/partially_paid → fulfilled/returned/partially_returned`; `void_requested/voided` chỉ theo policy được xác nhận; không biến mọi huỷ thành DELETE.

**Payment:** `initiated → authorized/collected → refunded/partially_refunded/failed` (thực tế theo kênh). Tách `cash collected` khỏi chuyển khoản đang chờ xác nhận và `store credit`.

**Accounting delivery:** `not_queued → queued → sending → received_pending/posted/accepted_error/rejected_retryable/rejected_blocked → reconciled`; `paused` là cờ kết nối, không làm thay đổi trạng thái sale.

**Catalog ownership:** `local` hoặc `ketoan` có migration/switch audit; khi `ketoan` mất mạng không tự bật local editable cho field chủ.

Luật chuyển cụ thể phải trích từ source và được domain owner duyệt qua ADR.

---

## 5. Tận dụng React POS và OpenSilk View Framework — hướng dẫn cụ thể

### 5.1 Hai loại màn, không ép tất cả thành auto-generated CRUD

| Loại màn | Cách triển khai | Giữ từ React POS cũ |
|---|---|---|
| **Màn bán nhanh**: tìm barcode, giỏ, giá, tăng giảm qty, giảm giá, chọn khách, thu tiền, in, mở ca | **Specialized React screen + typed domain hook/controller**, gọi `defineAction` server; reuse view và keyboard flow sau audit | **Ưu tiên giữ UX** của POS React hiện hữu, tách domain logic khỏi component; không cố dùng `ListScreen` cho quầy thanh toán |
| **Màn quản trị**: danh mục, nhóm hàng, bảng giá, thuế, kho, thu ngân, ca bán, đơn hàng, báo cáo, cấu hình | `defineEntity`/`defineScreen`/`defineDocumentScreen` → `@bizcity/web-shell` `ListScreen`, `FormSheet`, `DetailScreen`, `ScreenRenderer` | Reuse tokens/component nếu khác biệt UX có chủ ý; **không copy bộ data-grid/filter/form riêng** |
| **Truy vết / đồng bộ**: log giao dịch, accounting status, gửi bù, mismatch, selfcheck | View framework + custom slot `list:<key>:toolbar-trailing`, `detail:<key>:after-info` | Reuse bảng hiển thị chỉ khi renderer chưa đáp ứng; upstream tính năng chung |
| **In hoá đơn / thiết bị** | Device adapter trừu tượng, browser/printer behavior được test riêng | Reuse phần scan/in và hotkeys sau khi xác nhận hỗ trợ trình duyệt/thiết bị |

### 5.2 Cơ chế OpenSilk đã thấy trong mã

- Server: `packages/platform/src/entity/entity.ts` — `defineEntity`, `field`; **chỉ** class `config`, `record` có auto-write. Không dùng auto CRUD trực tiếp cho transaction `sale`/`ledger`.
- Server: `packages/platform/src/entity/screen.ts` — `defineScreen`; metadata được lọc theo permission **từ server**.
- Server: `packages/platform/src/entity/document-screen.ts` — `defineDocumentScreen` cho **document type có workflow**; mirror/replica không tự thành nguồn thao tác. Kiểm đúng `docType` đăng ký.
- Web: `packages/web-shell/src/components.tsx` — `ListScreen`, `FormSheet`, `DetailScreen`, `ScreenRenderer`; UI gọi `call(actionId, input)` chứ không tự dựng fetch/router riêng.
- Web: `packages/web-shell/src/action-client.ts` — `createHttpCall` với route registry, lỗi chuẩn, request id và Idempotency-Key.
- Web: `packages/web-shell/src/slots.tsx` — extension slots công khai, có invariant guard; không patch trực tiếp web-shell.
- Web: `packages/web-shell/src/field-kinds.ts`, `screen-css.tsx` — money formatting tránh float, `ScreenStyles`/tokens dùng chung.

**Kiến trúc React:** `model` thuần (snapshot/price/qty helpers chỉ dùng cho hiển thị, không làm authority); `controller hook` điều phối action + query + URL; `view` chỉ nhận props và phát sự kiện; test chức năng máy chủ riêng. Tuân thủ `bizcity_web@1`. React POS cũ cần audit library/version/third-party license và state management trước khi port.

### 5.3 Ma trận reuse bắt buộc cho Claude

Tạo `docs/research/03-react-reuse-matrix.md` với cột: **legacy component file, screenshots/behavior, third-party dependencies, model logic embedded?, OpenSilk replacement, strategy `reuse | adapt | rewrite | upstream`, test, effort/risk**. Ít nhất các nhóm: product search, barcode input, cart items, pricing summary, promotions, customer picker, tender, payment confirmation, receipt print, shift, order lookup, return, React offline fallback, settings.

**Stop conditions:** không sao chép một component nếu nó chứa trực tiếp kế toán posting, gọi SQL/WP API cố định, làm tiền bằng float, dựa vào global `blog_id` hoặc mất kiểm quyền server. Tách thành presentational component trước khi reuse.

---

## 6. Hợp đồng tích hợp hệ sinh thái

### 6.1 Open-Kiot → Open-Ketoan (bắt buộc trong MVP)

**Hiện tại:** kế toán có API `POST /api/v1/documents` và `/documents/batch` (tối đa 200); `POST /api/v1/intake/preflight {save:false}`; `GET /api/v1/tenant`; danh mục (`tax-codes`, payment-methods, branches, warehouses). Adapter phải theo API **thực** của bản Kế toán đang chạy, không tự giả định điểm nhận chung OpenSilk đã production-ready.

Contract outbound `sale` phải giữ: `docType`, `docKey`, `version`, `branchCode`, `docNo`, `docDate`, `lines[].lineKey`, `sku`, `unit`, `qty`, `amountBeforeTax`, `discount`, `taxCode`, `taxAmount`, `warehouseCode`, `isGift`, `payments[].methodCode`, `amount`, `reference`, `totals.beforeTax/tax/total`. Nếu có `partner`, giữ `code`, tên và liên kết `contact_id` theo map tường minh.

**Mẫu kiểm đối chứng đã có** tại `open-ketoan/docs/api/vi-du/ban-hang.json`: tiền trước thuế **398.148**, thuế **31.852**, tổng **430.000**, thu **TM 230.000 + QR 200.000**, có dòng quà tặng 0 đồng. Claude phải đọc schema và làm golden contract test từ file thật, **không sửa số mẫu để test qua**.

**Kết quả phải phân biệt**:

- `pending`: kế toán đã tiếp nhận, **chưa ghi sổ**.
- `posted`: đã ghi sổ.
- `unchanged`: đúng tài liệu/version đã có, idempotent.
- `status:error`: có thể đã nhận nhưng mắc lỗi khi hạch toán; hiển thị để sửa và truy vết.
- HTTP 400/401/403/409/5xx hoặc timeout: xử lý theo semantics thực của API; timeout chưa biết đã nhận chưa thì retry **cùng** key/version.

**Return:** outbound `sale_return` liên kết `originalDocKey`; refund nếu có là khoản trả **thực**, số lượng/tiền dòng dương; ngày ghi nhận return là ngày trả. Chỉ Open-Ketoan thực thi bút toán đảo/điều chỉnh và giá vốn kế toán.

**Adapter strategy:** `AccountingPort` + `KetoanApiAdapter` cho API hiện tại; khi OpenSilk shared inter-app inbox/outbox `S002-4` có test chạy thật, thay transport adapter **không đổi Retail Domain**. Không xây 2 cơ chế delivery độc lập lâu dài.

### 6.2 Open-Cake ↔ Open-Kiot

Theo `bizcity_order_flow@1` (**draft — chưa coi là endpoint đã triển khai**): Cake gửi `order_request` có `doc_ref`; POS nhận thành `pending order`, xác nhận/giữ hàng/fulfill, mới phát sinh sale; gửi receipt/status/return về Cake. Link chuỗi dự kiến:

```text
cake.order_request:<id>@1
   └─ source ─► pos.order_request:<id>@1
                    └─ fulfills ─► pos.sale:<id>@1
                                         └─ ledger link ─► Kế toán: sale docKey@version
```

- Source owns `contact_id`; POS giữ reference/snapshot, không merge khách hàng theo trùng SĐT mà không có authority mapping.
- Một order request gửi 10 lần chỉ sinh một pending order ở POS (unique theo `source_app + source_doc_ref@version` + policy cập nhật version).
- Đơn nguồn **không phải** giao dịch kế toán. Đơn chỉ phát sinh chứng từ bán khi Open-Kiot xác nhận theo rule nghiệp vụ.
- Tồn cho Cake chỉ là read model có `asOf`/TTL, không tạo reserve ngầm; contract tồn (`bizcity_stock_read@1`) phải xác nhận API phía owner trước khi gọi.

### 6.3 Open-Setup → Open-Kiot

- Open-Setup/Frappe **chỉ là Site Manager**: khách/site/workspace/app-instance, domain, provisioning command, nâng cấp, health và billing/entitlement theo thiết kế riêng; không host domain POS.
- Open-Kiot phục vụ **một bản mã**, **mỗi instance một PostgreSQL DB/role** theo mẫu OpenSilk/Kế toán/Cake; migrate core trước, app sau; quay lui version và backup nhất quán.
- Nhiều shop nằm trong một instance khi phù hợp chuỗi; **shop không mặc định là site DB, không tự suy pháp nhân từ tenant ID**. Cần ADR chi tiết per-instance/per-tenant/per-shop, khác trường hợp WordPress blog mapping legacy.
- Cấp credentials kết nối qua core secrets, không ghi plaintext `X-Api-Key` trong frontend, logs hay screenshot.
- Đăng ký manifest `bizcity.app.json` + health/build/version + contract capabilities và chuẩn provisioning thực tế; nếu Open-Setup chưa có API tương thích, mở việc song song thay vì tự chế endpoint không có owner.

### 6.4 WP legacy migration & compatibility

- WordPress hiện hành **tiếp tục chạy** với `open-pos-backend` và `open-ketoan-bridge` theo chương trình OKT; không phá I-0 để phục vụ rewrite.
- `legacy_blog_id` là external reference; mới không mặc định `tenant_id = blog_id`. Ghi mapping `(legacy_installation_id, blog_id) → (new_instance_id, shop_id, authorized_accounting_tenant_id)`.
- Với selfhost multisite kế toán đã có **installation-key** `okti_` + `X-OKT-Blog` và bảng linked blogs (ADR-0037). Kiểm **tenant resolved bởi server**. Không tự tiện áp `X-OKT-Blog` cho ứng dụng TS nếu chưa ký contract đường kết nối tương đương.
- Chuyển song song có thể giữ bridge legacy đến lúc POS mới chính thức cutover; tuyệt đối không để **cả legacy bridge và POS mới cùng phát hạch toán** cho cùng sale không có idempotent source key.

---

## 7. MVP chức năng và phạm vi sau MVP

### MVP — **Single Store Standalone + Connected Accounting**

1. Đăng nhập/quyền thu ngân và quản trị qua OpenSilk, DB và shop scope chuẩn; cấu hình cửa hàng, quầy, kho/bảng giá và chế độ catalog `local`/`ketoan`.
2. Nhập/sync danh mục, barcode, SKU/item_id, UoM conversion, thuế, giá bán và overlay shop; bán hàng khi Kế toán không chạy **với local catalog đã có**.
3. React checkout nhanh: tìm mã / barcode, giỏ, số lượng, giảm giá, quà tặng, khách lẻ, thu nhiều hình thức, xác nhận/in biên nhận, lịch sử đơn.
4. Một transaction bền vững sale + payment + operational movements + document/outbox; tính VAT deterministically, có test đối chiếu golden legacy.
5. Gửi `sale` sang Kế toán qua đúng contract, trạng thái pending vs posted, retry/idempotent, reconcile/selfcheck per shop; tắt Kế toán vẫn bán.
6. Hoàn bán có nguồn gốc / refund đúng chính sách; ca bán/đối chiếu tiền; quyền, audit, trace.
7. Docker dev + PostgreSQL thật; test CI, schema migration, tối thiểu một end-to-end hoàn chỉnh.

**Điều cần phân biệt:** “Kế toán offline nhưng Open-Kiot server vẫn chạy” là **bắt buộc MVP**. “Trình duyệt/POS mất kết nối hoàn toàn với Open-Kiot server” là **năng lực khác**. Nếu React fallback hiện hữu chứng minh đã làm được, audit và đưa vào phase offline terminal với durable client queue + replay + time/order semantics; **không tuyên bố full offline cho MVP** khi chưa có test đặc thù.

### Post-MVP

Chuỗi nhiều cửa hàng và báo cáo quản trị liên chuỗi; giữ/đặt trước tồn và fulfillment đa kênh; loyalty/voucher, barcode cân/serial/batch/lot/HSD, giá ngành dọc (mẹ bé, freshfood, kim khí), kết nối hoá đơn điện tử/hardware chuyên dụng, click-and-collect, tách WMS, B2B wholesale, multi-warehouse, network outage terminal. Lập backlog theo nhu cầu, không trộn làm điều kiện release MVP.

---

## 8. Phase triển khai yêu cầu Claude đề xuất và thực hiện tuần tự

| Phase | Tên / phụ thuộc | Công việc chính | Definition of Done |
|---|---|---|---|
| **P0** | **SOURCE AUDIT & CANON LOCK** | Audit code/docs PHP + React + TSM/bridge; bảng nghiệp vụ, source mapping, ERD legacy, golden data, conflicts; xác định core packages thực có. Viết ADR quyết định local commit, ownership, multishop tenant. | `01-legacy-source-inventory.md`, `02-retail-business-canon.md`, `03-react-reuse-matrix.md`, `04-gap-analysis.md`; tối thiểu test chạy legacy được; chưa động vào checkout production |
| **P1** | **OPEN-KIOT BOOTSTRAP** sau P0 | Init repo TS trên bản OpenSilk pin; shared contracts, Fastify server, Postgres migrations, auth/permission, site isolation, app manifest, 1 màn quản trị `defineEntity/defineScreen`. | Docker build; migration core/app; CRUD 1 entity trên DB thật; `pnpm test/typecheck/conformance` xanh |
| **P2** | **MASTER DATA & RETAIL MODEL** | Projection danh mục, mapping immutable IDs, source switch, barcode/UoM, shop prices/tax, `money` deterministic, cash shift domain, sale DB schema. | Catalog `local` hoạt động không Ketoan; `ketoan` read-only master; tests ownership/ratio/rounding/pricing |
| **P3** | **SINGLE STORE CHECKOUT** | Reuse checkout React theo matrix, hook/controller; `sale.confirm` atomic sale + lines + payments + movement + outbox; print receipt, duplicate suppression, access guard. | Golden sale đa hình thức, quà tặng, VAT, retry/double click, POS server/DB restart, cashier E2E pass |
| **P4** | **ACCOUNTING PORT** | Adapter current Open-Ketoan API + preflight, status sync, queue management, tenant selfcheck, retry, idempotency, reconciliation; dùng shared OpenSilk delivery khi được chứng minh. | Kế toán tắt giữa ca rồi bật lại: N sale = N docs, 0 missing, 0 duplicate; pending≠posted; lỗi map tìm và sửa được |
| **P5** | **RETURNS & CASH SHIFT** | Return/refund/offset, no over-return, ca/két, settlement, operational stock return, posting đúng kỳ; khóa kỳ/adjustments phù hợp contract. | Golden return/đổi hoàn/thanh toán, audit, permissions, negative stock policy pass |
| **P6** | **OPEN-CAKE ORDER FLOW** | Inbox `order_request`, mapping contact, pending→accepted→sale, outbound sale status; source links. | Cake → Kiot → Ketoan → Cake qua DB độc lập, retry lặp, loss/recover không double order |
| **P7** | **OPEN-SETUP / MULTI-SHOP / OPERATIONS** | Provision/migrations per instance, sites/shops isolation, role, audit, backup/restore, version matrix, observability and selfcheck. | 2 instance DB độc lập + 2 shop; fail tenant isolation test, migration rehearsal, restore test, metrics |
| **P8** | **MIGRATE / SHADOW / PILOT / CUTOVER** | Legacy extract → normalized mapping, shadow compare, reconcile, per-shop cutover with rollback, pilot. | Business acceptance, historical totals consistent, old live sales never posted twice, no untracked sale, 10 ngày pilot không lệch (tham chiếu OKT pilot cũ) |

**Giải phụ thuộc:** P0 là bắt buộc. P1/P2 có thể song song với phần research UI; P3 và P4 ghép một lát dọc đầu tiên trước khi mở rộng; P6 cần Open-Cake contract thực thi; P7 cần Open-Setup provisioning; P8 chỉ mở khi mọi tiêu chí tài chính/tenant/cashier đã đạt. Mỗi phase chia thành PR nhỏ, không merge đa miền chưa test.

### 8.1 Lát dọc quan trọng nhất

**Một cửa hàng, một mặt hàng (có VAT), một lần thanh toán, một chứng từ kế toán, một biên nhận, một trace**.

- Create item/price/tax chuẩn; React checkout một sale trên DB POS.
- Confirm trả về sale ID ngay dù cố tình shutdown Open-Ketoan.
- Bật Kế toán, worker giao và preflight; trước `posted` UI chỉ hiện `pending`.
- Đối chiếu theo `docKey` + version và tiền/thuế/phương thức.
- Gửi lặp 100 lần với cùng key → không thêm sale/receipt/posting.
- Click một mã ra chuỗi receipt → sale → POS operational movement → accounting document/status.

**Đây là gate kỹ thuật chiến lược của dự án.** Không mở thêm module lớn nếu lát dọc này chưa có test tự động trên Postgres thật.

---

## 9. Golden tests & kịch bản kiểm chuẩn (baseline tối thiểu)

| ID | Kịch bản | Bằng chứng PASS |
|---|---|---|
| G01 | Một sale thường 1 dòng VAT 8% | Tổng trước/sau thuế khớp expected snapshot |
| G02 | Giá niêm yết gồm VAT và VAT 10%/0%/KCT | Không lệch 1 đồng do round/float |
| G03 | Bán 2 mặt hàng, giảm giá dòng/đơn, chia dư | Tổng sale = tổng chi tiết = payment due |
| G04 | Quà tặng / combo 3+1, hàng quà zero price | Item/lot và giảm tồn đúng, tax contract đúng |
| G05 | UoM thùng/lon và base unit | `QtyLine` nhất quán, không trôi số lượng |
| G06 | Thanh toán hỗn hợp TM 230.000 + QR 200.000 cho sale 430.000 | Tách 2 payment đúng, accounting 1 sale doc, không double cash |
| G07 | Thiếu trả / tiền thừa / bán nợ | Thu/AR/change đúng policy, no artificial revenue |
| G08 | Double click/trình duyệt retry/timeout | 1 sale, 1 canonical doc, cùng receipt response |
| G09 | 2 thu ngân bán cùng SKU cuối cùng | Stock/negative rules áp dụng atomic, không âm thầm race |
| G10 | Kế toán tắt trước mở ca | Shop vẫn bán từ catalog local; outbox bền |
| G11 | Kế toán tắt giữa checkout | POS confirm không kẹt, worker retry later |
| G12 | Kế toán bật lại sau N sale | N docKey, no duplicates, no missing, reconciliation xanh |
| G13 | HTTP timeout sau khi Kế toán đã nhận | Gửi lại cùng docKey/version → `unchanged`/status hợp lệ |
| G14 | Kế toán nhận `pending` nhưng chưa `posted` | UI hiển thị riêng, audit rõ |
| G15 | Kế toán `error` do thiếu taxCode/payment mapping | Giữ sale, hiện reason/action, không tự sửa sổ |
| G16 | Tenant/blog sai, trùng hoặc khoá bị thu hồi | Dừng gửi đúng shop, không leak sang tenant khác, POS vẫn bán |
| G17 | Chuyển danh mục `local → ketoan` có mapping | Giữ item identity + history + price snapshot; đối chứng 0 lệch |
| G18 | `ketoan` offline, nhân viên thử sửa master field | Server từ chối, shop overlay hợp lệ vẫn được sửa |
| G19 | Hai nguồn khách cùng SĐT khác `contact_id` | Không tự merge ID sai; trace source đủ |
| G20 | Return sau bán, refund thực / đổi trừ | Không quá số lượng, ngày return, `originalDocKey` đúng, không double refund |
| G21 | Return kỳ đã khóa sổ | Policy kế toán quyết adjustment/reversal, POS không sửa ledger cũ |
| G22 | Cake gửi order request trùng 10 lần | Một pending order, một sale khi confirm |
| G23 | Cake order chưa xác nhận | Không gửi `sale` accounting trước khi doanh thu phát sinh |
| G24 | Một shop A và B, cùng SKU hiển thị | Không leak price, cash/stock/sale/tenant scope |
| G25 | Role cashier thiếu quyền sửa giá/void | Server reject; ẩn UI không thay auth guard |
| G26 | Mất nguồn web↔Kiot API hoàn toàn | Ghi rõ hỗ trợ hay không; nếu có offline: durable IndexedDB, replay order và bảo vệ trùng |
| G27 | Update core/OpenSilk pinned version | Typecheck, migration + compatibility tests, no unintended checkout change |
| G28 | Migration 100 đơn cũ + pending unposted | Không nhân lại doanh thu, giữ mapping/read-only archive, reconcile history |
| G29 | KPI queue oldest >24h, wrong tenant, stock divergence | Health dashboards, alert, evidence, manual recovery |
| G30 | Backup restore/rebuild after crash | Không mất confirmed sales, outbox có thể replay |

**Đặc biệt:** tạo fixture `G-LEGACY` từ **kết quả thật** của PHP POS (cùng cart, thuế, giá, khuyến mại, phương thức, return, stock) để so sánh byte/semantic với TS; mọi sự thay đổi cách làm tròn phải có **ADR nghiệp vụ**. Các phép kiểm trên là **đề xuất chuẩn nghiệm thu**; phải ghim ra file test và expected output trước khi báo đạt.

---

## 10. Migration từ WordPress/PHP sang TypeScript/PostgreSQL không gián đoạn

### 10.1 Điều kiện tiền đề

- Kiểm schema version MySQL hiện tại, WordPress multisite tables theo blog prefix, `wp_global_*`, `{prefix}local_ledger*`, bảng danh mục `tgs_catalog_*`, bridge queue/log. Snapshot **read-only** dữ liệu thật, che PII trong evidence.
- Ghim `legacy_installation_id`, `blog_id`, `legacy_sale_id`, `ledger_group_id`, `source_docKey`, `item_id`, `contact_id`, `tenant/book`, mã kho/phương thức, payment IDs. Tạo stable external identity map.
- Sao lưu, thử phục hồi; giữ legacy read-only sau cutover; không xóa lịch sử để làm báo cáo đẹp.

### 10.2 Các bước

1. **Extract + manifest:** xuất bảng kiểm, số đơn/dòng/phiếu, tổng doanh thu, thuế, tiền, tồn, pending outbox từng shop/đơn/kỳ.
2. **Transform có bằng chứng:** versioned script idempotent, mapping types, constraints, rounding; không suy theo SKU/tên để thay immutable IDs.
3. **Load staging:** nạp DB Kiot mới, cùng source refs; report unmatched/duplicate/quarantine, kiểm từng đơn và số tiền.
4. **Shadow validation:** giao diện Kiot chạy dữ liệu staging, POS cũ tiếp tục ghi thật; so business outputs. **Cấm** shadow tự động POST chứng từ thật vào cùng tenant Kế toán.
5. **Cutover theo từng shop:** khóa write quầy trong chuyển đổi rất ngắn theo quy trình vận hành được duyệt, xác nhận hết các giao dịch chưa đồng bộ; đặt routing của thiết bị/new checkout; bật delivery mới một lần, giữ lookup cũ.
6. **Rollback:** quay về quầy cũ theo phương án xử lý sale đã phát sinh ở Kiot mới, không để cả hai cùng nhận thanh toán/đẩy cùng chứng từ; rollback phải có reconcile và dedupe.
7. **Pilot:** theo dõi các hệ số sale count/amount/tax/payment/refund/stock/outbox pending/accounting posted hằng ngày; nghiệm thu theo shop.

### 10.3 Không được làm

- Không chạy hai checkout engines cùng phát **một** giao dịch vào cùng accounting tenant mà không có write-fencing/dual-write policy.
- Không sửa `docKey` đã phát để “đỡ trùng” — cần giữ nguồn và version đúng.
- Không chuyển trục `item_id`, `contact_id`, `doc_ref` theo tên hiển thị hoặc số thứ tự DB tự tăng.
- Không mở migration sản xuất khi chưa có recovery rehearsal và pilot evidence.

---

## 11. Yêu cầu an ninh, reliability và quan sát

- **Boundary:** Mọi action API kiểm actor/session, site instance, tenant/shop/branch/terminal scope; RLS DB; không tin `shop_id`/`tenant_id` từ browser. Sử dụng permissions registry và API guards của OpenSilk.
- **Transactions:** Unique `(site_instance, sale_client_idempotency_key)`; `(destination, doc_ref, version)`; optimized locks cho stock, shift, tender. Tái thử không lập thêm phiếu thu hoặc trừ tồn lần hai.
- **Money:** `decimal` quy chuẩn; round là hàm server có fixture; snapshot tax/price/discount và revision; check totals trước commit.
- **Retry:** Backoff có jitter, classification retryable/permanent, row leasing/`SKIP LOCKED` hoặc khả năng tương đương core; delivery out of order bảo vệ document version; dedupe receiver; quarantine, repair action, replay.
- **Observability:** `trace_id`, `request_id`, `doc_ref`, `source_app`, `source_instance`, `shop_id`, `accounting_status`, `queue_oldest_age`, `reconcile_diff`, `last_selfcheck`; redact credential/customer PII.
- **Selfcheck trước bật + định kỳ:** lấy luật SC-0…12 làm nguyên mẫu, nhất là tenant exact-match, payment/tax mapping, preflight, queue age, clock skew, stock divergence; test per **instance/shop↔authorized tenant**, không đoán blog.
- **Data lifecycle:** business documents có version/lineage; sửa đã posted bằng adjustment/return; audit append only; có retention/backup policy.
- **Performance:** Bàn bán có target latency do đo baseline POS cũ; không chốt mục tiêu ảo. Benchmark p50/p95 confirm, catalog search 20k/100k SKU, barcode latency, worker throughput, multi-terminal load.
- **No direct cross-DB SQL.** Sự kiện app nhận được là dữ liệu không tin cậy, validate schema version/signature/capability/authority.

---

## 12. Các quyết định/điểm mở Claude cần xử lý bằng ADR, không hỏi lan man

| ADR cần có | Mặc định làm việc | Cần xác minh |
|---|---|---|
| A01: **Source of transaction** | PostgreSQL Open-Kiot là nguồn xác nhận sale, kế toán downstream | Legacy sale semantics + accounting API; không sửa production cũ |
| A02: **Retail local ledger** | Append-only **operational ledger** riêng cho sale/stock/payment; **không** GL kế toán | Cột/lược đồ legacy, tích hợp WMS/accounting projection |
| A03: **Core vs POS** | OpenSilk generic capability; POS sở hữu business policy | Core version/public interfaces thực tế |
| A04: **Multisite topology** | App instance DB độc lập; có shops/tenant nội bộ, mapping legacy explicit | Open-Setup provisioning runtime và accounting book mapping |
| A05: **Catalog authority** | per shop `local`/`ketoan`, master/overlay separation | Source catalog thực tế, changing owner flows |
| A06: **React reuse** | Reuse POS checkout views; admin qua web-shell | Audit license/deps/widgets/UX của source cũ |
| A07: **Offline definition** | Kế toán offline trong MVP; browser offline là phase riêng sau khi đo | Existing fallback capabilities and business requirements |
| A08: **Accounting transport** | Current KetoanApiAdapter, core delivery facade | Kiểm `S002-4` common delivery availability + contract gate |
| A09: **Inventory authority** | Operational movements + confirmed external stock authority | Lô/HSD, reservation, cost, negative stock policy theo ngành |
| A10: **Legacy cutover strategy** | Shadow + reconcile + single-writer cutover | Existing bridge queue/docKeys, downtime tolerance |

Bất đồng giữa source và brief này: ưu tiên **thực tế code/test + CANON mới nhất**, ghi `docs/research/CONFLICTS.md` với quyết định và bằng chứng. Mục tiêu là giải vấn đề đúng, **không bảo vệ một đề xuất sai**.

---

## 13. Danh sách artifact Claude bắt buộc bàn giao

**Nhóm nghiên cứu (trước code):**

- `docs/research/00-SOURCE-INDEX.md`: repo/ref/commit, ngày tài liệu, source link, loại chứng cứ.
- `docs/research/01-legacy-source-inventory.md`: bảng file/function/API/DB/call graph của PHP+React+TSM+bridge.
- `docs/research/02-retail-business-canon.md`: nghiệp vụ POS + mô tả tiền/thuế/kho/returns.
- `docs/research/03-react-reuse-matrix.md`: ảnh màn/các view, reuse/replace matrix.
- `docs/research/04-gap-analysis.md`: cùng một yêu cầu được đáp ứng bởi OpenSilk/Ketoan/Cake/Setup hay cần code Open-Kiot; compatibility notes.
- `docs/research/CONFLICTS.md`: bất đồng và version precedence.

**Nhóm thiết kế:**

- `docs/architecture/10-BOUNDED-CONTEXTS.md`, `20-DATA-FLOW.md`, `30-POSTGRES-ERD.md`, `40-VIEW-ARCHITECTURE.md`, `50-ACCOUNTING-PORT.md`, `60-OFFLINE-AND-RELIABILITY.md`.
- `docs/adr/ADR-0001-*.md` tới A01–A10 (có thể gộp theo mô-đun); không tự thêm luật kernel trái OpenSilk.
- `docs/contracts/` có OpenAPI/Zod/JSON schema mẫu `pos.sale`, `pos.sale_return`, `order_request`, `accounting_receipt`, sync status. Phân biệt **contract accepted**, **implemented** và **proposed**.
- `docs/phases/ROADMAP.md`, `docs/phases/BACKLOG.md`: chia PR, ưu tiên, estimate tương đối, dependency, acceptance criteria, owner lane.
- `docs/nghiem-thu/` + `docs/evidence/` + các scripts `selfcheck/conformance` theo `bizcity_delivery@1`.

**Nhóm mã (sau khi P0 được review):**

- Open-Kiot scaffold chạy được, source/app-specific migrations, core pin, Docker/CI, module declarations, React checkout, admin views, integration adapters, golden tests và demo.
- `README.md`, `CLAUDE.md`, `AGENTS.md`, `bizcity.app.json`: cách phát triển, cấu hình, chạy test, cập nhật core, quyền/phiên bản.
- Báo cáo đầy đủ `test passed/failed/skipped`, security/tenant isolation, DB migrations rehearsal, recovery drill, footage/screenshots E2E (nếu có).

**Định nghĩa “hoàn thành phase”:** 1) các file/test thực có trong repo; 2) lệnh kiểm lặp lại được; 3) test với PostgreSQL thật; 4) contract conformance; 5) người dùng POS thử thao tác; 6) bằng chứng và exit code; 7) không có nợ mới vượt baseline.

---

## 14. Link nguồn bắt buộc Claude đọc (không dựa vào phần tóm tắt này)

### OpenSilk — core và View Framework

- [OpenSilk README](https://github.com/hoanganh8389/open-silk/blob/main/README.md)
- [OpenSilk ARCHITECTURE](https://github.com/hoanganh8389/open-silk/blob/main/docs/ARCHITECTURE.md)
- [OpenSilk KERNEL](https://github.com/hoanganh8389/open-silk/blob/main/docs/KERNEL.md)
- [OpenSilk ECOSYSTEM](https://github.com/hoanganh8389/open-silk/blob/main/docs/ECOSYSTEM.md)
- [OpenSilk PHASE-002 — Cross-app Data](https://github.com/hoanganh8389/open-silk/blob/main/docs/phases/PHASE-002-DONG-DU-LIEU-XUYEN-APP/README.md)
- [OpenSilk PHASE-003 — Shared Admin](https://github.com/hoanganh8389/open-silk/blob/main/docs/phases/PHASE-003-KHUNG-QUAN-TRI-CHUNG/README.md)
- [defineEntity source](https://github.com/hoanganh8389/open-silk/blob/main/packages/platform/src/entity/entity.ts)
- [defineScreen source](https://github.com/hoanganh8389/open-silk/blob/main/packages/platform/src/entity/screen.ts)
- [defineDocumentScreen source](https://github.com/hoanganh8389/open-silk/blob/main/packages/platform/src/entity/document-screen.ts)
- [React web-shell source](https://github.com/hoanganh8389/open-silk/blob/main/packages/web-shell/src/components.tsx)
- [Action client source](https://github.com/hoanganh8389/open-silk/blob/main/packages/web-shell/src/action-client.ts)
- [View slots source](https://github.com/hoanganh8389/open-silk/blob/main/packages/web-shell/src/slots.tsx)
- [Field kinds & decimal](https://github.com/hoanganh8389/open-silk/blob/main/packages/web-shell/src/field-kinds.ts)
- [Shared screen CSS](https://github.com/hoanganh8389/open-silk/blob/main/packages/web-shell/src/screen-css.tsx)
- [Module SDK](https://github.com/hoanganh8389/open-silk/blob/main/packages/module-sdk/src/index.ts)

### Chuẩn cấp hệ Bizcity

- [SPINE 1.2 — Identity & Master Data](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-SPINE-v1.md)
- [Document Contract](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-DOCUMENT-v1.md)
- [Master Data Contract](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-MASTER-DATA-v1.md)
- [Order Flow — Cake → POS → Ketoan (draft)](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-ORDER-FLOW-v1.md)
- [WEB / MVC React](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-WEB-v1.md)
- [Testing / Selfcheck](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-TESTING-v1.md)
- [Delivery / Nghiệm thu](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-DELIVERY-v1.md)

### POS legacy & chương trình OKT

- [Open-Setup OKT index](https://github.com/hoanganh8389/bizcity-open-setup/blob/main/docs/chuong-trinh/OKT/README.md)
- [ADR-OKT-1: nine invariants, POS React fallback](https://github.com/hoanganh8389/bizcity-open-setup/blob/main/docs/chuong-trinh/OKT/00-ADR-OKT-1.md)
- [OKT Roadmap PHP legacy](https://github.com/hoanganh8389/bizcity-open-setup/blob/main/docs/chuong-trinh/OKT/10-ROADMAP.md)
- [OKT Scoreboard — accounting mapping and legacy retail flows](https://github.com/hoanganh8389/bizcity-open-setup/blob/main/docs/chuong-trinh/OKT/70-SCOREBOARD-KET-NOI.md)
- [OKT Selfcheck SC-0..12](https://github.com/hoanganh8389/bizcity-open-setup/blob/main/docs/chuong-trinh/OKT/75-LUAT-TU-KIEM.md)
- [OKT topology comparison — updated P-0](https://github.com/hoanganh8389/bizcity-open-setup/blob/main/docs/chuong-trinh/OKT/81-DOI-CHIEU-NGUYEN-TAC-TRIEN-KHAI.md)
- [OKT three deployment modes](https://github.com/hoanganh8389/bizcity-open-setup/blob/main/docs/chuong-trinh/OKT/82-CAI-DAT-KET-NOI-BA-MO-HINH.md)
- [Open-POS WordPress PHP **private / access required**](https://github.com/hoanganh8389/open-pos)
- [Open-POS Backend **private / access required**](https://github.com/hoanganh8389/open-pos-backend)
- [Open-Ketoan Bridge](https://github.com/hoanganh8389/open-ketoan-bridge)

### Kế toán, CRM và cấp phát

- [Open-Ketoan API conventions](https://github.com/hoanganh8389/open-ketoan/blob/main/docs/api/01-quy-uoc.md)
- [Open-Ketoan sale](https://github.com/hoanganh8389/open-ketoan/blob/main/docs/api/02-ban-hang.md)
- [Open-Ketoan sale_return](https://github.com/hoanganh8389/open-ketoan/blob/main/docs/api/03-tra-hang-ban.md)
- [Golden accounting sale JSON](https://github.com/hoanganh8389/open-ketoan/blob/main/docs/api/vi-du/ban-hang.json)
- [Open-Ketoan R-OKT-CONN Canon](https://github.com/hoanganh8389/open-ketoan/blob/main/docs/rules/RULE-OPEN-POS-CONNECTION.md)
- [Open-Ketoan installation key / blog tenant ADR-0037](https://github.com/hoanganh8389/open-ketoan/blob/main/docs/adr/ADR-0037-khoa-cai-dat-open-pos-moi-blog-mot-tenant.md)
- [Open-Cake README](https://github.com/hoanganh8389/open-cake/blob/main/README.md)
- [Open-Setup README — Site Manager](https://github.com/hoanganh8389/bizcity-open-setup/blob/main/README.md)

---

## 15. Prompt ngắn để dán trực tiếp vào Claude Code

> **ROLE:** Principal Retail Architect + TypeScript Staff Engineer + Migration Engineer.  
> **TASK:** Dùng file `OPEN-KIOT-OPEN-SILK-CLAUDE-RESEARCH-ROADMAP-2026-12-01.md` này làm task brief chính. Mở source có quyền của `open-pos`, `open-pos-backend`, `open-ketoan-bridge`, cùng `open-silk`, `open-ketoan`, `open-cake`, `bizcity-open-setup`, `bizcity-platform`. Bắt đầu **P0 source audit + business CANON + React reuse matrix + architecture ADR + roadmap**; chưa sửa checkout PHP legacy. Phân biệt code đã chạy, contract accepted, contract draft, và proposal. Không tự bịa file/API/feature.  
> **TARGET:** Open-Kiot 2.0 độc lập, TypeScript + Fastify từ OpenSilk, PostgreSQL + Kysely migrations, React checkout tái sử dụng view cũ, admin View Framework từ `@bizcity/web-shell`; một POS transaction local + outbox; gửi chứng từ sale/return chuẩn Open-Ketoan; Cake order request xuyên app; provision bởi Open-Setup. **Kế toán tắt quầy vẫn bán; đã nhận chứng từ không có nghĩa đã ghi sổ; mỗi giao dịch không nhân đôi.**  
> **OUTPUT:** `docs/research/*`, `docs/adr/*`, `docs/architecture/*`, `docs/contracts/*`, `docs/phases/ROADMAP.md`, `docs/phases/BACKLOG.md`, golden test fixtures và từng phase có Definition of Done/test/evidence. Sau P0 trình phương án và thứ tự PR nhỏ nhất trước khi bắt đầu P1.  
> **VALIDATION:** Postgres thật, API thật có stub có chủ đích, conformance ở bizcity-platform, I-0 parity của legacy, selfcheck tenant đúng, no duplicated accounting posting. Mọi khẳng định có nguồn repo/commit/file/line hoặc đánh dấu `TBD—SOURCE`.

---

**Tóm tắt quyết định kiến trúc:** **Open-POS PHP là nguồn nghiệp vụ; OpenSilk là nền; React POS hiện hữu là tài sản UX; Open-Kiot TypeScript là chủ sale vận hành; Open-Ketoan là chủ sổ kế toán; Open-Cake là chủ tương tác khách/yêu cầu đặt hàng; Open-Setup là chủ cấp phát instance.** Chỉ thành công khi một giao dịch bán được xác nhận độc lập, phát chứng từ đúng nơi, truy vết xuyên ứng dụng, không mất và không nhân đôi.
