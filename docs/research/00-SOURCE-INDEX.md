# 00 — Chỉ mục nguồn (P0)

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 — chỉ mục nguồn của đợt kiểm kê đầu tiên; mọi tài liệu research trỏ về đây. -->

Ngày kiểm: **2026-12-01**. Tất cả repo đọc **chỉ đọc**, không sửa. Repo private được mở bằng `gh` (tài khoản chủ dự án). Repo đang có người làm dở trên máy (nhánh tính năng) được đọc qua ảnh chụp `git archive origin/main`, không checkout lại.

## 1. Repo và commit

| Repo | Commit đã đọc | Ngày commit | Cách đọc | Vai trò với Open-Kiot |
|---|---|---|---|---|
| `hoanganh8389/open-pos` (private) | `38c0e824` (main) | 2026-12-01 14:19 | clone `d:\projects\ref-open-pos` | Nguồn nghiệp vụ POS: PHP (đường cũ) + React POS (đường hiện hành) |
| `hoanganh8389/open-pos-backend` (private, plugin `tgs_shop_management`) | `0db92873` (main) | 2026-12-01 14:23 | clone `d:\projects\ref-open-pos-backend` | Danh mục, giá, ĐVT, sổ `local_ledger*`, cờ `tgs_catalog_source` |
| `hoanganh8389/open-ketoan-bridge` | `928fc58` (main) | 2026-12-01 14:21 | clone `d:\projects\ref-open-ketoan-bridge` | Hợp đồng POS → Kế toán đang chạy (mapper, docKey, hàng đợi, selfcheck) |
| `hoanganh8389/open-silk` (open-core) | `74cc12d` (main) + release **v0.7.7** | 2026-12-01 20:51 | `git archive origin/main` + `gh release list` | Lõi `@bizcity/*` |
| `hoanganh8389/open-ketoan` | `bc8fa950` (main) | 2026-12-01 17:30 | `git archive origin/main` | Chủ sổ kế toán; API nhận `sale` / `sale_return`; module `pos` đang nhận đơn React |
| `hoanganh8389/bizcity-platform` | `9db07f6` (main) | 2026-12-01 14:27 | `git archive origin/main` | Chuẩn cấp hệ `BIZCITY-*`, bộ kiểm |
| `hoanganh8389/bizcity-open-setup` | `f6eb063` (main) | 2026-12-01 14:22 | `git archive origin/main` | Chương trình OKT (ADR-OKT-1, SC-0…12), Site Manager |
| `hoanganh8389/open-cake` | `89cf459` (main) | 2026-12-01 14:23 | thư mục `d:\projects\open-cake` (đang ở main) | Chủ `contact_id`, gửi `order_request` |
| `hoanganh8389/bizcity-open-kiot` (cũ, private) | `db0b7c2` (main) | 2026-11-17 | không dùng làm mã gốc | Đã dừng theo D001-17 (ADR-OKT-1). Không kế thừa mã |
| Brief nhiệm vụ | — | 2026-12-01 | [docs/brief/](../brief/) | Đầu vào của chủ dự án |

## 2. Báo cáo chi tiết (bằng chứng file:line)

Năm báo cáo kiểm kê nằm nguyên văn trong [sources/](sources/). Viết bằng tiếng Anh và giữ nguyên để không lệch trích dẫn. Các tài liệu 01–04 tóm tắt lại bằng tiếng Việt và trỏ về đây.

| Mã | Phạm vi | Tệp |
|---|---|---|
| A | open-pos: PHP checkout, tiền/thuế, trả hàng, ghi sổ, hàng rào ghi (write fence) | [sources/A-open-pos-php.md](sources/A-open-pos-php.md) |
| B | open-pos: React POS, `@tgs/pos-core`, API, chế độ dự phòng, ma trận tái dùng | [sources/B-open-pos-react.md](sources/B-open-pos-react.md) |
| C | open-pos-backend (lược đồ, danh mục, giá) + open-ketoan-bridge (mapper, hàng đợi, SC) | [sources/C-open-pos-backend-bridge.md](sources/C-open-pos-backend-bridge.md) |
| D | open-silk: gói, release, khung app, view framework, document spine, outbox, master data | [sources/D-open-silk.md](sources/D-open-silk.md) |
| E | open-ketoan API, chuẩn bizcity-platform, chương trình OKT, Open-Cake order_request | [sources/E-ketoan-platform-okt-cake.md](sources/E-ketoan-platform-okt-cake.md) |
| F | SR: open-pos định danh, quyền, phạm vi shop / kho / quầy, docKey (`9a56b453`) <!-- [2026-12-26 11:23 PM Johnny Chu - Chu Hoàng Anh] SR-0 --> | [sources/F-sr-open-pos-identity-scope.md](sources/F-sr-open-pos-identity-scope.md) |
| G | SR: khung lõi OpenSilk (Identity, Authz, Org, Workspace, Sync, Document, Trust, chế độ) và Kiot dùng tới đâu (`c61220d3`) | [sources/G-sr-opensilk-frameworks.md](sources/G-sr-opensilk-frameworks.md) |
| H | SR: Kế toán giữ dữ liệu gốc, Store Day, chống trùng, đối soát, cắt chuyển (`9af5221d`) | [sources/H-sr-ketoan-cutover.md](sources/H-sr-ketoan-cutover.md) |

Quy ước trích dẫn: `A:<file>:<dòng>` nghĩa là file trong repo của báo cáo A, tại commit ở bảng trên.

## 3. Loại bằng chứng

| Nhãn | Nghĩa |
|---|---|
| **CODE+TEST** | Đã đọc mã và có test chạy trong repo nguồn |
| **CODE** | Đã đọc mã, không thấy test |
| **CONTRACT** | Tài liệu hợp đồng / chuẩn ở trạng thái Chấp nhận / Ổn định |
| **DRAFT** | Tài liệu ở trạng thái Nháp / Đề xuất |
| **PROPOSED** | Đề xuất của tài liệu này, chưa ai duyệt |
| **TBD—SOURCE** | Không tìm thấy trong nguồn được cấp; không suy đoán |

## 4. Giới hạn đã biết của đợt kiểm

- Không chạy được test PHP của open-pos / backend / bridge (phần lớn cần LocalWP + DB thật). Mọi số liệu golden lấy từ **mã test và chú thích có số cụ thể**, chưa chạy lại.
- Các plugin ngoài repo nhưng giữ luật lõi **không có trong nguồn**: `tgs_selling_policy` (khuyến mại), `tgs_loyalty_points`, `thanh-toan-chuyen-khoan` (QR), `tgs-viettel-invoice`, `tgs_permission_system`, `tgs-bc-tk` → **TBD—SOURCE**.
- Module `pos` bên trong open-ketoan (nơi React POS đang ghi đơn) mới được đọc phần công thức tiền (`modules/pos/api/domain/order.ts`); kiểm lại giá / khuyến mại phía máy chủ → **TBD—SOURCE**, việc P0-R2 trong [BACKLOG](../phases/BACKLOG.md).
- Lược đồ MySQL thật trên production (cột thừa từ migration bị chú thích bỏ) → **TBD—SOURCE** (C: R-X14).

## 5. Làm mới 26/12/2026 (R0)

<!-- [2026-12-26 09:36 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — ghim lại nguồn ngày 26/12, ghi rõ việc đã chạy / chưa chạy; bảng 01/12 ở §1 giữ nguyên -->

Ngày đọc: **2026-12-26** (giờ VN). Đọc chỉ đọc trong worktree tách riêng ở `origin/main` của từng repo; không sửa repo nguồn. Bảng §1 (01/12) giữ nguyên làm mốc cũ.

| Repo | SHA đầy đủ (`origin/main`) | Mốc / ghi chú |
|---|---|---|
| `hoanganh8389/open-pos` | `4fe8adbd6145e6147c81cdcb69ff260c6ea4639f` | merge PR #299, 2026-12-26 14:20 +07; delta từ `38c0e824` = 197 commit — xem [05](05-open-pos-delta-2026-12-26.md) |
| `hoanganh8389/open-kiot` | `49cdb7382f39ddbaf1e1abcbd9b3ba164ddda52b` | merge PR #51, 2026-12-22 |
| `hoanganh8389/open-ketoan` | `f17bb61b5e5fdc00393f6939e2d70c453d73ec9c` | 2026-12-26 21:08 +07 (main đã đi tiếp so với SHA `3406c6fd` trong brief) |
| `hoanganh8389/open-ketoan-bridge` | `6138e4b8e976dfadb71e91bb45cc953dd52b8ed5` | plugin WP v0.6.0 |
| `hoanganh8389/open-pos-backend` | `b607b66a39c00f82426a50d6bd43586863ef7694` | **riêng tư**; commit chức năng cuối 2026-12-10 |
| `hoanganh8389/open-silk` | `1fd75d9f522048a7674a390df4f5718840e6d48c` | release mới nhất **v0.9.15** (2026-12-25, source `3483497a`); tooling Platform ghim trong 0.9.15 = `bizcity-platform@70f8f376` |
| `hoanganh8389/bizcity-platform` | `268df7e615d83e0a574ea4d6f23fb0d4fc2b27f4` | HEAD đi trước pin `70f8f376` 33 commit |
| `hoanganh8389/open-ba` | `9006cca7e0ede1fdeee6c0efca089efe84956aa3` | SCOREBOARD sinh 2026-12-25 |

Quy ước trích dẫn mới: `<repo>@<sha7>:<file>:<dòng>` với sha7 ở bảng trên (open-pos@4fe8adbd, open-kiot@49cdb738, open-ketoan@f17bb61b, bridge@6138e4b8, backend@b607b66a, open-silk@1fd75d9f, platform@268df7e6). Báo cáo chi tiết của lượt này nằm ngoài repo (thư mục nghiên cứu R0); kết luận đã đưa vào [05](05-open-pos-delta-2026-12-26.md), [06](06-blocker-disposition.md), [CONFLICTS](CONFLICTS.md) C-16…C-22, mục "Làm mới 26/12/2026" của [03](03-react-reuse-matrix.md), [04](04-gap-analysis.md) và [CAPABILITY-MAP](../CAPABILITY-MAP.md).

**Đã chạy (RUN-VERIFIED):**

| Lệnh | Ở đâu | Kết quả |
|---|---|---|
| `node` chạy hàm tiền chép nguyên văn (`divRound`, `priceLine`, `cumulativeRefunds` của Kiot; `roundMoney`, `allocate`, `lineMoney` của Ketoan) | bản chép tạm, ngoài repo | exit 0; số liệu ở [06](06-blocker-disposition.md) B04 |
| `node --test packages/cli/test/{upgrade,inheritance,toolchain}.test.mjs` | open-silk@1fd75d9f | 30/30 pass, exit 0 |
| `node tools/silk.mjs --self-test` | bizcity-platform@268df7e6 | 302 ca ĐẠT, exit 0 |
| `bizcity tool list --platform ../bizcity-platform` | open-silk@1fd75d9f | "Platform tooling 70f8f376 — AVAILABLE (archive)", exit 0 |
| `gh release view v0.9.15 -R hoanganh8389/open-silk` + tải `bizcity-contracts-0.9.15.tgz` | GitHub | exit 0; tarball có `collectionId: collectionIdSchema` |
| `gh api repos/hoanganh8389/open-pos --jq .private` | GitHub | `false` (repo đang công khai) |

**Chưa chạy (TEST-EXISTS):** không worktree nào có `node_modules` ⇒ không chạy vitest / Playwright / test PHP của open-pos, open-kiot, open-ketoan, bridge; không chạy `pnpm kiem-loi`, `selfcheck.mjs`, `standard-check`, `spine-check` ở open-kiot. Mọi câu "có test" trong các tệp làm mới là TEST-EXISTS; con số "101/101" của open-kiot là lời CHANGELOG, chưa chạy lại.

**Giới hạn:** `open-pos-backend` là repo riêng tư, chỉ đọc được bằng quyền chủ dự án; người đóng góp ngoài không kiểm lại được các trích dẫn của nó. Nguồn lõi đọc ở mức tarball 0.9.15 cho `@bizcity/contracts` (phần `collectionId`), còn mã nguồn lõi khác đọc ở open-silk@1fd75d9f. Phiếu nghiệm thu NT-BH-* nằm ở `open-ketoan/docs/nghiem-thu/ban-hang/`, không ở open-pos.
