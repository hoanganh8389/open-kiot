# Tệp bàn giao (handoff) từ repo chủ sang OpenKiot · PROPOSED

<!-- [2026-12-26 09:40 PM Johnny Chu - Chu Hoàng Anh] R0-OPEN-POS — handoff là tệp nguồn gốc, không phải sổ; chết khi Kiot bắt đầu intake -->

Thiết kế đầy đủ: [../08-continuous-inheritance.md](../08-continuous-inheritance.md) §4.

## Là gì

Một tệp Markdown `docs/research/handoff/<task>.md` ghi **nguồn gốc** của một luật đã merge ở repo chủ (thường open-ketoan; open-pos khi chỉ là mẫu phía máy) mà Kiot có thể phải dùng lại: repo, PR, SHA merge đầy đủ, Silk `id@version`, đường dẫn test, vector, và một trường `status` (CANDIDATE · REVIEWED · READY · DEFERRED · NOT_APPLICABLE · STALE · BLOCKED).

## Không phải là gì

- **Không phải sổ.** Không công cụ nào đọc thư mục này để chấm điểm, không có schema máy, không index. Số đo dùng lại chỉ lấy từ biên nhận intake của Kiot (`docs/silk/intake/<task>.json`, `bizcity_native_intake_start@1`) và lượt test PASS — cổng M4 của Platform (bizcity-platform@268df7e:tools/lib/silk-maturity.mjs:231-236).
- **Không phải Silk.** Luật nằm ở Silk của repo chủ; tệp này chỉ trỏ tới.
- **Không phải lệnh tự động.** Không cherry-pick, merge hay push gì sang Kiot.
- **Không thay intake.** Một tệp handoff viết sau khi code đã merge là hồi cứu, không bao giờ được tính là "tra trước mã".

## Vòng đời

1. Người xét Kiot tạo tệp khi một PR repo chủ có Silk CREATE/EVOLVE (hoặc dòng "Kế thừa cho OpenKiot: yes/unknown") — `CANDIDATE`.
2. Đọc, ghi `applies`, vector, phụ thuộc ⇒ `REVIEWED` → `READY`, hoặc `DEFERRED` (kèm `unlock`), `NOT_APPLICABLE`, `BLOCKED` (kèm mã câu hỏi).
3. Silk nguồn lên version mới hơn version ghi ở đây ⇒ `STALE` (so với `docs/silk/index.json` của repo chủ).
4. **Tệp chết khi Kiot bắt đầu intake:** commit biên nhận intake của việc Kiot (trường `ref` trỏ tệp này) ⇒ tệp chỉ còn con trỏ tới biên nhận; PR Kiot mang `Silk: REUSE|EVOLVE …` + lượt PASS merge ⇒ xoá tệp trong chính PR đó. Lịch sử Git giữ bản cũ.

## Khoá chống trùng

`source_repo + task + silk_id@version + target`. Trùng khoá ⇒ sửa tệp cũ, không mở tệp mới.

## Danh sách

| Tệp | Nguồn | Trạng thái | Loại |
|---|---|---|---|
| [NT-BH-144.md](NT-BH-144.md) | open-pos #297/#299 · open-ketoan #2826 | DEFERRED | hồi cứu (retrospective) |
