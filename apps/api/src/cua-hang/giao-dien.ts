// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 07:47 PM Johnny Chu - Chu Hoàng Anh] P5-GD — lưu giao diện máy bán của một chi nhánh. Ai bán hàng ở chi nhánh cũng chọn được, như OpenPOS (open-pos@104b3075:includes/class-tgs-pos-shop-theme.php:646-676). Khoá giao diện giữ nguyên của hệ cũ; hai bản tự bật theo khổ màn không nằm trong danh sách.
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import type { Tx } from '../ban-hang/nap.js';

export const THEMES = ['mac_dinh', 'trung_thu', 'quoc_khanh', 'meo_than_tai', 'xanh_la', 'van_hoa_viet_nam', 'noel', 'tet_am_lich', 'co_dien'] as const;

async function branchExists(tx: Tx, t: string, branch: string): Promise<void> {
  const { rows } = await sql`SELECT 1 FROM kiot_quay WHERE tenant_id = ${t}::bigint AND chi_nhanh = ${branch} AND archived_at IS NULL LIMIT 1`.execute(tx);
  if (!rows.length) throw Errors.notFound(`chi nhánh ${branch || '(chung)'}`);
}

export const themeSetAction = defineAction({
  id: 'kiot.shop-theme.set', title: 'Đổi giao diện máy bán', permission: 'kiot:ban-hang-lap', effect: 'write', idempotency: 'required', sideEffects: ['settings'],
  input: z.object({ branch: z.string().regex(/^[A-Z0-9_.-]{0,20}$/), theme: z.enum(THEMES) }), output: z.object({ branch: z.string(), theme: z.enum(THEMES) }),
  expose: { http: { method: 'PUT', path: '/api/v1/kiot/cai-dat/giao-dien' }, mcp: false, ai: 'deny' }, branchOf: async (_ctx, i) => i.branch || null,
  evidence: { objectType: 'kiot.shop-theme', objectId: (i) => i.branch || 'chung' },
  async handler(ctx, i) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, { branch } = i;
    await branchExists(tx, t, branch);
    // Lưu cả khoá mặc định: báo cáo phân biệt chi nhánh chưa chọn bao giờ với chi nhánh đã quay về mặc định
    await sql`INSERT INTO kiot_thong_tin_in (tenant_id, chi_nhanh, theme, updated_by) VALUES (${t}::bigint, ${branch}, ${i.theme}, ${ctx.actor.id})
      ON CONFLICT (tenant_id, chi_nhanh) DO UPDATE SET theme = excluded.theme, updated_by = excluded.updated_by, updated_at = now()`.execute(tx);
    return i;
  },
});

// [2027-01-01 10:39 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-XEM — chi nhánh đã mở trang chọn giao diện thì menu thôi nhắc (mark_seen, open-pos@104b3075:includes/class-tgs-pos-shop-theme.php:575-589 và class-tgs-pos-backoffice-rest.php:328). Không ghi vào cột theme, nên báo cáo vẫn nói đúng là chưa chọn.
export const themeSeenAction = defineAction({
  id: 'kiot.shop-theme.seen', title: 'Ghi nhận chi nhánh đã xem trang chọn giao diện', permission: 'kiot:ban-hang-lap', effect: 'write', idempotency: 'required', sideEffects: ['settings'],
  input: z.object({ branch: z.string().regex(/^[A-Z0-9_.-]{0,20}$/) }), output: z.object({ branch: z.string(), theme_seen: z.boolean() }),
  expose: { http: { method: 'POST', path: '/api/v1/kiot/cai-dat/giao-dien/da-xem' }, mcp: false, ai: 'deny' }, branchOf: async (_ctx, i) => i.branch || null,
  evidence: { objectType: 'kiot.shop-theme', objectId: (i) => i.branch || 'chung' },
  async handler(ctx, { branch }) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id;
    await branchExists(tx, t, branch);
    await sql`INSERT INTO kiot_thong_tin_in (tenant_id, chi_nhanh, theme_seen_at, updated_by) VALUES (${t}::bigint, ${branch}, now(), ${ctx.actor.id})
      ON CONFLICT (tenant_id, chi_nhanh) DO UPDATE SET theme_seen_at = coalesce(kiot_thong_tin_in.theme_seen_at, excluded.theme_seen_at)`.execute(tx);
    return { branch, theme_seen: true };
  },
});

// [2026-12-27 10:59 PM Johnny Chu - Chu Hoàng Anh] P5-GD-MAU — màu chủ đạo tự chọn (open-pos@104b3075:functions/ajax/class-tgs-pos-ajax-order.php:8965-8984). Hệ cũ gõ sai thì lặng lẽ về màu gốc; ở đây báo lỗi.
export const accentSetAction = defineAction({
  id: 'kiot.shop-accent.set', title: 'Đổi màu chủ đạo máy bán', permission: 'kiot:cau-hinh-sua', effect: 'write', idempotency: 'required', sideEffects: ['settings'],
  input: z.object({ branch: z.string().regex(/^[A-Z0-9_.-]{0,20}$/), color: z.string().regex(/^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}))?$/).describe('#rgb hoặc #rrggbb; trống = theo giao diện') }), output: z.object({ branch: z.string(), color: z.string() }),
  expose: { http: { method: 'PUT', path: '/api/v1/kiot/cai-dat/mau-chu-dao' }, mcp: false, ai: 'deny' }, branchOf: async (_ctx, i) => i.branch || null,
  evidence: { objectType: 'kiot.shop-accent', objectId: (i) => i.branch || 'chung' },
  async handler(ctx, { branch, color: raw }) {
    const tx = ctx.data.tx as unknown as Tx, t = ctx.tenant.id, low = raw.toLowerCase(), color = low.length === 4 ? `#${[...low.slice(1)].map((c) => c + c).join('')}` : low;
    await branchExists(tx, t, branch);
    await sql`INSERT INTO kiot_thong_tin_in (tenant_id, chi_nhanh, accent, updated_by) VALUES (${t}::bigint, ${branch}, ${color}, ${ctx.actor.id})
      ON CONFLICT (tenant_id, chi_nhanh) DO UPDATE SET accent = excluded.accent, updated_by = excluded.updated_by, updated_at = now()`.execute(tx);
    return { branch, color };
  },
});

/** Chi nhánh nào dùng giao diện nào; ba nhóm như open-pos@104b3075:includes/class-tgs-pos-shop-theme-report.php:63-200. */
export const themeReportAction = defineAction({
  id: 'kiot.shop-theme.report', title: 'Xem chi nhánh nào dùng giao diện nào', permission: 'kiot:cau-hinh-xem', effect: 'read', idempotency: 'natural',
  input: z.object({}), output: z.object({ counts: z.object({ untouched: z.number().int(), default: z.number().int(), changed: z.number().int() }), rows: z.array(z.object({ branch: z.string(), name: z.string(), theme: z.enum(THEMES), accent: z.string(), state: z.enum(['untouched', 'default', 'changed']) })) }),
  expose: { http: { method: 'GET', path: '/api/v1/kiot/cai-dat/giao-dien/chi-nhanh' }, mcp: false, ai: 'read' },
  async handler(ctx) {
    const { rows: all } = await sql<{ branch: string; name: string; theme: string; accent: string }>`SELECT DISTINCT q.chi_nhanh AS branch, coalesce(i.name, '') AS name, coalesce(i.theme, '') AS theme, coalesce(i.accent, '') AS accent
      FROM kiot_quay q LEFT JOIN kiot_thong_tin_in i ON i.tenant_id = q.tenant_id AND i.chi_nhanh = q.chi_nhanh WHERE q.tenant_id = ${ctx.tenant.id}::bigint AND q.archived_at IS NULL ORDER BY 1`.execute(ctx.data.tx as unknown as Tx);
    const counts = { untouched: 0, default: 0, changed: 0 }, rows = all.filter((r) => !ctx.branchScope || ctx.branchScope.includes(r.branch)).map((r) => {
      const theme = THEMES.find((k) => k === r.theme) ?? 'mac_dinh', state = r.theme === '' ? 'untouched' as const : theme === 'mac_dinh' ? 'default' as const : 'changed' as const;
      counts[state] += 1;
      return { ...r, theme, state };
    });
    return { counts, rows };
  },
});
