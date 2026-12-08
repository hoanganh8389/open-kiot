# Đóng góp cho open-kiot

<!-- [2026-12-08 06:03 PM Johnny Chu - Chu Hoàng Anh] README-STANDARD — CONTRIBUTING.md cho người đóng góp (audit file-recommended) -->

Cảm ơn anh em muốn góp sức cho open-kiot (POS bán lẻ: quầy, bán hàng, máy tính giá). Repo này dựng trên [Open Silk](https://github.com/hoanganh8389/open-silk): lõi lo phần nền móng, anh em tập trung vào nghiệp vụ. Làm đúng mấy bước dưới thì PR vào nhanh.

## Chạy trên máy

Cần Node.js 22.12+ (có `corepack`). Lệnh chạy thử nằm ở mục chạy thử nhanh trong [README](README.md).

## Trước khi mở PR

```bash
pnpm run typecheck
pnpm test
pnpm run selfcheck
```

Cả ba phải xanh. Sửa lỗi thì viết test tái hiện trước, rồi mới sửa.

## Luật của repo

- Đọc [AGENTS.md](AGENTS.md) (và [CLAUDE.md](CLAUDE.md) nếu dùng Claude Code) trước khi sửa: luật kiến trúc, phạm vi, cách đặt tên.
- Mọi số liệu tiền, hàng, công nợ đi qua lõi Open Silk và ghi sổ ở [open-ketoan](https://github.com/hoanganh8389/open-ketoan); không tự viết sổ sách trong repo này.
- Một PR một việc. Mô tả PR ghi rõ đổi gì, vì sao, đã kiểm bằng lệnh nào.
- Không đưa dữ liệu thật của khách hàng, khoá API hay mật khẩu vào repo.

## Giấy phép

Đóng góp của anh em phát hành theo **GPL-2.0-or-later** như phần còn lại của repo ([LICENSE](LICENSE)). Mở PR nghĩa là anh em đồng ý điều đó và có quyền đóng góp nội dung ấy. Nếu repo yêu cầu DCO, ký commit bằng `git commit -s`.

## Cần giúp?

Mở [issue](https://github.com/hoanganh8389/open-kiot/issues). Thích dự án thì ⭐ [Open Silk](https://github.com/hoanganh8389/open-silk).
