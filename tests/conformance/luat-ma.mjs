// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 11:59 PM Johnny Chu - Chu Hoàng Anh] P1-5 — luật tĩnh trên mã + migration (tách khỏi selfcheck.mjs cho dưới 200 dòng). Mỗi luật một mã; vi phạm ⇒ TRƯỢT kèm tệp:dòng.
//   ZOD-34 (chuyển từ selfcheck) · RLS-1 bảng có tenant_id phải ENABLE + FORCE + policy · SO-1 bảng sổ chỉ thêm (trigger chặn UPDATE / DELETE)
//   TIEN-1 cấm parseFloat / toFixed / Math.round trong mã nghiệp vụ · HDR-1 tệp mã có bản quyền + @bizcity-layer · DAI-1 tệp mã ≤ 200 dòng
// [2026-12-14 09:37 PM Johnny Chu - Chu Hoàng Anh] P1-10 — UAR-1: API chạy trên runner của lõi (createServer, @bizcity/server); cấm tự dựng Fastify / tự nghe cổng / setInterval trong apps/api/src.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ZOD4_BREAKS = [
  [/\.nonstrict\(/, '.nonstrict() bỏ ở zod 4'],
  [/\.deepPartial\(/, '.deepPartial() bỏ ở zod 4'],
  [/\bz\.o(string|number|boolean)\(/, 'z.ostring()/onumber()/oboolean() bỏ ở zod 4'],
  [/\binvalid_type_error\b|\brequired_error\b/, 'invalid_type_error / required_error bỏ ở zod 4 — dùng tham số message'],
  [/\berrorMap\s*:/, 'errorMap đổi thành error ở zod 4 — dùng tham số message'],
  [/\bz\.setErrorMap\(/, 'z.setErrorMap() bỏ ở zod 4'],
  [/\bz\.record\(\s*z\.[a-zA-Z]+\([^()]*\)\s*\)/, 'z.record(giá trị) một tham số bỏ ở zod 4 — viết z.record(z.string(), giá trị)'],
];
// Tiền / số lượng không đi qua JS float (ràng buộc 8, ADR-0011). Áp cho mã nghiệp vụ: packages/*, modules/*.
const MONEY_FLOAT = [
  [/\bparseFloat\(/, 'parseFloat — dùng toScaled() của @open-kiot/retail-kernel'],
  [/\.toFixed\(/, 'toFixed — dùng fromScaled() / chuỗi thập phân'],
  [/\bMath\.round\(/, 'Math.round — dùng divRound() (bigint)'],
];
const UAR_BYPASS = [
  [/from ['"]fastify['"]/, 'nhập fastify — API lắp bằng createServer (@bizcity/server); route ngoài action đi qua `extend`'],
  [/\bmountActions\(/, 'mountActions — khai action trong modules.ts, runner tự gắn'],
  [/\bsetInterval\(/, 'setInterval — khai `loops` của createServer'],
];
// Bảng sổ (chỉ thêm, R-KIOT-3): tên khớp mẫu này phải có trigger chặn UPDATE / DELETE trong cùng migration.
const LEDGER_TABLE = /^kiot_(stock_move|cash_move|sale_payment|sale_line|ledger\w*)$/; // [2026-12-02 12:45 AM Johnny Chu - Chu Hoàng Anh] P2-5 — thêm kiot_sale_line

function walk(dir, re, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', 'coverage'].includes(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, re, acc); else if (re.test(e.name)) acc.push(p);
  }
  return acc;
}

export function runCodeRules(ROOT, check) {
  const rel = (f) => f.slice(ROOT.length + 1).replace(/\\/g, '/');
  const fail = (code, where, why) => { check(`${code} ${where}`, false, why); return 1; };
  const n = { uar: 0, zod: 0, money: 0, hdr: 0, dai: 0, rls: 0, so: 0 };

  const code = ['apps', 'packages', 'modules'].flatMap((d) => walk(join(ROOT, d), /\.(ts|tsx|mts|mjs)$/))
    .filter((f) => !/[\\/]vite\.config\.ts$|\.d\.ts$/.test(f));
  for (const f of code) {
    const text = readFileSync(f, 'utf8');
    const lines = text.split('\n');
    const business = /^(packages|modules)[\\/]/.test(rel(f)) && !/[\\/]test[\\/]/.test(f);
    lines.forEach((line, i) => {
      for (const [re, why] of ZOD4_BREAKS) if (re.test(line)) n.zod += fail('ZOD-34', `${rel(f)}:${i + 1}`, why);
      if (/^apps\/api\/src\//.test(rel(f))) for (const [re, why] of UAR_BYPASS) if (re.test(line)) n.uar += fail('UAR-1', `${rel(f)}:${i + 1}`, why);
      if (business) for (const [re, why] of MONEY_FLOAT) if (re.test(line)) n.money += fail('TIEN-1', `${rel(f)}:${i + 1}`, why);
    });
    if (!/\.test\.ts$/.test(f) && !/^\/\/ Copyright \(c\) 2026 Johnny Chu/.test(text) && !/^#!.*\n\/\/ Copyright/.test(text)) n.hdr += fail('HDR-1', rel(f), 'thiếu dòng bản quyền đầu tệp');
    if (!/\.test\.ts$/.test(f) && !/@bizcity-layer (platform|kernel|module|app|web)\b/.test(text)) n.hdr += fail('HDR-1', rel(f), 'thiếu // @bizcity-layer <platform|kernel|module|app|web>');
    if (lines.length > 200) n.dai += fail('DAI-1', rel(f), `${lines.length} dòng > 200 — tách tệp`);
  }

  for (const f of walk(join(ROOT, 'db', 'migrations'), /\.sql$/)) {
    const sql = readFileSync(f, 'utf8');
    for (const m of sql.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)\s*\(([\s\S]*?)\n\);/g)) {
      const [, table, body] = m;
      if (/\btenant_id\b/.test(body)) {
        const ok = new RegExp(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`).test(sql)
          && new RegExp(`ALTER TABLE ${table} FORCE ROW LEVEL SECURITY`).test(sql)
          && new RegExp(`CREATE POLICY \\w+ ON ${table} USING \\(bizcity_tenant_visible\\(tenant_id\\)\\)`).test(sql);
        if (!ok) n.rls += fail('RLS-1', `${rel(f)} ${table}`, 'bảng có tenant_id thiếu ENABLE + FORCE RLS + policy bizcity_tenant_visible');
      }
      if (LEDGER_TABLE.test(table) && !new RegExp(`BEFORE UPDATE OR DELETE ON ${table}`).test(sql)) {
        n.so += fail('SO-1', `${rel(f)} ${table}`, 'bảng sổ phải có trigger BEFORE UPDATE OR DELETE chặn sửa / xoá (chỉ thêm)');
      }
    }
  }

  check('ZOD-34 mã zod chỉ dùng phần chung zod 3 ∩ zod 4', n.zod === 0);
  check('UAR-1 API chạy trên runner của lõi, không tự dựng máy chủ', n.uar === 0);
  check('TIEN-1 mã nghiệp vụ không dùng float cho tiền', n.money === 0);
  check('HDR-1 tệp mã có bản quyền + @bizcity-layer', n.hdr === 0);
  check('DAI-1 tệp mã ≤ 200 dòng', n.dai === 0);
  check('RLS-1 mọi bảng theo đơn vị bật RLS ép buộc', n.rls === 0);
  check('SO-1 bảng sổ chỉ thêm', n.so === 0);
}
