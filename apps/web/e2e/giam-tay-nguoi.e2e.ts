// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 08:00 PM Johnny Chu - Chu Hoàng Anh] L2-GIAM-TAY — E2E chủ cửa hàng chọn đích danh thu ngân được giảm tay; thu ngân đó giảm được, người khác không; thu quyền giữa chừng thì máy chủ chặn. API + PostgreSQL thật.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { confirm, dialog, HANG, open, receipt, scan } from './mau';

const CHU = 'chu-giam-tay@vi-du.test', TN = 'tn-giam-tay@vi-du.test', TEN = 'Thu Ngân Hà';
const payExact = async (p: Page) => { await p.keyboard.press('F7'); await expect(confirm(p)).toBeEnabled(); await p.keyboard.press('Enter'); await expect(receipt(p)).toBeVisible(); };
const o = (p: Page) => p.getByRole('switch', { name: `Cho ${TEN} giảm tay` });
const giam = async (p: Page) => { await p.getByLabel(`Chiết khấu % ${HANG.sua.name}`).fill('10'); await p.keyboard.press('Enter'); await dialog(p).getByRole('textbox').fill('khách quen'); await p.keyboard.press('Enter'); await expect(p.getByTestId('total')).toHaveText('387.000'); };
const vao = async (p: Page) => { await p.goto('/#/thiet-lap/giam-tay'); await p.getByLabel('Tìm theo tên hoặc email').fill('tn-giam-tay'); await p.getByRole('button', { name: 'Tìm', exact: true }).click(); await expect(o(p)).toBeVisible(); };
test.beforeAll(async () => {
  for (const [email, ten, vai] of [[CHU, 'Chủ', 'owner'], [TN, TEN, 'kiot_thu_ngan']]) await query('INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, $2, password_hash, $3, now() FROM users WHERE email = \'quan-ly@vi-du.test\' ON CONFLICT DO NOTHING', [email, ten, vai]);
});

test('chọn thu ngân ở Thiết lập thì người đó giảm tay được, người khác vẫn không; bỏ chọn giữa chừng thì chốt đơn bị chặn', async ({ page, browser }) => {
  await open(page, 'GIAMNGUOI', CHU);
  await vao(page);
  await expect(o(page)).not.toBeChecked();
  await expect(page.getByRole('radio', { name: /^Chỉ người được chọn/ })).toBeChecked();
  await o(page).click();
  await expect(o(page)).toBeChecked();
  await expect(page.getByText('Đang chọn 1 người.')).toBeVisible();

  const tn = await (await browser.newContext()).newPage();
  await open(tn, 'GIAMNGUOI', TN);
  await scan(tn, HANG.sua.barcode); // 430.000
  await giam(tn);
  await payExact(tn);
  expect(await query("SELECT l.discount_gross::text AS d, l.manual_reason AS r FROM kiot_sale_line l JOIN kiot_sale s ON s.id = l.sale_id JOIN kiot_quay q ON q.id = s.quay_id WHERE q.code = 'GIAMNGUOI'")).toEqual([{ d: '43000.00', r: 'khách quen' }]);

  const khac = await (await browser.newContext()).newPage();
  await open(khac, 'GIAMNGUOI');
  await scan(khac, HANG.sua.barcode);
  await expect(khac.getByTestId('total')).toHaveText('430.000');
  await expect(khac.getByLabel(/^Chiết khấu/)).toHaveCount(0);
  await khac.context().close();

  await tn.keyboard.press('Enter'); // đóng màn đã chốt, bán đơn kế tiếp
  await scan(tn, HANG.sua.barcode);
  await giam(tn);
  await o(page).click();
  await expect(o(page)).not.toBeChecked();
  await tn.keyboard.press('F7'); await expect(confirm(tn)).toBeEnabled();
  await tn.keyboard.press('Enter');
  await expect(tn.getByRole('alert').filter({ hasText: 'chưa được phép tặng quà hoặc giảm' }).first()).toBeVisible();
  expect(await query("SELECT count(*)::int AS n FROM kiot_sale s JOIN kiot_quay q ON q.id = s.quay_id WHERE q.code = 'GIAMNGUOI'")).toEqual([{ n: 1 }]);
  await tn.context().close();
});
