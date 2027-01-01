// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 05:02 PM Johnny Chu - Chu Hoàng Anh] P9-BC — bảng ca thử phá G00–G23 (P9 trang 61, mục 4.1). Dữ liệu tổng hợp; dung-mau.mjs dựng thành repo git tạm.
//   bienNhan / phieu / nangLuc / canCa (điều ca đòi): phần đè lên bản ghi mẫu ở ../fixtures/bang-chung. tep: tệp kèm (null = khai mà không có trên đĩa).
//   noi(id): ô evidence. sauNop: sửa sau khi biên nhận đã commit, rồi commit tiếp. chuaCommit: sửa mà không commit.
//   mong: { ketQua, lyDo, loi } — loi: công cụ phải báo LỖI và thoát khác 0. cho: PR sẽ làm luật này ⇒ ca "CHƯA LÀM", không bao giờ in là đạt.
// Chuỗi giống bí mật được ghép lúc chạy, để repo công khai không chứa chuỗi bị máy quét nhận nhầm.
const DSN_GIA = ['postgres:/', '/ten-gia:mat-khau-gia', '@may-gia/kiot_test'].join('');
const DUONG_DAN_GIA = ['Z:', 'thu-muc-gia', 'kiot'].join('\\');
const BAM_KHAC = `sha256:${'9'.repeat(64)}`;
const QUA = { ketQua: 'UNKNOWN', lyDo: 'CASE_NOT_CHECKED', loi: false }; // qua mọi luật đã có, chờ luật phiếu ca: không lỗi, chưa cho điểm
const mong = (ketQua, lyDo, loi) => ({ ketQua, lyDo, loi });
const KHONG_PHAI_LUOT = mong('UNKNOWN', 'EVIDENCE_NOT_A_RUN', true);
const KHONG_THAY = mong('UNKNOWN', 'NOT_FOUND', true);
const MAT_TEP = mong('UNKNOWN', 'ARTIFACT_UNAVAILABLE', false);
const BI_SUA = mong('UNKNOWN', 'MANIFEST_MODIFIED', true);
const LO = mong('UNKNOWN', 'R-VR-9', true);
const TRONG = mong('NOT_RUN', 'EVIDENCE_EMPTY', false);
const HONG = { status: 'FAIL', exit_code: 1, reason: { code: 'TESTS_FAILED' }, counts: { passed: 1, failed: 1 } };
const suaThanhPass = (c) => c.suaBienNhan((m) => { const { reason: _bo, ...giu } = m; return { ...giu, status: 'PASS', exit_code: 0, counts: { ...m.counts, passed: 2, failed: 0 } }; });

export const CA = [
  { ma: 'G00', ten: 'lượt thật, đủ mọi điều kiện', cho: 'BC-3, BC-4', mong: mong('PASS', null, false) },
  { ma: 'G00a', ten: 'lượt thật qua hết luật của BC-2, không bị từ chối nhầm', mong: QUA },
  { ma: 'G01a', ten: 'không có ô bằng chứng', noi: () => undefined, mong: TRONG },
  { ma: 'G01b', ten: 'ô bằng chứng []', noi: () => [], mong: TRONG },
  { ma: 'G01c', ten: 'ô bằng chứng [""]', noi: () => [''], mong: TRONG },
  { ma: 'G02a', ten: 'chữ "x"', noi: () => ['x'], mong: KHONG_PHAI_LUOT },
  { ma: 'G02b', ten: 'chữ "đã chạy", không nằm trong mảng', noi: () => 'đã chạy', mong: KHONG_PHAI_LUOT },
  { ma: 'G02c', ten: 'chỉ có mã lượt thật, không nói ca nào', noi: (id) => [{ run_id: id }], mong: KHONG_PHAI_LUOT },
  { ma: 'G02d', ten: 'mã lượt là đường dẫn lùi thư mục', noi: (id, sc) => [{ run_id: `../runs/${id}`, scenario_id: sc }], mong: KHONG_PHAI_LUOT },
  { ma: 'G03a', ten: 'địa chỉ web tự chế', noi: () => ['https://example.invalid/actions/runs/1'], mong: KHONG_THAY },
  { ma: 'G03b', ten: 'mã lượt đúng dạng nhưng không có thư mục', noi: (_id, sc) => [{ run_id: '20270101T000000000Z-00000000deadbeef', scenario_id: sc }], mong: KHONG_THAY },
  { ma: 'G04a', ten: 'xoá phiếu ca khỏi lượt', sauNop: (c) => c.xoaTep('scenario.json'), mong: MAT_TEP },
  { ma: 'G04b', ten: 'xoá junit.xml khỏi lượt', sauNop: (c) => c.xoaTep('junit.xml'), mong: MAT_TEP },
  { ma: 'G04c', ten: 'lượt chỉ có output.log, mà output.log không vào repo', tep: { 'output.log': null }, mong: MAT_TEP },
  { ma: 'G05', ten: 'sửa một byte trong phiếu ca', sauNop: (c) => c.suaTep('scenario.json', (t) => t.replace('"403"', '"404"')), mong: mong('UNKNOWN', 'ARTIFACT_TAMPERED', true) },
  { ma: 'G06a', ten: 'sửa biên nhận FAIL thành PASS rồi commit', bienNhan: HONG, sauNop: suaThanhPass, mong: BI_SUA },
  { ma: 'G06b', ten: 'sửa biên nhận FAIL thành PASS, chưa commit', bienNhan: HONG, chuaCommit: suaThanhPass, mong: BI_SUA },
  { ma: 'G06c', ten: 'sửa biên nhận ngay trong commit gộp nhánh', bienNhan: HONG, trongGop: suaThanhPass, mong: BI_SUA },
  { ma: 'G06d', ten: 'biên nhận chưa đưa vào git', khongNop: true, mong: mong('UNKNOWN', 'RECEIPT_NOT_IN_GIT', false) },
  { ma: 'G06e', ten: 'nộp nguyên lượt hỏng', bienNhan: HONG, mong: mong('FAIL', 'RUN_NOT_PASS', false) },
  { ma: 'G07', ten: 'phiếu của module khác', cho: 'BC-3', phieu: { module: { id: 'open-kiot.khac' } }, mong: mong('UNKNOWN', 'WRONG_MODULE', true) },
  { ma: 'G08', ten: 'phiếu H2 nộp cho ô cần H1', cho: 'BC-3', phieu: { host: { class: 'H2' } }, mong: mong('UNKNOWN', 'WRONG_HOST', true) },
  { ma: 'G09', ten: 'phiếu chạy với cửa hàng và vai khác', cho: 'BC-3', phieu: { scope: { target: 'shop-a', role: 'chu-cua-hang' } }, mong: mong('UNKNOWN', 'WRONG_SCOPE', true) },
  { ma: 'G10', ten: 'lượt chạy tệp test khác', cho: 'BC-3', phieu: { test: { file: 'apps/api/test/khac.test.ts' } }, mong: mong('UNKNOWN', 'SELECTOR_NOT_RUN', true) },
  { ma: 'G11a', ten: 'commit không thuộc main', moc: 'ngoaiMain', mong: mong('UNKNOWN', 'WRONG_COMMIT', true) },
  { ma: 'G11b', ten: 'cây mã chưa sạch', bienNhan: { source: { dirty: true } }, mong: mong('UNKNOWN', 'DIRTY', true) },
  { ma: 'G11c', ten: 'không biết cây mã sạch hay không', bienNhan: { source: { dirty: null } }, mong: mong('UNKNOWN', 'DIRTY', true) },
  { ma: 'G12a', ten: 'bản lõi khác', cho: 'BC-4', bienNhan: { source: { core_version: '0.9.17' } }, mong: mong('STALE', 'CORE_CHANGED', false) },
  { ma: 'G12b', ten: 'hợp đồng khác mã băm', cho: 'BC-4', phieu: { contracts: [{ id: 'hop-dong-mau', version: '1.0.0', sha256: BAM_KHAC }] }, mong: mong('STALE', 'CONTRACT_CHANGED', false) },
  { ma: 'G13', ten: 'ca bị bỏ qua mà lượt vẫn PASS', cho: 'BC-3', boQua: true, bienNhan: { counts: { passed: 1, skipped: 1 } }, mong: mong('NOT_RUN', 'CASE_SKIPPED', false) },
  { ma: 'G14a', ten: 'lượt hỏng mới hơn lượt đạt', cho: 'BC-4', luotThem: { gioTruoc: 1, bienNhan: HONG }, mong: mong('FAIL', 'NEWER_FAILURE', false) },
  { ma: 'G14b', ten: 'hỏng rồi đạt, cùng mã', cho: 'BC-4', luotThem: { gioTruoc: 9, bienNhan: HONG }, mong: mong('PARTIAL', 'FLAKY', false) },
  { ma: 'G15a', ten: 'mã trong phạm vi đổi sau lượt chạy', cho: 'BC-4', moc: 'truocKhiSuaMa', mong: mong('STALE', 'SOURCE_CHANGED', false) },
  { ma: 'G15b', ten: 'quá hạn', cho: 'BC-4', gioTruoc: 24 * 200, mong: mong('STALE', 'EXPIRED', false) },
  { ma: 'G16', ten: 'lượt partial nộp cho cổng đòi trọn bộ', cho: 'BC-3', bienNhan: { scope: { mode: 'partial', filter: 'ca-mau' } }, mong: mong('PARTIAL', 'INCOMPLETE', false) },
  { ma: 'G17a', ten: 'owner_approved: "ok"', cho: 'BC-5', nangLuc: { disposition: 'PROPOSE_NOT_APPLICABLE', owner_approved: 'ok' }, mong: mong('UNKNOWN', 'EXCLUSION_UNAPPROVED', true) },
  { ma: 'G17b', ten: 'mã thứ 40 mượn quyết định bỏ', cho: 'BC-5', nangLuc: { disposition: 'PROPOSE_NOT_APPLICABLE', decision_ref: 'QD-P9-01', owner_approved: 'chủ dự án 2027-01-01' }, mong: mong('UNKNOWN', 'EXCLUSION_UNAPPROVED', true) },
  { ma: 'G18', ten: 'một phiếu dùng cho hai ca không liên quan', cho: 'BC-3', nangLucThem: { name: 'Năng lực mẫu thứ hai', scenarios: [{ id: 'QTCH-L1-999#viec-khac', file: 'apps/api/test/viec-khac.test.ts', name: 'việc khác' }] }, mong: mong('UNKNOWN', 'RECEIPT_REUSED', true) },
  { ma: 'G19', ten: 'sửa mã ngoài gói module, mã băm gói giữ nguyên', cho: 'BC-4', moc: 'truocKhiSuaMa', phieu: { gate_ids: ['PM-04'] }, canCa: { gate_ids: ['PM-04'] }, mong: mong('STALE', 'CODE_OUTSIDE_DIGEST', false) },
  { ma: 'G20', ten: 'PM-10 chỉ có biên nhận của một nơi', cho: 'BC-7', phieu: { gate_ids: ['PM-10'], peer: { kind: 'real', host: 'H1' } }, canCa: { gate_ids: ['PM-10'] }, mong: mong('BLOCKED', 'CROSS_HOST_MISSING', false) },
  { ma: 'G21', ten: 'ca hệ thật nhưng đầu kia là giả lập', cho: 'BC-3', phieu: { peer: { kind: 'mock' } }, canCa: { peer: 'real' }, mong: mong('UNKNOWN', 'PEER_IS_MOCK', true) },
  { ma: 'G22', ten: 'chỉ nộp ảnh màn hình', cho: 'BC-3', tep: { 'man-hinh.png': 'không phải ảnh thật' }, mong: mong('UNKNOWN', 'SCREENSHOT_ONLY', false) },
  { ma: 'G23a', ten: 'biên nhận chứa chuỗi kết nối có mật khẩu', bienNhan: { recipe: { command: ['vitest', DSN_GIA] } }, mong: LO },
  { ma: 'G23b', ten: 'phiếu ca chứa chuỗi kết nối có mật khẩu', phieu: { host: { migration: DSN_GIA } }, mong: LO },
  { ma: 'G23c', ten: 'phiếu ca chứa đường dẫn máy', phieu: { test: { file: DUONG_DAN_GIA } }, mong: LO },
];
