// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 07:31 PM Johnny Chu - Chu Hoàng Anh] P5-TC — thông tin cửa hàng in trên phiếu: chung cho cửa hàng, chi nhánh đặt riêng ô nào thì ô đó thắng. PORT open-pos@104b3075:includes/class-tgs-pos-backoffice-rest.php:245-300 (giới hạn độ dài, làm sạch) và react/src/features/receipt/receiptStore.ts (tên + địa chỉ chi nhánh).
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction, type ActionContext } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import type { Tx } from '../ban-hang/nap.js';
import { MONEY_SECTION_KEY, ONLINE_ORDERS_KEY, switchOn, TOUCH_ON_PC_KEY, TOUCH_SALE_KEY } from '../ban-hang/cai-dat.js';
import { onlineLeft } from '../don-online/doc.js';
import { issuerOf } from '../hoa-don/xem-truoc.js';

const PATH = '/api/v1/kiot/cai-dat/cua-hang', SHOP = '*';
/** Bỏ thẻ, ký tự điều khiển và khoảng trắng thừa như hệ cũ (sanitize_text_field). */
const clean = (s: string) => s.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim();
const text = (max: number) => z.string().max(max).optional();
const LOGO = /^https:\/\/[^\s"'<>]+$/;
const info = z.object({ name: z.string(), phone: z.string(), address: z.string(), hours: z.string(), website: z.string(), logo: z.string() });
const out = z.object({
  shop: info.describe('Dòng chung; tên trống = tên cửa hàng đã đăng ký'), branches: z.array(info.extend({ branch: z.string(), theme: z.string().describe('Trống = chưa chọn, dùng mặc định'), accent: z.string().describe('Màu chủ đạo riêng; trống = theo giao diện'), fund: z.boolean().describe('Sổ quỹ két của chi nhánh đang bật') })).describe('Ô trống = theo dòng chung'),
  counters: z.array(z.object({ code: z.string(), branch: z.string() })),
  /** P5-HDDT-CT: Kế toán phát hành thì máy bán ẩn màn Gửi thuế. */
  einvoice_issuer: z.enum(['none', 'kiot', 'accounting']),
  /** L2-ONLINE-TAB: tắt và không còn đơn dở thì máy bán bỏ tab và màn Đơn online. */
  touch_sale: z.boolean().describe('Màn nhỏ hơn 1024px dùng cách bày màn chạm'), touch_on_pc: z.boolean().describe('Máy tính cũng dùng cách bày màn chạm'),
  money_section: z.boolean().describe('Nhóm Quỹ - Ngân hàng trên menu quầy'),
  online_orders: z.boolean(), online_left: z.number().int().describe('Đơn online chưa xử lý xong ở chi nhánh của người xem'),
});
type Info = z.infer<typeof info>;
const EMPTY: Info = { name: '', phone: '', address: '', hours: '', website: '', logo: '' };

async function read(ctx: ActionContext): Promise<z.infer<typeof out>> {
  const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id;
  const { rows } = await sql<Info & { branch: string; theme: string; accent: string }>`SELECT chi_nhanh AS branch, name, phone, address, hours, website, logo, theme, accent FROM kiot_thong_tin_in WHERE tenant_id = ${t}::bigint`.execute(tx);
  const { rows: counters } = await sql<{ code: string; branch: string }>`SELECT code, chi_nhanh AS branch FROM kiot_quay WHERE tenant_id = ${t}::bigint AND archived_at IS NULL ORDER BY code`.execute(tx);
  const off = new Set((await sql<{ cn: string }>`SELECT chi_nhanh AS cn FROM kiot_quy_so WHERE tenant_id = ${t}::bigint AND NOT bat`.execute(tx)).rows.map((r) => r.cn)); // L4-MENU-QUY
  const seen = counters.filter((c) => !ctx.branchScope || ctx.branchScope.includes(c.branch)), by = new Map(rows.map((r) => [r.branch, r]));
  const pick = (b: string): Info => { const r = by.get(b); return r ? { name: r.name, phone: r.phone, address: r.address, hours: r.hours, website: r.website, logo: r.logo } : EMPTY; };
  return { shop: pick(SHOP), branches: [...new Set(seen.map((c) => c.branch))].sort().map((branch) => ({ branch, ...pick(branch), theme: by.get(branch)?.theme ?? '', accent: by.get(branch)?.accent ?? '', fund: !off.has(branch) })), counters: seen, einvoice_issuer: await issuerOf(tx, t), money_section: await switchOn(tx, t, MONEY_SECTION_KEY), touch_sale: await switchOn(tx, t, TOUCH_SALE_KEY), touch_on_pc: await switchOn(tx, t, TOUCH_ON_PC_KEY), online_orders: await switchOn(tx, t, ONLINE_ORDERS_KEY), online_left: await onlineLeft(tx, t, ctx.branchScope, ctx.can('kiot:don-online-chia')) };
}

export const shopInfoGetAction = defineAction({
  id: 'kiot.shop-info.get', title: 'Xem thông tin cửa hàng in trên phiếu', permission: 'kiot:ban-hang-xem', effect: 'read', idempotency: 'natural',
  input: z.object({}), output: out, expose: { http: { method: 'GET', path: PATH }, mcp: false, ai: 'read' }, handler: read,
});

export const shopInfoSetAction = defineAction({
  id: 'kiot.shop-info.set', title: 'Lưu thông tin cửa hàng in trên phiếu', permission: 'kiot:cau-hinh-sua', effect: 'write', idempotency: 'required', sideEffects: ['settings'],
  input: z.object({
    branch: z.string().regex(/^(\*|[A-Z0-9_.-]{0,20})$/).describe('* = chung cho cửa hàng'),
    name: text(200), phone: text(50), address: text(300), hours: text(100), website: text(200), logo: text(500).describe('Địa chỉ ảnh https'),
  }), output: out, expose: { http: { method: 'PUT', path: PATH }, mcp: false, ai: 'deny' }, branchOf: async (_ctx, i) => (i.branch === SHOP ? null : i.branch || null),
  evidence: { objectType: 'kiot.shop-info', objectId: (i) => i.branch || 'chung' },
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, { branch, ...raw } = i, now = await read(ctx);
    const cur = branch === SHOP ? now.shop : now.branches.find((b) => b.branch === branch);
    if (!cur) throw Errors.notFound(`chi nhánh ${branch || '(chung)'}`);
    const given = Object.fromEntries(Object.entries(raw).filter(([, x]) => x !== undefined).map(([k, x]) => [k, clean(x as string)])) as Partial<Info>;
    if (given.logo && !LOGO.test(given.logo)) throw Errors.validation('Địa chỉ logo phải bắt đầu bằng https://', { code: 'LOGO_INVALID', field: 'logo' });
    // Ô không gửi thì giữ giá trị đang có
    const v: Info = { ...EMPTY, ...cur, ...given };
    await sql`INSERT INTO kiot_thong_tin_in (tenant_id, chi_nhanh, name, phone, address, hours, website, logo, updated_by)
      VALUES (${t}::bigint, ${branch}, ${v.name}, ${v.phone}, ${v.address}, ${v.hours}, ${v.website}, ${v.logo}, ${ctx.actor.id})
      ON CONFLICT (tenant_id, chi_nhanh) DO UPDATE SET name = excluded.name, phone = excluded.phone, address = excluded.address, hours = excluded.hours, website = excluded.website, logo = excluded.logo, updated_by = excluded.updated_by, updated_at = now()`.execute(tx);
    return read(ctx);
  },
});
