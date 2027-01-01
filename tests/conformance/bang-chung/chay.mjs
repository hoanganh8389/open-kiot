#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 05:02 PM Johnny Chu - Chu Hoàng Anh] P9-BC — chạy công cụ P9 trên từng ca thử phá, từ ngoài vào (tiến trình riêng, đọc đầu ra), nên so được công cụ cũ với công cụ mới.
//   node tests/conformance/bang-chung/chay.mjs [--cong-cu <tệp>]   in từng ca, thoát 1 khi có ca trượt
//   Ca có `cho` là luật của PR sau: in "CHƯA LÀM", chỉ đòi công cụ không cho điểm. Ca đó ra đúng kết quả mong đợi thì trượt, để người sửa gỡ dấu `cho`.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CA } from './ca-thu-pha.mjs';
import { LUAT, taoNguCanh, xetBangChung } from '../../../tools/bang-chung.mjs';
import { dungMau, envSach } from './dung-mau.mjs';

const CONG_CU = resolve(fileURLToPath(import.meta.url), '../../../../tools/kiem-nang-luc-quan-tri.mjs');
const DONG = /^(LỖI|CHƯA TÍNH) \S+ (QTCH-\S+): bằng chứng ([A-Z_]+) ([\w-]+)/gm;

/**
 * Chạy công cụ một lần trên repo mẫu. Năng lực nào không có dòng "bằng chứng …" thì coi là công cụ đã nhận;
 * công cụ không báo lỗi nào thì ghi được BACKEND-PARITY.md, khi đó lấy cột "Đã chạy" của từng nhóm (mỗi ca một nhóm).
 */
function chayCongCu(congCu, goc) {
  const r = spawnSync(process.execPath, [congCu, '--write'], { cwd: goc, env: envSach(), encoding: 'utf8', timeout: 60_000 });
  let tongHop = null;
  try { tongHop = JSON.parse(r.stdout); } catch { throw new Error(`công cụ không in tổng hợp (thoát ${r.status}): ${r.stderr.slice(0, 400)}`); }
  const bang = join(goc, 'docs/nghiem-thu/BACKEND-PARITY.md');
  const cot = existsSync(bang) ? new Map([...readFileSync(bang, 'utf8').matchAll(/^\| L1 \| (G\w+) \|.*\| (\d+) \|$/gm)].map((m) => [m[1], Number(m[2])])) : null;
  return { thoat: r.status, tongHop, cot, dong: [...r.stderr.matchAll(DONG)].map(([, muc, id, ketQua, lyDo]) => ({ id, loi: muc === 'LỖI', ketQua, lyDo })) };
}

function cham({ ca, nangLuc }, r) {
  const dong = r.dong.filter((d) => nangLuc.some((c) => c.id === d.id));
  const tinh = r.cot ? r.cot.get(ca.ma) > 0 : dong.length < nangLuc.length;
  const ok = ca.mong.ketQua === 'PASS' ? tinh && !dong.length : !tinh && dong.some((d) => d.ketQua === ca.mong.ketQua && d.lyDo === ca.mong.lyDo && d.loi === ca.mong.loi);
  const ra = `${tinh ? 'TÍNH LÀ ĐÃ CHẠY' : 'không tính'}, ${dong.map((d) => `${d.ketQua} ${d.lyDo}${d.loi ? ' (lỗi)' : ''}`).join(' + ') || 'không nêu lý do'}`;
  const mong = `mong ${ca.mong.ketQua} ${ca.mong.lyDo ?? ''}`.trim();
  if (!ca.cho) return { ...ca, kq: ok ? 'ĐẠT' : 'TRƯỢT', ghiChu: ok ? ra : `${mong}; ra: ${ra}` };
  if (ok) return { ...ca, kq: 'TRƯỢT', ghiChu: `đã ra đúng kết quả, gỡ dấu chờ ${ca.cho}; ra: ${ra}` };
  return { ...ca, kq: tinh ? 'TRƯỢT' : 'CHƯA LÀM', ghiChu: `chờ ${ca.cho}; ${mong}; ra: ${ra}` };
}

// [2027-01-01 05:06 PM Johnny Chu - Chu Hoàng Anh] P9-BC — tắt từng luật: phải có ca đổi kết quả, nếu không thì bộ ca không canh được luật đó. Tắt luật giữ chỗ BC-3 thì G00 phải ra PASS.
function tatTungLuat(goc, ds) {
  const nc = taoNguCanh(goc);
  return LUAT.map(([luat]) => {
    const doi = ds.filter(({ ca, nangLuc }) => !ca.cho && nangLuc.every((c) => { const k = xetBangChung(c, nc, luat); return k.lyDo !== ca.mong.lyDo; })).map((d) => d.ca.ma);
    const ok = luat === 'CASE_NOT_CHECKED' ? xetBangChung(ds.find((d) => d.ca.ma === 'G00').nangLuc[0], nc, luat).ketQua === 'PASS' : doi.length > 0;
    return { ma: 'TAT', ten: `tắt luật ${luat} thì bộ ca phải đỏ`, kq: ok ? 'ĐẠT' : 'TRƯỢT', ghiChu: `đổi kết quả: ${doi.join(' ') || 'không ca nào'}` };
  });
}

// [2027-01-01 05:21 PM Johnny Chu - Chu Hoàng Anh] P9-BC — lượt hợp lệ nhưng bộ kiểm hỏng giữa chừng (git không đọc được): phải là UNKNOWN kèm lỗi, không bao giờ PASS.
function boKiemHong(goc, ds) {
  const nc = { ...taoNguCanh(goc), banManifest() { throw new Error('git hỏng (ca mẫu)'); } };
  const k = xetBangChung(ds.find((d) => d.ca.ma === 'G00').nangLuc[0], nc, 'CASE_NOT_CHECKED');
  return { ma: 'HONG', ten: 'bộ kiểm hỏng giữa chừng thì không có PASS', kq: k.ketQua === 'UNKNOWN' && k.lyDo === 'CHECKER_ERROR' && k.loi ? 'ĐẠT' : 'TRƯỢT', ghiChu: `${k.ketQua} ${k.lyDo}` };
}

/** Dựng repo mẫu, chạy công cụ, chấm từng ca; rồi kiểm số tổng khớp với từng dòng và tắt từng luật. */
export function chayCaThuPha(congCu = CONG_CU) {
  const { goc, ds, don } = dungMau(CA);
  try {
    const r = chayCongCu(congCu, goc);
    const kq = ds.map((d) => cham(d, r)).sort((a, b) => a.ma.localeCompare(b.ma));
    const loi = r.dong.filter((d) => d.loi).length;
    const khop = r.tongHop.errors === loi && (r.thoat !== 0) === loi > 0;
    return [...kq, ...tatTungLuat(goc, ds), boKiemHong(goc, ds), { ma: 'TONG', ten: 'số lỗi trong tổng hợp và mã thoát khớp với các dòng LỖI', kq: khop ? 'ĐẠT' : 'TRƯỢT', ghiChu: `run_verified ${r.tongHop.parity.run_verified}, applicable ${r.tongHop.parity.applicable}, lỗi ${r.tongHop.errors}, thoát ${r.thoat}` }];
  } finally { don(); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--cong-cu');
  const kq = chayCaThuPha(i > 0 ? resolve(process.argv[i + 1]) : undefined);
  for (const c of kq) console.log(`${c.kq.padEnd(8)}  ${c.ma.padEnd(4)}  ${c.ten} — ${c.ghiChu}`);
  const dem = (k) => kq.filter((c) => c.kq === k).length;
  console.log(`\nđạt ${dem('ĐẠT')} · trượt ${dem('TRƯỢT')} · chưa làm ${dem('CHƯA LÀM')} (chưa làm không phải là đạt)`);
  process.exit(dem('TRƯỢT') ? 1 : 0);
}
