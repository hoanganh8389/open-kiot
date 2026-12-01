#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-02 12:10 AM Johnny Chu - Chu Hoàng Anh] P1-5 — lấy số migration kế tiếp trong dải 02xx của Kiot (lõi 00xx, open-cake 01xx, catalog 09xx), báo trùng số.
//   node tools/so-migration.mjs ten-ngan   ⇒ in tên tệp gợi ý db/migrations/02NN_kiot_ten_ngan.sql
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'db', 'migrations');
const files = readdirSync(DIR).filter((f) => f.endsWith('.sql'));
const nums = files.map((f) => Number(f.slice(0, 4)));
const dup = nums.filter((n, i) => nums.indexOf(n) !== i);
if (dup.length) { console.error(`TRÙNG SỐ migration: ${[...new Set(dup)].join(', ')}`); process.exit(1); }
if (nums.some((n) => n < 200 || n > 299)) { console.error('Có tệp ngoài dải 0200–0299 của Kiot'); process.exit(1); }
const next = Math.max(200, ...nums) + 1;
const name = (process.argv[2] ?? 'mo_ta').toLowerCase().replace(/[^a-z0-9]+/g, '_');
console.log(`db/migrations/${String(next).padStart(4, '0')}_kiot_${name}.sql`);
