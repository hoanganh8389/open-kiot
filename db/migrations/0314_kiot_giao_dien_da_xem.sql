-- Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
-- [2027-01-01 10:39 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-XEM — lúc chi nhánh mở trang chọn giao diện lần đầu (tgs_pos_shop_theme_seen); trống = chưa ai mở, menu còn đeo chấm.
-- Chi nhánh đã chọn giao diện hay màu từ trước thì đã mở trang này rồi.
ALTER TABLE kiot_thong_tin_in ADD COLUMN IF NOT EXISTS theme_seen_at timestamptz;
UPDATE kiot_thong_tin_in SET theme_seen_at = updated_at WHERE theme_seen_at IS NULL AND (theme <> '' OR accent <> '');
