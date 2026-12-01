# Open-Kiot 2.0

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] INIT — repo Open-Kiot bản TypeScript trên OpenSilk; giai đoạn P0 (kiểm kê nguồn, chưa có mã ứng dụng). -->

Phần mềm bán lẻ (POS) độc lập viết bằng TypeScript trên lõi **OpenSilk** (`@bizcity/*`), PostgreSQL + Kysely, Fastify, React. Open-Kiot làm chủ giao dịch bán, thanh toán, trả hàng và sổ vận hành của cửa hàng. Chứng từ `sale` / `sale_return` gửi sang **Open-Ketoan** sau khi đã lưu; Open-Ketoan là nơi duy nhất định khoản và ghi sổ.

> **Trạng thái: P0 — kiểm kê nguồn & chốt canon.** Chưa có mã ứng dụng. Mọi quyết định đang ở dạng ADR **Đề xuất**, chờ chủ dự án duyệt trước khi sang P1.

<!-- opensilk:value:start -->
<!-- opensilk:value:end -->

## Bất biến

1. **Kế toán tắt, quầy vẫn bán.** Bán = một transaction PostgreSQL (đơn + dòng + thanh toán + chuyển động kho + outbox); gửi chứng từ sau commit.
2. **Một giao dịch không mất, không nhân đôi.** Khoá chống trùng theo ý định người bấm; `docKey@version` ổn định; nhận chứng từ (`pending`) khác ghi sổ (`posted`).
3. **Tiền không dùng float.** `numeric(18,2)` trong DB, bigint / chuỗi thập phân trong mã, làm tròn từng dòng ([ADR-0011](docs/adr/ADR-0011-dong-co-tien.md)).
4. **Mỗi dữ liệu một chủ.** Không đọc DB chéo; danh mục `local` hoặc `ketoan` theo từng tenant.
5. **Lõi trước.** Dùng năng lực có sẵn của OpenSilk; thiếu thì đóng góp lên lõi.

## Đọc gì trước

| Tài liệu | Nội dung |
|---|---|
| [docs/brief/](docs/brief/) | Brief nhiệm vụ gốc |
| [docs/research/00-SOURCE-INDEX.md](docs/research/00-SOURCE-INDEX.md) | Nguồn, commit, giới hạn bằng chứng |
| [docs/research/01-legacy-source-inventory.md](docs/research/01-legacy-source-inventory.md) | Hệ cũ đang chạy thế nào (khác brief ở điểm nào) |
| [docs/research/02-retail-business-canon.md](docs/research/02-retail-business-canon.md) | Luật nghiệp vụ bán lẻ, có bằng chứng |
| [docs/research/03-react-reuse-matrix.md](docs/research/03-react-reuse-matrix.md) | Tái dùng React POS |
| [docs/research/04-gap-analysis.md](docs/research/04-gap-analysis.md) | OpenSilk / Ketoan / Cake / Setup đáp ứng gì |
| [docs/research/CONFLICTS.md](docs/research/CONFLICTS.md) | Mâu thuẫn và đề xuất xử lý |
| [docs/adr/](docs/adr/) | ADR-0001…0011 (Đề xuất) |
| [docs/phases/CAU-HOI-P0.md](docs/phases/CAU-HOI-P0.md) | **15 câu hỏi chốt P0**, mỗi câu có phương án và đề xuất |
| [docs/phases/ROADMAP.md](docs/phases/ROADMAP.md) · [BACKLOG.md](docs/phases/BACKLOG.md) | Lộ trình P0–P8, từng PR |
| [tests/golden/](tests/golden/) | Kịch bản G01–G30 và fixture vàng |

## Kiểm

```bash
node tests/conformance/selfcheck.mjs                          # tài liệu bắt buộc + fixture vàng + thuật toán tiền ADR-0011
node ../bizcity-platform/tools/standard-check.mjs --repo .    # khuôn repo
node ../bizcity-platform/tools/spine-check.mjs --manifest bizcity.app.json
```

## Giấy phép

GPL-2.0-or-later — xem [LICENSE](LICENSE).

<!-- opensilk:footer:start -->
---

## [Clone Everything](https://github.com/hoanganh8389/clone-everything)

**Start with 90% done.**

One Business Document. One App. 10 Minutes.

- 90% of the foundation is ready.
- Focus on your unique business logic.
- Build with trust.
- Connect applications by design.
- Own your code. Own your data.

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

<sub>The 90% figure is a design target, not a measured result.</sub>

## [Clone Everything](https://github.com/hoanganh8389/clone-everything)

**Bắt đầu với 90% đã hoàn tất.**

Một tài liệu nghiệp vụ. Một ứng dụng. 10 phút.

Không cần xây dựng mọi thứ từ đầu. Chỉ cần tập trung vào nghiệp vụ đặc thù của bạn.

Phát triển nhanh. Tin cậy. Kết nối xuyên suốt.

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

<sub>Con số 90% là mục tiêu thiết kế, chưa phải kết quả đo.</sub>
<!-- opensilk:footer:end -->
