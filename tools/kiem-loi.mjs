#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P1-1 — kiểm ghim lõi: mọi @bizcity/* trong package.json đúng url của opensilk.lock.json, cùng một phiên bản (R-CORE-1),
//   phụ thuộc chung đúng bản của release, và sha256 từng tgz khớp (tải về thư mục tạm). --offline ⇒ bỏ bước tải.
//   In "KẾT LUẬN: PASS|FAIL", exit 0|1.
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const offline = process.argv.includes('--offline');
const lock = JSON.parse(readFileSync(join(ROOT, 'opensilk.lock.json'), 'utf8'));
const out = [];
const check = (id, ok, detail = '') => out.push({ id, ok: Boolean(ok), detail });

function manifests(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) manifests(p, acc);
    else if (e.name === 'package.json') acc.push(p);
  }
  return acc;
}

const used = new Set();
for (const file of manifests(ROOT)) {
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  const rel = file.slice(ROOT.length + 1).replace(/\\/g, '/');
  for (const section of ['dependencies', 'devDependencies', 'peerDependencies']) {
    for (const [name, spec] of Object.entries(pkg[section] ?? {})) {
      if (name.startsWith('@bizcity/')) {
        used.add(name);
        const pin = lock.packages[name];
        check(`${rel} ${name}`, pin && spec === pin.url, pin ? `đang là ${spec}` : 'không có trong opensilk.lock.json');
      } else if (lock.sharedDeps[name]) {
        check(`${rel} ${name}@${lock.sharedDeps[name]}`, spec === lock.sharedDeps[name], `đang là ${spec}`);
      }
    }
  }
}
const versions = new Set(Object.values(lock.packages).map((p) => p.url.match(/-(\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?)\.tgz$/)?.[1])); // [2026-12-07 12:50 AM Johnny Chu - Chu Hoàng Anh] CLL-06 — nhận bản thử (0.8.0-beta.8)
check(`một phiên bản cho mọi gói lõi (${[...versions].join(', ')})`, versions.size === 1 && versions.has(lock.version));

if (!offline) {
  const cache = join(tmpdir(), 'open-kiot-loi', lock.version);
  mkdirSync(cache, { recursive: true });
  for (const name of used) {
    const { url, sha256 } = lock.packages[name] ?? {};
    if (!url) continue;
    const f = join(cache, url.split('/').pop());
    if (!existsSync(f)) {
      const r = await fetch(url);
      if (!r.ok) { check(`tải ${name}`, false, `HTTP ${r.status}`); continue; }
      writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    }
    const got = createHash('sha256').update(readFileSync(f)).digest('hex');
    check(`sha256 ${name}`, got === sha256, `ra ${got}`);
  }
}

const failed = out.filter((r) => !r.ok);
for (const r of out) console.log(`${r.ok ? 'ĐẠT ' : 'TRƯỢT'}  ${r.id}${r.ok ? '' : ` — ${r.detail}`}`);
console.log(`\nKẾT LUẬN: ${failed.length ? 'FAIL' : 'PASS'}`);
process.exit(failed.length ? 1 : 0);
