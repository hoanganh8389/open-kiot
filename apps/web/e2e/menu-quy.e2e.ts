// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:26 PM Johnny Chu - Chu Hoàng Anh] L4-MENU-QUY — E2E đầu trang quầy trên API thật: hai nhóm chia cột, ẩn Quản lý quỹ khi sổ quỹ tắt, ẩn cả nhóm khi mục tiền tắt, logo cửa hàng.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { open, vaoChiNhanh, vaoNhom } from './mau';

const CHU = 'chu-menu-quy@vi-du.test', CN = 'CNMQ', CN2 = 'CNMT', LOGO = 'https://anh.mau.test/logo-menu.png';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const top = (p: Page) => p.locator('.ks-top'), thanh = (p: Page) => top(p).locator('nav'), nhom = (p: Page, ten: string) => thanh(p).getByRole('button', { name: ten, exact: true }), cot = (p: Page) => thanh(p).getByRole('region');
const muc = async (p: Page) => Object.fromEntries(await cot(p).evaluateAll((els) => els.map((e) => [e.getAttribute('aria-label'), [...e.querySelectorAll('a')].map((a) => a.textContent)])));
test.beforeAll(async () => {
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]);
  for (const [q, cn] of [['MENUQUY', CN], ['MENUTAT', CN2]]) await query('UPDATE kiot_quay SET chi_nhanh = $2 WHERE tenant_id = 9001 AND code = $1', [q, cn]);
});
test.afterAll(async () => {
  await query('UPDATE kiot_quy_so SET bat = true WHERE tenant_id = 9001 AND chi_nhanh = $1', [CN2]);
  await query("UPDATE kiot_thong_tin_in SET logo = '' WHERE tenant_id = 9001 AND chi_nhanh = $1", [CN]);
});

test('nhóm Báo cáo và Quỹ - Ngân hàng mở ra chia cột đúng mục, bấm mục thì mở màn và đóng nhóm; Esc trả con trỏ về nút', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await open(page, 'MENUQUY');
  await nhom(page, 'Báo cáo').click();
  expect(await muc(page)).toEqual({ Kho: ['Báo cáo tồn kho', 'Sổ kho theo mặt hàng', 'Thẻ kho chi tiết', 'Phiếu chuyển kho'], 'Bán hàng': ['Báo cáo bán hàng', 'Tổng hợp bán hàng', 'Báo cáo thu tiền bán hàng', 'Bán hàng theo danh mục', 'Doanh số theo ngày', 'Chính sách bán hàng', 'Giao dịch thanh toán'], 'Khách hàng': ['Sổ chăm sóc khách hàng', 'Khách hàng'], Thuế: ['Gửi thuế'] });
  const x = await cot(page).evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => [Math.round(r.left), Math.round(r.top), Math.round(r.right)]));
  expect([new Set(x.map((r) => r[0])).size, new Set(x.map((r) => r[1])).size]).toEqual([4, 1]); // bốn cột cạnh nhau, cùng hàng
  expect(Math.max(...x.map((r) => r[2]!))).toBeLessThanOrEqual(1366);
  await nhom(page, 'Quỹ - Ngân hàng').click(); // mở nhóm này thì nhóm kia đóng
  expect(await muc(page)).toEqual({ 'Quỹ tiền mặt': ['Quản lý quỹ'], 'Ngân hàng': ['Phiếu chuyển tiền'] });
  await page.keyboard.press('Escape');
  await expect(nhom(page, 'Quỹ - Ngân hàng')).toBeFocused();
  await expect(cot(page)).toHaveCount(0);
  await vaoNhom(page, 'Báo cáo', 'Tổng hợp bán hàng');
  await expect(page).toHaveURL(/#\/bao-cao\/phieu/);
  await expect(cot(page)).toHaveCount(0);
});

test('sổ quỹ của chi nhánh tắt thì mục Quản lý quỹ biến mất; tắt mục tiền ở Thiết lập thì mất cả nhóm; bật lại thì có đủ', async ({ page, browser }) => {
  await open(page, 'MENUTAT', CHU);
  await vaoNhom(page, 'Quỹ - Ngân hàng', 'Quản lý quỹ');
  await vaoChiNhanh(page, CN2, page.getByRole('button', { name: 'Tắt sổ quỹ' }));
  await page.getByRole('button', { name: 'Tắt sổ quỹ' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Tắt', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Bật sổ quỹ' })).toBeVisible();
  await nhom(page, 'Quỹ - Ngân hàng').click();
  expect(await muc(page)).toEqual({ 'Ngân hàng': ['Phiếu chuyển tiền'] }); // đổi ngay, không phải tải lại

  const khac = await (await browser.newContext()).newPage();
  await open(khac, 'MENUQUY');
  await nhom(khac, 'Quỹ - Ngân hàng').click();
  expect(await muc(khac)).toEqual({ 'Quỹ tiền mặt': ['Quản lý quỹ'], 'Ngân hàng': ['Phiếu chuyển tiền'] }); // chi nhánh khác không đổi

  await page.goto('/#/thiet-lap/quy-tien');
  const the = page.getByRole('region', { name: 'Menu Quỹ - Ngân hàng' }), doi = async (chon: string) => { await the.getByRole('radio', { name: chon }).check(); await the.getByLabel('Lý do').fill('thử menu quỹ'); await the.getByRole('button', { name: 'Lưu' }).click(); await expect(the.getByRole('status')).toBeVisible(); };
  try {
    await doi('Ẩn nhóm này');
    await expect(nhom(page, 'Quỹ - Ngân hàng')).toHaveCount(0);
    await expect(nhom(page, 'Báo cáo')).toBeVisible();
    await expect(the.locator('xpath=..').getByRole('link', { name: 'Quản lý quỹ' })).toHaveAttribute('href', '#/quy'); // vẫn có đường vào để bật lại sổ
  } finally { await doi('Hiện nhóm này'); }
  await expect(nhom(page, 'Quỹ - Ngân hàng')).toBeVisible();
  await khac.context().close();
});

test('đầu trang có logo và tên cửa hàng; chưa khai hoặc ảnh hỏng thì chỉ có tên', async ({ page }) => {
  await open(page, 'MENUQUY');
  const logo = top(page).getByRole('img', { name: 'Logo cửa hàng' }), ten = top(page).locator('> b');
  await expect(ten).not.toBeEmpty(); await expect(logo).toHaveCount(0);
  await query("INSERT INTO kiot_thong_tin_in (tenant_id, chi_nhanh, logo, updated_by) VALUES (9001, $1, $2, 'e2e') ON CONFLICT (tenant_id, chi_nhanh) DO UPDATE SET logo = excluded.logo", [CN, LOGO]);
  await page.route(LOGO, (r) => r.fulfill({ contentType: 'image/png', body: PNG }));
  await page.reload();
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBe(1);
  await page.unroute(LOGO); await page.route(LOGO, (r) => r.abort());
  await page.reload();
  await expect(ten).not.toBeEmpty(); await expect(logo).toHaveCount(0);
});
