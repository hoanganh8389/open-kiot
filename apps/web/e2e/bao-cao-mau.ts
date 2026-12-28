// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 08:15 PM Johnny Chu - Chu Hoàng Anh] L4-BCB-2 — dữ liệu và thao tác chung của E2E nhóm màn Báo cáo: một chi nhánh, đơn hôm qua, đơn hôm nay, đơn ghi nợ, phiếu trả, phiếu thu nợ.
import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { query } from './csdl';
import { TODAY } from './kho-mau';
import { client, open, vaoChiNhanh, vaoNhom } from './mau';

export const NGAY = (lui: number) => new Date(Date.parse(TODAY) - lui * 86_400_000).toISOString().slice(0, 10), vn = (d: string) => d.split('-').reverse().join('/');
export interface Phieu { s1: string; s2: string; s3: string; s1Id: string; tra: string; no: string }
export async function gieo(request: APIRequestContext): Promise<Phieu> {
  const post = await client(request), id: Record<string, string> = {}, khach = { partner_name: 'Chị Bưởi', partner_phone: '0955000077' };
  for (const [sku, name, gia] of [['0BC1', 'Áo len bé', '100000'], ['0BC2', 'Mũ vải', '50000'], ['0BC3', 'Kẹo dừa', '12000']] as const) {
    const d = await post('/api/v1/catalog/item', { code: sku, name, uom: 'Cái' });
    id[sku] = String(d.item_id ?? d.id);
    await post('/api/v1/kiot/hang-ban', { item_id: id[sku], tax_code: 'R08' });
    await post('/api/v1/kiot/gia', { item_id: id[sku], unit: 'Cái', kho: '', gia });
    await post('/api/v1/kiot/ton-kho/kiem-ke', { kho: 'KBC', lines: [{ item_id: id[sku], counted: '100' }] });
  }
  await query("WITH c AS (INSERT INTO cc_categories (tenant_id, kind, code, name, created_by) VALUES (9001, 'group', 'BCVAI', 'Đồ vải', 'e2e') RETURNING id) INSERT INTO cc_categories (tenant_id, kind, code, name, parent_id, created_by) SELECT 9001, 'group', x.c, x.n, c.id, 'e2e' FROM c, (VALUES ('BCAO', 'Áo ấm'), ('BCMU', 'Mũ nón')) x (c, n)");
  for (const [sku, g] of [['0BC1', 'BCAO'], ['0BC2', 'BCMU']] as const) await query("UPDATE cc_items SET category_id = (SELECT id FROM cc_categories WHERE tenant_id = 9001 AND code = $1) WHERE id = $2", [g, id[sku]]);
  const ban = (body: object) => post('/api/v1/kiot/ban-hang', { quay: 'BCA', ...body });
  const s1 = await ban({ lines: [{ line_key: 'a', item_id: id['0BC1'], qty: '2', discount_gross: '20000', manual_reason: 'khách quen' }], payments: [{ method: 'TM', amount: '100000' }, { method: 'CK', amount: '80000' }], ...khach });
  const [don] = await query('SELECT id FROM kiot_sale WHERE tenant_id = 9001 AND doc_ref = $1', [s1.sale_id]);
  await query(`SET session_replication_role = replica; UPDATE kiot_sale SET business_date = business_date - 1, created_at = created_at - interval '1 day' WHERE id = ${Number(don!.id)}; SET session_replication_role = DEFAULT`);
  const s2 = await ban({ lines: [{ line_key: 'a', item_id: id['0BC2'], qty: '3' }], payments: [{ method: 'TM', amount: '50000' }], debt: '100000', ...khach });
  const s3 = await ban({ lines: [{ line_key: 'a', item_id: id['0BC3'], qty: '1' }, { line_key: 'q', item_id: id['0BC1'], qty: '1', is_gift: true, manual_reason: 'tặng thêm' }], payments: [{ method: 'CK', amount: '12000', reference: 'FT-BC-1' }], note: 'giao chiều' });
  const t = await post('/api/v1/kiot/tra-hang', { quay: 'BCA', sale_no: s1.sale_no, refund_method: 'TM', reason: 'chật', lines: [{ line_key: 'a', qty: '1' }] });
  const n = await post('/api/v1/kiot/thu-no', { quay: 'BCA', partner_code: khach.partner_phone, payments: [{ method: 'CK', amount: '30000', reference: 'FT-BC-2' }], note: 'trả bớt' });
  return { s1: s1.sale_no!, s2: s2.sale_no!, s3: s3.sale_no!, s1Id: s1.sale_id!, tra: t.return_no!, no: (n.receipts as unknown as { receipt_no: string }[])[0]!.receipt_no };
}
export const chan = (p: Page) => p.locator('.st-table tfoot td');
/** Mở màn Báo cáo của chi nhánh CNBC, rồi sang báo cáo `tab`. */
export async function baoCao(page: Page, tab?: string) {
  await open(page, 'BCA');
  await vaoNhom(page, 'Báo cáo', 'Báo cáo bán hàng');
  await vaoChiNhanh(page, 'CNBC', page.getByRole('table', { name: 'Báo cáo bán hàng' }));
  if (!tab) return;
  await page.getByRole('link', { name: tab, exact: true }).click();
  await expect(page.getByRole('table', { name: tab })).toBeVisible();
}
export async function khoang(page: Page, tu: string, den: string) {
  for (const [o, d] of [['Từ ngày', tu], ['Đến ngày', den]] as const) { await page.getByLabel(o).fill(vn(d)); await page.keyboard.press('Tab'); }
}
