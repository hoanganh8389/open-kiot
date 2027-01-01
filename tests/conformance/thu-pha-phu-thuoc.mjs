#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 05:15 PM Johnny Chu - Chu Hoàng Anh] P9-DO — thử phá bộ kiểm phụ thuộc: thêm nợ vào một bản sao tạm, bộ kiểm phải đỏ đúng chỗ; bớt nợ thì vẫn xanh và nhắc hạ mốc.
//   node tests/conformance/thu-pha-phu-thuoc.mjs     # để lệnh riêng vì đo lại bản sao nhiều lượt; chạy khi sửa phu-thuoc*
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lowerBaseline, runDependencyRules } from './phu-thuoc.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = 'apps/api/src', MOC = 'tests/conformance/phu-thuoc/moc-no.json';
const copy = mkdtempSync(join(tmpdir(), 'kiot-thu-pha-'));
const results = [];
const expect = (name, ok, detail) => { results.push(ok); console.log(`${ok ? 'ĐẠT ' : 'TRƯỢT'}  ${name}${ok ? '' : ` — ${detail}`}`); };

async function check() {
  const lines = [];
  const r = await runDependencyRules(copy, (id, ok, detail) => lines.push({ id, ok, detail }));
  return { r, red: lines.filter((l) => !l.ok).map((l) => `${l.id} — ${l.detail}`), green: lines.filter((l) => l.ok).map((l) => l.detail) };
}
/** Sửa vài tệp trong bản sao, đo, rồi trả tệp về như cũ. */
async function broken(edits, then) {
  const old = Object.entries(edits).map(([f, edit]) => {
    const text = readFileSync(join(copy, f), 'utf8');
    if (typeof edit === 'string') appendFileSync(join(copy, f), `\n${edit}\n`); else writeFileSync(join(copy, f), edit(text));
    return [f, text];
  });
  try { await then(await check()); } finally { for (const [f, text] of old) writeFileSync(join(copy, f), text); }
}
const redWith = (name, edits, ...wants) => broken(edits, ({ red }) => {
  for (const want of wants) expect(`${name} ⇒ đỏ: ${want}`, red.some((l) => want.test(l)), red.join('\n') || 'bộ kiểm vẫn xanh');
});

try {
  for (const d of [SRC, 'modules', 'db/migrations', 'tests/conformance/phu-thuoc']) {
    mkdirSync(join(copy, d), { recursive: true });
    cpSync(join(ROOT, d), join(copy, d), { recursive: true, filter: (p) => !/[\\/](node_modules|dist)$/.test(p) });
  }
  const base = await check();
  expect('bản sao chưa sửa ⇒ xanh', base.red.length === 0, base.red.join('\n'));

  await redWith('(a) vòng mới giữa hai khoang', { [`${SRC}/ma-phieu/cap-so.ts`]: "import { addDays as thuPha } from '../nhat-ky/gop.js';\nexport const thuPhaVong = () => thuPha;" },
    /Vòng phụ thuộc: khoang cua-hang → bao-cao .*ma-phieu\/cap-so\.ts:\d+/, /Gọi ngược lớp: .*ma-phieu\/cap-so\.ts → .*nhat-ky\/gop\.ts/);
  await redWith('(a2) vòng mới giữa hai thư mục cùng khoang', {
    [`${SRC}/kho-qua/tru.ts`]: "import { thuPhaB } from '../xuat-dieu-chinh/nap.js';\nexport const thuPhaA = () => thuPhaB;",
    [`${SRC}/xuat-dieu-chinh/nap.ts`]: "import { thuPhaA } from '../kho-qua/tru.js';\nexport const thuPhaB = () => thuPhaA;",
  }, /Vòng phụ thuộc: thư mục .*kho-qua → .*xuat-dieu-chinh/, /Vòng phụ thuộc: thư mục .*xuat-dieu-chinh → .*kho-qua/);
  await redWith('(b) nơi ghi chéo mới, câu SQL', { [`${SRC}/bao-cao/nap.ts`]: 'export const thuPhaGhi = (tx: Tx) => sql`UPDATE kiot_sale SET note = ${1} WHERE id = 1`.execute(tx);' },
    /Ghi bảng của khoang khác: .*bao-cao\/nap\.ts → kiot_sale.*Ở: .*bao-cao\/nap\.ts:\d+ thuPhaGhi.*Cách sửa/, /nhiều thư mục ghi: kiot_sale ← .*bao-cao/);
  await redWith('(b2) nơi ghi chéo mới, Kysely và tên ghép', { [`${SRC}/quy/nap.ts`]: "export const thuPhaK = (db: any, t: string) => [db.insertInto('kiot_einvoice'), sql`DELETE FROM ${sql.table(t)}`];" },
    /Ghi bảng của khoang khác: .*quy\/nap\.ts → kiot_einvoice/, /Tên bảng ghép lúc chạy: .*quy\/nap\.ts/);
  await redWith('(b3) bớt một chỗ ghi chéo, thêm chỗ khác, tổng không tăng', {
    [`${SRC}/ke-toan/hang-doi.ts`]: (t) => t.replace('UPDATE kiot_sale ', 'SELECT '),
    [`${SRC}/bao-cao/nap.ts`]: 'export const thuPhaDoi = (tx: Tx) => sql`DELETE FROM kiot_einvoice`.execute(tx);',
  }, /Ghi bảng của khoang khác: .*bao-cao\/nap\.ts → kiot_einvoice/);
  await redWith('(c) thao tác không chủ', { [`${SRC}/quy/actions.ts`]: "export const thuPhaAction = defineAction({ id: 'kiot.thu-pha.list' } as never);" },
    /quy\/actions\.ts:\d+ thao tác kiot\.thu-pha\.list — chưa có chủ.*chu-so-huu\.json/);
  await redWith('(c2) bảng không chủ', { 'db/migrations/0312_kiot_toi_thieu_chi_nhanh.sql': 'CREATE TABLE IF NOT EXISTS kiot_thu_pha (id bigint);' }, /bảng kiot_thu_pha — bảng chưa có chủ/);

  await broken({ [`${SRC}/ke-toan/hang-doi.ts`]: (t) => `// một dòng thêm phía trên\n${t}` }, ({ red }) => expect('(e) chỉ xê dòng ⇒ nợ cũ không thành nợ mới', red.length === 0, red.join('\n')));

  const moc = readFileSync(join(copy, MOC), 'utf8');
  await broken({ [`${SRC}/ke-toan/hang-doi.ts`]: (t) => t.replace(/UPDATE kiot_sale\b/g, 'SELECT FROM kiot_sale') }, ({ r, red, green }) => {
    expect('(d) bớt một nơi ghi chéo ⇒ vẫn xanh ở mục ghi chéo, nhắc hạ mốc', !red.some((l) => /Ghi bảng/.test(l)) && green.some((l) => /^16 chỗ, mốc 17; nợ đã giảm .*--ha-moc/.test(l)), [...red, ...green].join('\n'));
    expect('(d) bộ kiểm không tự đổi mốc', readFileSync(join(copy, MOC), 'utf8') === moc, 'moc-no.json đã bị ghi');
    expect('(d) hạ mốc khi còn nợ mới ⇒ từ chối', /có nợ mới/.test(lowerBaseline(copy, r, false) ?? ''), 'đã ghi mốc');
  });
} finally { rmSync(copy, { recursive: true, force: true }); }

const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} đạt\nKẾT LUẬN: ${failed ? 'FAIL' : 'PASS'}`);
process.exit(failed ? 1 : 0);
