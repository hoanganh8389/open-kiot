// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 06:13 PM Johnny Chu - Chu Hoàng Anh] P5-MP — xem và đổi kiểu mã phiếu của từng chi nhánh, đặt số nối tiếp phần mềm cũ (open-pos docs/ma-phieu-hai-che-do.md §2).
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction, type ActionContext } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { cashCode, cashSeqOf, CODE_START, returnCode, returnSeqOf, saleCode, saleSeqMax, saleSeqOf, shopCode, type CashKind, type CodeStyle } from '@open-kiot/retail-kernel';
import type { Tx } from '../ban-hang/nap.js';

const PATH = '/api/v1/kiot/cai-dat/ma-phieu', BRANCH = z.string().regex(/^[A-Z0-9_.-]{0,20}$/), STYLE = z.enum(['kiot', 'bt', 'htsoft']);
const row = z.object({ branch: z.string(), style: STYLE, shop_code: z.string(),
  /** Mã kế tiếp nếu bán ngay bây giờ; kiểu kiot thì để trống. */ next_sale: z.string(), next_return: z.string(), /** Số vừa cấp gần nhất của kiểu đang dùng. */ last_sale: z.number(), last_return: z.number(),
  /** Mã phiếu thu, phiếu chi kế tiếp (L2-MA-THU-CHI); kiểu kiot thì để trống. */ next_receipt: z.string(), next_payment: z.string() });
interface Row { branch: string; style: 'kiot' | CodeStyle; shop_code: string | null; sale_bt: number; sale_htsoft: number; return_bt: number; return_htsoft: number; receipt_seq: string; payment_seq: string }

/** Mọi chi nhánh có quầy, kể cả chi nhánh chưa đặt gì. */
async function rowsOf(tx: Tx, ctx: ActionContext): Promise<Row[]> {
  const all = (await sql<Row>`SELECT b.branch, coalesce(m.style, 'kiot') AS style, m.shop_code, coalesce(m.sale_bt, 9999) AS sale_bt, coalesce(m.sale_htsoft, 0) AS sale_htsoft, coalesce(m.return_bt, 0) AS return_bt, coalesce(m.return_htsoft, 0) AS return_htsoft, coalesce(m.receipt_seq, 0)::text AS receipt_seq, coalesce(m.payment_seq, 0)::text AS payment_seq
    FROM (SELECT chi_nhanh AS branch FROM kiot_quay WHERE tenant_id = ${ctx.tenant.id}::bigint AND archived_at IS NULL UNION SELECT chi_nhanh FROM kiot_ma_phieu WHERE tenant_id = ${ctx.tenant.id}::bigint) b
    LEFT JOIN kiot_ma_phieu m ON m.tenant_id = ${ctx.tenant.id}::bigint AND m.chi_nhanh = b.branch ORDER BY b.branch`.execute(tx)).rows;
  return all.filter((r) => ctx.branchScope === null || ctx.branchScope === undefined || ctx.branchScope.includes(r.branch));
}
const view = (r: Row): z.infer<typeof row> => {
  const shop = r.shop_code ?? shopCode(r.branch);
  if (r.style === 'kiot') return { branch: r.branch, style: 'kiot', shop_code: shop, next_sale: '', next_return: '', last_sale: 0, last_return: 0, next_receipt: '', next_payment: '' };
  const s = r.style, sale = r[`sale_${s}`], ret = r[`return_${s}`];
  return { branch: r.branch, style: s, shop_code: shop, next_sale: sale < saleSeqMax(s) ? saleCode(shop, s, sale + 1) : '', next_return: returnCode(shop, s, ret + 1), last_sale: sale, last_return: ret,
    next_receipt: cashCode(shop, 'receipt', Number(r.receipt_seq) + 1), next_payment: cashCode(shop, 'payment', Number(r.payment_seq) + 1) };
};

export const docCodeListAction = defineAction({
  id: 'kiot.doc-code.list', title: 'Xem kiểu mã phiếu của các chi nhánh', permission: 'kiot:cau-hinh-xem', effect: 'read', idempotency: 'natural',
  input: z.object({}), output: z.object({ items: z.array(row) }), expose: { http: { method: 'GET', path: PATH }, mcp: false, ai: 'read' },
  handler: async (ctx) => ({ items: (await rowsOf(ctx.data.tx as unknown as Tx, ctx)).map(view) }),
});

/** Số lớn nhất đã có trong sổ của đúng dãy này. Mã có độ dài cố định trong một dải nên lớn nhất theo chữ là lớn nhất theo số. */
async function highest(tx: Tx, t: string, shop: string, style: CodeStyle): Promise<{ sale: number; ret: number }> {
  const [lo, hi] = style === 'bt' ? ['BT', 'ZZ'] : ['AA', 'BS'];
  const s = (await sql<{ no: string | null }>`SELECT max(sale_no COLLATE "C") AS no FROM kiot_sale WHERE tenant_id = ${t}::bigint AND sale_no ~ ${`^${shop}[A-Z]{2}[0-9]{5}$`} AND substr(sale_no, ${shop.length + 1}::int, 2) COLLATE "C" BETWEEN ${lo} AND ${hi}`.execute(tx)).rows[0]!.no;
  const r = (await sql<{ no: string | null }>`SELECT return_no AS no FROM kiot_return WHERE tenant_id = ${t}::bigint AND return_no ~ ${`^${shop}[.]${style === 'bt' ? 'B' : 'A'}[0-9]{5,}$`} ORDER BY length(return_no) DESC, return_no DESC LIMIT 1`.execute(tx)).rows[0]?.no;
  return { sale: s ? saleSeqOf(s, shop, style) : 0, ret: r ? returnSeqOf(r, shop, style) : 0 };
}

/** Số chạy lớn nhất của mã thu hoặc mã chi đã có trong sổ. Chữ xếp theo A…Y nên dài nhất, rồi chữ lớn nhất, rồi số lớn nhất. */
async function highestCash(tx: Tx, t: string, shop: string, kind: CashKind): Promise<number> {
  const all = kind === 'receipt' ? sql`SELECT receipt_no AS no FROM kiot_sale_payment WHERE tenant_id = ${t}::bigint UNION ALL SELECT receipt_no FROM kiot_debt_receipt WHERE tenant_id = ${t}::bigint` : sql`SELECT payment_no AS no FROM kiot_return WHERE tenant_id = ${t}::bigint`;
  const r = (await sql<{ no: string }>`SELECT no FROM (${all}) x WHERE no ~ ${`^${shop}${kind === 'receipt' ? 'T' : 'C'}[0-9]+[A-Z][0-9]+$`}
    ORDER BY length(no) DESC, regexp_replace(substr(no, ${shop.length + 2}::int), '[0-9]', '', 'g') COLLATE "C" DESC, regexp_replace(substr(no, ${shop.length + 2}::int), '[A-Z]', '', 'g') COLLATE "C" DESC LIMIT 1`.execute(tx)).rows[0];
  return r ? cashSeqOf(r.no, shop, kind) : 0;
}

const START = z.number().int().min(0).max(63_000_000);
const CASH = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{8,24}$/);
export const docCodeSetAction = defineAction({
  id: 'kiot.doc-code.set', title: 'Đổi kiểu mã phiếu của chi nhánh', permission: 'kiot:cau-hinh-sua', effect: 'write', idempotency: 'required', sideEffects: ['settings'],
  input: z.object({ branch: BRANCH, style: STYLE, shop_code: z.string().trim().max(20).default(''),
    /** Số cuối cùng của phần mềm cũ: phiếu kế tiếp là số này + 1. Không đưa thì chạy tiếp. */ last_sale: START.optional(), last_return: START.optional(),
    /** Mã phiếu thu, phiếu chi cuối cùng của phần mềm cũ, gõ nguyên mã. */ last_receipt: CASH.optional(), last_payment: CASH.optional() }), output: row,
  expose: { http: { method: 'PUT', path: PATH }, mcp: false, ai: 'deny' }, branchOf: async (_ctx, i) => i.branch || null,
  evidence: { objectType: 'kiot.doc-code', objectId: (i) => i.branch || 'chung' },
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id;
    if (!(await rowsOf(tx, ctx)).some((r) => r.branch === i.branch)) throw Errors.notFound(`chi nhánh ${i.branch || '(chung)'}`);
    const shop = shopCode(i.shop_code || i.branch);
    if ((await sql`SELECT 1 FROM kiot_ma_phieu WHERE tenant_id = ${t}::bigint AND shop_code = ${shop} AND chi_nhanh <> ${i.branch}`.execute(tx)).rows.length) throw Errors.conflict(`Mã cửa hàng ${shop} đang dùng ở chi nhánh khác`, { code: 'SHOP_CODE_USED', shop_code: shop });
    // khoá dòng bộ đếm trước khi đọc số lớn nhất: đơn đang ghi xong rồi mới tính
    await sql`INSERT INTO kiot_ma_phieu (tenant_id, chi_nhanh, shop_code, updated_by) VALUES (${t}::bigint, ${i.branch}, ${shop}, ${ctx.actor.id}) ON CONFLICT (tenant_id, chi_nhanh) DO UPDATE SET shop_code = excluded.shop_code, updated_by = excluded.updated_by, updated_at = now()`.execute(tx);
    if (i.style === 'kiot') await sql`UPDATE kiot_ma_phieu SET style = 'kiot' WHERE tenant_id = ${t}::bigint AND chi_nhanh = ${i.branch}`.execute(tx);
    else {
      const top = await highest(tx, t, shop, i.style), floor = CODE_START[i.style], bt = sql.ref(`sale_${i.style}`), rt = sql.ref(`return_${i.style}`);
      const low = (what: string, got: number, min: number) => Errors.validation(`${what} phải từ ${min} trở lên: sổ đã có số này`, { code: 'START_TOO_LOW', min, got });
      if (i.last_sale !== undefined && i.last_sale < Math.max(top.sale, floor.sale)) throw low('Số phiếu bán', i.last_sale, Math.max(top.sale, floor.sale));
      if (i.last_return !== undefined && i.last_return < Math.max(top.ret, floor.return)) throw low('Số phiếu trả', i.last_return, Math.max(top.ret, floor.return));
      if ((i.last_sale ?? 0) >= saleSeqMax(i.style)) throw Errors.validation('Số phiếu bán vượt dãy mã', { code: 'START_TOO_HIGH', max: saleSeqMax(i.style) - 1 });
      await sql`UPDATE kiot_ma_phieu SET style = ${i.style}, ${bt} = coalesce(${i.last_sale ?? null}::int, greatest(${bt}, ${top.sale}::int)), ${rt} = coalesce(${i.last_return ?? null}::int, greatest(${rt}, ${top.ret}::int)) WHERE tenant_id = ${t}::bigint AND chi_nhanh = ${i.branch}`.execute(tx);
      for (const [kind, code, name] of [['receipt', i.last_receipt, 'Mã phiếu thu'], ['payment', i.last_payment, 'Mã phiếu chi']] as const) {
        const seen = await highestCash(tx, t, shop, kind), got = code === undefined ? null : cashSeqOf(code, shop, kind), col = sql.ref(`${kind}_seq`);
        if (got === 0) throw Errors.validation(`${name} ${code} không đúng dạng của cửa hàng ${shop}, ví dụ ${cashCode(shop, kind, 1)}`, { code: 'CASH_CODE_FORMAT', shop_code: shop });
        if (got !== null && got < seen) throw Errors.validation(`${name} phải từ ${cashCode(shop, kind, seen)} trở lên: sổ đã có mã này`, { code: 'START_TOO_LOW', min: cashCode(shop, kind, seen), got: code });
        await sql`UPDATE kiot_ma_phieu SET ${col} = coalesce(${got}::bigint, greatest(${col}, ${seen}::bigint)) WHERE tenant_id = ${t}::bigint AND chi_nhanh = ${i.branch}`.execute(tx);
      }
    }
    return view((await rowsOf(tx, ctx)).find((r) => r.branch === i.branch)!);
  },
});
