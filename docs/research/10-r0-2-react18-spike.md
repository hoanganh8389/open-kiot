# R0-2 — Thử nghiệm React 18.3.1 trên mã open-pos (cổng B01)

<!-- [2026-12-26 11:11 PM Johnny Chu - Chu Hoàng Anh] R0-2 — thử nghiệm đo, không chép mã vào repo -->

| | |
|---|---|
| Nguồn | open-pos `9a56b453` (`react/`, `react/packages/pos-core/`) |
| Đích | Kiot: React 18.3.1, `@types/react` 18.3.12, TypeScript 5.6.3, vitest 2.1.5, `tsconfig.base.json` |
| Cách làm | Chép vào thư mục tạm (không commit), chạy typecheck và test, đối chứng với React 19.2.8 của open-pos |
| Ngày | 26/12/2026, máy dev |
| Mức bằng chứng | RUN-VERIFIED cục bộ; chưa có lượt CI (Actions bị khoá thanh toán) |

## 1. `@tgs/pos-core` (TypeScript thuần, không import React)

| Bước | Kết quả |
|---|---|
| typecheck mã (bỏ test), `tsconfig.base.json` của Kiot | exit 2 — 3 lỗi TS2304: `TextEncoder`, `crypto` (`hash.ts:22-23`, `id.ts:8`). Thiếu lib môi trường, không phải lỗi mã |
| như trên, thêm `lib: ["ES2022", "DOM"]` | **exit 0** |
| typecheck cả test (`types: ["node"]`, lib DOM) | 1 lỗi TS2307: `version.test.ts` đọc `../package.json` — mất khi không chép `package.json` |
| vitest của Kiot, chép kèm dữ liệu đối chiếu `react/scripts/{spike-thue,doi-chieu-*}` | **23/23 tệp, 512/512 test**, exit 0 (không có dữ liệu đối chiếu: 6 tệp không nạp được, 85/85 test còn lại qua) |

Kết luận: gói chạy được trên Kiot không sửa mã. Điều kiện khi chép: thêm lib `DOM` (hoặc `types` có `crypto`/`TextEncoder`), mang theo dữ liệu đối chiếu hệ cũ của 6 tệp `*.legacy.test.ts` / `compute.test.ts`.

Lưu ý thiết kế: `pos-core` có động cơ tiền, thuế, hoàn tiền riêng. Theo ADR-0006 mục 4 nó chỉ được dùng để **xem trước ở trình duyệt**; tổng chuẩn do máy chủ (`retail-kernel`) tính. Chép cả gói mà không có ADR riêng sẽ tạo hai động cơ tiền.

## 2. Giao diện React (`react/src`, 147 tệp test)

| Cấu hình | typecheck (`src` + `packages/*/src`) | test |
|---|---|---|
| open-pos gốc: React 19.2.8, TS 6.0 | 0 lỗi | (4 tệp đối chứng: 45/45) |
| React 18.3.1, TS 6.0 | **3 lỗi** | 1312/1318; 4 tệp hỏng |
| React 18.3.1, TS 5.6.3 (như Kiot) | **3 lỗi** (cùng 3 lỗi) | — |

Lượt đầu có 138 lỗi: 135 do lệnh cài `--no-save` gỡ mất peer `@testing-library/dom`, không do React 18. Cài lại peer thì còn 3.

Ba lỗi typecheck:

| Tệp | Lỗi | Nguyên nhân React 18 |
|---|---|---|
| `features/sale/SaleScreen.tsx:1,256` | TS2305 `useEffectEvent` | API chỉ có từ React 19.2. Thay bằng mẫu "ref giữ callback mới nhất". **Không có test nào dựng `SaleScreen`**, nên lỗi lúc chạy (gọi `undefined`) không bị test bắt |
| `features/khoChuyen/TransferRequestFormPage.tsx:597` | TS2322 ref vào `<Input>` | `components/ui/*`: 11/12 thành phần nhận `ref` như prop (kiểu React 19), 0/12 dùng `forwardRef`. Trên React 18 `ref` bị bỏ qua lúc chạy |
| `features/sale/header/PosHeader.tsx:67` | TS2540 gán `ref.current` | kiểu `useRef<T>(null)` của React 18 là chỉ đọc; đổi thành `useRef<T \| null>(null)` |

Test hỏng trên React 18, đối chứng từng tệp trên cả hai bản:

| Tệp | React 18 cả bộ | React 18 riêng tệp | React 19 riêng tệp | Kết luận |
|---|---|---|---|---|
| `khoChuyen/TransferRequestFormPage.test.tsx` | 2 hỏng | 2 hỏng | qua | do React 18: focus không tới `<Input>` vì ref bị bỏ |
| `sale/header/PosHeader.test.tsx` | 1 hỏng | 1 hỏng | qua | do React 18 (`toHaveStyle`, ref callback) |
| `payments/PaymentTransactionsPage.test.tsx` | 1 hết giờ | qua | qua | chập chờn khi máy tải (5 s) |
| `reports/DailySalesPage.test.tsx` | 2 hết giờ | qua | qua | chập chờn khi máy tải (5 s) |

## 3. Việc phải làm khi chép màn bán (P3-2)

1. Thay `useEffectEvent` ở `SaleScreen.tsx` bằng mẫu ref; thêm một test dựng `SaleScreen` (hiện không có).
2. Bọc `forwardRef` cho 11 thành phần `components/ui/*` (hoặc dùng thành phần của `@bizcity/web-shell`), rồi chạy lại 2 tệp test hỏng.
3. `useRef<T | null>(null)` ở chỗ gán `current`.
4. Phụ thuộc khác bản: zod 4.6 (Kiot ghim theo lõi), Vite 8, TS 6, `@tanstack/react-query` 5.105, zustand 5 (ADR-0006 mục 3: không Zustand) — chưa đo trong lượt này.

Đạt cổng B01 theo BACKLOG R0-2 ("tsc exit 0, ghi số lỗi"): số lỗi đã ghi (3, chưa về 0 vì chưa sửa mã). Cổng mở khi P3-2 làm ba việc trên.
