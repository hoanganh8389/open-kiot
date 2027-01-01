// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2027-01-01 05:02 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — GIA-1 (ADR-0013): loại thuế của mặt hàng tách khỏi mức thuế; mức có ngày hiệu lực.
//   Cùng khoảng hiệu lực với open-ketoan@b5884113:packages/kernel/src/modules/tax-codes/loai-thue-co-dinh.ts:27-34. Nhà nước đổi mức thì sửa bảng này, không sửa mặt hàng.
//   CHƯA nối vào đường bán. Chỗ nối ở GIA-3: lúc nạp mặt hàng (apps/api/src/ban-hang/nap.ts loadItemHeads) đổi loại thành mã của ngày bán bằng taxCodeOn;
//   dòng đơn lưu mã đã đổi nên trả hàng, hoá đơn, chứng từ Kế toán đọc lại đúng mức lúc bán.
import { DecimalError } from './decimal.js';
import { taxCodeOf, type TaxRate } from './money.js';

/** `from`, `to` là ngày theo giờ cửa hàng, tính cả hai đầu; null = không giới hạn. */
export interface TaxPeriod { rate: TaxRate; from: string | null; to: string | null }

/** Loại thuế (giá trị đang lưu ở kiot_hang_ban.tax_code) → các mức theo thời gian, liền nhau, không chồng. */
export const TAX_SCHEDULE: Readonly<Record<string, readonly TaxPeriod[]>> = {
  KCT: [{ rate: 'KCT', from: null, to: null }],
  R00: [{ rate: '0', from: null, to: null }],
  R05: [{ rate: '5', from: null, to: null }],
  // Nhóm được giảm từ 10% xuống 8% tới hết 31/12/2026 (Nghị quyết 204/2025/QH15, Nghị định 174/2025/NĐ-CP)
  R08: [{ rate: '8', from: null, to: '2026-12-31' }, { rate: '10', from: '2027-01-01', to: null }],
  R10: [{ rate: '10', from: null, to: null }],
};

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Mức thuế của một loại vào ngày `day` (YYYY-MM-DD theo giờ cửa hàng, lấy bằng vnDate). Loại lạ hoặc ngày sai dạng ⇒ lỗi. */
export function taxRateOn(taxClass: string, day: string): TaxRate {
  if (!DAY_RE.test(day)) throw new DecimalError(`Ngày "${day}" phải dạng YYYY-MM-DD`);
  const found = Object.hasOwn(TAX_SCHEDULE, taxClass) ? TAX_SCHEDULE[taxClass]!.find((p) => (p.from === null || p.from <= day) && (p.to === null || day <= p.to)) : undefined;
  if (!found) throw new DecimalError(`Loại thuế "${taxClass}" không có mức cho ngày ${day}`);
  return found.rate;
}

/** Mã thuế theo danh mục kế toán ứng với mức của ngày đó: R08 bán ngày 01/01/2027 ⇒ R10. */
export const taxCodeOn = (taxClass: string, day: string): string => taxCodeOf(taxRateOn(taxClass, day));
