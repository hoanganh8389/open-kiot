#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 05:19 PM Johnny Chu - Chu Hoàng Anh] P9-DO — ca thử của tools/so-migration.mjs trong một repo git tạm. Lỗi gốc: main sang số 0300 thì lệnh từ chối dải và thoát 1, không ca nào báo.
//   node tests/conformance/thu-so-migration.mjs [tệp khác]   # tệp khác: thử một bản công cụ khác, vd bản trước khi sửa
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOOL = process.argv[2] ? resolve(process.argv[2]) : join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'tools', 'so-migration.mjs');
const repo = mkdtempSync(join(tmpdir(), 'kiot-so-migration-')), DIR = join(repo, 'db', 'migrations');
const git = (...a) => execFileSync('git', ['-c', 'user.name=thu', '-c', 'user.email=thu@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd: repo, stdio: 'pipe' });
const put = (...names) => { rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true }); for (const n of names) writeFileSync(join(DIR, n), '-- thu\n'); };
let failed = 0;
/** Chạy công cụ với tên `ten-bang`; so mã thoát và chữ in ra. */
function expect(name, status, want) {
  const r = spawnSync(process.execPath, [join(repo, 'tools', 'so-migration.mjs'), 'ten-bang'], { encoding: 'utf8' });
  const ok = r.status === status && want.test(r.stdout + r.stderr);
  if (!ok) failed++;
  console.log(`${ok ? 'ĐẠT ' : 'TRƯỢT'}  ${name}${ok ? '' : ` — thoát ${r.status}: ${(r.stdout + r.stderr).trim()}`}`);
}

try {
  mkdirSync(join(repo, 'tools')); cpSync(TOOL, join(repo, 'tools', 'so-migration.mjs'));
  git('init', '-q', '-b', 'main');
  put('0201_kiot_a.sql'); expect('số kế tiếp trong 02xx', 0, /0202_kiot_ten_bang\.sql/);
  put('0299_kiot_a.sql'); expect('hết 02xx thì sang 0300', 0, /0300_kiot_ten_bang\.sql/);
  put('0292_kiot_a.sql', '0300_kiot_b.sql'); expect('đã có tệp 03xx vẫn cho số', 0, /0301_kiot_ten_bang\.sql/);
  put('0300_kiot_a.sql', '0300_kiot_b.sql'); expect('trùng số ⇒ thoát 1', 1, /TRÙNG SỐ.*300/);
  for (const other of ['0039_loi.sql', '0101_cake.sql', '0400_x.sql', '0901_catalog.sql']) { put('0300_kiot_a.sql', other); expect(`dải của nơi khác: ${other} ⇒ thoát 1`, 1, /ngoài dải/); }
  put('0399_kiot_a.sql'); expect('hết dải ⇒ thoát 1', 1, /Hết dải/);

  put('0300_kiot_a.sql'); git('add', '-A'); git('commit', '-qm', 'main');
  git('checkout', '-qb', 'nhanh-khac'); writeFileSync(join(DIR, '0301_kiot_dang_lam.sql'), '-- thu\n'); git('add', '-A'); git('commit', '-qm', 'nhanh'); git('checkout', '-q', 'main');
  expect('số nhánh chưa gộp đang giữ thì bỏ qua', 0, /Bỏ qua 0301[\s\S]*0302_kiot_ten_bang\.sql|0302_kiot_ten_bang\.sql[\s\S]*Bỏ qua 0301/);
} finally { rmSync(repo, { recursive: true, force: true }); }

console.log(`KẾT LUẬN: ${failed ? 'FAIL' : 'PASS'}`);
process.exit(failed ? 1 : 0);
