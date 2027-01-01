// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 05:02 PM Johnny Chu - Chu Hoàng Anh] P9-BC — dựng một repo git tạm có kiểm kê tối thiểu và một sổ biên nhận; mỗi ca thử phá là một năng lực có mã ca riêng. Không đụng repo thật.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAU = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'bang-chung');
const doc = (ten) => JSON.parse(readFileSync(join(MAU, ten), 'utf8'));
const mauBienNhan = doc('bien-nhan.json'); const mauPhieu = doc('phieu-ca.json'); const mauNangLuc = doc('nang-luc.json');
export const RUNS = 'docs/trust/bien-nhan/runs';
const KE = 'docs/phases/P9-QUAN-TRI-CUA-HANG/kiem-ke';
const bam = (d) => `sha256:${createHash('sha256').update(d).digest('hex')}`;
const laObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const de = (goc, them = {}) => Object.fromEntries([...new Set([...Object.keys(goc), ...Object.keys(them)])].map((k) => [k, !(k in them) ? goc[k] : laObj(goc[k]) && laObj(them[k]) ? de(goc[k], them[k]) : them[k]]));
const ghi = (tep, noiDung) => { mkdirSync(dirname(tep), { recursive: true }); writeFileSync(tep, noiDung); };
const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
/** Bỏ biến GIT_* của tiến trình cha (hook đặt GIT_DIR) để git không trỏ nhầm về repo thật. */
export const envSach = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));

const junit = (boQua) => `<?xml version="1.0" encoding="utf-8"?>
<testsuites><testsuite name="apps/api/test/ca-mau.test.ts" tests="2" failures="0" skipped="${boQua ? 1 : 0}">
<testcase classname="ca mẫu" name="mở đúng cửa hàng của mình"/>
<testcase classname="ca mẫu" name="${mauPhieu.test.name}">${boQua ? '<skipped/>' : ''}</testcase>
</testsuite></testsuites>
`;

/** Ghi một lượt; trả mã lượt và thư mục. */
function ghiLuot(goc, ca, moc, so, idCa) {
  const batDau = new Date(Date.now() - (ca.gioTruoc ?? 5) * 3_600_000);
  const run_id = `${batDau.toISOString().replace(/[-:.]/g, '')}-${createHash('sha256').update(`${ca.ma}#${so}`).digest('hex').slice(0, 16)}`;
  const luot = join(goc, RUNS, run_id);
  const tep = ca.tep ?? { 'junit.xml': junit(ca.boQua), 'output.log': null, 'scenario.json': json(de({ ...mauPhieu, scenario_id: idCa }, ca.phieu)) };
  const artifacts = Object.entries(tep).map(([ten, nd]) => {
    if (nd !== null) ghi(join(luot, 'artifacts', ten), nd);
    const loai = { xml: 'application/xml', json: 'application/json', png: 'image/png', log: 'text/plain' }[ten.split('.').pop()];
    return { path: `artifacts/${ten}`, media_type: loai, sha256: bam(nd ?? 'nhật ký'), bytes: Buffer.byteLength(nd ?? 'nhật ký'), visibility: 'private', availability: 'present' };
  });
  const ketThuc = new Date(batDau.getTime() + mauBienNhan.duration_ms);
  ghi(join(luot, 'manifest.json'), json(de({ ...mauBienNhan, run_id, started_at: batDau.toISOString(), finished_at: ketThuc.toISOString(), artifacts, source: { ...mauBienNhan.source, commit: moc[ca.moc ?? 'main'] } }, ca.bienNhan)));
  return { run_id, luot };
}

function ghiCa(goc, ca, moc, so) {
  const id = `QTCH-L1-${901 + so}`;
  const idCa = `${id}#cua-hang-khac-bi-chan`;
  const { run_id, luot } = ghiLuot(goc, ca, moc, 0, idCa);
  if (ca.luotThem) ghiLuot(goc, { ma: ca.ma, ...ca.luotThem }, moc, 1, idCa);
  const noi = ca.noi ?? ((ma) => [{ run_id: ma, scenario_id: idCa }]);
  const scenarios = [{ ...mauNangLuc.scenarios[0], id: idCa, ...ca.canCa }];
  const nangLuc = { ...mauNangLuc, id, group: ca.ma, scenarios, ...ca.nangLuc, evidence: noi(run_id, idCa) };
  const ds = ca.nangLucThem ? [nangLuc, { ...nangLuc, id: `${id}-B`, ...ca.nangLucThem }] : [nangLuc];
  const suaTep = (ten, fn) => { const f = join(luot, ten); writeFileSync(f, fn(readFileSync(f, 'utf8'))); };
  return { ca, nangLuc: ds, tay: {
    xoaTep: (ten) => rmSync(join(luot, 'artifacts', ten)),
    suaTep: (ten, fn) => suaTep(`artifacts/${ten}`, fn),
    suaBienNhan: (fn) => suaTep('manifest.json', (t) => json(fn(JSON.parse(t)))),
  } };
}

function ghiKiemKe(goc, ds) {
  mkdirSync(join(goc, 'docs/nghiem-thu'), { recursive: true });
  ghi(join(goc, KE, 'meta.json'), json({ repo: 'mau/mau', sha: '0'.repeat(40) }));
  ghi(join(goc, KE, 'phan-lane.json'), json({ surface: { 'QT-MAN:mau': 'L1' }, files: { 'mau.php': 'L1' } }));
  ghi(join(goc, KE, 'be-mat.jsonl'), '{"id":"QT-MAN:mau"}\n');
  ghi(join(goc, KE, 'ham.jsonl'), '{"source":["mau.php:1"]}\n');
  ghi(join(goc, KE, 'nang-luc-L1.jsonl'), `${ds.flatMap((c) => c.nangLuc).map((c) => JSON.stringify(c)).join('\n')}\n`);
}

/** Dựng repo tạm cho mọi ca. Người gọi phải gọi don() khi xong. */
export function dungMau(danhSach) {
  const goc = mkdtempSync(join(tmpdir(), 'kiot-bang-chung-'));
  const env = envSach();
  const git = (...a) => execFileSync('git', ['-c', 'user.name=ca-mau', '-c', 'user.email=ca-mau@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', '-c', 'core.safecrlf=false', '-c', 'core.hooksPath=khong-co', '-c', 'gc.auto=0', ...a], { cwd: goc, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const nop = (loi) => { git('add', '-A'); git('commit', '-q', '--allow-empty', '-m', loi); return git('rev-parse', 'HEAD'); };
  const don = () => rmSync(goc, { recursive: true, force: true, maxRetries: 5 });
  try {
    git('init', '-q', '-b', 'main');
    ghi(join(goc, 'apps/api/src/mau.ts'), 'export const mau = 1;\n');
    const truocKhiSuaMa = nop('mã ban đầu');
    ghi(join(goc, 'apps/api/src/mau.ts'), 'export const mau = 2;\n');
    const moc = { truocKhiSuaMa, main: nop('sửa mã'), ngoaiMain: git('commit-tree', 'HEAD^{tree}', '-m', 'nhánh chưa gộp') };
    const ds = []; const them = (co) => danhSach.forEach((c, i) => { if (Boolean(c.khongNop) === co) ds.push(ghiCa(goc, c, moc, i)); });
    them(false);
    nop('nộp biên nhận');
    git('branch', 'nhanh-phu');
    for (const c of ds) c.ca.sauNop?.(c.tay);
    nop('sửa sau khi nộp');
    git('checkout', '-q', 'nhanh-phu'); git('commit', '-q', '--allow-empty', '-m', 'việc khác'); git('checkout', '-q', 'main');
    git('merge', '-q', '--no-ff', '--no-commit', 'nhanh-phu');
    for (const c of ds) c.ca.trongGop?.(c.tay);
    nop('gộp nhánh phụ');
    for (const c of ds) c.ca.chuaCommit?.(c.tay);
    them(true);
    ghiKiemKe(goc, ds);
    return { goc, ds, don };
  } catch (e) { don(); throw e; }
}
