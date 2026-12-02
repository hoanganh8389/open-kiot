// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-02 01:05 AM Johnny Chu - Chu Hoàng Anh] P2-2a — danh mục CỤC BỘ dùng gói @bizcity/catalog của lõi (ADR-0005; không tự tạo bảng hàng hoá).
//   Bật module con: phân loại, mặt hàng, ĐVT, cây đơn vị, kho, đối tác. Lần ghi đầu, catalogGate ghi data_authority = local cho đơn vị (bất biến S-2):
//   chạy độc lập là chủ; nối Open-Ketoan sau thì đổi chủ trục, không viết lại bảng.
//   BIZCITY_INSTANCE = mã bản cài, ghi vào data_authority — phải CỐ ĐỊNH cho mỗi bản cài thật.
import { catalogModule, catalogMigrationSources } from '@bizcity/catalog';

export const CATALOG_PARTS = ['category', 'item', 'uom', 'organization', 'warehouse', 'partner'] as const;
export const CATALOG_SOURCES = catalogMigrationSources(CATALOG_PARTS);

let built: ReturnType<typeof catalogModule> | null = null;

/** Cấu hình gói danh mục một lần (đăng ký quyền catalog:read / catalog:write); trả module để gắn action. */
export function setupCatalog(instance = process.env.BIZCITY_INSTANCE ?? 'open-kiot-dev') {
  built ??= catalogModule({ instance, parts: CATALOG_PARTS });
  return built;
}
