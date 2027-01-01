// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 06:39 PM Johnny Chu - Chu Hoàng Anh] L1-BANG-HANG — E2E bảng hàng 13 cột ở màn bán, trên API + PostgreSQL thật.
import { expect, test } from '@playwright/test';
import { HANG, dialog, open, row, scan } from './mau';

test('bảng hàng đủ 13 cột đúng thứ tự: dòng bán, dòng quà tay có lý do ở cột Ghi chú; màn hẹp vẫn xoá được dòng', async ({ page }) => {
  await open(page, 'BANGHANG', 'quan-ly@vi-du.test');
  await scan(page, HANG.ao.barcode);
  const cart = page.locator('[data-cart]'), ban = row(page, HANG.ao.name), qua = row(page, HANG.binh.name);
  await expect(cart.locator('thead th')).toHaveText(['STT', 'Mã hàng', 'Tên hàng', 'SL', 'ĐVT', 'Đơn giá', 'Tồn kho bán', 'Thuế(%)', 'CK(%)', 'CK(VNĐ)', 'Thành tiền', 'HSD', 'Ghi chú']);
  await expect(page.getByTestId('total')).toHaveText('100.000');
  await page.getByRole('button', { name: 'Thêm quà ngoài CTKM' }).click();
  await dialog(page).getByLabel('Hàng tặng').fill(HANG.binh.barcode);
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toContainText(HANG.binh.name);
  await dialog(page).getByLabel(/^Lý do tặng/).fill('khách quen');
  await dialog(page).getByRole('button', { name: 'Thêm quà', exact: true }).click();
  await expect(qua).toHaveCount(1);
  const o = (r: typeof ban, n: number) => r.locator('td').nth(n - 1);
  await expect(ban.locator('td')).toHaveCount(13);
  await expect(qua.locator('td')).toHaveCount(13);
  for (const [n, v] of [[1, '1'], [2, HANG.ao.sku], [5, HANG.ao.unit], [6, '100.000'], [8, '8%'], [11, '100.000'], [12, '—']] as const) await expect(o(ban, n)).toHaveText(v);
  await expect(o(qua, 12)).toHaveText('—');
  await expect(o(qua, 13)).toContainText('Lý do: khách quen');
  await page.setViewportSize({ width: 390, height: 800 });
  await page.getByRole('button', { name: 'Bảng chi tiết' }).click(); // [2027-01-01 10:37 AM Johnny Chu - Chu Hoàng Anh] L1-CACH-BAY — điện thoại bày thẻ trước, bảng nằm sau nút này
  await expect(o(qua, 12)).toBeHidden();
  await page.getByRole('button', { name: `Bỏ ${HANG.binh.name}` }).click();
  await expect(qua).toHaveCount(0);
  await expect(ban).toHaveCount(1);
});

test('giỏ trống: nút Thanh toán khoá kèm lý do, F7 không mở hộp; có hàng thì mở, bỏ hết hàng thì khoá lại', async ({ page }) => {
  await open(page, 'BANGHANG', 'quan-ly@vi-du.test');
  const nut = page.getByRole('button', { name: 'Thanh toán', exact: true });
  await expect(nut).toBeDisabled();
  await expect(page.locator('.ks-pay')).toContainText('Giỏ hàng trống');
  await page.keyboard.press('F7');
  await expect(dialog(page)).toHaveCount(0);
  await scan(page, HANG.ao.barcode);
  await expect(row(page, HANG.ao.name)).toHaveCount(1);
  await expect(nut).toBeEnabled();
  await page.getByRole('button', { name: `Bỏ ${HANG.ao.name}` }).click();
  await expect(nut).toBeDisabled();
});
