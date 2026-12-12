# Canon và xương sống xuyên app — áp cho open-kiot

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] INIT — chỗ trỏ canon chung + chuẩn xương sống bizcity_spine@1; trục khai ở bizcity.app.json. -->

| Tài liệu | Ở đâu |
|---|---|
| Canon chung (bản chủ) | [bizcity-platform/docs/canon](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/canon/README.md) |
| **Xương sống xuyên app `bizcity_spine@1`** | [bizcity-platform/docs/standard/BIZCITY-SPINE-v1.md](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-SPINE-v1.md) |
| Bản đồ chuẩn nền | [bizcity-platform/docs/standard/README.md](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/README.md) |
| Luật của repo này | [docs/00-CANON.md](../00-CANON.md) |

## App này trong xương sống

| | |
|---|---|
| Làm chủ | chứng từ `kiot.sale:<ULID>`, `kiot.sale_return:<ULID>` (`doc_ref` + `version` + `content_hash`) |
| Dùng | `tenant` (một shop = một tenant), `user` (`sub`), `item` + `uom` (danh mục `local` hoặc bản sao của Open-Ketoan), `branch` (`branch_code`), `partner` (`partner.code`; vãng lai `KHACH-LE`) |
| Gửi sau | chứng từ sang Open-Ketoan qua outbox, `docKey = doc_ref`, khoá chống trùng theo `<doc_ref>@<version>` |
| Đối chiếu | `RC-SPINE-item`, `RC-SPINE-uom`, `RC-SPINE-partner` |

Thứ tự luật: canon chung → chuẩn nền (bizcity-platform) → luật repo này; luật repo **không được nới** hai tầng trên.

## Kiểm

```bash
node ../bizcity-platform/tools/spine-check.mjs --manifest bizcity.app.json
node ../bizcity-platform/tools/standard-check.mjs --repo .
```
