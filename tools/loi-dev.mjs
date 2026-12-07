#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-07 05:26 PM Johnny Chu - Chu Hoàng Anh] CLL-06 (cll:0002, open-silk ADR-0014) — chạy Kiot trên bản open-silk ở máy dev bằng CLI của lõi
//   (`bizcity dev link-core`, gói @bizcity/cli), không tự viết lại việc đổi node_modules. Workspace pnpm cài lõi ở NHIỀU gói (apps/api, apps/web, modules/*):
//   nối một gói mà bỏ gói khác ⇒ app chạy hai bản lõi. Công cụ này gọi CLI cho MỌI gói có node_modules/@bizcity.
//   pnpm core:link <thư mục open-silk>   nối (bản open-silk phải build: pnpm -C <dir> run build)
//   pnpm core:unlink                      trả bản ghim (pnpm install cũng trả)
//   node tools/loi-dev.mjs plan           liệt kê các gói sẽ nối, không đổi gì
//   Chỉ máy dev: CI / NODE_ENV=production ⇒ CLI từ chối. package.json, pnpm-lock.yaml, opensilk.lock.json không đổi.
import { existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GROUPS = ['apps', 'packages', 'modules']; // = pnpm-workspace.yaml

/** Các gói workspace (đường tương đối, dấu /) đã cài ít nhất một gói @bizcity/*. */
export function workspaceDirs(root = ROOT) {
  const out = [];
  for (const g of GROUPS) {
    const base = path.join(root, g);
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base, { withFileTypes: true })) {
      if (d.isDirectory() && existsSync(path.join(base, d.name, 'node_modules', '@bizcity'))) out.push(`${g}/${d.name}`);
    }
  }
  return out.sort();
}

function bizcity(args) {
  const bin = path.join(ROOT, 'node_modules', '@bizcity', 'cli', 'bin', 'bizcity.mjs');
  if (!existsSync(bin)) { console.error('Chưa cài @bizcity/cli — chạy pnpm install.'); process.exit(2); }
  const r = spawnSync(process.execPath, [bin, ...args, '--json'], { cwd: ROOT, encoding: 'utf8' });
  let res; try { res = JSON.parse(r.stdout.trim().split('\n').pop()); } catch { res = { ok: false, error: { message: (r.stdout + r.stderr).trim() } }; }
  return { status: r.status, res };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, coreArg] = process.argv.slice(2);
  const dirs = workspaceDirs();
  if (cmd === 'plan') { console.log(dirs.join('\n')); process.exit(0); }
  if (cmd !== 'link' && cmd !== 'unlink') { console.error('Dùng: node tools/loi-dev.mjs link <thư mục open-silk> | unlink | plan'); process.exit(2); }
  if (cmd === 'link' && !coreArg) { console.error('Thiếu thư mục open-silk: pnpm core:link ../open-silk'); process.exit(2); }
  const core = coreArg ? path.resolve(process.cwd(), coreArg) : null;
  let fail = 0;
  for (const d of dirs) {
    const { status, res } = bizcity(cmd === 'link' ? ['dev', 'link-core', core, '--app', d] : ['dev', 'link-core', '--undo', '--app', d]);
    if (status !== 0 || !res.ok) { fail++; console.error(`✗ ${d}: ${res.error?.code ?? ''} ${res.error?.message ?? ''}${res.error?.remedy ? ` — ${res.error.remedy}` : ''}`); if (status === 2) process.exit(2); continue; }
    const n = (res.data.linked ?? res.data.restored ?? []).length;
    console.log(`✓ ${d}: ${cmd === 'link' ? 'nối' : 'trả'} ${n} gói`);
  }
  console.log(cmd === 'link' ? `Đã nối ${dirs.length} gói workspace tới ${core}. Trả lại: pnpm core:unlink (hoặc pnpm install).` : 'Đã trả bản lõi ghim.');
  process.exit(fail ? 1 : 0);
}
