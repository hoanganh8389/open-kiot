# AccountingPort v0 — sơ đồ tuần tự (bản nháp)

<!-- [2026-12-26 09:39 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — sơ đồ luồng bán → kế toán → trạng thái, đi kèm ACCOUNTING-PORT-v0-DRAFT; PROPOSED -->

Trạng thái: **PROPOSED**. Bước có mã thật đánh dấu `CODE`; phần còn lại là thiết kế theo ADR-0001, ADR-0008, ADR-0010. Nguồn và viết tắt như [ACCOUNTING-PORT-v0-DRAFT.md](ACCOUNTING-PORT-v0-DRAFT.md).

## 1. Từ quầy tới sổ

```mermaid
sequenceDiagram
    autonumber
    participant U as Thu ngân (màn bán)
    participant API as Kiot API (lõi defineAction)
    participant DB as PostgreSQL Kiot
    participant W as Worker giao (một runtime, hàng đợi theo tenant)
    participant KT as Open-Kế toán (intake)
    participant SD as Store Day / ACC14 (Kế toán)
    participant ADM as Màn hàng đợi Kiot

    U->>API: POST /api/v1/kiot/ban-hang/bao-gia (kiot.sale.quote) [CODE]
    API-->>U: dòng + tổng do máy chủ tính
    U->>API: POST /api/v1/kiot/ban-hang + Idempotency-Key (một khoá mỗi lần bấm) [CODE]
    API->>DB: BEGIN; khoá tồn FOR UPDATE theo item_id [CODE]
    API->>DB: kiot_sale + kiot_sale_line + kiot_sale_payment + kiot_stock_move [CODE]
    API->>DB: documentSpine.mirror + saveVersion + outbox kiot.sale.confirmed (dedupeKey docRef@version) [CODE]
    API->>DB: COMMIT (accounting_status = not_configured, cứng) [CODE]
    API-->>U: biên nhận (cùng khoá gửi lại ⇒ cùng biên nhận) [CODE]
    Note over W: từ đây trở xuống: chưa có mã (P4-1, P4-2)
    W->>DB: đọc outbox theo tenant, đặt queued → sending
    W->>W: mapper kiot.sale → sale; kiểm PV1…PV6
    W->>KT: POST /api/v1/intake/preflight {save:false} (chứng từ đầu / sau đổi mapper)
    KT-->>W: findings, score, guard
    W->>KT: POST /api/v1/documents/batch (100 chứng từ, X-Api-Key kt_…)
    KT-->>W: kết quả từng chứng từ: posted | pending | unchanged | error (+ intakeId)
    W->>DB: accounting_status theo bảng §6 của DRAFT; lưu kết quả giao
    alt pending + SD-HOLD (chỉ khi Kiot nằm trong phạm vi Store Day, Q-R0-5)
        SD->>SD: đối soát → đóng ngày → lần chuyển → ghi sổ
    end
    loop kéo định kỳ chứng từ pending / unknown_timeout
        W->>KT: tra trạng thái (route theo docKey chưa có — Q-R0-7)
        KT-->>W: posted | pending | error | cancelled
        W->>DB: cập nhật accounting_status
    end
    ADM->>DB: đọc hàng đợi theo trạng thái, tuổi, shop (P4-3)
```

Nguồn các bước `CODE`: open-kiot@49cdb73:`apps/api/src/actions/ban-hang.ts:76-135`, `apps/api/src/ban-hang/ghi.ts:14-62`. Route Kế toán: open-ketoan@f17bb61:`packages/kernel/src/modules/documents/document.routes.ts:83-110`, `packages/kernel/src/modules/intake/intake.routes.ts:100-126`.

## 2. Máy trạng thái giao (ADR-0008 §6 + bổ sung)

```mermaid
stateDiagram-v2
    [*] --> not_configured: chưa nối Kế toán
    not_configured --> queued: shop được nối (bổ sung: chỉ đơn sau mốc nối)
    queued --> sending
    sending --> posted
    sending --> pending
    sending --> accepted_error
    sending --> rejected_blocked: 400 / 409 / cổng có intakeId
    sending --> rejected_retryable: 5xx / mạng
    sending --> unknown_timeout: hết giờ sau khi gửi
    sending --> queued: 401 / 403 ⇒ shop paused (bổ sung)
    rejected_retryable --> sending: lùi 2/4/8/15 phút
    unknown_timeout --> sending: cùng docKey + version
    pending --> posted
    pending --> accepted_error
    pending --> cancelled
    rejected_blocked --> queued: người sửa, tăng version
    accepted_error --> queued: người sửa, tăng version
```

`unchanged` không phải một trạng thái: giữ trạng thái đã biết; nếu trạng thái đã biết là `sending` hay `unknown_timeout` thì phải tra lại, không suy ra `posted` (open-ketoan@f17bb61:`packages/kernel/src/modules/documents/document.service.ts:517-518`).

Hai mũi tên "bổ sung" (`not_configured → queued` chỉ cho đơn sau mốc nối; `sending → queued` khi 401/403) chưa có trong ADR-0008: cần ghi vào ADR khi P4-1 làm (PROPOSED). Câu hỏi đơn bán trước mốc nối có gửi bù không gắn với một người ghi (ADR-0010): đơn ở trạng thái `legacy` / `shadow` **không** được gửi.
