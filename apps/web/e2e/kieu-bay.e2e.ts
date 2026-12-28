// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 08:12 PM Johnny Chu - Chu Hoàng Anh] L2-KIEU-BAY — E2E hỏi một lần kiểu bày màn bán: chủ bật hỏi, thu ngân trả lời trên máy bàn, máy khác không bị hỏi lại; màn hẹp không hỏi.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { dialog, HANG, MAT_KHAU, open, row, scan, search } from './mau';

const CHU = 'chu-kieu-bay@vi-du.test';
/** Ghi thẳng một bản cài đặt mới; bản ghi chỉ thêm, không sửa bản cũ. */
const dat = (key: string, value: 'on' | 'off') => query("INSERT INTO setting_values (tenant_id, key, scope_type, value, version, reason, created_by) SELECT 9001, $1, 'tenant', to_jsonb($2::text), coalesce(max(version), 0) + 1, 'bài thử', 'e2e' FROM setting_values WHERE tenant_id = 9001 AND key = $1", [`bizcity.kiot.${key}`, value]);
/** Trả cửa hàng về như cũ để bài khác không bị hỏi, không đổi kiểu bày. */
const ve = async () => { await query('DELETE FROM auth_throttle'); await query('DELETE FROM kiot_kieu_bay WHERE tenant_id = 9001'); await dat('ask_sale_layout', 'off'); await dat('touch_on_pc', 'off'); };
test.beforeAll(() => query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]));
test.afterEach(ve);
const hoi = (p: Page) => p.getByRole('dialog', { name: 'Cửa hàng muốn màn bán hàng bày kiểu nào?' }), dang = (p: Page) => p.getByTestId('lo-state');
/** Vào máy bán khi câu hỏi có thể đang che màn. */
const vao = async (p: Page) => {
  await query('DELETE FROM auth_throttle');
  await p.goto('/#/ban-hang');
  await p.locator('input[type="email"], input[name="email"]').first().fill('lan@vi-du.test');
  await p.locator('input[type="password"]').first().fill(MAT_KHAU);
  await p.keyboard.press('Enter');
  await p.getByRole('combobox', { name: 'Quầy', exact: true }).selectOption('TRONG');
};

test('chủ bật hỏi kèm lý do; thu ngân mở máy bàn thì được hỏi, không ô nào tích sẵn, phím tắt không lọt qua; chọn xong lưu ai chọn và không máy nào bị hỏi lại', async ({ page, browser }) => {
  await open(page, 'TRONG', CHU);
  await page.goto('/#/thiet-lap/kieu-bay');
  await expect(dang(page)).toContainText('Nhiều thông tin');
  await expect(dang(page)).toContainText('Chưa trả lời');
  await page.getByRole('radio', { name: 'Hỏi một lần khi chưa ai trả lời' }).check();
  await expect(page.getByRole('button', { name: 'Lưu', exact: true })).toBeDisabled();
  await page.getByLabel('Lý do đổi').fill('mở màn mới');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã bật câu hỏi' })).toBeVisible();

  const quay = await (await browser.newContext()).newPage();
  await vao(quay);
  await expect(hoi(quay)).toBeVisible();
  const dongY = hoi(quay).getByRole('button', { name: 'Đồng ý' });
  await expect(hoi(quay).getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(dongY).toBeDisabled();
  await quay.keyboard.press('F7'); await quay.keyboard.press('F4');
  await expect(quay.getByRole('dialog')).toHaveCount(1);
  await hoi(quay).getByRole('button', { name: 'Để sau' }).click();
  await expect(hoi(quay)).toHaveCount(0);
  await scan(quay, HANG.khan.barcode);
  await expect(row(quay, HANG.khan.name)).toBeVisible(); // để sau thì bán được ngay
  await quay.reload();
  await expect(hoi(quay)).toBeVisible(); // chưa ai trả lời: mở lại thì hỏi lại
  expect(await query('SELECT 1 FROM kiot_kieu_bay WHERE tenant_id = 9001')).toEqual([]);

  // lưu được mà mất trả lời: bấm lại vẫn một câu trả lời, không báo "đã chọn rồi"
  let mat = 0;
  await quay.route('**/api/v1/kiot/cai-dat/kieu-bay', async (r) => { if (mat++) return r.continue(); await r.fetch(); await r.abort('connectionreset'); });
  await quay.route('**/api/v1/kiot/cai-dat/cua-hang', async (r) => (mat === 1 ? r.abort('connectionreset') : r.continue()));
  await hoi(quay).getByRole('radio', { name: /Đơn giản/ }).check();
  await dongY.click();
  await expect(hoi(quay).getByRole('alert')).toBeVisible();
  await dongY.click();
  await expect(hoi(quay)).toHaveCount(0);
  await expect(row(quay, HANG.khan.name)).toBeVisible();
  await quay.reload();
  await expect(row(quay, HANG.khan.name)).toBeVisible();
  await expect(hoi(quay)).toHaveCount(0);
  await quay.context().close();

  await page.reload();
  await expect(dang(page)).toContainText(/Đơn giản · .*Lan/);
  await expect(dang(page).locator('dd').first()).toHaveText('Đơn giản');
  await page.goto('/#/ban-hang');
  await expect(search(page)).toBeVisible();
  await expect(hoi(page)).toHaveCount(0);
});

test('màn hẹp hơn máy bàn thì không hỏi; nới rộng thành máy bàn mới hỏi; máy khác vừa trả lời thì hộp tự đóng khi bấm', async ({ page }) => {
  await dat('ask_sale_layout', 'on');
  await page.setViewportSize({ width: 900, height: 800 });
  const doc = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/kiot/cai-dat/cua-hang' && r.ok());
  await vao(page);
  expect((await (await doc).json()).data.layout_ask).toBe(true);
  await expect(search(page)).toBeVisible();
  await expect(hoi(page)).toHaveCount(0);
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(hoi(page)).toBeVisible();
  await query("INSERT INTO kiot_kieu_bay (tenant_id, choice, chosen_by, chosen_by_name) VALUES (9001, 'detail', 'user:0', 'Máy khác')");
  await hoi(page).getByRole('radio', { name: /Đơn giản/ }).check();
  await hoi(page).getByRole('button', { name: 'Đồng ý' }).click();
  await expect(hoi(page)).toHaveCount(0);
  expect(await query('SELECT choice, chosen_by_name FROM kiot_kieu_bay WHERE tenant_id = 9001')).toEqual([{ choice: 'detail', chosen_by_name: 'Máy khác' }]);
});
