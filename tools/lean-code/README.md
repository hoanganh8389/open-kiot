# Lean Code — nợ độ phức tạp, trùng lặp, vòng phụ thuộc (pilot, chỉ báo)

<!-- [2026-12-11 12:01 AM Johnny Chu - Chu Hoàng Anh] LCQ-06 — rollout Lean Code sang open-kiot (bizcity-platform PHASE-005 LCQ-06, nấc advisory; giống pilot open-silk). -->

Thư mục này chứa **công cụ phân tích chỉ dùng ở dev / CI** (bizcity-platform [ADR-0002](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/adr/ADR-0002-cong-cu-phan-tich-ma-chi-dev-ci.md)) và **sổ nợ** của repo theo chuẩn [`bizcity_code_quality@1`](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-CODE-QUALITY-v1.md). Nằm ngoài pnpm workspace, không vào bản phát hành; `package.json` / `pnpm-lock.yaml` gốc không đổi.

| Tệp | Là gì |
|---|---|
| [`../../bizcity.code-quality.json`](../../bizcity.code-quality.json) | Chính sách: phạm vi quét, ngưỡng, công cụ. Đổi ngưỡng hay phạm vi ⇒ đổi băm chính sách ⇒ bộ so báo BỊ CHẶN cho tới khi lập lại sổ có người duyệt. |
| `package.json`, `package-lock.json` | ESLint 9.39.5 + typescript-eslint 8.75.0 + eslint-plugin-sonarjs 3.0.7 (LGPL-3.0-only, chỉ dev) + jscpd 4.3.0 + dependency-cruiser 16.10.4 + typescript 5.6.3, ghim đúng phiên bản. |
| [`no.json`](no.json) | Sổ nợ: một mục mỗi phát hiện đã biết, ghép theo dấu vân (không theo số dòng). **Chỉ được thu nhỏ.** |

## Dùng

Cần bản sao bizcity-platform (nhánh main) cạnh repo.

```bash
npm ci --prefix tools/lean-code                                                       # cài công cụ (một lần)
node ../bizcity-platform/tools/code-quality-check.mjs check --repo .                  # quét đủ + so sổ nợ (khoảng 40 giây)
node ../bizcity-platform/tools/code-quality-check.mjs check --repo . --changed origin/main   # chỉ tệp đổi, vài giây
```

- **ĐẠT**: không có nợ mới, không nợ nào tăng. Nợ đi theo tệp đổi tên / dời được mang theo, không tính là đã trả.
- **KHÔNG ĐẠT**: có nợ mới hoặc tăng — làm gọn đoạn mã đó. **Không** sửa tay `no.json` để qua.
- Trả nợ xong: `node ../bizcity-platform/tools/code-quality-check.mjs debt --repo . --report <báo cáo> --shrink` (sổ chỉ nhỏ lại).

## Sổ nợ ban đầu

Quét đủ trên `df40515` (2026-12-11): **2 phát hiện**, cả ba công cụ chạy ổn.

| Luật | Số mục |
|---|---:|
| `eslint:complexity` | 1 |
| `eslint:sonarjs/cognitive-complexity` | 1 |

Sổ này là **ứng viên**: merge PR nghĩa là chủ dự án chấp nhận đây là nợ đã biết (R-STD-LCQ-15: agent không tự duyệt nợ).
