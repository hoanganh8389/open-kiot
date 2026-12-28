// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:12 PM Johnny Chu - Chu Hoàng Anh] L1-CHON-QUA — E2E quà lựa chọn: khai ở màn Khuyến mại, khách chọn 2 trong 3 quà ở quầy; trên API + PostgreSQL thật.
import { expect, test } from '@playwright/test';
import { query } from './csdl';
import { HANG_RIENG, confirm, dialog, open, receipt, scan } from './mau';

const { KMQUA_1: MUA, KMQUA_2: NO, KMQUA_4: XX, CHONQUA_1: LAC } = HANG_RIENG;
const CHU = 'chu-chon-qua@vi-du.test';
test.beforeAll(async () => {
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]);
});
test.afterAll(async () => { await query("UPDATE kiot_khuyen_mai SET active = false, archived_at = coalesce(archived_at, now()) WHERE code = 'E2ECHON2'"); }); // quầy của tệp khác không dính chương trình này

test('khách chọn 2 trong 3 quà: chưa đủ thì chưa thu tiền được và chưa có dòng quà; chọn món thứ ba thì thay món chọn sớm nhất; đơn lưu đúng hai quà', async ({ page }) => {
  await open(page, 'CHONQUA', CHU);
  await page.goto('/#/thiet-lap/khuyen-mai');
  await page.getByRole('button', { name: 'Lập khuyến mại', exact: true }).click();
  const hop = dialog(page), chon = async (o: string, sku: string) => { const x = hop.getByLabel(`${o}: gõ mã hoặc tên hàng`); await x.fill(sku); await x.press('Enter'); await hop.getByRole('button', { name: new RegExp(`^\\+ ${sku} `) }).click(); };
  await hop.getByLabel('Loại khuyến mại').selectOption('buy_get');
  await hop.getByLabel('Mã khuyến mại').fill('E2ECHON2');
  await hop.getByLabel('Tên khuyến mại').fill('Mua gối chọn hai quà');
  await chon('Hàng phải mua', MUA.sku);
  for (const x of [NO, XX, LAC]) await chon('Quà tặng', x.sku);
  await hop.getByLabel('Khách chọn mấy món (trống = 1)').fill('3');
  await hop.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(hop.getByRole('alert')).toContainText('ít hơn số quà đã khai');
  await hop.getByLabel('Khách chọn mấy món (trống = 1)').fill('2');
  await hop.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu chương trình E2ECHON2.' })).toBeVisible();

  await page.getByRole('link', { name: 'Bán hàng', exact: true }).click();
  await scan(page, MUA.barcode);
  await expect(page.getByTestId('total')).toHaveText('100.000');
  await page.keyboard.press('F7');
  const bang = page.getByTestId('promo-table'), o = (ten: string) => bang.locator('tbody tr').filter({ hasText: ten }), di = dialog(page).getByRole('button', { name: 'Tiến hành thanh toán' }), tick = (ten: string) => o(ten).getByRole('checkbox');
  await expect(o(NO.name)).toContainText('khách chọn 2 quà');
  await o(NO.name).click();
  await expect(tick(NO.name)).toBeChecked();
  await expect(bang.getByRole('alert')).toContainText('Cần chọn đủ quà');
  await expect(di).toBeDisabled();
  await o(XX.name).click();
  await expect(tick(XX.name)).toBeChecked();
  await expect(tick(NO.name)).toBeChecked();
  await expect(bang.getByRole('alert')).toHaveCount(0);
  await o(LAC.name).click();
  await expect(tick(LAC.name)).toBeChecked();
  await expect(tick(XX.name)).toBeChecked();
  await expect(tick(NO.name)).not.toBeChecked();
  await expect(di).toBeEnabled();
  await di.click();
  await expect(confirm(page)).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect(receipt(page)).toContainText(XX.name);
  await expect(receipt(page)).toContainText(LAC.name);
  await page.keyboard.press('Enter');
  const qua = await query('SELECT l.sku, l.unit_qty::int AS sl FROM kiot_sale_line l JOIN kiot_sale s ON s.id = l.sale_id JOIN kiot_quay q ON q.id = s.quay_id WHERE q.code = $1 AND l.is_gift ORDER BY l.sku', ['CHONQUA']);
  expect(qua).toEqual([{ sku: LAC.sku, sl: 1 }, { sku: XX.sku, sl: 1 }]);
});
