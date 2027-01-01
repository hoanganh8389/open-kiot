// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 07:52 PM Johnny Chu - Chu Hoàng Anh] P5-GD — E2E giao diện máy bán: chọn, hỏi lại, đổi ngay; quầy khác cùng chi nhánh nhận khi mở lại; giỏ đang làm còn nguyên; về mặc định.
import { expect, test } from '@playwright/test';
import { query } from './csdl';
import { dialog, HANG, open, row, scan } from './mau';
import { moMuc, muc, nhom } from './menu';

const CHU = 'chu-cua-hang@vi-du.test';
test.afterAll(() => query(`DELETE FROM kiot_thong_tin_in WHERE tenant_id = (SELECT id FROM tenants WHERE code = 'e2e')`));

test('đổi giao diện: hỏi lại, đổi ngay, giỏ còn nguyên, mở lại vẫn giữ, về mặc định được', async ({ page }) => {
  const khung = page.locator('.ks'), the = (name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) });
  const primary = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim());
  await open(page, 'QUYA');
  await scan(page, HANG.ao.barcode);
  await expect(row(page, HANG.ao.name)).toBeVisible();
  const goc = await primary();
  await page.goto('/#/thiet-lap/giao-dien');
  await expect(the('Xanh OpenSilk')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Quay lại mặc định' })).toBeDisabled();
  await the('Tết Âm lịch').click();
  await dialog(page).getByRole('button', { name: 'Thôi' }).or(dialog(page).getByRole('button', { name: 'Huỷ' })).first().click();
  await expect(khung).toHaveAttribute('data-giao-dien', 'mac_dinh');
  await the('Tết Âm lịch').click();
  await dialog(page).getByRole('button', { name: 'Đổi giao diện' }).click();
  await expect(khung).toHaveAttribute('data-giao-dien', 'tet_am_lich');
  await expect(the('Tết Âm lịch')).toHaveAttribute('aria-pressed', 'true');
  expect(await primary()).toBe('#B3141B');
  await page.goto('/#/ban-hang');
  await expect(row(page, HANG.ao.name)).toBeVisible();
  await page.reload();
  await expect(khung).toHaveAttribute('data-giao-dien', 'tet_am_lich');
  await expect(row(page, HANG.ao.name)).toBeVisible();
  await page.goto('/#/thiet-lap/giao-dien');
  await page.getByRole('button', { name: 'Quay lại mặc định' }).click();
  await dialog(page).getByRole('button', { name: 'Đổi giao diện' }).click();
  await expect(khung).toHaveAttribute('data-giao-dien', 'mac_dinh');
  expect(await primary()).toBe(goc);
});

test('màu chủ đạo: lưu thì đổi ngay và thắng màu giao diện, mở lại vẫn giữ, bỏ thì về màu cũ; bảng chi nhánh nói đúng tình trạng', async ({ page }) => {
  const primary = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim());
  await query(`DELETE FROM kiot_thong_tin_in WHERE tenant_id = (SELECT id FROM tenants WHERE code = 'e2e')`);
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]);
  await open(page, 'QUYA', CHU);
  await page.goto('/#/thiet-lap/giao-dien');
  const mau = page.getByRole('form', { name: 'Màu chủ đạo' }), bang = page.getByRole('region', { name: 'Giao diện của các chi nhánh' });
  await expect(bang).toContainText('0 đã đổi');
  const goc = await primary(), ma = mau.getByLabel('Mã màu');
  await ma.fill('#12345');
  await expect(mau.getByRole('button', { name: 'Lưu màu' })).toBeDisabled();
  await ma.fill('#ffd400');
  await expect(mau).toContainText('Màu này nhạt');
  await ma.fill('#7C3AED');
  await mau.getByRole('button', { name: 'Lưu màu' }).click();
  await expect.poll(primary).toBe('#7c3aed');
  await expect(bang).toContainText('#7c3aed');
  await page.getByRole('button', { name: /^Noel/ }).click();
  await dialog(page).getByRole('button', { name: 'Đổi giao diện' }).click();
  await expect(bang).toContainText('1 đã đổi');
  expect(await primary()).toBe('#7c3aed');
  await page.reload();
  await expect.poll(primary).toBe('#7c3aed');
  await mau.getByRole('button', { name: 'Bỏ màu riêng' }).click();
  await expect.poll(primary).toBe('#1E6B3A');
  await page.getByRole('button', { name: 'Quay lại mặc định' }).click();
  await dialog(page).getByRole('button', { name: 'Đổi giao diện' }).click();
  await expect.poll(primary).toBe(goc);
  await expect(bang).toContainText('1 chọn mặc định');
});

// [2027-01-01 10:40 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-XEM —
test('chi nhánh chưa mở trang giao diện thì mục Thiết lập đeo chấm; mở một lần thì tắt ở mọi máy của chi nhánh, chi nhánh khác vẫn nhắc; không thành đã chọn giao diện', async ({ page, browser }) => {
  test.slow();
  for (const [q, cn] of [['GDXA', 'CNGDA'], ['GDXB', 'CNGDB']]) await query("INSERT INTO kiot_quay (tenant_id, code, name, kho, chi_nhanh, created_by) VALUES (9001, $1, 'Quầy ' || $1, 'KE2E', $2, 'e2e') ON CONFLICT (tenant_id, code) DO UPDATE SET archived_at = NULL", [q, cn]);
  const may2 = await (await browser.newContext()).newPage(), moi = (p: typeof page) => moMuc(p, 'Cài đặt');
  try {
    await open(page, 'GDXA' as never);
    await expect(nhom(page, 'Thiết lập')).toHaveAttribute('title', 'Có mục mới');
    await expect(await moi(page)).toHaveAttribute('title', 'Mới');
    await (await moi(page)).click();
    const gd = page.getByRole('link', { name: 'Giao diện máy bán', exact: true });
    await expect(gd).toHaveAttribute('title', 'Mới');
    expect(await query("SELECT 1 FROM kiot_thong_tin_in WHERE chi_nhanh = 'CNGDA'")).toEqual([]); // mở Thiết lập chưa phải mở trang giao diện
    await gd.click();
    await expect(gd).not.toHaveAttribute('data-new');
    await expect(muc(page, 'Cài đặt')).not.toHaveAttribute('data-new');
    expect(await query("SELECT theme, accent, theme_seen_at IS NOT NULL AS xem FROM kiot_thong_tin_in WHERE chi_nhanh = 'CNGDA'")).toEqual([{ theme: '', accent: '', xem: true }]);
    await open(may2, 'GDXA' as never);
    await expect(muc(may2, 'Cài đặt')).not.toHaveAttribute('data-new');
    await may2.getByRole('combobox', { name: 'Quầy', exact: true }).selectOption('GDXB');
    await expect(muc(may2, 'Cài đặt')).toHaveAttribute('data-new');
  } finally { await may2.context().close(); await query("UPDATE kiot_quay SET archived_at = now() WHERE tenant_id = 9001 AND code IN ('GDXA', 'GDXB')"); }
});
