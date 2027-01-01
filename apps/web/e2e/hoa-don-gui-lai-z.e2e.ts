// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:17 PM Johnny Chu - Chu Hoàng Anh] L2-GUI-LAI-Z — E2E hoá đơn lỗi rồi quà sang bill Z: không còn nút Gửi lại, Gửi thuế lập hoá đơn không có dòng đó. API + PostgreSQL thật, nhà cung cấp hoá đơn GIẢ LẬP.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { client, dialog, HANG, itemId, open } from './mau';

const noi = (issuer: string) => query(`UPDATE tenants SET settings = jsonb_set(settings, '{kiot,einvoice_issuer}', to_jsonb($1::text)) WHERE code = 'e2e'`, [issuer]);
const hop = (p: Page) => p.getByTestId('einvoice'), nut = (p: Page, name: string) => dialog(p).getByRole('button', { name, exact: true });
/** Dòng thật sự đã tới nhà cung cấp giả lập. */
const daGui = (sale: string) => query(`SELECT l->>'name' AS ten FROM kiot_einvoice_gia_lap g JOIN kiot_einvoice e ON e.txn_id = g.txn_id JOIN kiot_sale s ON s.id = e.sale_id, jsonb_array_elements(g.request->'lines') l WHERE s.doc_ref = $1`, [sale]);
const moThue = async (p: Page, no: string) => { await p.goto('/#/gui-thue'); await p.getByText(no, { exact: true }).click(); await expect(hop(p)).toBeVisible(); };
const sangZ = async (p: Page, id: string, ten: string) => {
  await p.goto(`/#/don-hang/${id}`);
  await p.getByTestId('order-detail').getByRole('button', { name: `Sang bill Z: ${ten}` }).click();
  await p.getByRole('alertdialog').getByRole('button', { name: 'Chuyển sang bill Z' }).click();
  await expect(p.getByRole('region', { name: 'Bill Z' })).toContainText(ten);
};
test.beforeEach(() => noi('kiot'));
test.afterEach(() => noi('none'));

test('hoá đơn lỗi có quà, quà sang bill Z: nút Gửi lại mất, gọi thẳng máy chủ cũng bị chặn; Gửi thuế thì hoá đơn không có quà đó', async ({ page, request }) => {
  const post = await client(request);
  const s = await post('/api/v1/kiot/ban-hang', { quay: 'GUILAIZ', lines: [{ line_key: '1', item_id: await itemId(HANG.ao.sku), qty: '1' }, { line_key: '2', item_id: await itemId(HANG.mu.sku), qty: '1', is_gift: true, manual_reason: 'Khách quen' }], payments: [{ method: 'TM', amount: '100000' }] });
  await open(page, 'GUILAIZ');
  await moThue(page, s.sale_no!);
  await hop(page).getByLabel('Mã số thuế / căn cước').fill('0000000000');
  await hop(page).getByLabel('Tên người mua').fill('Công ty Mẫu');
  await hop(page).getByLabel('Địa chỉ').fill('1 phố Mẫu');
  await nut(page, 'Gửi thuế').click();
  await expect(hop(page)).toHaveAttribute('data-state', 'issue_error', { timeout: 15_000 });
  await nut(page, 'Tra số theo mã giao dịch').click(); // nhà cung cấp chưa có hoá đơn này: lỗi thường, có nút Gửi lại
  await expect(nut(page, 'Gửi lại')).toBeVisible({ timeout: 15_000 });

  await sangZ(page, s.sale_id!, HANG.mu.name);
  await moThue(page, s.sale_no!);
  await expect(hop(page)).toHaveAttribute('data-state', 'issue_error');
  await expect(hop(page)).toContainText(`${s.sale_no}Z`);
  await expect(nut(page, 'Gửi thuế')).toBeVisible();
  await expect(nut(page, 'Gửi lại')).toHaveCount(0);
  await expect(post(`/api/v1/kiot/hoa-don/don/${s.sale_id}/gui-lai`, {})).rejects.toThrow(/409 .*EINVOICE_HAS_Z/);
  expect(await daGui(s.sale_id!)).toEqual([]);

  await hop(page).getByLabel('Mã số thuế / căn cước').fill('0101243150');
  await nut(page, 'Gửi thuế').click();
  await expect(hop(page)).toHaveAttribute('data-state', 'done', { timeout: 15_000 });
  expect(await daGui(s.sale_id!)).toEqual([{ ten: HANG.ao.name }]);
});
