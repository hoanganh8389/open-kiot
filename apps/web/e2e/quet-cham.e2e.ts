// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:13 PM Johnny Chu - Chu Hoàng Anh] L1-QUET — E2E máy chủ trả lời tìm hàng chậm: món quét ở hoá đơn nào vào đúng hoá đơn đó; hoá đơn đã đóng hoặc đã đổi quầy thì báo, không thêm vào chỗ khác.
import { expect, test, type Page } from '@playwright/test';
import { HANG, dialog, open, row, scan, search } from './mau';

const FIND = '**/api/v1/kiot/ban-hang/hang?**';
/** Giữ trả lời của các lượt hỏi đúng mã trong `codes` cho tới khi gọi hàm trả về. Máy chủ vẫn xử lý thật. */
async function hold(p: Page, url: string, ...codes: string[]) {
  const free = new Map<string, () => void>();
  const gates = new Map(codes.map((c) => [c, new Promise<void>((r) => free.set(c, r))]));
  const asked: string[] = [];
  await p.route(url, async (route) => {
    const u = decodeURIComponent(route.request().url());
    const c = codes.find((x) => u.includes(x));
    if (c) asked.push(c);
    const r = await route.fetch().catch(() => null);
    if (c) await gates.get(c);
    if (r) await route.fulfill({ response: r }).catch(() => undefined);
  });
  return { asked, release: (c: string) => free.get(c)!() };
}
const tab = (p: Page, no: number) => p.locator('.ks-tab').getByRole('button', { name: new RegExp(`^Hóa đơn ${no}`) });
const add = (p: Page) => p.getByRole('button', { name: 'Thêm hoá đơn' }).click();

test('quét ở Hoá đơn 1 rồi sang Hoá đơn 2 khi máy chủ chưa trả lời: món vào Hoá đơn 1; quét liên tiếp, trả lời ngược thứ tự vẫn đúng chỗ, đúng thứ tự', async ({ page }) => {
  await open(page, 'CHAM');
  const net = await hold(page, FIND, HANG.sua.barcode, HANG.khan.barcode);
  await scan(page, HANG.sua.barcode, HANG.khan.barcode);
  await expect.poll(() => net.asked).toContain(HANG.sua.barcode);
  await add(page);
  await scan(page, HANG.ta.barcode);
  net.release(HANG.khan.barcode); // trả lời của mã sau có thể về trước
  await page.waitForTimeout(500);
  net.release(HANG.sua.barcode);
  await expect(row(page, HANG.ta.name)).toHaveCount(1);
  await expect(page.locator('.ks-lines tbody tr')).toHaveCount(1);
  await tab(page, 1).click();
  await expect(page.locator('.ks-lines tbody tr')).toHaveCount(2);
  await expect(page.locator('.ks-lines tbody tr').first()).toContainText(HANG.sua.name);
  await expect(page.locator('.ks-lines tbody tr').last()).toContainText(HANG.khan.name);
});

test('hoá đơn đã đóng lúc đang chờ: báo tên món, không rơi vào hoá đơn khác; F7 bấm sớm không mở hộp tiền ở hoá đơn khác', async ({ page }) => {
  await open(page, 'CHAM');
  const net = await hold(page, FIND, HANG.sua.barcode, HANG.ta.barcode);
  await add(page);
  await scan(page, HANG.khan.barcode);
  await expect(row(page, HANG.khan.name)).toHaveCount(1);
  await tab(page, 1).click();
  await scan(page, HANG.sua.barcode);
  await page.keyboard.press('F7');
  await page.getByRole('button', { name: 'Đóng hoá đơn 1' }).click();
  await expect(row(page, HANG.khan.name)).toHaveCount(1);
  net.release(HANG.sua.barcode);
  await expect(page.getByRole('alert')).toContainText(`${HANG.sua.name}: chưa thêm vào Hóa đơn 1`);
  await expect(page.locator('.ks-lines tbody tr')).toHaveCount(1);
  await expect(dialog(page)).toHaveCount(0);
});

test('sang màn Đơn hàng lúc đang chờ: quay lại màn bán thì báo mã chưa vào giỏ', async ({ page }) => {
  await open(page, 'CHAMDOI');
  const net = await hold(page, FIND, HANG.sua.barcode);
  await scan(page, HANG.sua.barcode);
  await expect.poll(() => net.asked).toContain(HANG.sua.barcode);
  await page.getByRole('link', { name: 'Đơn hàng' }).click();
  net.release(HANG.sua.barcode);
  await expect(page.getByText('Không có đơn nào trong khoảng lọc.')).toBeVisible();
  await page.getByRole('link', { name: 'Bán hàng', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(`${HANG.sua.barcode}: chưa thêm vào giỏ`);
  await expect(page.getByText('Giỏ hàng trống').first()).toBeVisible();
});

test('mã lạ quét liền trước mã đúng: câu báo còn nguyên sau khi mã đúng vào giỏ, F7 bấm sớm không mở hộp tiền', async ({ page }) => {
  await open(page, 'CHAMDOI');
  const net = await hold(page, FIND, '0000000000000');
  await scan(page, '0000000000000', HANG.khan.barcode);
  await page.keyboard.press('F7');
  net.release('0000000000000');
  await expect(row(page, HANG.khan.name)).toHaveCount(1);
  await expect(page.getByRole('alert')).toContainText('0000000000000');
  await expect(dialog(page)).toHaveCount(0);
});

test('đổi quầy lúc đang chờ: món không rơi vào giỏ của quầy mới và có câu báo; chọn khách rồi sang hoá đơn khác thì khách vào đúng hoá đơn', async ({ page }) => {
  await open(page, 'CHAM');
  const net = await hold(page, FIND, HANG.binh.barcode);
  await scan(page, HANG.binh.barcode);
  await expect.poll(() => net.asked).toContain(HANG.binh.barcode);
  await page.getByRole('combobox', { name: 'Quầy', exact: true }).selectOption('CHAMDOI');
  await expect(page.getByText('Giỏ hàng trống').first()).toBeVisible();
  net.release(HANG.binh.barcode);
  await expect(page.getByRole('alert')).toContainText(`${HANG.binh.name}: chưa thêm vào Hóa đơn 1`);
  await expect(page.getByText('Giỏ hàng trống').first()).toBeVisible();
  await expect(search(page)).toBeEnabled();

  let free = () => {};
  const gate = new Promise<void>((r) => { free = r; });
  await page.route('**/api/v1/kiot/khach/kiem**', async (route) => { const r = await route.fetch(); await gate; await route.fulfill({ response: r }); });
  const box = page.getByRole('combobox', { name: 'Khách hàng' });
  await box.fill('0900000666');
  await page.getByRole('button', { name: '+ Tạo khách' }).click();
  await page.getByLabel('SĐT 0900000666 chưa có khách, tên khách mới').fill('Cô Sáu');
  await page.keyboard.press('Enter');
  await add(page);
  free();
  await expect(tab(page, 2)).toHaveAttribute('aria-pressed', 'true');
  await tab(page, 1).click();
  await expect(box).toHaveValue('0900000666');
  await tab(page, 2).click();
  await expect(box).toHaveValue('');
});
