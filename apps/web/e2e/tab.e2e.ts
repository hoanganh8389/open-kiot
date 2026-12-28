// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 07:58 PM Johnny Chu - Chu Hoàng Anh] L1-TAB — E2E tab trang trên API thật: giữ bộ lọc, lấy số mới khi mở lại, đóng, kéo thả, hỏi khi chưa lưu, tab ghim Phiếu chuyển kho nháy số.
import { expect, test, type Page, type Request } from '@playwright/test';
import { HANG, client, dialog, itemId, open, search, vaoNhom } from './mau';
import { kho } from './kho-mau';

const thanh = (p: Page) => p.getByRole('tablist', { name: 'Trang đang mở' });
const tab = (p: Page, ten: string) => thanh(p).getByRole('tab', { name: new RegExp(`^${ten}( |$)`) }); // tab ghim có số việc chờ thì tên dài thêm
const nut = (p: Page, ten: string) => p.getByRole('button', { name: ten, exact: true });
const menu = (p: Page, ten: string) => p.getByRole('navigation').getByRole('link', { name: ten, exact: true });
const o = (p: Page, ten: string) => p.getByRole('navigation').locator('a[aria-current="page"]').filter({ hasText: ten });
/** Đếm số lần trang hỏi máy chủ ở một địa chỉ. */
const dem = (p: Page, path: string) => { let n = 0; p.on('request', (r: Request) => { if (r.method() === 'GET' && new URL(r.url()).pathname === path) n++; }); return () => n; };
const hoi = (p: Page) => p.getByRole('alertdialog');

test('mở, chuyển, đóng, đóng tất cả, kéo thả; bộ lọc còn nguyên và số được lấy mới một lần khi mở lại', async ({ page }) => {
  await open(page, 'KHUNG');
  await expect(tab(page, 'Bán hàng')).toHaveAttribute('aria-selected', 'true');
  await expect(thanh(page).getByRole('tab')).toHaveText(['Bán hàng', 'Phiếu chuyển kho', 'Đơn online', 'Chính sách bán hàng', 'Giao dịch thanh toán']);
  await expect(nut(page, 'Đóng tất cả')).toHaveCount(0);
  const don = dem(page, '/api/v1/kiot/ban-hang'), quy = dem(page, '/api/v1/kiot/quy');
  await menu(page, 'Đơn hàng').click();
  const loc = page.getByLabel('Trạng thái');
  await expect.poll(don).toBe(1); // lần đầu chỉ hỏi một lần
  await loc.selectOption('cancelled');
  await expect.poll(don).toBe(2);
  await menu(page, 'Khách hàng').click();
  await expect(o(page, 'Khách hàng')).toBeVisible();
  await expect(loc).toHaveCount(0); // tab ẩn không nằm trong trang
  await menu(page, 'Ca bán').click();
  await expect(thanh(page).getByRole('tab')).toHaveText(['Bán hàng', 'Phiếu chuyển kho', 'Đơn online', 'Chính sách bán hàng', 'Giao dịch thanh toán', 'Đơn hàng', 'Khách hàng', 'Ca bán']);
  expect(don()).toBe(2); // tab ẩn không tự hỏi máy chủ
  await menu(page, 'Đơn hàng').click(); // không mở trùng
  await expect(thanh(page).getByRole('tab')).toHaveCount(8);
  await expect(loc).toHaveValue('cancelled');
  await expect.poll(don).toBe(3);
  await tab(page, 'Khách hàng').focus();
  await page.keyboard.press('Enter');
  await expect(o(page, 'Khách hàng')).toBeVisible();
  await tab(page, 'Bán hàng').click();
  await expect(search(page)).toBeFocused();
  await tab(page, 'Đơn hàng').click();
  await expect(loc).toHaveValue('cancelled');
  await expect.poll(don).toBe(4);

  await thanh(page).locator('.ks-page').filter({ hasText: 'Ca bán' }).dragTo(thanh(page).locator('.ks-page').filter({ hasText: 'Đơn hàng' }));
  await expect(thanh(page).getByRole('tab')).toHaveText(['Bán hàng', 'Phiếu chuyển kho', 'Đơn online', 'Chính sách bán hàng', 'Giao dịch thanh toán', 'Ca bán', 'Đơn hàng', 'Khách hàng']);
  await thanh(page).locator('.ks-page').filter({ hasText: 'Khách hàng' }).dragTo(thanh(page).locator('.ks-page').filter({ hasText: 'Phiếu chuyển kho' }));
  await expect(thanh(page).getByRole('tab')).toHaveText(['Bán hàng', 'Phiếu chuyển kho', 'Đơn online', 'Chính sách bán hàng', 'Giao dịch thanh toán', 'Khách hàng', 'Ca bán', 'Đơn hàng']);

  await nut(page, 'Đóng trang Đơn hàng').click(); // đóng tab đang xem: sang tab liền kề
  await expect(o(page, 'Ca bán')).toBeVisible();
  await expect(thanh(page).getByRole('tab')).toHaveText(['Bán hàng', 'Phiếu chuyển kho', 'Đơn online', 'Chính sách bán hàng', 'Giao dịch thanh toán', 'Khách hàng', 'Ca bán']);
  await menu(page, 'Đơn hàng').click();
  await expect(loc).toHaveValue(''); // đóng rồi mở lại là trang mới
  await nut(page, 'Đóng tất cả').click();
  await expect(search(page)).toBeFocused();
  await expect(thanh(page).getByRole('tab')).toHaveText(['Bán hàng', 'Phiếu chuyển kho', 'Đơn online', 'Chính sách bán hàng', 'Giao dịch thanh toán']);
  expect(quy()).toBe(0); // chưa mở thì không dựng
});

test('trang chưa lưu: đóng thì hỏi, để lại thì bản nháp còn nguyên; lần lưu chưa rõ kết quả cũng hỏi; lưu xong thì thôi', async ({ page, request }) => {
  const post = await client(request), m = await post('/api/v1/catalog/item', { code: '0TAB1', name: 'Món 0TAB1', uom: 'Cái' });
  await post('/api/v1/kiot/ton-kho/kiem-ke', { kho: 'KT', lines: [{ item_id: String(m.item_id ?? m.id), counted: '5' }] });
  await kho(page, 'Kệ kiểm kho', 'KEB', 'CNT');
  const ke = dem(page, '/api/v1/kiot/ton-kho/ke'), tt = page.getByTestId('ke-state');
  await expect(tt).toBeVisible();
  await nut(page, 'Thêm kệ').click();
  await dialog(page).getByLabel('Tên kệ mới').fill('Kệ nháp');
  await nut(page, 'Đồng ý').click();
  await expect(tt).toContainText('Có thay đổi CHƯA LƯU');
  await tab(page, 'Bán hàng').click();
  await expect(search(page)).toBeFocused();
  await menu(page, 'Khách hàng').click(); // trang ẩn chưa lưu không chặn việc ở trang khác
  await expect(o(page, 'Khách hàng')).toBeVisible();
  const truoc = ke();
  await tab(page, 'Kho').click();
  await expect(tt).toContainText('Có thay đổi CHƯA LƯU');
  await expect(page.getByRole('region', { name: 'Kệ Kệ nháp', exact: true })).toBeVisible();
  await expect.poll(ke).toBe(truoc + 1);
  await nut(page, 'Đóng trang Kho').click();
  await expect(hoi(page)).toContainText('Trang này đang có thay đổi chưa lưu. Đóng sẽ bỏ các thay đổi đó.');
  await page.keyboard.press('Escape');
  await expect(tt).toContainText('Có thay đổi CHƯA LƯU');
  await tab(page, 'Bán hàng').click();
  await nut(page, 'Đóng tất cả').click();
  await expect(hoi(page)).toContainText('1 trang đang có thay đổi chưa lưu.');
  await page.keyboard.press('Escape');
  await tab(page, 'Kho').click();
  await nut(page, 'Bắt đầu từ thứ tự hiện tại').click();
  await nut(page, 'Thay').click();
  await tab(page, 'Bán hàng').click();
  // máy chủ đã lưu nhưng trả lời không về: vẫn coi là chưa lưu
  await tab(page, 'Kho').click();
  let mat = true;
  await page.route('**/api/v1/kiot/ton-kho/ke', async (r) => {
    if (r.request().method() === 'GET' || !mat) return r.continue();
    await r.fetch();
    await r.abort('connectionreset');
  });
  await nut(page, 'Lưu cấu hình').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await nut(page, 'Đóng trang Kho').click();
  await expect(hoi(page)).toContainText('chưa lưu');
  await page.keyboard.press('Escape');
  mat = false;
  await page.getByRole('button', { name: /Gửi lại|Lưu cấu hình/ }).first().click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(tt).not.toContainText('CHƯA LƯU');
  await nut(page, 'Đóng trang Kho').click(); // đã lưu: đóng luôn, về trang đứng trước nó
  await expect(hoi(page)).toHaveCount(0);
  await expect(tab(page, 'Giao dịch thanh toán')).toHaveAttribute('aria-selected', 'true');
  // bỏ thay đổi thật sự
  await menu(page, 'Kho').click();
  await page.getByRole('link', { name: 'Kệ kiểm kho' }).click();
  await nut(page, 'Thêm kệ').click();
  await dialog(page).getByLabel('Tên kệ mới').fill('Kệ bỏ');
  await nut(page, 'Đồng ý').click();
  await nut(page, 'Đóng trang Kho').click();
  await nut(page, 'Đóng, bỏ thay đổi').click();
  await expect(tab(page, 'Khách hàng')).toHaveAttribute('aria-selected', 'true'); // mở lại thì đứng cuối, sau Khách hàng
  await menu(page, 'Kho').click();
  await page.getByRole('link', { name: 'Kệ kiểm kho' }).click();
  await expect(tt).toBeVisible();
  await expect(page.getByRole('region', { name: 'Kệ Kệ bỏ', exact: true })).toHaveCount(0);
});

test('tab ghim Phiếu chuyển kho: hiện số phiếu chờ nhận và đề nghị chờ duyệt, bấm vào là lọc đúng các dòng đó', async ({ page, request }) => {
  const post = await client(request), lan = await client(request, 'lan@vi-du.test'), item = await itemId(HANG.mu.sku);
  await post('/api/v1/kiot/ton-kho/kiem-ke', { kho: 'KS', lines: [{ item_id: item, counted: '20' }] });
  const ck = await post('/api/v1/kiot/chuyen-kho', { from_kho: 'KS', from_branch: 'CNS', to_kho: 'KT', to_branch: 'CNT', lines: [{ line_key: 'a', item_id: item, qty: '2' }] });
  const dn = await lan('/api/v1/kiot/de-nghi-chuyen', { chi_nhanh: 'CNS', to_chi_nhanh: 'CNT', note: '', lines: [{ line_key: 'a', item_id: item, qty: '3' }] });
  await kho(page, undefined, 'KEB', 'CNT', 'quan-ly@vi-du.test'); // chọn chi nhánh một lần, máy nhớ
  await page.reload();
  const ghim = tab(page, 'Phiếu chuyển kho');
  await expect(ghim).toContainText('(2)');
  await expect(page.locator('.ks-page[data-hot]').getByLabel('1 phiếu chờ nhận · 1 đề nghị chờ duyệt')).toBeVisible();
  await ghim.click();
  await expect(page.getByRole('status').filter({ hasText: 'Cần xử lý (mọi ngày): 2 dòng' })).toBeVisible();
  for (const so of [ck.transfer_no, dn.request_no]) await expect(page.locator('tr').filter({ hasText: String(so) })).toHaveCount(1);
  await expect(nut(page, 'Đóng trang Phiếu chuyển kho')).toHaveCount(0);
});

test('trang tự tải lại theo giờ thì dừng khi tab ẩn', async ({ page }) => {
  await page.clock.install();
  await open(page, 'QUYA');
  const quy = dem(page, '/api/v1/kiot/quy');
  await vaoNhom(page, 'Quỹ - Ngân hàng', 'Quản lý quỹ');
  const chon = nut(page, 'CNQ'), so = page.getByTestId('fund-today');
  await expect(chon.or(so)).toBeVisible();
  if (await chon.isVisible()) await chon.click();
  await expect(so).toBeVisible();
  const dau = quy();
  await page.clock.runFor(61_000);
  await expect.poll(quy).toBe(dau + 1);
  await menu(page, 'Khách hàng').click();
  await expect(o(page, 'Khách hàng')).toBeVisible();
  await page.clock.runFor(181_000);
  expect(quy()).toBe(dau + 1);
  await tab(page, 'Quản lý quỹ').click();
  await expect.poll(quy).toBe(dau + 2);
});

// [2026-12-28 07:30 PM Johnny Chu - Chu Hoàng Anh] L2-TAB-GIAO-DICH — ghim như open-pos LegacyHeader.tsx (Quản lý giao dịch thanh toán)
test('tab ghim Giao dịch thanh toán: chưa bấm thì không hỏi máy chủ, bấm là mở danh sách, không có nút đóng', async ({ page }) => {
  const gd = dem(page, '/api/v1/kiot/giao-dich-ngan-hang');
  await open(page, 'KHUNG');
  await expect(search(page)).toBeFocused();
  expect(gd()).toBe(0);
  await tab(page, 'Giao dịch thanh toán').click();
  await expect(page).toHaveURL(/#\/giao-dich$/);
  await expect.poll(gd).toBeGreaterThan(0);
  await expect(o(page, 'Giao dịch thanh toán')).toBeVisible();
  await expect(nut(page, 'Đóng trang Giao dịch thanh toán')).toHaveCount(0);
});
