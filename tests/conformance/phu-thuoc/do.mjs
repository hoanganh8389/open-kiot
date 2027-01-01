// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 05:15 PM Johnny Chu - Chu Hoàng Anh] P9-DO — tính nợ phụ thuộc giữa các khoang từ cây cú pháp (doc-ma.mjs) và bảng khai chủ (chu-so-huu.json). Ý nghĩa từng loại nợ: LOAI ở so-moc.mjs.
import { posix } from 'node:path';
import { SRC, readCode, readTables } from './doc-ma.mjs';

/** Khoang của một tệp theo `chu.ma`: dòng khai đúng tệp thắng, rồi tới thư mục khai dài nhất (kết thúc bằng `/`). */
export function zoneOfFile(ma, file) {
  if (ma[file]) return ma[file];
  for (let dir = posix.dirname(file); dir !== '.'; dir = posix.dirname(dir)) if (ma[`${dir}/`]) return ma[`${dir}/`];
  return null;
}
/** Chủ của thao tác: khai đúng mã, hoặc thuộc một thực thể (`kiot.quay` làm chủ `kiot.quay.create`…). */
export const ownerOfAction = (chu, id) => chu.thaoTac[id] ?? chu.thucThe[id.split('.').slice(0, -1).join('.')] ?? null;

// Đỉnh của đồ thị tệp: một thư mục là một đỉnh; `actions/` gom tệp của nhiều khoang nên mỗi tệp là một đỉnh.
const place = (file) => (file.startsWith(`${SRC}actions/`) ? file : posix.dirname(file));

function resolveName(names, file, name, seen = new Set()) {
  const at = `${file}#${name}`;
  const scope = names.get(file);
  if (!scope || seen.has(at)) return null;
  seen.add(at);
  if (scope.local.has(name)) return at;
  const im = scope.imported.get(name);
  if (im) return im[1] === '*' ? `${im[0]}#*` : resolveName(names, im[0], im[1], seen);
  for (const s of scope.stars) { const r = resolveName(names, s, name, seen); if (r) return r; }
  return null;
}

/** Cụm phụ thuộc vòng (Tarjan): trả Map đỉnh → số cụm, chỉ gồm đỉnh nằm trên vòng. */
function cycles(graph) {
  const index = new Map(), low = new Map(), stack = [], on = new Set(), group = new Map();
  let groups = 0;
  const go = (v) => {
    index.set(v, index.size); low.set(v, index.get(v)); stack.push(v); on.add(v);
    for (const w of graph.get(v) ?? []) {
      if (!index.has(w)) { go(w); low.set(v, Math.min(low.get(v), low.get(w))); } else if (on.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
    }
    if (low.get(v) !== index.get(v)) return;
    const members = [];
    do { members.push(stack.pop()); on.delete(members.at(-1)); } while (members.at(-1) !== v);
    if (members.length > 1) { groups++; for (const m of members) group.set(m, groups); }
  };
  for (const v of graph.keys()) if (!index.has(v)) go(v);
  return group;
}

/** Đường ngắn nhất từ `a` về `b`, để lời báo chỉ đúng vòng. */
function pathBetween(graph, a, b) {
  const prev = new Map([[a, null]]);
  for (const v of prev.keys()) {
    if (v === b) break;
    for (const w of graph.get(v) ?? []) if (!prev.has(w)) prev.set(w, v);
  }
  const out = [];
  for (let v = b; v; v = prev.get(v)) out.unshift(v);
  return out;
}
const link = (graph, a, b) => { if (!graph.has(a)) graph.set(a, new Set()); graph.get(a).add(b); };
const short = (f) => f.replace(SRC, '');

/** Đo mã dưới `root`. Trả `no` (loại nợ → khoá → các chỗ), `thieuChu` (lỗi khai chủ) và `so` (số để in). */
export function measure(root, chu) {
  const code = readCode(root), tables = readTables(root);
  const level = new Map(chu.lop.map((k, i) => [k, i]));
  const zone = new Map(code.files.map((f) => [f, zoneOfFile(chu.ma, f)]));
  const assembles = (f) => zone.get(f) === 'lap-rap'; // tệp lắp ráp được gọi mọi khoang
  const no = { vong: new Map(), goiNguoc: new Map(), ghiCheo: new Map(), docCheo: new Map(), nhieuNoiGhi: new Map(), ghiBangLoi: new Map(), bangGhepDong: new Map() };
  const add = (kind, key, at) => no[kind].set(key, [...(no[kind].get(key) ?? []), at]);
  const texts = new Map(code.nodes.map((n) => [`${n.file}#${n.name}`, n.text]));
  for (const a of code.actions) if (a.constant) a.id = texts.get(resolveName(code.names, a.file, a.constant)) ?? null;
  const so = { tep: code.files.length, bang: tables.size, thaoTac: code.actions.length, thucThe: code.entities.length, dungCheo: 0, importThuMuc: 0 };

  // 1. hàm gọi hàm: ngược lớp, và vòng giữa các khoang
  const zones = new Map(), up = new Map();
  for (const n of code.nodes) {
    const a = zone.get(n.file);
    const targets = new Map();
    for (const [name, line] of n.refs) { const t = resolveName(code.names, n.file, name); if (t && t !== `${n.file}#${n.name}`) targets.set(t, line); }
    for (const l of n.loads) { const t = code.resolveFile(n.file, l.spec); if (t) targets.set(`${t}#(nạp tệp)`, l.line); }
    for (const [t, line] of targets) callUp(n, a, t, line);
  }
  for (const [file, scope] of code.names) for (const l of scope.loads) callUp({ file, name: '(nạp tệp)' }, zone.get(file), `${l.target}#(nạp tệp)`, l.line);
  function callUp(n, a, target, line) {
    const [file, name] = target.split('#'), b = zone.get(file);
    if (!a || !b || a === b || assembles(n.file)) return;
    so.dungCheo++; link(zones, a, b);
    if (level.get(b) <= level.get(a)) return;
    const at = `${n.file}:${line} ${n.name} → ${name}`;
    add('goiNguoc', `${n.file} → ${file}`, at);
    up.set(`${a} → ${b}`, [...(up.get(`${a} → ${b}`) ?? []), at]);
  }
  const zoneCycle = cycles(zones);
  for (const [pair, at] of up) {
    const [a, b] = pair.split(' → ');
    if (zoneCycle.has(a) && zoneCycle.get(a) === zoneCycle.get(b)) add('vong', `khoang ${pair}`, `vòng ${[a, ...pathBetween(zones, b, a)].join(' → ')}; tại ${at.slice(0, 3).join('; ')}`);
  }

  // 2. vòng giữa các thư mục. Vòng nào cũng có ít nhất một cạnh không đi xuống lớp dưới: khoá đúng các cạnh đó.
  const places = new Map(), edges = new Map();
  for (const i of code.imports) {
    const a = place(i.from), b = place(i.to);
    if (a === b || i.typeOnly || assembles(i.from) || assembles(i.to)) continue;
    if (posix.dirname(i.from) !== posix.dirname(i.to)) so.importThuMuc++;
    link(places, a, b);
    if (level.get(zone.get(i.to)) >= level.get(zone.get(i.from))) edges.set(`${a} → ${b}`, [...(edges.get(`${a} → ${b}`) ?? []), `${i.from}:${i.line}`]);
  }
  const placeCycle = cycles(places);
  for (const [pair, at] of edges) {
    const [a, b] = pair.split(' → ');
    if (placeCycle.has(a) && placeCycle.get(a) === placeCycle.get(b)) add('vong', `thư mục ${pair}`, `vòng ${[a, ...pathBetween(places, b, a)].map(short).join(' → ')}; tại ${at.slice(0, 3).join('; ')}`);
  }
  so.thuMucTrongVong = [...placeCycle.keys()].filter((p) => !p.endsWith('.ts')).length;
  so.khoangTrongVong = zoneCycle.size;

  // 3. bảng: ghi chéo, đọc chéo, nhiều nơi ghi, ghi thẳng bảng của lõi
  const writers = new Map();
  for (const n of code.nodes) {
    const a = zone.get(n.file), at = `${n.file}:${n.line} ${n.name}`;
    for (const t of n.writes) {
      if (!tables.has(t)) { if (!code.entities.some((e) => e.table === t)) add('ghiBangLoi', `${n.file} → ${t}`, at); continue; }
      if (chu.bang[t] && a !== chu.bang[t]) add('ghiCheo', `${n.file} → ${t}`, at);
      if (!writers.has(t)) writers.set(t, new Map());
      const p = posix.dirname(n.file);
      writers.get(t).set(p, [...(writers.get(t).get(p) ?? []), at]);
    }
    if (a !== 'bao-cao' && !assembles(n.file)) for (const t of n.reads) if (chu.bang[t] && a !== chu.bang[t]) add('docCheo', `${n.file} → ${t}`, at);
    for (let i = 0; i < n.dynamic; i++) add('bangGhepDong', n.file, at);
  }
  for (const [t, m] of writers) if (m.size > 1) for (const [p, at] of m) add('nhieuNoiGhi', `${t} ← ${p}`, at.join('; '));
  so.bangNhieuNoiGhi = [...writers.values()].filter((m) => m.size > 1).length;

  return { no, so, thieuChu: ownerErrors(chu, code, tables, zone, level) };
}

function ownerErrors(chu, code, tables, zone, level) {
  const out = [];
  const bad = (where, why) => out.push(`${where} — ${why}`);
  const fix = 'khai khoang chủ ở tests/conformance/phu-thuoc/chu-so-huu.json';
  for (const [f, k] of zone) if (!k) bad(f, `tệp chưa thuộc khoang nào; ${fix} › ma`);
  for (const [t, f] of tables) if (!chu.bang[t]) bad(`${f} bảng ${t}`, `bảng chưa có chủ; ${fix} › bang`);
  for (const a of code.actions) {
    if (!a.id) bad(`${a.file}:${a.line}`, 'không đọc được mã thao tác nên không kiểm được chủ; viết id: \'kiot.…\' hoặc một hằng chuỗi');
    else if (!ownerOfAction(chu, a.id)) bad(`${a.file}:${a.line} thao tác ${a.id}`, `chưa có chủ; ${fix} › thaoTac`);
  }
  for (const e of code.entities) if (!e.key || !e.table) bad(`${e.file}:${e.line}`, 'thực thể phải viết thẳng key và storage.table thành chuỗi'); else if (!chu.thucThe[e.key]) bad(`${e.file}:${e.line} thực thể ${e.key}`, `chưa có chủ; ${fix} › thucThe`);
  // dòng khai thừa: để lại thì mã mới trùng tên sẽ mang chủ cũ mà không ai xem
  const ids = new Set(code.actions.map((a) => a.id)), keys = new Set(code.entities.map((e) => e.key));
  const stale = (part, has) => { for (const k of Object.keys(chu[part])) if (!has(k)) bad(`chu-so-huu.json › ${part} › ${k}`, 'không còn trong mã; xoá dòng khai'); };
  stale('bang', (k) => tables.has(k)); stale('thaoTac', (k) => ids.has(k)); stale('thucThe', (k) => keys.has(k));
  stale('ma', (k) => code.files.some((f) => f === k || (k.endsWith('/') && f.startsWith(k))));
  for (const part of ['ma', 'bang', 'thaoTac', 'thucThe']) for (const [k, z] of Object.entries(chu[part])) if (!level.has(z)) bad(`chu-so-huu.json › ${part} › ${k}`, `khoang lạ "${z}"; khoang phải có trong lop`);
  return out;
}
