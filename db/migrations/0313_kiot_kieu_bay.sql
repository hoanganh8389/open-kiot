-- Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
-- [2026-12-28 08:07 PM Johnny Chu - Chu Hoàng Anh] L2-KIEU-BAY — câu trả lời ĐẦU TIÊN của cửa hàng về kiểu bày màn bán, ai trả lời, lúc nào (tgs_pos_pc_ux_choice + _meta). Khoá chính là đơn vị nên mỗi cửa hàng chỉ có một câu trả lời; kiểu đang dùng nằm ở bizcity.kiot.touch_on_pc.
CREATE TABLE IF NOT EXISTS kiot_kieu_bay (
  tenant_id       bigint PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  choice          text NOT NULL CHECK (choice IN ('simple', 'detail')),
  chosen_by       text NOT NULL,
  chosen_by_name  text NOT NULL DEFAULT '',
  chosen_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE kiot_kieu_bay ENABLE ROW LEVEL SECURITY;
ALTER TABLE kiot_kieu_bay FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON kiot_kieu_bay;
CREATE POLICY tenant_isolation ON kiot_kieu_bay USING (bizcity_tenant_visible(tenant_id)) WITH CHECK (bizcity_tenant_visible(tenant_id));
