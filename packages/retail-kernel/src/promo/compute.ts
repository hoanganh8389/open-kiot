// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-27 12:31 PM Johnny Chu - Chu Hoàng Anh] L2-KM1 — một lượt tính khuyến mại cho cả giỏ (open-pos promo/compute.ts): chương trình đang chạy → dòng chọn → mã giảm giá → tiền giảm từng dòng + quà
import { DecimalError, divRound, fromScaled, toScaled } from '../decimal.js';
import { AMT_ONE, allocate, min, roundDong } from './calc.js';
import { bundleReasons, evaluateProgram, lineTotal, type Evaluated } from './evaluate.js';
import { inBranch, isRunning, onSchedule, runningPrograms } from './gate.js';
import { buildGifts } from './gifts.js';
import { rowPrice } from './row-price.js';
import { autoSelect, blockedReason, buildRows, keepSelected, normalize } from './select.js';
import { skippedPrograms } from './skipped.js';
import type { CouponError, CouponErrorCode, LineDiscount, PromoInput, PromoLine, PromoOutcome, PromoProgram } from './types.js';

type Applied = Evaluated & { viaCoupon: boolean };
const COUPON_TEXT: Record<CouponErrorCode, string> = {
  COUPON_EMPTY: 'Mã giảm giá trống',
  COUPON_UNKNOWN: 'Mã giảm giá không tồn tại hoặc đã hết hạn',
  COUPON_WRONG_BRANCH: 'Mã giảm giá không áp dụng cho cửa hàng này',
  COUPON_OFF_SCHEDULE: 'Mã giảm giá hiện không nằm trong lịch áp dụng',
  COUPON_USED_UP: 'Mã giảm giá đã hết lượt sử dụng',
  COUPON_CUSTOMER_USED: 'Khách đã sử dụng hết lượt cho mã này',
  COUPON_NOT_ELIGIBLE: 'Đơn hàng chưa đủ điều kiện áp dụng mã này',
};
const refuse = (code: CouponErrorCode): CouponError => ({ code, message: COUPON_TEXT[code] });

/** Lượt dùng của mã giảm giá: tổng lượt, và lượt mỗi khách (mặc định 1) khi đơn có khách. */
function usedUp(p: PromoProgram, input: PromoInput): CouponErrorCode | null {
  const rule = p.rules.find((r) => r.type === 'voucher');
  if (rule?.type !== 'voucher') return null;
  const used = input.lookups.used?.(p.id) ?? { total: 0, byCustomer: 0 }, perCustomer = rule.perCustomer ?? 1;
  if (rule.totalQty && used.total >= rule.totalQty) return 'COUPON_USED_UP';
  return perCustomer > 0 && input.customer && used.byCustomer >= perCustomer ? 'COUPON_CUSTOMER_USED' : null;
}

function applyCoupon(raw: string, input: PromoInput, lines: readonly PromoLine[], cartTotal: bigint): Evaluated | CouponError {
  const code = raw.trim();
  if (code === '') return refuse('COUPON_EMPTY');
  const p = input.programs.find((x) => x.code === code && isRunning(x, input.now));
  if (!p) return refuse('COUPON_UNKNOWN');
  if (!inBranch(p, input.branch)) return refuse('COUPON_WRONG_BRANCH');
  if (!onSchedule(p, input.now)) return refuse('COUPON_OFF_SCHEDULE');
  const over = usedUp(p, input);
  return over ? refuse(over) : (evaluateProgram(p, input, lines, cartTotal) ?? refuse('COUPON_NOT_ELIGIBLE'));
}

/** Tiền giảm của một chương trình theo mã hàng: làm tròn cả chương trình về đồng rồi chia. */
const discountOf = (e: Evaluated): Map<string, bigint> => allocate([...e.bySku].map(([key, weight]) => ({ key, weight })), roundDong(e.discount));

/** Tách tiền giảm của dòng theo chương trình; dòng có tiền lẻ đồng thì chia theo xu để vẫn cộng đủ. */
function splitByProgram(shares: readonly { key: string; weight: bigint }[], xu: bigint): LineDiscount['programs'] {
  const step = xu % 100n === 0n ? 100n : 1n, parts = allocate(shares, xu / step);
  return shares.flatMap((s) => (parts.has(s.key) ? [{ programId: s.key, amount: fromScaled(parts.get(s.key)! * step, 2) }] : []));
}

/** Tiền theo mã chia tiếp cho các dòng cùng mã; mỗi dòng không giảm quá tiền dòng. */
function lineDiscounts(applied: readonly Applied[], lines: readonly PromoLine[]): Record<string, LineDiscount> {
  const shares = applied.map((e) => ({ id: e.program.id, bySku: new Map([...discountOf(e)].filter(([sku]) => !e.lotShares?.has(sku))) })), out: Record<string, LineDiscount> = {};
  for (const sku of new Set(shares.flatMap((s) => [...s.bySku.keys()]))) {
    const same = lines.filter((l) => l.sku === sku).map((l) => ({ key: l.key, weight: lineTotal(l) }));
    const mine = shares.map((s) => ({ key: s.id, weight: s.bySku.get(sku) ?? 0n }));
    const parts = allocate(same, mine.reduce((t, s) => t + s.weight, 0n));
    for (const l of same) {
      const part = (parts.get(l.key) ?? 0n) * AMT_ONE, xu = (part < l.weight ? part : l.weight) / 10n ** 10n;
      if (xu > 0n) out[l.key] = { total: fromScaled(xu, 2), programs: splitByProgram(mine, xu) };
    }
  }
  return out;
}

/** Cộng thêm một khoản vào dòng, không quá tiền còn lại của dòng. */
function addTo(out: Record<string, LineDiscount>, l: PromoLine, programId: string, want: bigint): void {
  const cur = out[l.key] ?? { total: '0', programs: [] }, have = toScaled(cur.total, 2), xu = min(want, lineTotal(l) / 10n ** 10n - have);
  if (xu > 0n) out[l.key] = { total: fromScaled(have + xu, 2), programs: [...cur.programs, { programId, amount: fromScaled(xu, 2) }] };
}

// [2026-12-27 06:22 PM Johnny Chu - Chu Hoàng Anh] L2-KM5 — giảm theo lô: tiền vào đúng dòng có hàng thuộc lô, theo phần tiền thuộc lô của từng dòng
function addLots(applied: readonly Applied[], lines: readonly PromoLine[], out: Record<string, LineDiscount>): Record<string, LineDiscount> {
  for (const e of applied) for (const [sku, target] of e.lotShares ? discountOf(e) : []) {
    const parts = allocate(e.lotShares!.get(sku) ?? [], target);
    for (const l of lines) addTo(out, l, e.program.id, (parts.get(l.key) ?? 0n) * 100n);
  }
  return out;
}

// [2026-12-27 02:28 PM Johnny Chu - Chu Hoàng Anh] L2-KM3 — tiền giảm của bộ combo đã chia theo dòng nên cộng thẳng, dòng không giảm quá tiền dòng
function addBundles(applied: readonly Applied[], lines: readonly PromoLine[], out: Record<string, LineDiscount>): Record<string, LineDiscount> {
  for (const e of applied) for (const l of e.bundles ? lines : []) {
    const want = e.bundles!.flatMap((b) => b.parts).reduce((t, p) => (p.lineKey === l.key ? t + p.amount * 100n : t), 0n);
    addTo(out, l, e.program.id, want);
  }
  return out;
}

export function computePromotions(input: PromoInput): PromoOutcome {
  if (new Set(input.lines.map((l) => l.key)).size !== input.lines.length) throw new DecimalError('Khoá dòng giỏ bị trùng');
  const lines = input.lines.filter((l) => !l.excluded && toScaled(l.qty, 4) > 0n);
  const cartTotal = input.lines.reduce((t, l) => t + lineTotal(l), 0n);
  const running = lines.length === 0 ? [] : runningPrograms(input.programs, input);
  const evaluated = running.flatMap((p) => evaluateProgram(p, input, lines, cartTotal) ?? []);
  const rows = buildRows(evaluated, input.lookups), wanted = new Set(input.selected ?? []);
  const selected = input.autoSelect === false ? normalize(wanted, rows) : autoSelect(new Set(rows.filter((r) => wanted.has(r.key)).map((r) => r.key)), rows);

  const couponErrors: Record<string, CouponError> = {}, coupons: Applied[] = [];
  for (const code of input.coupons ?? []) {
    const r = applyCoupon(code, input, lines, cartTotal);
    if ('message' in r) couponErrors[code] = r;
    else if (!coupons.some((c) => c.program.id === r.program.id)) coupons.push({ ...r, viaCoupon: true });
  }
  // Mã nhập tay thắng dòng tự áp của cùng chương trình.
  const typed = new Set(coupons.map((c) => c.program.id));
  const applied: Applied[] = [...coupons, ...keepSelected(evaluated.filter((e) => !typed.has(e.program.id)), rows, selected).map((e) => ({ ...e, viaCoupon: false }))];
  const lotParts = applied.flatMap((e) => [...(e.lotShares ?? [])].flatMap(([sku, s]) => (e.bySku.has(sku) ? s.map((x) => ({ programId: e.program.id, lineKey: x.key, qtyBase: fromScaled(divRound(x.base, 1_000_000n), 4), filter: x.filter })) : [])));
  return {
    rows: rows.map((r) => ({ key: r.key, programId: r.programId, code: r.code, name: r.name, type: r.type, sku: r.sku, unit: r.unit, giftQty: r.giftQty, ...(r.stock === null ? {} : { giftStock: r.stock.toString() }),
      ...(r.type === 'discount' ? rowPrice(r.sku, evaluated[r.order]!.bySku.get(r.sku) ?? 0n, lines) : {}),
      ...(r.choiceGroup !== undefined ? { choiceGroup: r.choiceGroup, ...(r.choose ? { choose: r.choose } : {}) } : {}), selected: selected.has(r.key), blocked: blockedReason(r, selected, rows) })),
    selected: rows.filter((r) => selected.has(r.key)).map((r) => r.key),
    applied: applied.map((e) => ({ programId: e.program.id, code: e.program.code, name: e.program.name, viaCoupon: e.viaCoupon, discount: roundDong(e.discount).toString(), ...(e.points ? { points: e.points } : {}) })),
    couponErrors,
    lineDiscounts: addBundles(applied, lines, addLots(applied, lines, lineDiscounts(applied, lines))),
    gifts: buildGifts(applied, selected, input),
    ...(lotParts.length ? { lotParts } : {}),
    bundles: applied.flatMap((e) => (e.bundles ?? []).map((b) => ({ programId: e.program.id, code: b.code, name: b.name, times: Number(b.times), discount: b.discount.toString(),
      parts: b.parts.map((p) => ({ lineKey: p.lineKey, qtyBase: fromScaled(divRound(p.base, 1_000_000n), 4), amount: p.amount.toString() })) }))),
    hints: running.flatMap((p) => bundleReasons(p, input, lines, cartTotal).map((text) => ({ programId: p.id, code: p.code, text }))),
    skipped: skippedPrograms(input, lines, cartTotal, new Set(rows.map((r) => r.programId))),
  };
}
