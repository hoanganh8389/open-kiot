// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:59 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-2 — E2E khung màn quầy: không màn nào tràn ngang, đầu trang không quá hai hàng, chưa chọn quầy mà cửa hàng có rất nhiều quầy thì menu vẫn bấm được, dùng menu và hộp bằng bàn phím, vùng chạm trên điện thoại.
import { expect, test, type Page } from '@playwright/test';
import { dialog, HANG, open, row, scan, signIn } from './mau';
import { dangO, moMuc, muc, nhom, thanhNhom, toi } from './menu';

const QL = 'quan-ly@vi-du.test';
const CO = { 1440: 900, 1280: 800, 390: 844 } as const;
/** Mọi màn quầy lấy từ chính menu và tab ghim, nên màn thêm sau tự vào phép thử; trang quản trị do lõi vẽ thì không. */
async function moiMan(p: Page): Promise<string[]> {
  const menu = await thanhNhom(p).locator('a').evaluateAll((a) => a.map((x) => x.getAttribute('href')!).filter((h) => !/\/list$|^#\/quan-tri/.test(h)));
  return [...new Set(['#/ban-hang', '#/don-online', '#/hoan-hang/yeu-cau', '#/duyet-mat-mang/ca', '#/thiet-lap/giao-dien', '#/thiet-lap/nhat-ky', ...menu])];
}
const tran = (p: Page) => p.evaluate(() => {
  const than = [...document.querySelectorAll<HTMLElement>('.ks-orders, .ks-body, .ks-touch, .ks-top')].filter((x) => x.offsetHeight > 0);
  return { trang: document.documentElement.scrollWidth - innerWidth, than: Math.max(...than.map((x) => x.scrollWidth - x.clientWidth)) };
});

for (const [rong, cao] of Object.entries(CO)) {
  test(`rộng ${rong}: mọi màn quầy không tràn ngang; đầu trang từ 1280 trở lên đúng hai hàng`, async ({ page }) => {
    test.slow(); // hơn ba mươi màn
    await page.setViewportSize({ width: Number(rong), height: cao });
    await open(page, 'KHUNG', QL);
    const man = await moiMan(page);
    expect(man.length).toBeGreaterThan(30);
    for (const dia of man) await test.step(dia, async () => {
      await page.goto(`/${dia}`);
      await expect(page.locator('.ks-orders, .ks-body, .ks-touch').filter({ visible: true }).first()).toBeVisible();
      await expect(page.getByText(/^Đang tải/).filter({ visible: true })).toHaveCount(0);
      const t = await tran(page);
      expect.soft(t, dia).toEqual({ trang: 0, than: 0 });
      if (Number(rong) < 1280) return;
      const [hang1, hang2] = [(await page.locator('.ks-top').boundingBox())!, (await page.locator('.ks-pages').boundingBox())!];
      expect.soft(hang1.height, `${dia}: hàng 1`).toBeLessThanOrEqual(50);
      expect.soft(hang2.y + hang2.height, `${dia}: hết hàng 2`).toBeLessThanOrEqual(96);
    });
  });
}

test('chưa chọn quầy mà có khoảng 200 quầy: đầu trang giữ nguyên chiều cao, dải tab không đè menu, bấm mục nào mở mục đó', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await page.route('**/api/v1/kiot/quay-cua-toi*', async (r) => { // thêm quầy vào câu trả lời thật cho đủ một cửa hàng lớn
    const tra = await r.fetch(), x = await tra.json(), ds = x.data.items;
    for (let i = ds.length; i < 220; i++) ds.push({ ...ds[0], code: `Q${i}`, name: `Quầy số ${i} chi nhánh Long Biên` });
    await r.fulfill({ response: tra, json: x });
  });
  await signIn(page, QL);
  await expect(page.locator('.ks-pick button').nth(150)).toBeAttached();
  const top = page.locator('.ks-top'), tab = page.locator('.ks-pages');
  const cao = (await top.boundingBox())!;
  expect(cao.height).toBeGreaterThanOrEqual(40);
  expect((await tab.boundingBox())!.y).toBeGreaterThanOrEqual(cao.y + cao.height - 0.5);
  const muc = await moMuc(page, 'Đơn hàng'), o = (await muc.boundingBox())!;
  // đúng điểm giữa mục thì phần tử nhận cú bấm là chính mục đó, không phải dải tab
  expect(await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('a')?.getAttribute('href'), [o.x + o.width / 2, o.y + o.height / 2])).toBe('#/don-hang');
  await muc.click();
  await expect(page).toHaveURL(/#\/don-hang$/);
  await dangO(page, 'Đơn hàng');
  await page.locator('.ks-pick button').last().scrollIntoViewIfNeeded(); // quầy cuối cuộn tới được
  await expect(page.locator('.ks-pick button').last()).toBeInViewport();
  expect((await top.boundingBox())!.height).toBe(cao.height);
});

test('bàn phím: Enter mở nhóm, mũi tên đi trong nhóm và sang nhóm bên, Esc đóng và trả con trỏ về nút', async ({ page }) => {
  await open(page, 'KHUNG', QL);
  const tong = nhom(page, 'Tổng quan'), kho = nhom(page, 'Kho');
  await tong.focus();
  await page.keyboard.press('Enter');
  await expect(tong).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(thanhNhom(page).locator('a').first()).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(kho).toBeFocused();
  await expect(kho).toHaveAttribute('aria-expanded', 'true');
  await expect(tong).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(kho).toHaveAttribute('aria-expanded', 'false');
  await expect(kho).toBeFocused();
  await page.keyboard.press('ArrowDown'); // nhóm đang đóng: mở và vào mục đầu
  await page.keyboard.press('Enter');
  await dangO(page, 'Phiếu chuyển kho');
  await expect(kho).toHaveAttribute('aria-expanded', 'false'); // bấm mục rồi thì menu đóng
});

test('hộp lập phiếu: con trỏ ở trong hộp khi Tab, chân hộp luôn thấy; điện thoại thì hộp đầy màn', async ({ page }) => {
  await open(page, 'KHUNG', QL);
  await page.locator('.ks-customer-add').click();
  await expect(dialog(page)).toBeVisible();
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null)).toBe(true); }
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Shift+Tab'); expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true); }
  await page.setViewportSize({ width: 390, height: 600 });
  const o = (await dialog(page).boundingBox())!;
  expect([Math.round(o.x), Math.round(o.y), Math.round(o.width), Math.round(o.height)]).toEqual([0, 0, 390, 600]);
  await expect(dialog(page).getByRole('button', { name: 'Lưu khách' })).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
});

test('mở từng nhóm ở 1280 và 1440: bảng mục nằm trọn trong màn, kể cả khi mục quản trị về sau', async ({ page }) => {
  await open(page, 'KHUNG', QL);
  for (const width of [1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const ten of ['Tổng quan', 'Kho', 'Quỹ - Ngân hàng', 'Báo cáo', 'Thiết lập']) {
      await nhom(page, ten).click();
      if (ten === 'Thiết lập') await expect(muc(page, 'Quầy bán')).toBeVisible();
      const o = (await page.locator('.ks-menu-panel').filter({ visible: true }).boundingBox())!;
      expect.soft(o.x, `${width} ${ten}`).toBeGreaterThanOrEqual(0);
      expect.soft(o.x + o.width, `${width} ${ten}`).toBeLessThanOrEqual(width);
      await page.keyboard.press('Escape');
    }
  }
});

test('điện thoại: một nút Menu mở đủ năm nhóm; mọi nút và mục ở đầu trang cao từ 42px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'KHUNG', QL);
  const nut = thanhNhom(page).getByRole('button');
  await expect(nut).toHaveCount(1);
  await nut.click();
  for (const ten of ['Tổng quan', 'Kho', 'Quỹ - Ngân hàng', 'Báo cáo', 'Thiết lập']) await expect(thanhNhom(page).getByRole('group', { name: ten, exact: true })).toBeAttached();
  const thap = await page.locator('.ks-top :is(button, a, select), .ks-pages [role="tab"]').evaluateAll((x) => x.filter((e) => e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().height < 41.5).map((e) => e.textContent));
  expect(thap).toEqual([]);
  await nut.click();
  await toi(page, 'Đơn hàng');
  await dangO(page, 'Đơn hàng');
});

test('ô tổng tiền của màn bán không xuống dòng dù số tiền hàng trăm triệu, ở 1280 và 1440', async ({ page }) => {
  await open(page, 'KHUNG', QL);
  await scan(page, HANG.sua.barcode);
  await row(page, HANG.sua.name).locator('.ks-qty input').fill('480');
  await page.keyboard.press('Tab');
  const tien = page.locator('.ks-total dd');
  await expect(tien).toContainText('206.400.000');
  for (const width of [1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const [cao, co, tranNgang] = await tien.evaluate((e) => [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).fontSize), Math.max(e.scrollWidth - e.clientWidth, Math.ceil(e.getBoundingClientRect().right - e.parentElement!.getBoundingClientRect().right))]);
    expect(cao!).toBeLessThan(co! * 2);
    expect(tranNgang).toBeLessThanOrEqual(0);
  }
  // màn thấp: giỏ vẫn đủ chỗ, nút Tăng của dòng hàng không bị khối khách hàng che
  await page.setViewportSize({ width: 1280, height: 640 });
  expect((await page.locator('.ks-left').boundingBox())!.height).toBeGreaterThanOrEqual(209);
  await row(page, HANG.sua.name).getByRole('button', { name: /^Tăng/ }).click();
  await page.getByRole('button', { name: 'Xóa giỏ' }).click();
});
