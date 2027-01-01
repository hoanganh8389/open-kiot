-- Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
-- [2027-01-01 05:02 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — GIA-1 (ADR-0013): bảng giá giữ thêm giá trước thuế. CHƯA dùng để bán: đường bán vẫn đọc cột gia (giá gồm thuế) tới GIA-3.
--   loai_gia = số người dùng đã gõ là trước thuế hay đã gồm thuế; muc_thue = mức dùng để quy đổi (không chịu thuế ghi 0).
--   Ba cột đi cùng nhau. Trống cả ba = giá ghi qua đường cũ, không rõ loại; không tự đoán.
ALTER TABLE kiot_gia ADD COLUMN IF NOT EXISTS gia_truoc_thue numeric(20,6);
ALTER TABLE kiot_gia ADD COLUMN IF NOT EXISTS loai_gia text;
ALTER TABLE kiot_gia ADD COLUMN IF NOT EXISTS muc_thue numeric(5,2);
ALTER TABLE kiot_gia DROP CONSTRAINT IF EXISTS kiot_gia_truoc_thue_khop;
-- 6 số lẻ đủ để tính ngược ra đúng giá gồm thuế 4 số lẻ: hai số trong một dòng không bao giờ lệch nhau.
ALTER TABLE kiot_gia ADD CONSTRAINT kiot_gia_truoc_thue_khop CHECK (
  (gia_truoc_thue IS NULL AND loai_gia IS NULL AND muc_thue IS NULL)
  OR (gia_truoc_thue IS NOT NULL AND loai_gia IS NOT NULL AND muc_thue IS NOT NULL
      AND gia_truoc_thue >= 0 AND loai_gia IN ('truoc_thue', 'gom_thue') AND muc_thue BETWEEN 0 AND 50
      AND gia = round(gia_truoc_thue * (1 + muc_thue * 0.01), 4)));

-- Màn giá cũ và tệp nhập chỉ biết cột gia. Đổi giá gồm thuế (hoặc gắn dòng sang mặt hàng khác) mà không đưa giá trước thuế mới thì số cũ hết đúng: xoá, không suy.
CREATE OR REPLACE FUNCTION kiot_gia_bo_truoc_thue() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.gia, NEW.item_id) IS DISTINCT FROM (OLD.gia, OLD.item_id)
     AND (NEW.gia_truoc_thue, NEW.loai_gia, NEW.muc_thue) IS NOT DISTINCT FROM (OLD.gia_truoc_thue, OLD.loai_gia, OLD.muc_thue) THEN
    NEW.gia_truoc_thue := NULL; NEW.loai_gia := NULL; NEW.muc_thue := NULL;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS kiot_gia_truoc_thue_cu ON kiot_gia;
CREATE TRIGGER kiot_gia_truoc_thue_cu BEFORE UPDATE ON kiot_gia FOR EACH ROW EXECUTE FUNCTION kiot_gia_bo_truoc_thue();

-- Lịch sử giá (0286) giữ luôn ba cột mới, để GIA-3 tính lại đơn lập lúc mất mạng theo giá trước thuế ở giờ lập đơn.
ALTER TABLE kiot_gia_luu ADD COLUMN IF NOT EXISTS gia_truoc_thue numeric(20,6);
ALTER TABLE kiot_gia_luu ADD COLUMN IF NOT EXISTS loai_gia text;
ALTER TABLE kiot_gia_luu ADD COLUMN IF NOT EXISTS muc_thue numeric(5,2);
CREATE OR REPLACE FUNCTION kiot_gia_ghi_luu() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP <> 'INSERT' AND (TG_OP = 'DELETE' OR (OLD.item_id, OLD.unit, OLD.kho) IS DISTINCT FROM (NEW.item_id, NEW.unit, NEW.kho)) THEN
    INSERT INTO kiot_gia_luu (tenant_id, item_id, unit, kho, gia) SELECT OLD.tenant_id, OLD.item_id, OLD.unit, OLD.kho, NULL WHERE EXISTS (SELECT 1 FROM tenants WHERE id = OLD.tenant_id);
  END IF;
  IF TG_OP <> 'DELETE' THEN
    INSERT INTO kiot_gia_luu (tenant_id, item_id, unit, kho, gia, gia_truoc_thue, loai_gia, muc_thue) VALUES (NEW.tenant_id, NEW.item_id, NEW.unit, NEW.kho, NEW.gia, NEW.gia_truoc_thue, NEW.loai_gia, NEW.muc_thue);
  END IF;
  RETURN NULL;
END $$;
