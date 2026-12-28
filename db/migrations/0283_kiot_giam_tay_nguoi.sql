-- Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
-- [2026-12-28 07:45 PM Johnny Chu - Chu Hoàng Anh] L2-GIAM-TAY — nhân viên được giảm tay, tặng quà ngoài chương trình (open-ketoan modules/pos/migrations/0016_manual_promo_staff.sql). Có tên là được, dù vai trò không có quyền kiot:chiet-khau-sua.
CREATE TABLE IF NOT EXISTS kiot_giam_tay_nguoi (
  tenant_id        bigint NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  nguoi            text NOT NULL CHECK (nguoi ~ '^user:[0-9]{1,18}$'),
  granted_by       text NOT NULL,
  granted_by_name  text NOT NULL DEFAULT '',
  granted_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, nguoi)
);
ALTER TABLE kiot_giam_tay_nguoi ENABLE ROW LEVEL SECURITY;
ALTER TABLE kiot_giam_tay_nguoi FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON kiot_giam_tay_nguoi;
CREATE POLICY tenant_isolation ON kiot_giam_tay_nguoi USING (bizcity_tenant_visible(tenant_id)) WITH CHECK (bizcity_tenant_visible(tenant_id));
