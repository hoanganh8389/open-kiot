// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-02 05:27 PM Johnny Chu - Chu Hoàng Anh] GIA-GO-TAY, MAT-HANG-SUA, MAT-HANG-HOI, CHOT-SL — E2E khung quản trị: gõ giá kiểu Việt Nam, sửa mặt hàng, đổi mã và trạng thái; màn bán: F7 khi ô số lượng còn gõ dở.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { client, dialog, HANG_RIENG, open, row, scan, signIn } from './mau';

const QL = 'quan-ly@vi-du.test', CHU = 'chu-gia@vi-du.test', ANH = process.env.KIOT_ANH;
const o = (p: Page, name: string) => p.locator(`#bz-f-${name}`);
const luu = (p: Page) => p.locator('.bz-sheet footer .bz-primary').click();
const chup = async (p: Page, ten: string) => { if (ANH) await p.screenshot({ path: `${ANH}/${ten}.png` }); };
const vao = async (p: Page, email = QL) => { await signIn(p, email); await expect(p.getByRole('combobox', { name: 'Quầy', exact: true })).toBeVisible(); };
const gia = async (id: string) => Number((await query('SELECT gia::float8 AS gia FROM kiot_gia WHERE id = $1', [id]))[0]!.gia);

test.beforeAll(async () => {
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = $2 ON CONFLICT DO NOTHING`, [CHU, QL]);
});

test('sửa giá gõ 55.000: lưu 55 nghìn, trang chi tiết hiện giá mới ngay; gõ 55,000 thì từ chối', async ({ page, request }) => {
  const post = await client(request), hang = await post('/api/v1/catalog/item', { code: 'GIAGOTAY', name: 'Hàng thử giá', uom: 'Cái' }), item = String(hang.item_id ?? hang.id);
  const id = String((await post('/api/v1/kiot/gia', { item_id: item, unit: 'Cái', kho: '', gia: '40000' })).id);
  await vao(page);
  await page.goto(`/#/kiot.gia/detail/${id}`);
  await expect(page.locator('.bz-info')).toContainText('40.000');
  await page.locator('.bz-detail header button').first().click();
  await o(page, 'gia').fill('55,000');
  await luu(page);
  await expect(page.locator('.bz-sheet .bz-invalid')).toContainText('chưa rõ là bao nhiêu');
  await chup(page, 'F11-tu-choi-55-phay-000');
  expect(await gia(id)).toBe(40000);
  await o(page, 'gia').fill('55.000');
  await luu(page);
  await expect(page.locator('.bz-sheet')).toHaveCount(0);
  expect(await gia(id)).toBe(55000);
  await expect(page.locator('.bz-info')).toContainText('55.000');
  await chup(page, 'F11-F12-gia-55-nghin');
  await page.goto('/#/kiot.gia/list?q=' + item);
  await expect(page.locator('tbody tr').filter({ hasText: '55.000' })).toContainText('Hàng thử giá');
  await chup(page, 'F13-danh-sach-gia');
});

test('chủ cửa hàng thêm và sửa được mặt hàng; đổi mã, đổi trạng thái hỏi giá trị mới', async ({ page }) => {
  await vao(page, CHU);
  await page.goto('/#/catalog.item/form');
  await expect(o(page, 'name')).toBeEditable();
  await o(page, 'code').fill('THEMTAY'); await o(page, 'name').fill('Mũ thêm tay'); await o(page, 'uom').fill('Cái'); await o(page, 'status').selectOption('active');
  await chup(page, 'F10-them-mat-hang');
  await luu(page);
  await expect(page.locator('.bz-info')).toContainText('Mũ thêm tay');
  await page.locator('.bz-detail header button').first().click();
  await o(page, 'name').fill('Mũ sửa tay');
  await expect(o(page, 'code')).not.toBeEditable();
  await chup(page, 'F10-sua-mat-hang');
  await luu(page);
  await expect(page.locator('.bz-info')).toContainText('Mũ sửa tay');

  await page.getByRole('button', { name: 'Đổi mã mặt hàng' }).click();
  await dialog(page).getByLabel('Mã mới').fill('THEMTAY2');
  await chup(page, 'F12-doi-ma');
  await dialog(page).getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.locator('.bz-info')).toContainText('THEMTAY2');
  await page.getByRole('button', { name: 'Đổi trạng thái mặt hàng' }).click();
  await expect(dialog(page).getByLabel('Trạng thái mới').locator('option')).toHaveText(['Chọn trạng thái', 'Đã ngừng']);
  await expect(dialog(page).getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(); // chưa chọn thì không gửi
  expect((await query("SELECT status FROM cc_items WHERE code = 'THEMTAY2'"))[0]!.status).toBe('active');
  await dialog(page).getByLabel('Trạng thái mới').selectOption('retired');
  await dialog(page).getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(async () => (await query("SELECT status FROM cc_items WHERE code = 'THEMTAY2'"))[0]!.status).toBe('retired');
});

test('thu ngân mở trang giá: về màn bán kèm lời báo', async ({ page }) => {
  await vao(page, 'lan@vi-du.test');
  await page.goto('/#/kiot.gia/list');
  await page.waitForURL(/#\/ban-hang$/);
  await expect(page.getByRole('alert').filter({ hasText: 'không vào được trang quản trị' })).toBeVisible();
  await chup(page, 'F13-thu-ngan');
  await page.getByRole('button', { name: 'Đã hiểu' }).click();
  await expect(page.getByText('không vào được trang quản trị')).toHaveCount(0);
});

test('F7 khi ô số lượng còn gõ dở: chốt số đang gõ rồi mới kiểm tồn', async ({ page }) => {
  await open(page, 'CHOTSL');
  await scan(page, HANG_RIENG.CHOTSL.barcode);
  const sl = row(page, HANG_RIENG.CHOTSL.name).getByLabel(/^Số lượng/);
  await expect(page.getByTestId('total')).toContainText('100.000');
  await sl.fill('99');
  await page.keyboard.press('F7');
  await expect(dialog(page)).toContainText('Giỏ vừa được cập nhật theo tồn & giá mới nhất');
  await expect(dialog(page)).toContainText('99 → 98');
  await chup(page, 'F29-f7-qua-ton');
  await page.keyboard.press('Enter');
  await expect(sl).toHaveValue('98');
  await sl.fill('2');
  await page.keyboard.press('F7');
  await expect(dialog(page)).toContainText('Thanh toán tiền mặt');
  await expect(dialog(page)).toContainText('200.000');
});
