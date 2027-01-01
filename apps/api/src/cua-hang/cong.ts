// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 07:12 PM Johnny Chu - Chu Hoàng Anh] PT-NO — cổng đọc công tắc sổ quỹ: khoang quỹ đưa hàm vào lúc lắp ráp (modules.ts), cửa hàng không gọi ngược và không đọc bảng của quỹ.
import type { Tx } from '../ban-hang/nap.js';

/** Các chi nhánh đang tắt sổ quỹ. */
type FundOff = (tx: Tx, t: string) => Promise<ReadonlySet<string>>;
let read: FundOff | null = null;
export const connectFundOff = (f: FundOff): void => { read = f; };
export function fundOffOf(tx: Tx, t: string): Promise<ReadonlySet<string>> {
  if (!read) throw new Error('Chưa nối cổng sổ quỹ: gọi connectFundOff lúc lắp ráp');
  return read(tx, t);
}
