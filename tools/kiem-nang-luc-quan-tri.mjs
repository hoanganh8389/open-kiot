// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 11:15 AM Johnny Chu - Chu Hoàng Anh] P9-0 — kiểm danh sách năng lực quản trị cửa hàng phủ hết bề mặt nguồn (be-mat.jsonl, ham.jsonl), rồi sinh tổng hợp.
//   node tools/kiem-nang-luc-quan-tri.mjs            kiểm + in tổng hợp, thoát 1 khi còn lỗi
//   node tools/kiem-nang-luc-quan-tri.mjs --write    kiểm, không còn lỗi thì ghi backend-parity-summary.json và BACKEND-PARITY.md
//   node tools/kiem-nang-luc-quan-tri.mjs --lane L1  chỉ xét mục của một lane
// [2027-01-01 05:06 PM Johnny Chu - Chu Hoàng Anh] P9-BC — "đã chạy" do bang-chung.mjs kết luận từ lượt chạy thật, không theo chữ gõ ở status hay số phần tử của evidence.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { taoNguCanh, xetBangChung } from './bang-chung.mjs';

const DIR = 'docs/phases/P9-QUAN-TRI-CUA-HANG/kiem-ke';
const OUT = 'docs/nghiem-thu';
const only = process.argv.includes('--lane') ? process.argv[process.argv.indexOf('--lane') + 1] : null;
const jsonl = (name) => readFileSync(join(DIR, name), 'utf8').split('\n').filter(Boolean).map((l, i) => {
  try { return JSON.parse(l); } catch (e) { throw new Error(`${name}:${i + 1} ${e.message}`); }
});

const DISPOSITIONS = ['REUSE_EXISTING', 'PORT', 'ADAPT_CORE', 'UPSTREAM_FIX', 'PROPOSE_NOT_APPLICABLE', 'SOURCE_BLOCKED'];
const LANES = ['L1', 'L2A', 'L2B', 'L3'];
const STATUS = ['CHUA_LAM', 'CO_MA', 'DA_CHAY', 'DA_NGHIEM_THU'];
const meta = JSON.parse(readFileSync(join(DIR, 'meta.json'), 'utf8'));
const laneOf = JSON.parse(readFileSync(join(DIR, 'phan-lane.json'), 'utf8'));
const surface = jsonl('be-mat.jsonl');
const functions = jsonl('ham.jsonl');
const caps = readdirSync(DIR).filter((f) => /^nang-luc-.*\.jsonl$/.test(f)).flatMap((f) => jsonl(f).map((c) => ({ ...c, _file: f })));

const errors = [];
const surfaceIds = new Set(surface.map((s) => s.id));
const fileSet = new Set(functions.map((f) => f.source[0].replace(/:\d+$/, '')));
const coveredBy = new Map();
const filesBy = new Map();
const ids = new Set();
for (const c of caps) {
  const at = `${c._file} ${c.id}`;
  if (ids.has(c.id)) errors.push(`${at}: trùng mã`);
  ids.add(c.id);
  for (const k of ['id', 'lane', 'group', 'name', 'behavior', 'disposition', 'reason', 'status']) if (!c[k]) errors.push(`${at}: thiếu ${k}`);
  if (!LANES.includes(c.lane)) errors.push(`${at}: lane lạ ${c.lane}`);
  if (!DISPOSITIONS.includes(c.disposition)) errors.push(`${at}: disposition lạ ${c.disposition}`);
  if (!STATUS.includes(c.status)) errors.push(`${at}: status lạ ${c.status}`);
  if (!c.source?.length) errors.push(`${at}: thiếu source`);
  if (c.disposition === 'REUSE_EXISTING' && !c.target?.exists?.length) errors.push(`${at}: REUSE_EXISTING phải chỉ ra mã đã có ở target.exists`);
  for (const p of c.target?.exists ?? []) if (/^(apps|modules|packages|db)\//.test(p) && !existsSync(p.replace(/:\d+(-\d+)?$/, ''))) errors.push(`${at}: target.exists không có tệp ${p}`);
  if (['PORT', 'ADAPT_CORE', 'UPSTREAM_FIX'].includes(c.disposition) && !c.tests?.target) errors.push(`${at}: thiếu tests.target`);
  for (const s of c.surface ?? []) {
    if (!surfaceIds.has(s)) errors.push(`${at}: surface không có trong kiểm kê: ${s}`);
    coveredBy.set(s, [...(coveredBy.get(s) ?? []), c.id]);
  }
  for (const f of c.files ?? []) {
    if (!fileSet.has(f)) errors.push(`${at}: files không có hàm nào hoặc sai đường dẫn: ${f}`);
    filesBy.set(f, [...(filesBy.get(f) ?? []), c.id]);
  }
}
for (const c of caps) for (const d of c.depends ?? []) if (/^QTCH-/.test(d) && !ids.has(d) && !only) errors.push(`${c._file} ${c.id}: depends tới mã không có ${d}`);

// Ô trống của mục chưa ai nhận là đã chạy thì không in; mọi trường hợp khác nêu lý do.
const nguCanh = taoNguCanh();
const ketLuan = new Map(caps.map((c) => [c, xetBangChung(c, nguCanh)]));
const chuaTinh = [];
for (const [c, k] of ketLuan) {
  if (k.ketQua === 'PASS' || (k.lyDo === 'EVIDENCE_EMPTY' && !/^DA_/.test(c.status) && !c.evidence?.length)) continue;
  (k.loi ? errors : chuaTinh).push(`${c._file} ${c.id}: bằng chứng ${k.ketQua} ${k.lyDo} — ${k.chu}`);
}

const inScope = (id) => !only || laneOf.surface[id] === only;
const missingSurface = surface.filter((s) => inScope(s.id) && !coveredBy.has(s.id)).map((s) => s.id);
const missingFiles = [...fileSet].filter((f) => (!only || laneOf.files[f] === only) && !filesBy.has(f));
for (const s of surface) if (!laneOf.surface[s.id]) errors.push(`phan-lane.json: chưa gán lane ${s.id}`);
for (const f of fileSet) if (!laneOf.files[f]) errors.push(`phan-lane.json: chưa gán lane tệp ${f}`);

const shown = only ? caps.filter((c) => c.lane === only) : caps;
const tally = (list, key) => Object.fromEntries([...new Set(list.map((c) => c[key]))].sort().map((v) => [v, list.filter((c) => c[key] === v).length]));
// Mẫu số gồm cả mục thiếu nguồn và mục đề xuất bỏ: chỉ trừ mục đã có người duyệt ghi ở `owner_approved`.
const dropped = (c) => c.disposition === 'PROPOSE_NOT_APPLICABLE' && Boolean(c.owner_approved);
const applicable = shown.filter((c) => !dropped(c));
const toBuild = shown.filter((c) => !['PROPOSE_NOT_APPLICABLE', 'SOURCE_BLOCKED'].includes(c.disposition));
const ran = (c) => ketLuan.get(c).ketQua === 'PASS';
const fnMapped = functions.filter((f) => filesBy.has(f.source[0].replace(/:\d+$/, ''))).length;
const summary = {
  schema: 'kiot_backend_parity_summary@1',
  source: { repo: meta.repo, sha: meta.sha },
  census: { surface_total: surface.length, surface_mapped: surface.length - surface.filter((s) => !coveredBy.has(s.id)).length, functions_total: functions.length, functions_mapped_by_file: fnMapped },
  capabilities: { total: shown.length, by_disposition: tally(shown, 'disposition'), by_lane: tally(shown, 'lane'), by_status: tally(shown, 'status') },
  parity: { applicable: applicable.length, to_build: toBuild.length, run_verified: applicable.filter(ran).length, source_blocked: shown.filter((c) => c.disposition === 'SOURCE_BLOCKED').length, exclusions_waiting_owner: shown.filter((c) => c.disposition === 'PROPOSE_NOT_APPLICABLE' && !dropped(c)).length },
  errors: errors.length,
  unmapped: { surface: missingSurface.length, files: missingFiles.length },
};
console.log(JSON.stringify(summary, null, 2));
for (const e of errors.slice(0, 60)) console.error(`LỖI ${e}`);
for (const e of chuaTinh.slice(0, 60)) console.error(`CHƯA TÍNH ${e}`);
for (const s of missingSurface.slice(0, 80)) console.error(`CHƯA PHỦ ${s}`);
for (const f of missingFiles.slice(0, 60)) console.error(`CHƯA PHỦ TỆP ${f}`);
const bad = errors.length + missingSurface.length + missingFiles.length;

if (process.argv.includes('--write') && !only && !bad) {
  writeFileSync(join(OUT, 'backend-parity-summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
  const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : '—');
  const groups = [...new Set(caps.map((c) => `${c.lane}|${c.group}`))].sort();
  const rows = groups.map((g) => {
    const [lane, group] = g.split('|');
    const list = caps.filter((c) => c.lane === lane && c.group === group);
    const n = (d) => list.filter((c) => c.disposition === d).length || '';
    return `| ${lane} | ${group} | ${list.length} | ${DISPOSITIONS.map(n).join(' | ')} | ${list.filter(ran).length} |`;
  });
  writeFileSync(join(OUT, 'BACKEND-PARITY.md'), `# Bảng điểm quản trị cửa hàng (nguồn open-pos-backend)

<!-- Sinh bằng: node tools/kiem-nang-luc-quan-tri.mjs --write. Không sửa tay. -->

Nguồn \`${meta.repo}@${meta.sha.slice(0, 8)}\`. Bảng này **không** cộng vào [bảng điểm máy bán](POS-PARITY.md): hai nguồn khác nhau.

| Chỉ số | Kết quả |
|---|---|
| Bề mặt nguồn đã gán năng lực | ${summary.census.surface_mapped} / ${summary.census.surface_total} (${pct(summary.census.surface_mapped, summary.census.surface_total)}) |
| Hàm nguồn đã gán, tính theo tệp | ${fnMapped} / ${functions.length} (${pct(fnMapped, functions.length)}) |
| Năng lực tính vào mẫu số | ${applicable.length} |
| Trong đó đã xếp việc phải làm | ${toBuild.length} |
| Năng lực đã chạy có bằng chứng | **${summary.parity.run_verified} / ${applicable.length} (${pct(summary.parity.run_verified, applicable.length)})** |
| Thiếu mã nguồn để đối chiếu (vẫn tính vào mẫu số) | ${summary.parity.source_blocked} |
| Đề xuất bỏ, chờ chủ dự án duyệt (vẫn tính vào mẫu số) | ${summary.parity.exclusions_waiting_owner} |

"Đã gán" nghĩa là đã có dòng năng lực và cách xử lý, chưa phải đã chuyển. \`REUSE_EXISTING\` cũng chỉ được tính điểm khi có lượt chạy đối chiếu với nguồn này.

| Lane | Nhóm | Năng lực | ${DISPOSITIONS.map((d) => `\`${d}\``).join(' | ')} | Đã chạy |
|---|---|---:|${DISPOSITIONS.map(() => '---:').join('|')}|---:|
${rows.join('\n')}
`);
}
process.exit(bad ? 1 : 0);
