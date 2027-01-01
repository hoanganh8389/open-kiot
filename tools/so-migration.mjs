#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-02 12:10 AM Johnny Chu - Chu Hoàng Anh] P1-5 — lấy số migration kế tiếp trong dải 02xx của Kiot (lõi 00xx, open-cake 01xx, catalog 09xx), báo trùng số.
// [2027-01-01 05:15 PM Johnny Chu - Chu Hoàng Anh] P9-DO — dải của Kiot là 0200–0399; bỏ qua số mà nhánh chưa gộp đang giữ (đọc git trên máy, chạy `git fetch` trước để đủ).
//   node tools/so-migration.mjs ten-ngan   ⇒ in tên tệp gợi ý db/migrations/0NNN_kiot_ten_ngan.sql
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIRST = 200, LAST = 399;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const pad = (n) => String(n).padStart(4, '0');
const stop = (why) => { console.error(why); process.exit(1); };

/** Số → tên tệp từng được thêm ở mọi nhánh máy này biết. Không có git ⇒ cảnh báo, chỉ tính theo thư mục. */
function heldByBranches() {
  const held = new Map();
  try {
    const out = execFileSync('git', ['log', '--all', '--diff-filter=AR', '--name-only', '--format=', '--', 'db/migrations/'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const m of out.matchAll(/^db\/migrations\/((\d{4})_.*\.sql)$/gm)) held.set(Number(m[2]), m[1]);
  } catch (e) { console.error(`Cảnh báo: không đọc được git (${e.message.split('\n')[0]}), chưa loại số của nhánh khác`); }
  return held;
}

const files = readdirSync(join(ROOT, 'db', 'migrations')).filter((f) => f.endsWith('.sql'));
const bad = files.filter((f) => !/^\d{4}_/.test(f) || Number(f.slice(0, 4)) < FIRST || Number(f.slice(0, 4)) > LAST);
if (bad.length) stop(`Có tệp ngoài dải ${pad(FIRST)}–${pad(LAST)} của Kiot: ${bad.join(', ')}`);
const nums = files.map((f) => Number(f.slice(0, 4)));
const dup = nums.filter((n, i) => nums.indexOf(n) !== i);
if (dup.length) stop(`TRÙNG SỐ migration: ${[...new Set(dup)].map(pad).join(', ')}`);

const held = heldByBranches();
let next = Math.max(FIRST, ...nums) + 1;
for (; held.has(next); next++) console.error(`Bỏ qua ${pad(next)}: nhánh khác giữ (${held.get(next)})`);
if (next > LAST) stop(`Hết dải ${pad(FIRST)}–${pad(LAST)} của Kiot; xin dải mới trước khi thêm tệp`);
const name = (process.argv[2] ?? 'mo_ta').toLowerCase().replace(/[^a-z0-9]+/g, '_');
console.log(`db/migrations/${pad(next)}_kiot_${name}.sql`);
