# Open-Kiot 2.0

<!-- [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] INIT — repo Open-Kiot bản TypeScript trên OpenSilk; giai đoạn P0 (kiểm kê nguồn, chưa có mã ứng dụng). -->

Phần mềm bán lẻ (POS) độc lập viết bằng TypeScript trên lõi **OpenSilk** (`@bizcity/*`), PostgreSQL + Kysely, Fastify, React. Open-Kiot làm chủ giao dịch bán, thanh toán, trả hàng và sổ vận hành của cửa hàng. Chứng từ `sale` / `sale_return` gửi sang **Open-Ketoan** sau khi đã lưu; Open-Ketoan là nơi duy nhất định khoản và ghi sổ.

> **Trạng thái: P1 — khởi tạo trên OpenSilk.** P0 đã chốt (11 ADR Chấp nhận, [câu hỏi chốt](docs/phases/CAU-HOI-P0.md)). Hướng đi: chạy độc lập trước, sẵn sàng đồng bộ Open-Ketoan theo chuẩn open-silk ([ROADMAP](docs/phases/ROADMAP.md)). Hiện có khung API trên lõi v0.7.7, chưa có nghiệp vụ bán.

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
| [docs/adr/](docs/adr/) | ADR-0001…0011 (Chấp nhận 2026-12-01) |
| [docs/phases/CAU-HOI-P0.md](docs/phases/CAU-HOI-P0.md) | **15 câu hỏi chốt P0**, mỗi câu có phương án và đề xuất |
| [docs/phases/ROADMAP.md](docs/phases/ROADMAP.md) · [BACKLOG.md](docs/phases/BACKLOG.md) | Lộ trình P0–P8, từng PR |
| [tests/golden/](tests/golden/) | Kịch bản G01–G30 và fixture vàng |

## Bắt đầu làm

Anh em dev đọc **[docs/HUONG-DAN-DEV.md](docs/HUONG-DAN-DEV.md)** rồi nhận việc ở [BACKLOG §Việc sẵn nhận](docs/phases/BACKLOG.md).

## Chạy thử (P1)

```bash
corepack enable pnpm && pnpm install
docker compose up -d db                 # PostgreSQL 16 ở 127.0.0.1:55530 (kiot + kiot_test)
cp .env.example .env                    # đổi KIOT_DEV_KEY; apps/web/.env.local: VITE_KIOT_DEV_KEY=<cùng khoá>
set -a; . ./.env; set +a
env -u DB_SET_ROLE pnpm api:migrate     # migrate + seed chạy bằng chủ CSDL, không SET ROLE
env -u DB_SET_ROLE pnpm api:seed        # đơn vị giả lập "cua-hang-mau"
pnpm api:dev                            # API http://127.0.0.1:8130 (vai kiot_app, RLS bật)
pnpm web:dev                            # web http://127.0.0.1:5180 — màn "Quầy bán"
pnpm test                               # test trên kiot_test (PostgreSQL thật)
```

## Kiểm

```bash
pnpm typecheck
pnpm kiem-loi                                                 # ghim lõi open-silk (opensilk.lock.json) + sha256
pnpm core:link ../open-silk                                   # máy dev: chạy Kiot trên bản open-silk cạnh bên (bizcity dev link-core); trả: pnpm core:unlink
node tests/conformance/selfcheck.mjs                          # tài liệu bắt buộc + fixture vàng + thuật toán tiền ADR-0011
node ../bizcity-platform/tools/standard-check.mjs --repo .    # khuôn repo
node ../bizcity-platform/tools/spine-check.mjs --manifest bizcity.app.json
node ../bizcity-platform/tools/users-check.mjs --repo .       # quyền / vai (bizcity.authz.json)
```

<!-- opensilk:scoreboard:start -->
## Vision and scoreboard for AI-built business applications

**Vision:** Anyone can build and own trustworthy software with AI.

**Mission:** Democratize ownership of technology, data and business operations, so people and AI can build, use, replace and upgrade applications independently as one continuous, trusted, self-owned system.

**North Star:** Time and cost to turn a business intent into a correct, safe, verifiable and maintainable result, not lines of code generated.

| North Star metric | D90 target | D365 target |
| --- | ---: | ---: |
| PE03 · Cost per accepted app reduction | ≥ 40 % | ≥ 60 % |
| PE04 · Time to trusted app reduction | ≥ 50 % | ≥ 70 % |
| AD11 · Organic agent selection rate | ≥ 15 % | ≥ 35 % |
| BR03 · Business reuse rate | ≥ 40 % | ≥ 65 % |
| FW01 · Verified learning conversion | ≥ 75 % | ≥ 95 % |
| FW03 · Known error recurrence | ≤ 15 / 1000 runs | ≤ 4 / 1000 runs |
| TR08 · Context continuity task success | ≥ 90 % | ≥ 98 % |
| AP01 · Repeat adoption | ≥ 35 % | ≥ 60 % |
| AP03 · Verified cross-app agent task rate | ≥ 90 % | ≥ 98 % |

<sub>These are R&D targets, not measured results; baselines are being measured. Live status, evidence and all 59 metrics: [OpenSilk Agent Adoption Scoreboard](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.md) · strategy: [Bizcity Agent-Centric](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md).</sub>
<!-- opensilk:scoreboard:end -->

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

⭐ [Star OpenSilk on GitHub](https://github.com/hoanganh8389/open-silk) · [Report an issue](https://github.com/hoanganh8389/open-kiot/issues) — Built in the open by the OpenSilk maintainers.

<sub>The 90% figure is a design target, not a measured result.</sub>

## [Clone Everything](https://github.com/hoanganh8389/clone-everything)

**Bắt đầu với 90% đã hoàn tất.**

Một tài liệu nghiệp vụ. Một ứng dụng. 10 phút.

Không cần xây dựng mọi thứ từ đầu. Chỉ cần tập trung vào nghiệp vụ đặc thù của bạn.

Phát triển nhanh. Tin cậy. Kết nối xuyên suốt.

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

⭐ [Star OpenSilk trên GitHub](https://github.com/hoanganh8389/open-silk) · [Báo lỗi](https://github.com/hoanganh8389/open-kiot/issues) — Được xây dựng công khai bởi nhóm OpenSilk.

<sub>Con số 90% là mục tiêu thiết kế, chưa phải kết quả đo.</sub>
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Contact · Liên hệ:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
