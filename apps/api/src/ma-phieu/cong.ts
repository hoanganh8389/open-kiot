// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 07:12 PM Johnny Chu - Chu Hoàng Anh] PT-NO — cổng đọc số phiếu thu, phiếu chi lớn nhất: khoang bán hàng đưa hàm vào lúc lắp ráp (modules.ts), mã phiếu không đọc bảng của bán hàng.
import type { CashKind } from '@open-kiot/retail-kernel';
import type { Tx } from '../ban-hang/nap.js';

type HighestCash = (tx: Tx, t: string, shop: string, kind: CashKind) => Promise<number>;
let read: HighestCash | null = null;
export const connectHighestCash = (f: HighestCash): void => { read = f; };
export function highestCashOf(tx: Tx, t: string, shop: string, kind: CashKind): Promise<number> {
  if (!read) throw new Error('Chưa nối cổng mã thu chi: gọi connectHighestCash lúc lắp ráp');
  return read(tx, t, shop, kind);
}
