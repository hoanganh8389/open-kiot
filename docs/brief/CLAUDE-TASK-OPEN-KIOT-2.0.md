# Task cho Claude Code — Open-Kiot 2.0

**Đọc tài liệu đầy đủ:** `OPEN-KIOT-OPEN-SILK-CLAUDE-RESEARCH-ROADMAP-2026-12-01.md`.

Bạn là Principal Retail Architect, Senior TypeScript Engineer và chuyên gia migrate POS.

## Mục tiêu

Dùng nghiệp vụ thực tế của `open-pos` (WordPress/PHP + React), `open-pos-backend` và `open-ketoan-bridge` để lập lộ trình phát triển **Open-Kiot 2.0** bằng TypeScript, PostgreSQL/Kysely, Fastify/React, trên **OpenSilk**. Tận dụng màn React checkout có sẵn; quản trị danh mục, đơn, cấu hình bằng View Framework `@bizcity/web-shell`. Tích hợp Open-Ketoan (kế toán), Open-Cake (CRM/order request), Bizcity Open Setup (site provisioning).

## Ràng buộc bắt buộc

1. **P0 research trước code**: audit source PHP/React có quyền truy cập; source nào không mở được phải đánh dấu `TBD—SOURCE`, không được bịa.
2. **Không sửa đường bán của POS production**. Dựng Open-Kiot độc lập để kiểm chức năng tương đương rồi cutover có kiểm soát.
3. Open-Kiot sở hữu sale/payment/return và operational ledger. Open-Ketoan là nơi duy nhất định khoản và ghi sổ; POS gửi chứng từ `sale`, `sale_return` sau local commit.
4. **Kế toán tắt, POS vẫn bán**: PostgreSQL transaction cho sale + payment + movement + outbox; delivery có retry/idempotency; `received/pending` khác `posted`.
5. Core-first: dùng sẵn authentication, permission, master data machinery, document spine, action/view, audit, outbox/inbox từ OpenSilk; không clone framework lần thứ hai.
6. Tách checkout chuyên dụng khỏi màn CRUD/admin: checkout tái sử dụng presentational React sau audit; admin metadata-driven `defineEntity`/`defineScreen`/`ScreenRenderer`.
7. Định danh bất biến và quyền dữ liệu: `item_id`, `contact_id`, `doc_ref@version`, `source instance`, `shop/tenant/book` được map rõ; không suy pháp nhân từ `tenant_id`, không đọc DB chéo.
8. PostgreSQL + Kysely + SQL migration; tiền/thuế dùng decimal chính xác, tuyệt đối không tính toán bằng JS float.
9. Phân biệt rõ code đã chạy, hợp đồng đã duyệt, bản draft và phương án đề xuất. Đánh giá release OpenSilk thực tế trước khi pin dependency.

## Công việc đầu tiên

- Xuất `docs/research/00-SOURCE-INDEX.md`, `01-legacy-source-inventory.md`, `02-retail-business-canon.md`, `03-react-reuse-matrix.md`, `04-gap-analysis.md`, `CONFLICTS.md`.
- Đề xuất ADR: trách nhiệm dữ liệu, local transaction/outbox, inventory, catalog authority, topology, accounting port, offline scope, legacy cutover.
- Lập `docs/phases/ROADMAP.md`, `BACKLOG.md` có PR-by-PR, dependencies, acceptance criteria, test, trạng thái verified/unverified.
- Tạo golden fixtures từ chính POS PHP + ví dụ API Kế toán; có kịch bản tắt/bật kế toán, retry cùng docKey, không double sale, sale_return, thu nhiều phương thức, VAT, multi-shop.
- **Chỉ sau khi P0 được review**, triển khai P1: scaffold tối thiểu Open-Kiot bằng OpenSilk, PostgreSQL thật và một lát dọc `React checkout → sale local → outbox → Ketoan → receipt/status`.

## Cách báo cáo kết quả

Báo cáo theo: **FACTS (file/line/commit) → GAPS → DECISIONS/ADR → PHASES → TESTS/ACCEPTANCE → RISKS → NEXT PR**. Không tự tuyên bố xong bằng phần trăm cảm tính; mọi phase phải có lệnh test và evidence.

**Mục tiêu thành công:** Bán hàng độc lập, dữ liệu đúng và truy vết được; một đơn đi từ Cake/POS về Ketoan không mất và không nhân đôi.
