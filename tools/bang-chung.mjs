// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 05:06 PM Johnny Chu - Chu Hoàng Anh] P9-BC — xét ô bằng chứng của một năng lực P9 (trang 61, mục 4): mở lượt chạy, kiểm bằng verifyRunDir của lõi, tự kết luận.
//   Người làm chỉ ghi { run_id, scenario_id }. Sai ở luật nào dừng ở đó và nêu lý do; lỗi giữa chừng là UNKNOWN, không bao giờ là PASS.
//   Đã có: bước 1–4 (G01–G06, G11, G23). Bước 5–8 (phiếu ca, hết hạn, mức tin) thuộc BC-3, BC-4: chưa có thì luật cuối giữ kết quả ở UNKNOWN.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LEAKS, RUN_ID_RE, verifyRunDir } from '@bizcity/testing/evidence';

const RUNS = 'docs/trust/bien-nhan/runs';
const ra = (ketQua, lyDo, loi, chu) => ({ ketQua, lyDo, loi, chu });
const laWeb = (v) => typeof v === 'string' && /^https?:\/\//i.test(v.trim());

/** Đọc git một lần cho cả lượt kiểm; chỉ gọi khi có ô bằng chứng cần tới. */
export function taoNguCanh(goc = process.cwd()) {
  const git = (...a) => spawnSync('git', ['-C', goc, ...a], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true });
  const doc = (...a) => { const r = git(...a); if (r.status !== 0) throw new Error(`git ${a[0]} không chạy được`); return r.stdout.trim(); };
  let lichSu; let main; const daXet = new Map();
  return {
    goc,
    /** Mọi bản nội dung mà manifest của lượt từng có trong git. Lấy cả nhánh đã gộp và thay đổi nằm ngay trong commit gộp. */
    banManifest(id) {
      if (!lichSu) {
        if (doc('rev-parse', '--is-shallow-repository') === 'true') throw new Error('bản tải git thiếu lịch sử, chạy git fetch --unshallow');
        lichSu = new Map();
        const log = doc('log', '--full-history', '-c', '--raw', '--no-abbrev', '--no-renames', '--format=', '--', `${RUNS}/*/manifest.json`);
        for (const dong of log.split('\n')) {
          const m = /^(:+)(.+?)\t.*\/([^/]+)\/manifest\.json$/.exec(dong);
          if (!m) continue;
          const blob = m[2].trim().split(' ')[2 * m[1].length + 1]; // n cha: n+1 chế độ tệp, rồi n+1 mã nội dung, mã cuối là bản sau commit
          if (!/^0+$/.test(blob)) lichSu.set(m[3], (lichSu.get(m[3]) ?? new Set()).add(blob));
        }
      }
      return lichSu.get(id) ?? new Set();
    },
    thuocMain(commit) {
      main ??= ['origin/main', 'main'].find((r) => git('rev-parse', '-q', '--verify', `${r}^{commit}`).status === 0);
      if (!main) throw new Error('không thấy nhánh main');
      if (!daXet.has(commit)) daXet.set(commit, git('merge-base', '--is-ancestor', commit, main).status === 0);
      return daXet.get(commit);
    },
  };
}

const maBlob = (chu) => createHash('sha1').update(`blob ${Buffer.byteLength(chu)}\0`).update(chu).digest('hex');
const moiChuoi = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [k, ...moiChuoi(x)]) : []);

/** Tệp JSON kèm theo lượt (phiếu ca nằm trong số này): nội dung thô và bản đã đọc. */
function tepJson({ dir, luot }) {
  return (luot.manifest?.artifacts ?? []).filter((a) => a.path.endsWith('.json') && existsSync(join(dir, a.path))).map((a) => {
    const tho = readFileSync(join(dir, a.path), 'utf8');
    try { return { path: a.path, tho, gia: JSON.parse(tho) }; } catch { return { path: a.path, tho, gia: null }; }
  });
}

/** output.log là tệp riêng tư, không vào repo công khai. Thiếu đúng nó thì bỏ qua, miễn junit.xml hoặc phiếu ca còn nguyên (trang 61, mục 7). */
function thieuNhatKyRieng(c, p) {
  const ds = c.luot.manifest?.artifacts ?? [];
  const log = ds.find((a) => a.path === 'artifacts/output.log');
  const conBangChung = ds.some((a) => a.path === 'artifacts/junit.xml') || tepJson(c).some((t) => t.gia?.schema === 'kiot_scenario_result@1');
  return p.code === 'ARTIFACT_UNAVAILABLE' && p.message.startsWith('artifacts/output.log:') && log?.visibility === 'private' && conBangChung;
}

const KET_QUA_LUOT = { FAIL: 'FAIL', SKIPPED: 'NOT_RUN', BLOCKED: 'BLOCKED' };

/** Các luật theo thứ tự xét. Mỗi luật nhận { noi, dir, luot } và ngữ cảnh, trả null khi qua. */
export const LUAT = [
  ['EVIDENCE_EMPTY', (c) => (c.noi === undefined ? ra('NOT_RUN', 'EVIDENCE_EMPTY', false, 'ô bằng chứng trống') : null)],
  ['EVIDENCE_NOT_A_RUN', ({ noi }) => {
    if (laWeb(noi) || laWeb(noi?.run_id)) return ra('UNKNOWN', 'NOT_FOUND', true, 'địa chỉ web không phải lượt chạy trong repo');
    const dung = typeof noi?.run_id === 'string' && RUN_ID_RE.test(noi.run_id) && typeof noi.scenario_id === 'string' && noi.scenario_id.trim();
    return dung ? null : ra('UNKNOWN', 'EVIDENCE_NOT_A_RUN', true, 'phải là { run_id, scenario_id } trỏ tới một lượt chạy');
  }],
  ['NOT_FOUND', ({ noi, dir }) => (existsSync(dir) ? null : ra('UNKNOWN', 'NOT_FOUND', true, `không có lượt ${noi.run_id} trong ${RUNS}`))],
  ['LOI_LOI', (c) => { // lõi nói gì báo nấy; lỗi đứng trước thiếu tệp
    const ds = c.luot.problems.filter((p) => p.level !== 'warn' && !thieuNhatKyRieng(c, p));
    const p = ds.find((x) => x.level === 'error') ?? ds[0];
    return p ? ra('UNKNOWN', p.code === 'INVALID_MANIFEST' ? /^R-VR-\d+/.exec(p.message)?.[0] ?? p.code : p.code, p.level === 'error', p.message) : null;
  }],
  ['R-VR-9', (c) => { // lõi chỉ soát biên nhận; tệp kèm Kiot soát bằng cùng danh sách mẫu. Không in lại chuỗi bị lộ.
    for (const t of tepJson(c)) for (const [mau, ten] of LEAKS) if ([t.tho, ...moiChuoi(t.gia)].some((s) => mau.test(s))) return ra('UNKNOWN', 'R-VR-9', true, `${t.path}: ${ten}`);
    return null;
  }],
  ['MANIFEST_MODIFIED', ({ noi, luot }, nc) => {
    const ban = nc.banManifest(noi.run_id);
    if (!ban.size) return ra('UNKNOWN', 'RECEIPT_NOT_IN_GIT', false, 'biên nhận chưa được commit');
    return ban.size === 1 && ban.has(maBlob(luot.manifestText)) ? null : ra('UNKNOWN', 'MANIFEST_MODIFIED', true, 'biên nhận bị sửa sau khi nộp');
  }],
  ['RUN_NOT_PASS', ({ luot: { manifest: m } }) => (m.status === 'PASS' ? null : ra(KET_QUA_LUOT[m.status] ?? 'UNKNOWN', 'RUN_NOT_PASS', false, `lượt ghi ${m.status}`))],
  ['DIRTY', ({ luot }) => (luot.manifest.source?.dirty === false ? null : ra('UNKNOWN', 'DIRTY', true, 'cây mã lúc chạy chưa sạch, hoặc không rõ'))],
  ['WRONG_COMMIT', ({ luot }, nc) => (nc.thuocMain(luot.manifest.source.commit) ? null : ra('UNKNOWN', 'WRONG_COMMIT', true, 'commit của lượt không thuộc main'))],
  // BC-3, BC-4 thay luật này bằng bước 5–8. Bỏ nó mà chưa có bước 5–8 thì G07–G22 lại được nhận.
  ['CASE_NOT_CHECKED', () => ra('UNKNOWN', 'CASE_NOT_CHECKED', false, 'biên nhận hợp lệ, nhưng chưa có luật xét phiếu ca, hạn và mức tin (BC-3, BC-4)')],
];

function xetMot(noi, nc, boLuat) {
  try {
    const dir = join(nc.goc, RUNS, String(noi?.run_id));
    const c = { noi, dir, get luot() { return (this._luot ??= verifyRunDir(dir, noi.run_id)); } };
    for (const [ma, kiem] of LUAT) { const r = ma === boLuat ? null : kiem(c, nc); if (r) return r; }
    return ra('PASS', null, false, '');
  } catch (e) { return ra('UNKNOWN', 'CHECKER_ERROR', true, e.message); }
}

/**
 * Kết luận cho một năng lực: PASS khi mọi dòng nối đều PASS; không thì trả lý do nặng nhất (lỗi trước, rồi tới dòng đầu tiên chưa đạt).
 * @param boLuat chỉ cho ca thử "tắt luật" ở tests/conformance/bang-chung: bỏ một luật để biết ca thử có tác dụng
 */
export function xetBangChung(nangLuc, nc, boLuat) {
  const ds = [].concat(nangLuc.evidence ?? []).filter((v) => v !== null && !(typeof v === 'string' && !v.trim()));
  const kq = (ds.length ? ds : [undefined]).map((noi) => xetMot(noi, nc, boLuat));
  return kq.find((r) => r.loi) ?? kq.find((r) => r.ketQua !== 'PASS') ?? kq[0];
}
