#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-15 06:24 PM Johnny Chu - Chu Hoàng Anh] LINT-16 — OpenSilk Lint ở open-kiot (bizcity_lint@1, bizcity-platform PHASE-010): bọc mỏng như open-silk tools/kiem-lint.mjs, năm luật shadow chỉ cảnh báo.
//   node tools/kiem-lint.mjs [--changed <base>]      # pnpm lint:opensilk — bizcity-platform cạnh repo, hoặc BIZCITY_PLATFORM_DIR
//   node tools/kiem-lint.mjs --in-test               # bước đầu của pnpm test, quét cả repo
//   Thoát: mã của lint (0 ĐẠT · 1 KHÔNG ĐẠT / BỊ CHẶN / CHƯA ĐO) · 2 không thấy bizcity-platform — không bao giờ coi là đạt.
//   --in-test thiếu bizcity-platform: máy dev ⇒ in SKIP (KHÔNG phải đạt), chạy tiếp; CI (biến CI) ⇒ thoát 2.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.env.BIZCITY_PLATFORM_DIR || path.join(ROOT, '..', 'bizcity-platform');
const tool = path.join(dir, 'tools', 'lint.mjs');
const inTest = process.argv.includes('--in-test');
const args = process.argv.slice(2).filter((a) => a !== '--in-test');
const ci = /^(1|true)$/i.test(process.env.CI ?? '');
if (!existsSync(tool)) {
  console.error(`kiem-lint: thiếu ${tool} — đặt BIZCITY_PLATFORM_DIR về bản sao bizcity-platform (main)`);
  if (inTest && !ci) {
    console.log('kiem-lint: SKIP — chưa đo Lint, KHÔNG phải đạt. Clone bizcity-platform cạnh repo để pnpm test chạy Lint.');
    process.exit(0);
  }
  process.exit(2);
}
const r = spawnSync(process.execPath, [tool, 'check', '--repo', ROOT, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const out = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim();
if (out) console.log(out);
const last = out.split(/\r?\n/).filter((l) => l.startsWith('lint:')).pop();
console.log(`kiem-lint: ${last ? last.slice('lint: '.length) : `không đọc được kết quả (mã thoát ${r.status})`}`);
process.exit(r.status ?? 1);
