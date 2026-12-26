// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — máy trạng thái cắt chuyển: đủ 36 cặp (from, to), quyền bán / gửi sổ của từng trạng thái, ba điều kiện vào kiot.
import { describe, expect, it } from 'vitest';
import { CUTOVER_STATES, allowedNext, capabilitiesOf, checkTransition, type CutoverState } from '../src/index.js';

const OK_FACTS = { posShiftsClosed: true, posPendingPosting: 0, reconciliationRunId: 'run-1' };
// Bảng mong đợi viết tay, độc lập với bảng trong mã (đổi luật phải sửa cả hai).
const ALLOWED = new Set(['native>legacy', 'legacy>shadow', 'shadow>legacy', 'shadow>frozen', 'frozen>legacy', 'frozen>kiot', 'kiot>rollback', 'rollback>frozen']);

describe('SR-K4 ma trận chuyển trạng thái', () => {
  for (const from of CUTOVER_STATES) for (const to of CUTOVER_STATES) {
    const want = from === to ? 'CUTOVER_SAME_STATE' : ALLOWED.has(`${from}>${to}`) ? 'ok' : 'CUTOVER_NOT_ALLOWED';
    it(`${from} → ${to}: ${want}`, () => {
      const d = checkTransition(from, to, OK_FACTS);
      expect(d.ok ? 'ok' : d.code).toBe(want);
    });
  }
  it('allowedNext khớp bảng mong đợi', () => {
    const got = CUTOVER_STATES.flatMap((f) => allowedNext(f).map((t) => `${f}>${t}`)).sort();
    expect(got).toEqual([...ALLOWED].sort());
  });
  it('trạng thái lạ ⇒ CUTOVER_UNKNOWN_STATE', () => {
    expect(checkTransition('pos', 'kiot')).toMatchObject({ ok: false, code: 'CUTOVER_UNKNOWN_STATE' });
    expect(checkTransition('frozen', undefined)).toMatchObject({ ok: false, code: 'CUTOVER_UNKNOWN_STATE' });
  });
});

describe('SR-K4 vào kiot đòi đủ điều kiện (SR-Q5, SR-AC-7)', () => {
  it('ca POS chưa đóng', () => expect(checkTransition('frozen', 'kiot', { ...OK_FACTS, posShiftsClosed: false })).toMatchObject({ code: 'CUTOVER_POS_SHIFT_OPEN' }));
  it('còn đơn chờ ghi sổ', () => expect(checkTransition('frozen', 'kiot', { ...OK_FACTS, posPendingPosting: 3 })).toMatchObject({ code: 'CUTOVER_POS_PENDING' }));
  it('chưa khai số đơn chờ', () => expect(checkTransition('frozen', 'kiot', { posShiftsClosed: true, reconciliationRunId: 'r' })).toMatchObject({ code: 'CUTOVER_POS_PENDING' }));
  it('thiếu lượt đối soát', () => expect(checkTransition('frozen', 'kiot', { ...OK_FACTS, reconciliationRunId: '' })).toMatchObject({ code: 'CUTOVER_NO_RECONCILIATION' }));
  it('rollback không đòi điều kiện (dừng ghi phải luôn làm được)', () => expect(checkTransition('kiot', 'rollback')).toEqual({ ok: true }));
});

describe('SR-K4 quyền bán / gửi sổ theo trạng thái', () => {
  const want: Record<CutoverState, [boolean, boolean]> = {
    native: [true, true], legacy: [false, false], shadow: [true, false], frozen: [false, false], kiot: [true, true], rollback: [false, false],
  };
  for (const s of CUTOVER_STATES) it(`${s}: bán ${want[s][0]}, gửi sổ ${want[s][1]}`, () => expect(capabilitiesOf(s)).toEqual({ sell: want[s][0], post: want[s][1] }));
  it('không trạng thái nào cho gửi sổ mà không cho bán', () => {
    for (const s of CUTOVER_STATES) if (capabilitiesOf(s).post) expect(capabilitiesOf(s).sell).toBe(true);
  });
});
