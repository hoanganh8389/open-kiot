#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 05:15 PM Johnny Chu - Chu Hoàng Anh] P9-DO — KT-0.4 / CM-1: khoá nợ phụ thuộc giữa các khoang ở mức hôm nay, chỉ được giảm. selfcheck.mjs gọi runDependencyRules; không cần CSDL.
//   node tests/conformance/phu-thuoc.mjs             # in số đo và nợ mới, thoát 0 | 1
//   node tests/conformance/phu-thuoc.mjs --ha-moc    # nợ đã giảm ⇒ hạ mốc. Còn nợ mới thì từ chối.
//   node tests/conformance/phu-thuoc.mjs --doi-ma    # PR chỉ dời mã, tên tệp trong mốc đổi ⇒ ghi lại mốc, với điều kiện tổng từng loại nợ không tăng
//   --goc <thư mục>                                  # đo một bản sao khác của repo
//   Khai chủ: phu-thuoc/chu-so-huu.json. Giới hạn phép đo: đầu tệp phu-thuoc/doc-ma.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOAI, compare, toBaseline, total } from './phu-thuoc/so-moc.mjs';

const HERE = 'tests/conformance/phu-thuoc';
const readJson = (root, name) => JSON.parse(readFileSync(join(root, HERE, name), 'utf8'));

async function run(root) {
  const { measure } = await import('./phu-thuoc/do.mjs'); // nạp muộn: chưa cài typescript thì báo một dòng TRƯỢT, các luật khác vẫn chạy
  return { ...measure(root, readJson(root, 'chu-so-huu.json')), moc: readJson(root, 'moc-no.json') };
}

/** Gắn các luật PT-* vào selfcheck: `check(mã, đạt, lời báo)`. Trả kết quả đo để lệnh riêng in thêm. */
export async function runDependencyRules(root, check) {
  let r;
  try { r = await run(root); } catch (e) { check('PT-DO đo phụ thuộc bằng cây cú pháp', false, `không đo được: ${e.message}. Thiếu gói typescript thì chạy pnpm install`); return null; }
  for (const e of r.thieuChu) check('PT-CHU khai chủ', false, e);
  check('PT-CHU mọi tệp, bảng, thao tác có đúng một khoang làm chủ', r.thieuChu.length === 0, `${r.so.tep} tệp, ${r.so.bang} bảng, ${r.so.thaoTac} thao tác viết tay, ${r.so.thucThe} thực thể`);
  for (const [kind, [label, fix]] of Object.entries(LOAI)) {
    const { tang, giam, now, old } = compare(kind, r.no, r.moc);
    for (const t of tang) check(`PT-NO ${label}: ${t.key}`, false, `${t.now} chỗ, mốc ${t.old}. Ở: ${t.at.slice(0, 6).join('; ')}. Cách sửa: ${fix}`);
    const nhac = giam.length ? `; nợ đã giảm ở ${giam.length} dòng (vd ${giam[0].key}: ${giam[0].old} → ${giam[0].now}), hạ mốc: node tests/conformance/phu-thuoc.mjs --ha-moc` : '';
    check(`PT-NO ${label}: không có nợ mới`, tang.length === 0, `${now} chỗ, mốc ${old}${nhac}`);
  }
  return r;
}

/** Ghi lại mốc. Trả lý do từ chối, hoặc null khi đã ghi. */
export function lowerBaseline(root, r, moved) {
  if (r.thieuChu.length) return 'còn lỗi khai chủ';
  const next = toBaseline(r.no);
  for (const kind of Object.keys(LOAI)) {
    const { tang } = compare(kind, r.no, r.moc);
    if (!moved && tang.length) return `${LOAI[kind][0]} có nợ mới: ${tang[0].key}`;
    if (total(next[kind]) > total(r.moc[kind])) return `${LOAI[kind][0]} tăng ${total(r.moc[kind])} → ${total(next[kind])}`;
  }
  writeFileSync(join(root, HERE, 'moc-no.json'), `${JSON.stringify({ _: r.moc._, ...next }, null, 2)}\n`);
  return null;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), at = args.indexOf('--goc');
  const root = at >= 0 ? resolve(args[at + 1]) : join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  let failed = 0;
  const r = await runDependencyRules(root, (id, ok, detail) => { if (!ok) failed++; console.log(`${ok ? 'ĐẠT ' : 'TRƯỢT'}  ${id} — ${detail}`); });
  if (!r) process.exit(1);
  const s = r.so;
  console.log(`\nVòng: ${s.khoangTrongVong} khoang, ${s.thuMucTrongVong} thư mục nằm trong vòng. Dùng chéo khoang ${s.dungCheo}, import giữa thư mục ${s.importThuMuc} (chỉ để xem, không khoá). Bảng nhiều thư mục ghi: ${s.bangNhieuNoiGhi}.`);
  if (args.includes('--ha-moc') || args.includes('--doi-ma')) {
    const why = lowerBaseline(root, r, args.includes('--doi-ma'));
    console.log(why ? `KHÔNG ghi mốc: ${why}` : 'Đã ghi mốc mới vào tests/conformance/phu-thuoc/moc-no.json');
    process.exit(why ? 1 : 0);
  }
  console.log(`KẾT LUẬN: ${failed ? 'FAIL' : 'PASS'}`);
  process.exit(failed ? 1 : 0);
}
