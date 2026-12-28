// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-27 12:31 PM Johnny Chu - Chu Hoàng Anh] L2-KM1 — chia kho quà chung giữa các chương trình (open-pos promo/apply.ts allocateSharedPool)
import { toScaled } from '../decimal.js';
import { AMT_EPS, QTY_EPS, amt, baseQty } from './calc.js';
import { lineTotal } from './evaluate.js';
import type { PromoLine } from './types.js';

export interface PoolEntry {
  key: string;
  programId: string;
  sku: string;
  unit: string;
  ratio: string;
  /** Mức chương trình cho, 4 số lẻ. */
  entitled: bigint;
  buySku: string;
  source?: string;
  wholeOrder: boolean;
  /** Bậc doanh thu của một lần quà theo tổng đơn. */
  threshold: string;
  /** Số hàng mua (ĐVT nhỏ nhất, 10 số lẻ) mà một quà tiêu. */
  unitsPerGift: bigint;
  /** Cả nhóm N món là một lần quà: mỗi món tiêu một phần N quyền lợi. */
  share?: bigint;
  pool: { shared: boolean; key: string } | undefined;
}
interface Slot { key: string; want: bigint; got: bigint; manual: boolean; source: string; units: bigint; cost: bigint }
const ONE = 10_000n;

/** Dòng bán làm phát sinh quà; mã mua nằm ở nhiều dòng thì không quy về dòng nào. */
function sourceLine(e: PoolEntry, lines: readonly PromoLine[]): PromoLine | undefined {
  if (e.source !== undefined) return lines.find((l) => l.key === e.source);
  const same = e.buySku ? lines.filter((l) => l.sku === e.buySku) : [];
  return same.length === 1 ? same[0] : undefined;
}

/**
 * Kho quà chung không phải số quà cố định: mỗi quà tiêu một phần quyền lợi của đơn — quà theo mã hàng tiêu số lượng và giá trị hàng mua,
 * quà theo tổng đơn tiêu một bậc doanh thu. Ngân sách tiền là tổng tiền hàng trước giảm. Suất thu ngân đã sửa được cấp trước, còn lại xoay vòng.
 * Trả về số được cấp của các suất có tham gia kho.
 */
export function allocatePool(entries: readonly PoolEntry[], lines: readonly PromoLine[], wanted: ReadonlyMap<string, bigint>, isManual: (key: string) => boolean): Map<string, bigint> {
  const shared = [...new Set(entries.flatMap((e) => (e.pool?.shared ? [e.pool.key] : [])))];
  if (shared.length === 0) return new Map();
  let money = lines.reduce((t, l) => t + lineTotal(l), 0n);
  const unitsLeft = new Map(lines.map((l) => [l.key, baseQty(l.qty, l.unitRatio)]));
  const pools = new Map<string, Slot[]>();
  for (const e of entries) {
    const pool = e.pool?.key ?? (shared.length === 1 ? shared[0] : undefined);
    if (pool === undefined) continue;
    const source = sourceLine(e, lines), share = e.share ?? 1n, units = !e.wholeOrder && source ? e.unitsPerGift / share : 0n;
    const cost = e.wholeOrder ? amt(e.threshold) / share : source ? (toScaled(source.unitPrice, 2) * units * 1_000_000n) / toScaled(source.unitRatio, 6) : 0n;
    pools.set(pool, [...(pools.get(pool) ?? []), { key: e.key, want: wanted.get(e.key)!, got: 0n, manual: isManual(e.key), source: source?.key ?? '', units, cost }]);
  }
  const giveOne = (s: Slot): boolean => {
    const have = unitsLeft.get(s.source) ?? 0n;
    if (s.got >= s.want || (s.units > 0n && have + QTY_EPS < s.units) || (s.cost > 0n && money + AMT_EPS < s.cost)) return false;
    s.got += ONE;
    if (s.units > 0n) unitsLeft.set(s.source, have > s.units ? have - s.units : 0n);
    money = money > s.cost ? money - s.cost : 0n;
    return true;
  };
  for (const slots of pools.values()) {
    let cursor = 0;
    for (;;) {
      if (slots.filter((s) => s.manual).map(giveOne).some(Boolean)) continue;
      const from = cursor, step = slots.findIndex((_, i) => giveOne(slots[(from + i) % slots.length]!));
      if (step < 0) break;
      cursor = (from + step + 1) % slots.length;
    }
  }
  return new Map([...pools.values()].flat().map((s) => [s.key, s.got]));
}
