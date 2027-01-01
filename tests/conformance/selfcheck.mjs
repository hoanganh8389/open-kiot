#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-01 09:22 PM Johnny Chu - Chu Hoàng Anh] P0 — selfcheck P0: tài liệu bắt buộc + fixture vàng + thuật toán ADR-0011 bằng bigint (không float).
// Chạy: node tests/conformance/selfcheck.mjs   → in "KẾT LUẬN: PASS|FAIL", exit 0|1.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { runCodeRules } from './luat-ma.mjs';
import { chayCaThuPha } from './bang-chung/chay.mjs';
import { runDependencyRules } from './phu-thuoc.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const results = [];
const check = (id, ok, detail = '') => results.push({ id, ok: Boolean(ok), detail });

// ---- số thập phân dạng chuỗi → bigint theo thang (không qua JS number) ----
function toScaled(value, scale) {
  const s = String(value).trim();
  if (!/^-?\d+(\.\d+)?$/.test(s)) throw new Error(`không phải số thập phân: ${s}`);
  const neg = s.startsWith('-');
  const [i, f = ''] = s.replace('-', '').split('.');
  if (f.length > scale) throw new Error(`quá ${scale} số lẻ: ${s}`);
  const v = BigInt(i + f.padEnd(scale, '0'));
  return neg ? -v : v;
}
// chia làm tròn nửa xa số 0 (half away from zero)
function divRound(n, d) {
  const neg = (n < 0n) !== (d < 0n);
  const an = n < 0n ? -n : n;
  const ad = d < 0n ? -d : d;
  let q = an / ad;
  if ((an % ad) * 2n >= ad) q += 1n;
  return neg ? -q : q;
}
const str = (b, scale = 0) => {
  if (scale === 0) return b.toString();
  const neg = b < 0n; const a = (neg ? -b : b).toString().padStart(scale + 1, '0');
  const out = `${a.slice(0, -scale)}.${a.slice(-scale)}`.replace(/\.?0+$/, '');
  return neg ? `-${out}` : out;
};

// ---- ADR-0011 priceLine: giá gồm VAT → gross / net / tax (đồng), làm tròn từng dòng ----
export function priceLine(l) {
  const unit = toScaled(l.unitPriceGross, 2);          // xu
  const qty = toScaled(l.unitQty, 4);                  // SL theo ĐVT bán × 10^4
  const ratio = toScaled(l.unitRatio ?? '1', 6);       // tỉ lệ × 10^6
  const disc = toScaled(l.discountGross ?? '0', 2);
  // [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — net từ thành tiền chưa làm tròn (cùng open-ketoan lineMoney)
  const exact = unit * qty - disc * 10_000n;           // xu × 10^4
  const gross = divRound(exact, 1_000_000n);
  const kct = String(l.taxRate).toUpperCase() === 'KCT';
  const rate = kct ? 0n : toScaled(l.taxRate, 2);      // % × 100
  const net = rate === 0n ? gross : divRound(exact * 10_000n, (10_000n + rate) * 1_000_000n);
  const qtyBase = divRound(qty * ratio, 1_000_000n);   // × 10^4
  const taxCode = kct ? 'KCT' : `R${str(divRound(rate, 100n)).padStart(2, '0')}`;
  return { qtyBase: str(qtyBase, 4), gross: str(gross), net: str(net), tax: str(gross - net), taxCode };
}

// ---- hoàn từng phần, luật A (KB-TRA-02 sửa 26/12) ----
// [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — lần trả nốt nhận phần còn lại (cùng open-ketoan refundFor)
export function partialRefunds(lineTotal, qtySold, returns) {
  const total = toScaled(lineTotal, 0); const sold = toScaled(qtySold, 4);
  let done = 0n; let refunded = 0n; const out = [];
  for (const r of returns) {
    const q = toScaled(r, 4); done += q;
    if (q <= 0n || done > sold) throw new Error('trả 0 hoặc vượt số đã bán');
    const refund = done === sold ? total - refunded : divRound(total * q, sold);
    refunded += refund; out.push(str(refund));
  }
  return out;
}

// ---- 1. tài liệu bắt buộc ----
const REQUIRED = [
  'README.md', 'AGENTS.md', 'CLAUDE.md', 'CHANGELOG.md', 'LICENSE', 'bizcity.app.json',
  'docs/canon/README.md', 'docs/NO-CHUAN-NEN.md', 'docs/phases/CLAIMS.md', 'docs/phases/ROADMAP.md', 'docs/phases/BACKLOG.md',
  'docs/nghiem-thu/README.md', 'docs/nghiem-thu/_MAU.md',
  'docs/research/00-SOURCE-INDEX.md', 'docs/research/01-legacy-source-inventory.md', 'docs/research/02-retail-business-canon.md',
  'docs/research/03-react-reuse-matrix.md', 'docs/research/04-gap-analysis.md', 'docs/research/CONFLICTS.md',
  'tests/golden/README.md',
];
for (const f of REQUIRED) check(`DOC ${f}`, existsSync(join(ROOT, f)));
for (let n = 1; n <= 10; n++) {
  const id = `ADR-${String(n).padStart(4, '0')}`;
  check(`DOC ${id}`, readdirSync(join(ROOT, 'docs/adr')).some((f) => f.startsWith(id)));
}
const agents = existsSync(join(ROOT, 'AGENTS.md')) ? readFileSync(join(ROOT, 'AGENTS.md'), 'utf8') : '';
check('SC-STD-4 khối "Lõi trước" trong AGENTS.md', agents.includes('<!-- bizcity:loi-truoc@1'));

// ---- 2. fixture vàng của hệ cũ ----
// [2026-12-26 10:50 PM Johnny Chu - Chu Hoàng Anh] R0-MONEY — thêm thư mục rule/ (vector luật open-ketoan)
for (const goldenDir of ['legacy', 'rule'].map((d) => join(ROOT, 'tests/golden', d)))
for (const f of readdirSync(goldenDir).filter((x) => x.endsWith('.json'))) {
  const fx = JSON.parse(readFileSync(join(goldenDir, f), 'utf8'));
  const tag = `${fx.id ?? f}`;
  check(`${tag} có nguồn (repo + commit + file)`, fx.source?.repo && fx.source?.commit && fx.source?.file);
  if (fx.kind === 'price_lines') {
    let bt = 0n; let tx = 0n; let tt = 0n;
    fx.input.lines.forEach((l, i) => {
      const got = priceLine(l); const exp = fx.expected.lines[i];
      const ok = ['qtyBase', 'gross', 'net', 'tax', 'taxCode'].every((k) => exp[k] === undefined || exp[k] === got[k]);
      check(`${tag} dòng ${l.lineKey}`, ok, ok ? '' : `mong ${JSON.stringify(exp)} — ra ${JSON.stringify(got)}`);
      bt += BigInt(got.net); tx += BigInt(got.tax); tt += BigInt(got.gross);
    });
    const t = fx.expected.totals;
    check(`${tag} tổng`, t.beforeTax === str(bt) && t.tax === str(tx) && t.total === str(tt), `ra ${bt}/${tx}/${tt}`);
    if (fx.input.payments) {
      const paid = fx.input.payments.reduce((s, p) => s + toScaled(p.amount, 0), 0n);
      check(`${tag} Σ thanh toán = tổng`, str(paid) === t.total && str(paid) === fx.expected.paymentsTotal);
    }
  } else if (fx.kind === 'refund_partial') {
    const got = partialRefunds(fx.input.lineTotal, fx.input.qtySold, fx.input.returns);
    const sum = got.reduce((s, x) => s + BigInt(x), 0n);
    check(`${tag} hoàn từng phần`, JSON.stringify(got) === JSON.stringify(fx.expected.refunds) && str(sum) === fx.expected.refundTotal, `ra ${got}`);
  } else if (fx.kind === 'price_resolution') {
    check(`${tag} hình dạng (bộ giải giá ở P2)`, Array.isArray(fx.cases) && fx.cases.length > 0 && fx.cases.every((c) => c.expected));
  } else {
    check(`${tag} kind hợp lệ`, false, `kind lạ: ${fx.kind}`);
  }
}

// ---- 3. ví dụ vàng của open-ketoan (không sửa số mẫu) ----
for (const f of ['ban-hang.json', 'tra-hang-ban.json']) {
  const doc = JSON.parse(readFileSync(join(ROOT, 'tests/golden/ketoan', f), 'utf8'));
  const sum = (arr, k) => arr.reduce((s, x) => s + toScaled(String(x[k] ?? 0), 2), 0n);
  const bt = sum(doc.lines, 'amountBeforeTax'); const tx = sum(doc.lines, 'taxAmount');
  const T = doc.totals;
  check(`KT ${f} Σ dòng = tổng`, bt === toScaled(String(T.beforeTax), 2) && tx === toScaled(String(T.tax), 2) && bt + tx === toScaled(String(T.total), 2));
  check(`KT ${f} Σ thanh toán = tổng`, sum(doc.payments ?? [], 'amount') === toScaled(String(T.total), 2));
  for (const l of doc.lines.filter((x) => !x.isGift)) {
    const gross = String(l.amountBeforeTax + l.taxAmount);
    const got = priceLine({ unitPriceGross: gross, unitQty: '1', taxRate: l.taxCode === 'KCT' ? 'KCT' : l.taxCode.slice(1) });
    check(`KT ${f} dòng ${l.lineKey} theo ADR-0011`, got.net === String(l.amountBeforeTax) && got.tax === String(l.taxAmount), `ra ${got.net}+${got.tax}`);
  }
}

// ---- 4. luật tĩnh trên mã + migration (ZOD-34, TIEN-1, HDR-1, DAI-1, RLS-1, SO-1) ----
// [2026-12-01 11:59 PM Johnny Chu - Chu Hoàng Anh] P1-5 — chuyển sang luat-ma.mjs để selfcheck dưới 200 dòng.
runCodeRules(ROOT, check);
// [2027-01-01 05:15 PM Johnny Chu - Chu Hoàng Anh] P9-DO — nợ phụ thuộc giữa các khoang chỉ được giảm (PT-CHU, PT-NO)
await runDependencyRules(ROOT, check);
// [2027-01-01 05:19 PM Johnny Chu - Chu Hoàng Anh] P9-DO — MIG-1: lệnh lấy số từng hỏng bốn ngày vì không ai gọi nó
const mig = spawnSync(process.execPath, [join(ROOT, 'tools/so-migration.mjs')], { encoding: 'utf8' });
check('MIG-1 lấy được số migration kế tiếp, không trùng, đúng dải', mig.status === 0, mig.status === 0 ? mig.stdout.trim() : mig.stderr.trim());

// ---- 5. bộ kiểm P9 từ chối bằng chứng giả ----
// [2027-01-01 05:09 PM Johnny Chu - Chu Hoàng Anh] P9-BC — ca của PR sau được kể tên là CHƯA LÀM, không tính vào số đạt
const caGia = chayCaThuPha();
for (const c of caGia.filter((x) => x.kq === 'TRƯỢT')) check(`BC ${c.ma} ${c.ten}`, false, c.ghiChu);
check('BC bằng chứng giả bị từ chối', caGia.every((c) => c.kq !== 'TRƯỢT'), `${caGia.filter((c) => c.kq === 'ĐẠT').length} đạt; CHƯA LÀM: ${caGia.filter((c) => c.kq === 'CHƯA LÀM').map((c) => c.ma).join(' ')}`);

// ---- kết luận ----
const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? 'ĐẠT ' : 'TRƯỢT'}  ${r.id}${r.detail ? ` — ${r.detail}` : ''}`);
console.log(`\n${results.length - failed.length}/${results.length} đạt`);
console.log(`KẾT LUẬN: ${failed.length ? 'FAIL' : 'PASS'}`);
process.exit(failed.length ? 1 : 0);
