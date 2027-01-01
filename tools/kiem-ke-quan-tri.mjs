// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 10:43 AM Johnny Chu - Chu Hoàng Anh] P9-0 — quét bề mặt của open-pos-backend (màn, menu, AJAX, REST, hook, việc nền, bảng, hàm)
//   thành danh sách máy đọc được. Chỉ đọc nguồn; không kết luận nghiệp vụ và không chấm điểm.
//   node tools/kiem-ke-quan-tri.mjs --src <thư mục nguồn> --sha <commit> --out docs/phases/P9-QUAN-TRI-CUA-HANG/kiem-ke
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const arg = (name) => process.argv[process.argv.indexOf(`--${name}`) + 1];
const src = arg('src');
const sha = arg('sha');
const out = arg('out');
if (!process.argv.includes('--src') || !process.argv.includes('--sha') || !process.argv.includes('--out')) {
  console.error('Cần --src, --sha, --out');
  process.exit(2);
}

const SKIP = new Set(['.git', 'docs', 'tests', 'vendor', 'node_modules', 'assets']);
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (SKIP.has(e.name) ? [] : walk(join(dir, e.name))) : e.name.endsWith('.php') ? [join(dir, e.name)] : [],
  );

const files = walk(src).map((path) => ({ path: relative(src, path).replaceAll('\\', '/'), text: readFileSync(path, 'utf8') }));
const rows = [];
const seen = new Map();
/** Một tên một dòng; gặp lại thì chỉ thêm vị trí. */
const add = (kind, name, where, extra = {}) => {
  const key = `${kind}|${name}`;
  const old = seen.get(key);
  if (old) {
    if (old.source.length < 5 && !old.source.includes(where)) old.source.push(where);
    old.hits += 1;
    return;
  }
  const row = { kind, name, source: [where], hits: 1, ...extra };
  seen.set(key, row);
  rows.push(row);
};
const scan = (file, re, fn) => {
  file.text.split('\n').forEach((line, i) => {
    if (/^\s*(\/\/|\*|#)/.test(line)) return;
    for (const m of line.matchAll(re)) fn(m, `${file.path}:${i + 1}`, line);
  });
};

const main = files.find((f) => f.path === 'tgs-shop-management.php');
const routes = new Set();
scan(main, /^\s*'([a-z0-9-]+)'\s*=>\s*\['([^']+)',\s*'([^']+)'\]/g, (m, at) => {
  routes.add(m[1]);
  const inRepo = existsSync(join(src, 'admin-views', m[3]));
  add('man', m[1], at, { label: m[2], file: m[3], file_exists: inRepo });
});
const nav = files.find((f) => f.path === 'admin-views/components/header-mega-nav.php');
scan(nav, /\['view'\s*=>\s*'([a-z0-9-]+)',\s*'label'\s*=>\s*'([^']+)'/g, (m, at) =>
  add('menu', m[1], at, { label: m[2], route_in_repo: routes.has(m[1]) }),
);

for (const f of files) {
  scan(f, /add_action\(\s*['"]wp_ajax_(nopriv_)?([A-Za-z0-9_]+)['"]/g, (m, at) => add('ajax', m[2], at));
  scan(f, /add_action\(\s*['"](?!wp_ajax_)([A-Za-z0-9_/]+)['"]/g, (m, at) => add('nghe-hook', m[1], at));
  scan(f, /add_filter\(\s*['"]([A-Za-z0-9_/]+)['"]/g, (m, at) => add('nghe-hook', m[1], at));
  scan(f, /\b(?:do_action|apply_filters)\(\s*['"]([A-Za-z0-9_/]+)['"]/g, (m, at) => add('phat-hook', m[1], at));
  scan(f, /wp_(?:schedule_event|schedule_single_event)\((.*)/g, (m, at) =>
    add('viec-nen', /['"](tgs_[A-Za-z0-9_]+)['"]/.exec(m[1])?.[1] ?? /(?:self|static|[A-Z]\w+)::[A-Z_]+/.exec(m[1])?.[0] ?? 'UNKNOWN', at));
  scan(f, /\b(?:get|update|add)_(?:site_|blog_)?option\(\s*(?:\$[a-z_]+,\s*)?['"]([A-Za-z0-9_]+)['"]/g, (m, at) => add('tuy-chon', m[1], at));
  // Câu CREATE TABLE trong nguồn chỉ thấy biến, nên lấy tên bảng từ chỗ ghép tiền tố của WordPress.
  if (f.path.startsWith('database/') || f.path === 'includes/class-tgs-constants.php')
    scan(f, /\$wpdb->(base_)?prefix\s*\.\s*'([a-z0-9_]+)'/g, (m, at) => add('bang', m[2], at, { scope: m[1] ? 'mang' : 'cua-hang' }));
  scan(f, /\bregister_rest_route\(/g, (_m, at) => {
    const line = Number(at.split(':').pop());
    const body = f.text.split('\n').slice(line - 1, line + 12).join(' ');
    const path = /['"](\/[^'"]+)['"]/.exec(body)?.[1] ?? 'UNKNOWN';
    const method = /['"]methods['"]\s*=>\s*([^,\]]+)/.exec(body)?.[1]?.trim().replaceAll("'", '') ?? 'UNKNOWN';
    add('rest', `${method} ${path}`, at);
  });
  let cls = '';
  f.text.split('\n').forEach((line, i) => {
    const c = /^\s*(?:abstract\s+|final\s+)*(?:class|trait)\s+([A-Za-z0-9_]+)/.exec(line);
    if (c) cls = c[1];
    const fn = /^\s*(?:abstract\s+|final\s+)*(public|protected|private)?\s*(?:static\s+)?(?:public\s+)?function\s+&?([A-Za-z0-9_]+)\s*\(/.exec(line);
    if (fn) add('ham', `${/^\s/.test(line) && cls ? `${cls}::` : ''}${fn[2]}`, `${f.path}:${i + 1}`, { visibility: fn[1] ?? 'public' });
  });
}

const PREFIX = { man: 'MAN', menu: 'MENU', ajax: 'AJAX', rest: 'REST', 'phat-hook': 'PHAT', 'nghe-hook': 'NGHE', 'viec-nen': 'NEN', 'tuy-chon': 'OPT', bang: 'BANG', ham: 'HAM' };
// ID lấy từ loại + tên, không theo thứ tự dòng: nguồn chèn thêm hàm thì ID cũ không đổi.
for (const r of rows) r.id = `QT-${PREFIX[r.kind]}:${r.name}`;
const order = Object.keys(PREFIX);
rows.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || (a.id < b.id ? -1 : 1));

mkdirSync(out, { recursive: true });
const line = ({ id, kind, name: _n, source, hits, ...rest }) => JSON.stringify({ id, kind, ...rest, hits, source });
const write = (name, list) => writeFileSync(join(out, name), `${list.map(line).join('\n')}\n`);
write('be-mat.jsonl', rows.filter((r) => r.kind !== 'ham'));
write('ham.jsonl', rows.filter((r) => r.kind === 'ham'));
const count = Object.fromEntries(order.map((k) => [k, rows.filter((r) => r.kind === k).length]));
const satellite = rows.filter((r) => r.kind === 'menu' && !r.route_in_repo).map((r) => r.name);
const broken = rows.filter((r) => r.kind === 'man' && !r.file_exists).map((r) => r.name);
const meta = { schema: 'kiot_admin_census@1', repo: 'hoanganh8389/open-pos-backend', sha, php_files: files.length, count, menu_ngoai_repo: satellite, man_mat_tep: broken };
writeFileSync(join(out, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`);
console.log(JSON.stringify(meta, null, 1));
