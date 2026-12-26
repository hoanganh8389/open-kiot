// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — một người ghi theo cửa hàng khi Open Kiot thay Open POS (ADR-0010 + Bổ sung 26/12).
//   Máy trạng thái thuần: trạng thái quyết định Kiot được bán thật / được gửi sổ Kế toán; chuyển trạng thái theo bảng, có điều kiện.
//   Không import lõi, không HTTP, không SQL. Lưu trạng thái là việc của app (cài đặt lõi bizcity.kiot.cutover).

/** native = cửa hàng chưa từng dùng Open POS (Kiot là người ghi duy nhất); các trạng thái còn lại theo ADR-0010. */
export const CUTOVER_STATES = ['native', 'legacy', 'shadow', 'frozen', 'kiot', 'rollback'] as const;
export type CutoverState = (typeof CUTOVER_STATES)[number];

export interface CutoverCapabilities {
  /** Kiot được xác nhận đơn bán. */
  sell: boolean;
  /** Đơn bán xác nhận ở trạng thái này được gửi sổ Kế toán. */
  post: boolean;
}

const CAP: Record<CutoverState, CutoverCapabilities> = {
  native: { sell: true, post: true },
  legacy: { sell: false, post: false }, // Open POS bán và ghi
  shadow: { sell: true, post: false }, // Kiot chạy thử, không gửi chứng từ thật
  frozen: { sell: false, post: false }, // cửa sổ chuyển: không app nào bán
  kiot: { sell: true, post: true },
  rollback: { sell: false, post: false }, // Open POS bán lại; đơn Kiot đã ghi giữ nguyên, không phát lại
};

export function capabilitiesOf(state: CutoverState): CutoverCapabilities {
  return CAP[state];
}

/** Điều kiện do người chuyển khai (Kiot chưa tự kiểm được ở Kế toán — ghi vào nhật ký cài đặt). */
export interface CutoverFacts {
  /** Ca Open POS của cửa hàng đã đóng hết (SR-Q5). */
  posShiftsClosed?: boolean;
  /** Số đơn Open POS còn chờ ghi sổ (`cho_ghi_so`) (SR-Q5). */
  posPendingPosting?: number;
  /** Mã lượt đối soát trước chuyển đổi đạt PASS (SR-AC-7). */
  reconciliationRunId?: string;
}

const NEXT: Record<CutoverState, readonly CutoverState[]> = {
  native: ['legacy'], // khai cửa hàng đang dùng Open POS, trước khi chuyển
  legacy: ['shadow'],
  shadow: ['legacy', 'frozen'],
  frozen: ['legacy', 'kiot'],
  kiot: ['rollback'],
  rollback: ['frozen'], // thử chuyển lại phải qua cửa sổ đóng băng
};

export type CutoverRefusal =
  | 'CUTOVER_UNKNOWN_STATE'
  | 'CUTOVER_SAME_STATE'
  | 'CUTOVER_NOT_ALLOWED'
  | 'CUTOVER_POS_SHIFT_OPEN'
  | 'CUTOVER_POS_PENDING'
  | 'CUTOVER_NO_RECONCILIATION';

export type CutoverDecision = { ok: true } | { ok: false; code: CutoverRefusal; message: string };

export function isCutoverState(v: unknown): v is CutoverState {
  return typeof v === 'string' && (CUTOVER_STATES as readonly string[]).includes(v);
}

export function allowedNext(from: CutoverState): readonly CutoverState[] {
  return NEXT[from];
}

/** Kiểm một lần chuyển. Vào `kiot` (từ `frozen`) đòi đủ ba điều kiện SR-Q5 / SR-AC-7. */
export function checkTransition(from: unknown, to: unknown, facts: CutoverFacts = {}): CutoverDecision {
  if (!isCutoverState(from) || !isCutoverState(to)) return { ok: false, code: 'CUTOVER_UNKNOWN_STATE', message: `Trạng thái lạ: ${String(from)} → ${String(to)}` };
  if (from === to) return { ok: false, code: 'CUTOVER_SAME_STATE', message: `Cửa hàng đã ở trạng thái ${to}` };
  if (!NEXT[from].includes(to)) return { ok: false, code: 'CUTOVER_NOT_ALLOWED', message: `Không chuyển thẳng ${from} → ${to}; được: ${NEXT[from].join(', ')}` };
  if (to === 'kiot') {
    if (facts.posShiftsClosed !== true) return { ok: false, code: 'CUTOVER_POS_SHIFT_OPEN', message: 'Ca Open POS của cửa hàng chưa đóng hết' };
    if (facts.posPendingPosting !== 0) return { ok: false, code: 'CUTOVER_POS_PENDING', message: 'Open POS còn đơn chờ ghi sổ (cho_ghi_so) hoặc chưa khai số' };
    if (!facts.reconciliationRunId) return { ok: false, code: 'CUTOVER_NO_RECONCILIATION', message: 'Thiếu mã lượt đối soát trước chuyển đổi đạt PASS' };
  }
  return { ok: true };
}
