// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:40 PM Johnny Chu - Chu Hoàng Anh] P1-3 — bizcity.authz.json (bizcity_authz_manifest@1) sinh bằng authzManifest() CỦA LÕI từ sổ đang chạy.
//   Ghi lại: pnpm authz:manifest · chặn lệch: apps/api/test/authz.test.ts.
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { authzManifest } from '@bizcity/platform/core/authz-manifest';
import { registerKiotAuthz } from './authz.js';

export const AUTHZ_FILE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'bizcity.authz.json');

export function manifestText(): string {
  registerKiotAuthz();
  return `${JSON.stringify(authzManifest('open-kiot'), null, 2)}\n`;
}

if (process.argv[1] && /authz-manifest\.(ts|js)$/.test(process.argv[1])) {
  writeFileSync(AUTHZ_FILE, manifestText());
  console.log(`Đã ghi ${AUTHZ_FILE}`);
}
