-- Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
-- [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — thuế suất + giá bán của mặt hàng (trục `tax`, `price` của ADR-0005, chủ `local`).
--   Vì sao bảng của Kiot: @bizcity/catalog cố ý trung lập ngành — "không có thuế, giá bán" (README của gói). Mặt hàng, ĐVT vẫn ở cc_items / cc_item_units.
--   Khi trục price / tax đổi chủ sang Kế toán: hai bảng này thành bản sao nạp bằng syncReceiver (ADR-0005 §3), không đổi cột.
--   Giá theo DM14 (retail-kernel resolveUnitPrices): kho = '' là bảng giá công ty, kho = mã kho của quầy là bảng giá chi nhánh; giá gồm VAT của CẢ ĐVT.

-- Thông tin bán của mặt hàng: mã thuế theo danh mục kế toán (S-3) + cờ hàng chính (hàng chính chỉ lấy giá công ty, KB-GIA-01).
CREATE TABLE IF NOT EXISTS kiot_hang_ban (
  tenant_id     bigint NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  item_id       text NOT NULL CHECK (item_id ~ '^[0-9A-HJKMNP-TV-Z]{26}$'),
  tax_code      text NOT NULL CHECK (tax_code ~ '^(KCT|R[0-9]{2})$'),
  la_hang_chinh boolean NOT NULL DEFAULT false,
  updated_by    text NOT NULL,
  updated_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, item_id)
);

-- Bảng giá: một giá cho mỗi (mặt hàng, ĐVT, phạm vi). Giá 4 số lẻ như hệ cũ (quy đổi DM14); dòng bán làm tròn về xu.
CREATE TABLE IF NOT EXISTS kiot_gia (
  tenant_id   bigint NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  item_id     text NOT NULL CHECK (item_id ~ '^[0-9A-HJKMNP-TV-Z]{26}$'),
  unit        text NOT NULL CHECK (unit ~ '^[^[:space:]]{1,20}$'),
  kho         text NOT NULL DEFAULT '' CHECK (kho = '' OR kho ~ '^[A-Z0-9_.-]{1,20}$'),
  gia         numeric(18,4) NOT NULL CHECK (gia >= 0),
  updated_by  text NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, item_id, unit, kho)
);

ALTER TABLE kiot_hang_ban ENABLE ROW LEVEL SECURITY;
ALTER TABLE kiot_hang_ban FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON kiot_hang_ban;
CREATE POLICY tenant_isolation ON kiot_hang_ban USING (bizcity_tenant_visible(tenant_id)) WITH CHECK (bizcity_tenant_visible(tenant_id));
ALTER TABLE kiot_gia ENABLE ROW LEVEL SECURITY;
ALTER TABLE kiot_gia FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON kiot_gia;
CREATE POLICY tenant_isolation ON kiot_gia USING (bizcity_tenant_visible(tenant_id)) WITH CHECK (bizcity_tenant_visible(tenant_id));
