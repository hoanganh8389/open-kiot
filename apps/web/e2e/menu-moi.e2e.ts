// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 06:16 PM Johnny Chu - Chu Hoàng Anh] L4-MENU-MOI — E2E menu đầu trang trên API thật: chấm "mới", mục trên thanh menu mở thành tab, ô số phiếu xuất.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { HANG, confirm, open, receipt, row, scan, search } from './mau';
import { dangO, muc, nhom, tabGhim, toi } from './menu';

const thietLap = (p: Page) => nhom(p, 'Thiết lập');
const cham = (p: Page, x: Locator) => x.evaluate((e) => getComputedStyle(e, '::after').width);

test('mục mới đeo chấm, nhóm có mục mới bên trong cũng đeo; mở màn đó rồi thì hết, tải lại vẫn hết', async ({ page }) => {
  await open(page, 'MENUMOI', 'quan-ly@vi-du.test');
  await expect(tabGhim(page, 'Đơn online')).toHaveAttribute('title', 'Mới');
  expect(await cham(page, tabGhim(page, 'Đơn online'))).toBe('8px');
  await expect(muc(page, 'Đơn hàng')).not.toHaveAttribute('data-new');
  await expect(thietLap(page)).toHaveAttribute('title', 'Có mục mới');
  await toi(page, 'Đơn online');
  await dangO(page, 'Đơn online');
  await expect(tabGhim(page, 'Đơn online')).not.toHaveAttribute('data-new');
  await expect(thietLap(page)).toHaveAttribute('data-new'); // mục mới ở nhóm Thiết lập chưa mở
  await thietLap(page).click();
  const khoQua = page.getByRole('link', { name: 'Kho quà', exact: true });
  await expect(khoQua).toHaveAttribute('title', 'Mới');
  await expect(page.getByRole('link', { name: 'Giá bán', exact: true })).not.toHaveAttribute('data-new');
  await khoQua.click();
  await expect(page.getByText('Quản trị cửa hàng')).toBeVisible();
  await page.goto('/#/thiet-lap/giao-dien'); // [2027-01-01 10:40 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-XEM — trang chọn giao diện chưa ai mở cũng làm nhóm Thiết lập đeo chấm
  await expect(page.getByRole('link', { name: 'Giao diện máy bán', exact: true })).not.toHaveAttribute('data-new');
  await page.goto('/#/ban-hang');
  await page.reload();
  await expect(search(page)).toBeFocused();
  for (const x of [tabGhim(page, 'Đơn online'), thietLap(page)]) await expect(x).not.toHaveAttribute('data-new');
});

test('bấm mục trên thanh menu thì mở thành tab trên màn bán, giỏ hàng còn nguyên; bấm lại không mở trùng', async ({ page }) => {
  await open(page, 'MENUMOI');
  await scan(page, HANG.khan.barcode);
  await expect(row(page, HANG.khan.name)).toBeVisible();
  const tab = page.getByRole('tablist', { name: 'Trang đang mở' }).getByRole('tab'), co = await tab.count();
  await toi(page, 'Đơn hàng');
  await expect(tab).toHaveCount(co + 1);
  await expect(tab.filter({ hasText: 'Đơn hàng' })).toHaveAttribute('aria-selected', 'true');
  await toi(page, 'Đơn hàng');
  await expect(tab).toHaveCount(co + 1);
  await tab.filter({ hasText: 'Bán hàng' }).first().click();
  await expect(row(page, HANG.khan.name)).toBeVisible();
  await toi(page, 'Đơn hàng');
  await expect(tab.filter({ hasText: 'Đơn hàng' })).toHaveAttribute('aria-selected', 'true');
  await expect(tab).toHaveCount(co + 1);
});

test('ô Số phiếu xuất chỉ đọc, ghi "Cấp khi lưu"; lưu đơn thì phiếu có số thật, hoá đơn sau lại chờ cấp', async ({ page }) => {
  await open(page, 'MENUMOI');
  const so = page.getByLabel('Số phiếu xuất');
  await expect(so).toHaveValue('Cấp khi lưu');
  await expect(so).toHaveAttribute('readonly');
  await scan(page, HANG.khan.barcode);
  await expect(row(page, HANG.khan.name)).toBeVisible();
  await expect(so).toHaveValue('Cấp khi lưu');
  await page.keyboard.press('F7');
  await confirm(page).click();
  await expect(receipt(page)).toBeVisible();
  await expect(page.getByRole('dialog', { name: /^Đã chốt đơn \S*\d+$/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(so).toHaveValue('Cấp khi lưu');
});
