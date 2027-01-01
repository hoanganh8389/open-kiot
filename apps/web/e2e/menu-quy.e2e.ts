// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 10:14 AM Johnny Chu - Chu Hoàng Anh] L1-MENU-QUY — E2E đầu trang quầy trên API thật: nhóm Báo cáo và Quỹ - Ngân hàng chia cột, ẩn Quản lý quỹ khi sổ quỹ tắt, ẩn cả nhóm khi mục tiền tắt, logo và tên cửa hàng.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { query } from './csdl';
import { MAT_KHAU, open, vaoChiNhanh } from './mau';
import { nhom, tabGhim, thanhNhom, toi } from './menu';

const CHU = 'chu-menu-quy@vi-du.test', CN = 'CNMQ', CN2 = 'CNMT', A = 'MQA' as never, B = 'MQB' as never, LOGO = 'https://anh.mau.test/logo-menu.png', QUY = 'Quỹ - Ngân hàng';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const cot = (p: Page) => thanhNhom(p).getByRole('region').filter({ visible: true });
const muc = async (p: Page) => Object.fromEntries(await cot(p).evaluateAll((els) => els.map((e) => [e.getAttribute('aria-label'), [...e.querySelectorAll('a')].map((a) => a.textContent)])));
let seq = 0;
/** Lệnh ghi thật của chủ cửa hàng: dọn công tắc bằng đúng lệnh lưu, vì cài đặt chỉ ghi thêm. */
async function goi(r: APIRequestContext, path: string, data: object) {
  await query('DELETE FROM auth_throttle');
  const token = (await (await r.post('/api/v1/auth/login', { data: { email: CHU, password: MAT_KHAU, tenantCode: 'e2e', refreshTransport: 'body' } })).json()).data.accessToken as string;
  const s = await r.put(path, { data, headers: { authorization: `Bearer ${token}`, 'idempotency-key': `e2e-mq-${Date.now()}-${++seq}` } });
  expect(s.status()).toBe(200);
}
test.beforeAll(async () => {
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]);
  for (const [q, cn] of [[A, CN], [B, CN2]]) await query("INSERT INTO kiot_quay (tenant_id, code, name, kho, chi_nhanh, created_by) VALUES (9001, $1, 'Quầy ' || $1, 'KE2E', $2, 'e2e') ON CONFLICT (tenant_id, code) DO UPDATE SET archived_at = NULL", [q, cn]);
});
test.afterAll(async ({ request }) => {
  await goi(request, '/api/v1/kiot/cai-dat/ban-hang', { money_section: true, reason: 'dọn ca kiểm' });
  await goi(request, '/api/v1/kiot/quy/bat-tat', { chi_nhanh: CN2, on: true });
  await query('DELETE FROM kiot_thong_tin_in WHERE tenant_id = 9001 AND chi_nhanh = $1', [CN]);
  await query('UPDATE kiot_quay SET archived_at = now() WHERE tenant_id = 9001 AND code = ANY($1)', [[A, B]]);
});

test('Báo cáo và Quỹ - Ngân hàng mở ra chia cột cạnh nhau đúng mục; mở nhóm này thì nhóm kia đóng', async ({ page }) => {
  await open(page, A);
  for (const [ten, du] of [
    ['Báo cáo', { 'Bán hàng': ['Báo cáo bán hàng', 'Tổng hợp bán hàng', 'Báo cáo thu tiền bán hàng', 'Bán hàng theo danh mục', 'Doanh số theo ngày', 'Chính sách bán hàng'], 'Khách hàng': ['Tra cứu lịch sử toàn quốc', 'Sổ chăm sóc khách hàng'], Thuế: ['Gửi thuế'] }],
    [QUY, { 'Quỹ tiền mặt': ['Quản lý quỹ'], 'Ngân hàng': ['Phiếu chuyển tiền', 'Giao dịch thanh toán'] }],
  ] as const) {
    await nhom(page, ten).click();
    expect(await muc(page)).toEqual(du);
    const x = await cot(page).evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => [Math.round(r.left), Math.round(r.top), Math.round(r.right)]));
    const n = Object.keys(du).length;
    expect([new Set(x.map((r) => r[0])).size, new Set(x.map((r) => r[1])).size]).toEqual([n, 1]); // mỗi phần một cột, cùng hàng
    expect(Math.max(...x.map((r) => r[2]!))).toBeLessThanOrEqual(1366);
  }
});

test('sổ quỹ của chi nhánh tắt thì mất mục Quản lý quỹ; tắt mục tiền ở Thiết lập thì mất cả nhóm; bật lại thì có đủ', async ({ page, browser }) => {
  test.slow(); // hai máy, nhiều màn
  await open(page, B, CHU);
  await toi(page, 'Quản lý quỹ');
  await vaoChiNhanh(page, CN2, page.getByRole('button', { name: 'Tắt sổ quỹ' }));
  await page.getByRole('button', { name: 'Tắt sổ quỹ' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Tắt', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Bật sổ quỹ' })).toBeVisible();
  await nhom(page, QUY).click();
  expect(await muc(page)).toEqual({ 'Ngân hàng': ['Phiếu chuyển tiền', 'Giao dịch thanh toán'] }); // đổi ngay, không phải tải lại

  const khac = await (await browser.newContext()).newPage();
  await open(khac, A);
  await nhom(khac, QUY).click();
  expect(Object.keys(await muc(khac))).toEqual(['Quỹ tiền mặt', 'Ngân hàng']); // chi nhánh khác không đổi

  await page.goto('/#/thiet-lap/quy-tien');
  const the = page.getByRole('region', { name: 'Menu Quỹ - Ngân hàng' }), doi = async (chon: string) => {
    await the.getByRole('radio', { name: chon }).check(); await the.getByLabel('Lý do').fill('thử menu quỹ'); await the.getByRole('button', { name: 'Lưu' }).click(); await expect(the.getByRole('status')).toBeVisible();
  };
  await doi('Ẩn nhóm này');
  await expect(nhom(page, QUY)).toHaveCount(0);
  await expect(nhom(page, 'Báo cáo')).toBeVisible();
  await expect(tabGhim(page, 'Giao dịch thanh toán')).toBeVisible(); // giao dịch ngân hàng của Open POS nằm ở Báo cáo nên vẫn còn lối vào
  await expect(page.getByRole('main').getByRole('link', { name: 'Quản lý quỹ' })).toHaveAttribute('href', '#/quy'); // vẫn có đường vào để bật lại sổ
  await khac.reload();
  await expect(nhom(khac, 'Báo cáo')).toBeVisible();
  await expect(nhom(khac, QUY)).toHaveCount(0); // máy khác nhận khi tải lại
  await doi('Hiện nhóm này');
  await expect(nhom(page, QUY)).toBeVisible();
  await khac.context().close();
});

test('đầu trang có logo và tên cửa hàng của chi nhánh; chưa khai logo hoặc ảnh hỏng thì là chữ cái đầu; quầy chi nhánh khác không đổi', async ({ page }) => {
  await open(page, A);
  const dau = page.locator('.ks-top > b'), logo = dau.getByRole('img', { name: 'Logo cửa hàng' });
  await expect(dau).toContainText('Cửa hàng E2E'); await expect(logo).toHaveCount(0); await expect(dau.locator('i')).toHaveText('C');
  await query("INSERT INTO kiot_thong_tin_in (tenant_id, chi_nhanh, name, logo, updated_by) VALUES (9001, $1, 'Sữa Mẫu Quận 1', $2, 'e2e') ON CONFLICT (tenant_id, chi_nhanh) DO UPDATE SET name = excluded.name, logo = excluded.logo", [CN, LOGO]);
  await page.route(LOGO, (r) => r.fulfill({ contentType: 'image/png', body: PNG }));
  await page.reload();
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((e: HTMLImageElement) => [e.naturalWidth, Math.round(e.getBoundingClientRect().height)])).toEqual([1, 28]);
  await expect(dau).toContainText('Sữa Mẫu Quận 1'); await expect(dau.locator('i')).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Quầy', exact: true }).selectOption(B);
  await expect(dau).toContainText('Cửa hàng E2E'); await expect(logo).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Quầy', exact: true }).selectOption(A);
  await page.unroute(LOGO); await page.route(LOGO, (r) => r.abort());
  await page.reload();
  await expect(dau).toContainText('Sữa Mẫu Quận 1'); await expect(logo).toHaveCount(0); await expect(dau.locator('i')).toHaveText('S');
});
