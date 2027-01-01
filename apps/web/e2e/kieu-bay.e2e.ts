// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 08:12 PM Johnny Chu - Chu Hoàng Anh] L2-KIEU-BAY — E2E hỏi một lần kiểu bày màn bán: chủ bật hỏi, thu ngân trả lời trên máy bàn, máy khác không bị hỏi lại; màn hẹp không hỏi.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { query } from './csdl';
import { dialog, HANG, MAT_KHAU, open, row, scan, search } from './mau';

const CHU = 'chu-kieu-bay@vi-du.test';
let seq = 0;
/** [2027-01-01 10:37 AM Johnny Chu - Chu Hoàng Anh] L1-CACH-BAY — cài đặt chỉ ghi thêm: bật, dọn đều bằng đúng lệnh lưu của chủ cửa hàng. */
async function dat(r: APIRequestContext, path: string, data: object) {
  await query('DELETE FROM auth_throttle');
  const token = (await (await r.post('/api/v1/auth/login', { data: { email: CHU, password: MAT_KHAU, tenantCode: 'e2e', refreshTransport: 'body' } })).json()).data.accessToken as string;
  expect((await r.put(path, { data: { ...data, reason: 'bài thử' }, headers: { authorization: `Bearer ${token}`, 'idempotency-key': `e2e-kb-${Date.now()}-${++seq}` } })).status()).toBe(200);
}
const HOI = '/api/v1/kiot/cai-dat/kieu-bay', BAN = '/api/v1/kiot/cai-dat/ban-hang';
/** Trả cửa hàng về như cũ để bài khác không bị hỏi, không đổi kiểu bày. */
const ve = async (r: APIRequestContext) => { await query('DELETE FROM kiot_kieu_bay WHERE tenant_id = 9001'); await dat(r, HOI, { ask: false }); await dat(r, BAN, { touch_on_pc: false }); };
test.beforeAll(() => query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]));
test.afterEach(({ request }) => ve(request));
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
  test.slow();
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
  await expect(quay.getByRole('combobox', { name: 'Khách hàng' })).not.toBeFocused(); // F4 không kéo con trỏ ra ô khách phía sau hộp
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
  const cham = (p: Page) => p.locator('.ks-touch'), the = cham(quay).getByRole('region', { name: 'Giỏ hàng', exact: true }).locator('li');
  await expect(the).toContainText(HANG.khan.name); // Đơn giản: máy bàn đổi sang màn chạm, giỏ còn nguyên
  await quay.reload();
  await expect(the).toContainText(HANG.khan.name);
  await expect(hoi(quay)).toHaveCount(0);
  await quay.context().close();

  await page.reload();
  await expect(dang(page)).toContainText(/Đơn giản · .*Lan/);
  await expect(dang(page).locator('dd').first()).toHaveText('Đơn giản');
  await page.goto('/#/ban-hang');
  await expect(cham(page)).toBeVisible(); // cả cửa hàng dùng chung
  await expect(search(page)).toBeVisible();
  await expect(hoi(page)).toHaveCount(0);
});

test('màn hẹp hơn máy bàn thì không hỏi; nới rộng thành máy bàn mới hỏi; máy khác vừa trả lời thì hộp tự đóng khi bấm', async ({ page, request }) => {
  await dat(request, HOI, { ask: true });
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
