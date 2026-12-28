-- Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
-- [2026-12-28 07:46 PM Johnny Chu - Chu Hoàng Anh] L3-MA-THU-CHI — dãy mã phiếu thu, phiếu chi của từng cửa hàng (open-pos@104b3075:includes/class-tgs-pos-sale-code.php:1318-1340).
--   *_seq = số vừa cấp gần nhất. Mỗi khoản thu lúc bán, mỗi lần trả tiền khách mang mã riêng; NULL = lập trước đây, hoặc chi nhánh đánh số theo năm.
ALTER TABLE kiot_ma_phieu ADD COLUMN IF NOT EXISTS receipt_seq bigint NOT NULL DEFAULT 0 CHECK (receipt_seq >= 0);
ALTER TABLE kiot_ma_phieu ADD COLUMN IF NOT EXISTS payment_seq bigint NOT NULL DEFAULT 0 CHECK (payment_seq >= 0);
ALTER TABLE kiot_sale_payment ADD COLUMN IF NOT EXISTS receipt_no text CHECK (receipt_no ~ '^[A-Z0-9]{8,24}$');
ALTER TABLE kiot_return ADD COLUMN IF NOT EXISTS payment_no text CHECK (payment_no ~ '^[A-Z0-9]{8,24}$');
CREATE UNIQUE INDEX IF NOT EXISTS kiot_sale_payment_receipt_no ON kiot_sale_payment (tenant_id, receipt_no) WHERE receipt_no IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS kiot_return_payment_no ON kiot_return (tenant_id, payment_no) WHERE payment_no IS NOT NULL;
