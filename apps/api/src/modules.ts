// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-14 09:32 PM Johnny Chu - Chu Hoàng Anh] P1-10 — khai miền Kiot thành MỘT module của runner lõi (Universal App Runner) bằng defineModule.
//   Vì sao một khoá `kiot`: mã action, thực thể, quyền, loại chứng từ đang là `kiot.*` / `kiot:*` (API đã dùng) và lõi gác bật / tắt theo đoạn đầu của mã.
//   Tách khoá riêng cho quầy / bán hàng sẽ đổi mã API và quyền — việc khác, cần chủ dự án quyết.
//   `dir` = cả thư mục modules/ ⇒ băm phủ mọi mã nghiệp vụ; đổi mã trong modules/ thì NÂNG version ở modules/bizcity.module.json,
//   nếu không job cài ở bản thật từ chối (MODULE_IMMUTABLE).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineModule, type ModuleManifestLike } from '@bizcity/module-sdk';
import { KIOT_PERMISSIONS } from './authz.js'; // đứng TRƯỚC module nghiệp vụ: tự đăng ký quyền khi nạp
import { ManQuay, ManQuayNguoi, Quay, QuayNguoi } from '@open-kiot/module-quay';
import { Gia, HangBan, ManGia, ManHangBan } from '@open-kiot/module-ban-hang'; // loại chứng từ kiot.sale + quyền theo loại (P2-5); màn thuế / giá (P2-6)
// [2026-12-15 02:21 PM Johnny Chu - Chu Hoàng Anh] P2-6 — validator máy chủ của màn thuế / giá
import { registerPriceValidators } from './ban-hang/kiem-gia.js';
import { systemInfoAction } from './actions/system-info.js';
// [2026-12-15 01:55 PM Johnny Chu - Chu Hoàng Anh] P3-1 — action bán: báo giá + xác nhận đơn
import { saleConfirmAction, saleQuoteAction } from './actions/ban-hang.js';
// [2026-12-15 02:13 PM Johnny Chu - Chu Hoàng Anh] P3-1c — nhập tồn đầu kỳ / kiểm kê
import { stockCountAction } from './actions/ton-kho.js';
import { KIOT_SETTINGS, registerKiotSettings } from './ban-hang/cai-dat.js';
import { stockPolicyGetAction, stockPolicySetAction } from './actions/cai-dat.js';
// [2026-12-26 11:31 PM Johnny Chu - Chu Hoàng Anh] SR-K4 — trạng thái cắt chuyển của cửa hàng
import { cutoverGetAction, cutoverSetAction } from './actions/cat-chuyen.js';

export const MODULES_DIR = process.env.KIOT_MODULES_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../modules');
const manifest = JSON.parse(readFileSync(path.join(MODULES_DIR, 'bizcity.module.json'), 'utf8')) as ModuleManifestLike & { version: string };

registerPriceValidators();
// [2026-12-15 02:31 PM Johnny Chu - Chu Hoàng Anh] P3-1b — khoá cài đặt chính sách tồn, khai cả ở defineModule({ settings })
registerKiotSettings();

export const KiotModule = {
  ...defineModule({
    manifest,
    entities: [Quay, QuayNguoi, HangBan, Gia],
    screens: [ManQuay, ManQuayNguoi, ManHangBan, ManGia],
    settings: KIOT_SETTINGS,
    permissions: KIOT_PERMISSIONS.map((p) => p.key),
    actions: [systemInfoAction, saleQuoteAction, saleConfirmAction, stockCountAction, stockPolicyGetAction, stockPolicySetAction, cutoverGetAction, cutoverSetAction, ...Object.values(Quay.actions), ...Object.values(QuayNguoi.actions), ...Object.values(HangBan.actions), ...Object.values(Gia.actions)] as Parameters<typeof defineModule>[0]['actions'],
  }),
  dir: MODULES_DIR,
  required: true, // module gốc của app: không tắt ở cửa hàng, không gỡ khỏi bản cài
};

export const MODULES = [KiotModule] as const;
