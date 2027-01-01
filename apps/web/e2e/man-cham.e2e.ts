// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:51 PM Johnny Chu - Chu Hoàng Anh] L4-MAN-CHAM — E2E màn bán cho màn chạm trên API + PostgreSQL thật: bán hết đường trên điện thoại, đơn trùng với đơn bán từ bảng; hai công tắc; tham số địa chỉ trên máy tính.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { confirm, dialog, HANG, KHACH, open, receipt, scan, search } from './mau';

const DT = 'CHAMDT' as never, PC = 'CHAMPC' as never;
const CHU = 'chu-man-cham@vi-du.test', { sua, khan } = HANG;
const buoc = (p: Page, ten: string) => p.getByRole('navigation', { name: 'Các bước bán hàng' }).getByRole('button', { name: new RegExp(`^${ten}`) });
const khoi = (p: Page, ten: string) => p.getByRole('region', { name: ten, exact: true });
const cham = (p: Page) => p.locator('.ks-touch');
const dien = (p: Page) => p.setViewportSize({ width: 390, height: 800 });
const congTac = async () => (await query("SELECT settings->'kiot'->>'touch_on_pc' AS pc FROM tenants WHERE id = 9001"))[0]!.pc;
/** Phần của đơn do người bán quyết định: hai cách bày phải ra như nhau. */
const don = async (quay: string) => (await query(`SELECT s.total::text, s.sale_status, s.payment_status, l.sku, l.unit, l.unit_qty::text, l.gross::text, l.tax::text, l.send_tax, p.method_code, p.amount::text
  FROM kiot_sale s JOIN kiot_quay q ON q.id = s.quay_id JOIN kiot_sale_line l ON l.sale_id = s.id JOIN kiot_sale_payment p ON p.sale_id = s.id WHERE q.code = $1 ORDER BY l.sku`, [quay]));
// [2027-01-01 10:37 AM Johnny Chu - Chu Hoàng Anh] L1-CACH-BAY — quầy riêng của tệp này
test.beforeAll(async () => { for (const q of ['CHAMDT', 'CHAMPC']) await query("INSERT INTO kiot_quay (tenant_id, code, name, kho, chi_nhanh, created_by) SELECT 9001, $1, 'Quầy ' || $1, kho, chi_nhanh, 'e2e' FROM kiot_quay WHERE tenant_id = 9001 AND code = 'TRONG' ON CONFLICT (tenant_id, code) DO UPDATE SET archived_at = NULL", [q]); });
test.afterAll(() => query("UPDATE kiot_quay SET archived_at = now() WHERE tenant_id = 9001 AND code IN ('CHAMDT', 'CHAMPC')"));
test.beforeAll(() => query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]));

test('điện thoại: bấm hàng ở lưới, sửa số ở thẻ, chọn khách, thu tiền theo từng bước; đơn ghi ra trùng với đơn bán từ bảng', async ({ page, browser }) => {
  test.slow(); // hai máy bán trọn đơn
  await dien(page); await open(page, DT);
  await expect(cham(page)).toBeVisible(); await expect(page.locator('.ks-body')).toHaveCount(0);
  await expect(buoc(page, 'Chọn hàng')).toHaveAttribute('aria-current', 'step');
  const luoi = khoi(page, 'Chọn hàng');
  await luoi.getByRole('button', { name: 'Tất cả', exact: true }).click();
  const mon = luoi.getByRole('listitem').first(), ten = await mon.locator('b').innerText();
  await mon.getByRole('button').click();
  await expect(buoc(page, 'Giỏ hàng')).toContainText('1'); await buoc(page, 'Giỏ hàng').click();
  await khoi(page, 'Giỏ hàng').getByRole('button', { name: `Bỏ ${ten}` }).click(); await buoc(page, 'Chọn hàng').click();
  await scan(page, sua.barcode);
  await scan(page, khan.barcode);
  await expect(buoc(page, 'Giỏ hàng')).toContainText('2');
  await page.getByRole('button', { name: 'Xem giỏ hàng' }).click();
  const the = khoi(page, 'Giỏ hàng').locator('li').filter({ hasText: khan.name });
  await the.getByRole('button', { name: `Tăng ${khan.name}` }).click();
  await expect(the.getByRole('textbox')).toHaveValue('2');
  await expect(page.getByTestId('touch-total')).toHaveText('500.000đ');
  // không tràn ngang, nút đủ to để chạm
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const b of await the.getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await khoi(page, 'Giỏ hàng').getByRole('button', { name: 'Bảng chi tiết' }).click();
  await expect(khoi(page, 'Giỏ hàng').locator('[data-cart]')).toBeVisible(); // đủ mọi việc của bảng: chiết khấu, tồn, quà
  await khoi(page, 'Giỏ hàng').getByRole('button', { name: 'Về dạng thẻ' }).click();
  await page.keyboard.press('F4'); // phím tắt đưa con trỏ vào ô khách: sang đúng bước
  await expect(buoc(page, 'Khách hàng')).toHaveAttribute('aria-current', 'step');
  await page.getByRole('combobox', { name: 'Khách hàng' }).fill(KHACH.phone); await page.getByRole('option', { name: new RegExp(KHACH.name) }).click();
  await expect(page.getByLabel('Tên KH')).toHaveValue(KHACH.name);
  await expect(buoc(page, 'Khách hàng')).toHaveAttribute('aria-current', 'step'); // chọn khách xong không bị đẩy về bước khác
  await page.keyboard.press('F2'); await expect(buoc(page, 'Chọn hàng')).toHaveAttribute('aria-current', 'step');
  await buoc(page, 'Giỏ hàng').click();
  await page.getByRole('button', { name: 'Sang thanh toán' }).click();
  await page.getByLabel('Hình thức TT').selectOption('TM');
  await khoi(page, 'Thanh toán').getByRole('button', { name: 'Thanh toán', exact: true }).click();
  await dialog(page).getByLabel('Khách đưa').fill('500000'); await confirm(page).click();
  await expect(receipt(page).getByTestId('receipt-total')).toContainText('500.000');
  await page.keyboard.press('Enter');
  await expect(buoc(page, 'Chọn hàng')).toHaveAttribute('aria-current', 'step'); // khách kế tiếp bắt đầu lại từ đầu

  const ban = await (await browser.newContext()).newPage();
  await open(ban, PC); await expect(cham(ban)).toHaveCount(0);
  await scan(ban, sua.barcode, khan.barcode, khan.barcode);
  await expect(ban.getByTestId('total')).toHaveText('500.000');
  await ban.keyboard.press('F7'); await dialog(ban).getByLabel('Khách đưa').fill('500000'); await confirm(ban).click();
  await expect(receipt(ban)).toBeVisible();
  const a = await don('CHAMDT'); expect(a).toHaveLength(2); expect(a).toEqual(await don('CHAMPC'));
  await ban.context().close();
});

test('đổi khổ màn giữa chừng: giỏ và khách giữ nguyên ở cả hai cách bày', async ({ page }) => {
  await open(page, PC); await scan(page, khan.barcode); await expect(page.getByTestId('total')).toHaveText('35.000');
  await dien(page);
  await expect(buoc(page, 'Giỏ hàng')).toHaveAttribute('aria-current', 'step');
  await expect(khoi(page, 'Giỏ hàng').locator('li')).toContainText(khan.name);
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(cham(page)).toHaveCount(0); await expect(page.locator('[data-cart]')).toContainText(khan.name);
});

test('máy tính: tham số địa chỉ hỏi lại trước khi đổi cho cả cửa hàng, người không có quyền không đổi được; xem thử không lưu; tắt thì về bảng', async ({ page, browser }) => {
  test.slow();
  const toi = async (p: Page, v: string) => { await p.goto(`/#/ban-hang?man-cham=${v}`); };
  const tn = await (await browser.newContext()).newPage(); await open(tn, PC);
  await toi(tn, 'bat');
  await expect(dialog(tn)).toContainText('không đổi được cấu hình'); await expect(dialog(tn).getByRole('button', { name: 'Bật màn chạm trên máy tính' })).toHaveCount(0);
  await dialog(tn).getByRole('button', { name: 'Đóng' }).last().click(); await expect(cham(tn)).toHaveCount(0);
  await toi(tn, 'xem'); await expect(cham(tn)).toBeVisible(); expect(await congTac()).not.toBe('on');

  await open(page, PC, CHU);
  try {
    await toi(page, 'bat'); await expect(dialog(page)).toContainText('Mọi máy tính của cửa hàng');
    await page.keyboard.press('F4'); await expect(page.getByRole('combobox', { name: 'Khách hàng' })).not.toBeFocused(); // phím tắt không chạy sau lưng hộp
    await dialog(page).getByRole('button', { name: 'Không đổi' }).click();
    await expect(cham(page)).toHaveCount(0); expect(await congTac()).not.toBe('on'); await expect(page).toHaveURL(/#\/ban-hang$/);
    await toi(page, 'bat'); await dialog(page).getByRole('button', { name: 'Bật màn chạm trên máy tính' }).click();
    await expect(cham(page)).toBeVisible(); expect(await congTac()).toBe('on'); await expect(page).toHaveURL(/#\/ban-hang$/);
    // giỏ bên trái, lưới hàng bên phải, cùng lúc
    const [gio, luoi] = [await khoi(page, 'Giỏ hàng').boundingBox(), await khoi(page, 'Chọn hàng').boundingBox()];
    expect(gio!.x + gio!.width).toBeLessThanOrEqual(luoi!.x + 1); expect(luoi!.width).toBeGreaterThan(600);
    await expect(search(page)).toBeVisible(); await expect(buoc(page, 'Chọn hàng')).toHaveCount(0);
    await scan(page, khan.barcode); await expect(khoi(page, 'Giỏ hàng').locator('li')).toContainText(khan.name);
    await page.keyboard.press('F7'); await expect(dialog(page).getByLabel('Khách đưa')).toBeVisible(); await page.keyboard.press('Escape'); await expect(dialog(page)).toHaveCount(0); // phím tắt vẫn chạy ở màn chạm
    await page.reload(); await expect(cham(page)).toBeVisible();
  } finally { await toi(page, 'tat'); await dialog(page).getByRole('button', { name: 'Tắt màn chạm trên máy tính' }).click(); }
  await expect(cham(page)).toHaveCount(0); expect(await congTac()).toBe('off');
  await tn.context().close();
});

test('Thiết lập: tắt màn chạm thì điện thoại về bảng hàng ngay trên máy này; bật lại thì có', async ({ page }) => {
  await open(page, DT, CHU);
  const the = page.getByRole('region', { name: 'Màn bán cho màn chạm' }), doi = async (chon: RegExp) => { await page.goto('/#/thiet-lap/man-cham'); await the.getByRole('radio', { name: chon }).check(); await the.getByLabel('Lý do').fill('thử màn chạm'); await the.getByRole('button', { name: 'Lưu' }).click(); await expect(the.getByRole('status')).toBeVisible(); };
  try {
    await doi(/^Tắt/); await dien(page); await page.goto('/#/ban-hang');
    await expect(page.locator('.ks-body')).toBeVisible(); await expect(cham(page)).toHaveCount(0);
  } finally { await doi(/^Bật/); }
  await page.goto('/#/ban-hang'); await expect(cham(page)).toBeVisible();
});
