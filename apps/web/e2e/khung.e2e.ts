// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 07:43 PM Johnny Chu - Chu Hoàng Anh] L1-KHUNG — E2E khung ứng dụng và đầu trang trên API thật: mở từng màn bằng địa chỉ và bằng menu, trang không có, màn hỏng, thẻ nhân viên, đổi mật khẩu.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { HANG, MAT_KHAU, client, dialog, itemId, open, search, signIn, vaoNhom } from './mau';

const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const card = (p: Page) => p.getByRole('button', { name: 'Nhân viên phụ trách' });
const quay = (p: Page) => p.getByRole('combobox', { name: 'Quầy', exact: true });
/** Tên trên menu, địa chỉ, và thứ chỉ màn đó mới có. */
const MAN = [
  ['Đơn hàng', '#/don-hang', (p: Page) => p.getByRole('columnheader', { name: 'Số phiếu' }).or(p.getByText('Không có đơn'))],
  ['Hoàn hàng', '#/hoan-hang', null], ['Khách hàng', '#/khach', null], ['Ca bán', '#/ca', (p: Page) => p.getByRole('heading', { name: 'Mở ca' })],
  ['Quản lý quỹ', '#/quy', null], ['Phiếu chuyển tiền', '#/chuyen-tien', null], ['Kho', '#/kho', null], ['Phiếu chuyển kho', '#/chuyen-kho', null], ['Gửi thuế', '#/gui-thue', null],
] as const;
const dangO = async (p: Page, ten: string, dau: (typeof MAN)[number][2]) => {
  await expect(p.locator('.ks-top nav a[aria-current="page"]')).toHaveText(ten);
  if (dau) await expect(dau(p).first()).toBeVisible();
  await expect(p.locator('.kiot-crash')).toHaveCount(0);
};

test('địa chỉ trống mở màn bán; mỗi màn mở được bằng menu và bằng địa chỉ; địa chỉ lạ báo 404', async ({ page }) => {
  await open(page, 'KHUNG');
  await page.goto('/');
  await expect(search(page)).toBeFocused();
  for (const [ten, dia, dau] of MAN) {
    if (ten === 'Quản lý quỹ' || ten === 'Phiếu chuyển tiền') await vaoNhom(page, 'Quỹ - Ngân hàng', ten); else await page.getByRole('navigation').getByRole('link', { name: ten, exact: true }).click();
    await dangO(page, ten, dau);
    expect(new URL(page.url()).hash).toBe(dia);
  }
  for (const [ten, dia, dau] of MAN) {
    await page.goto('about:blank');
    await page.goto(`/${dia}`);
    await dangO(page, ten, dau);
  }
  await page.getByRole('navigation').getByRole('link', { name: 'Bán hàng', exact: true }).click();
  await expect(search(page)).toBeFocused();
  await page.goto('/#/khong-co-man-nay');
  await expect(page.getByRole('alert')).toContainText('404 - Không có trang này');
  await btn(page, 'Về màn bán').click();
  await expect(search(page)).toBeFocused();
});

test('tệp màn của bản cũ không còn: tự tải lại đúng một lần, vẫn hỏng thì báo tiếng Việt và về được màn bán', async ({ page }) => {
  await open(page, 'KHUNG');
  await page.route('**/assets/OrdersPage-*.js', (r) => r.abort());
  let taiLai = 0;
  page.on('load', () => { taiLai++; });
  await page.getByRole('link', { name: 'Đơn hàng', exact: true }).click();
  const loi = page.getByRole('alert');
  await expect(loi).toContainText('Không mở được màn này');
  await expect(loi).toContainText('POS vừa được cập nhật. Bấm Tải lại để dùng bản mới.');
  expect(taiLai).toBe(1);
  await expect(loi.getByText('dynamically imported module')).toBeHidden();
  await loi.getByText('Chi tiết cho người hỗ trợ').click();
  await expect(loi.getByText('dynamically imported module')).toBeVisible();
  await btn(page, 'Về màn bán').click();
  await expect(search(page)).toBeFocused();
  await page.unroute('**/assets/OrdersPage-*.js');
  await page.reload();
  await page.getByRole('link', { name: 'Đơn hàng', exact: true }).click();
  await dangO(page, 'Đơn hàng', null);
});

test('màn vẽ hỏng: báo lỗi thay cho trang trắng, bấm Tải lại thì mở lại được', async ({ page, request }) => {
  await (await client(request))('/api/v1/kiot/ban-hang', { quay: 'KHUNG', lines: [{ line_key: 'a', item_id: await itemId(HANG.khan.sku), unit: 'Gói', qty: '1' }], payments: [{ method: 'TM', amount: '35000' }] });
  await open(page, 'KHUNG');
  await page.route('**/api/v1/kiot/ban-hang?**', async (r) => {
    const tra = await r.fetch(), x = await tra.json();
    for (const d of x.data.items) d.payments = null; // dữ liệu sai kiểu: màn ném lỗi khi vẽ
    await r.fulfill({ response: tra, json: x });
  });
  await page.getByRole('link', { name: 'Đơn hàng', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Có lỗi khi mở màn. Bấm Tải lại để thử lại; vẫn lỗi thì báo người hỗ trợ.');
  await page.unroute('**/api/v1/kiot/ban-hang?**');
  await btn(page, 'Tải lại').click();
  await dangO(page, 'Đơn hàng', null);
});

test('đầu trang: tên cửa hàng, thẻ nhân viên; menu mở / đóng, bấm ngoài, Esc trả con trỏ, không tràn mép', async ({ page }) => {
  await open(page, 'KHUNG', 'quan-ly@vi-du.test'); // người bán không có menu Quản trị (L4-VAO-MAY-BAN)
  await expect(page.locator('.ks-top > b')).toHaveText('Cửa hàng E2E');
  await expect(card(page)).toContainText('Quản lý');
  const quanTri = btn(page, 'Quản trị'), moTrang = page.getByRole('link', { name: 'Mở trang quản trị' }), doi = btn(page, 'Đổi mật khẩu');
  await expect(doi).toBeHidden();
  await card(page).click();
  await expect(doi).toBeVisible();
  await quanTri.click(); // mở menu này thì menu kia đóng
  await expect(moTrang).toBeVisible();
  await expect(doi).toBeHidden();
  await page.locator('.ks-top > b').click();
  await expect(moTrang).toBeHidden();
  await card(page).click();
  await page.keyboard.press('Escape');
  await expect(doi).toBeHidden();
  await expect(card(page)).toBeFocused();
  await card(page).click();
  await card(page).click(); // bấm lần nữa thì đóng
  await expect(doi).toBeHidden();
  for (const width of [1366, 700, 360]) {
    await page.setViewportSize({ width, height: 700 });
    for (const [nut, bang] of [[quanTri, moTrang], [card(page), doi]] as const) {
      await nut.click();
      const o = (await page.locator('.ks-menu-panel').filter({ has: bang }).boundingBox())!;
      expect(o.x, `mép trái ở ${width}`).toBeGreaterThanOrEqual(7.5);
      expect(o.x + o.width, `mép phải ở ${width}`).toBeLessThanOrEqual(width - 7.5);
      await page.keyboard.press('Escape');
    }
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  await quanTri.click();
  await moTrang.click();
  await expect(page.getByText('Quản trị cửa hàng')).toBeVisible();
  await page.getByRole('link', { name: 'Bán hàng', exact: true }).click();
  await expect(search(page)).toBeFocused();
});

test('nút Mở ca / Chốt ca ở đầu trang đổi chữ theo ca và mở hộp ca', async ({ page }) => {
  await open(page, 'KHUNGCA');
  await expect(btn(page, 'Chốt ca')).toHaveCount(0);
  await btn(page, 'Mở ca').click();
  await dialog(page).getByRole('button', { name: 'Mở ca', exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(btn(page, 'Mở ca')).toHaveCount(0);
  await btn(page, 'Chốt ca').click();
  await expect(dialog(page)).toContainText('Chốt ca');
});

test('đổi mật khẩu ở quầy: lỗi báo tại ô, đổi xong máy này vẫn làm việc, máy khác bị đăng xuất, mật khẩu cũ hết dùng', async ({ page, browser }) => {
  const EMAIL = 'doi-mk@vi-du.test', MOI = 'Cau-dai-de-nho-2026';
  await open(page, 'KHUNG', EMAIL);
  const may2 = await (await browser.newContext()).newPage();
  await signIn(may2, EMAIL);
  await expect(quay(may2)).toBeVisible();
  await card(page).click();
  await btn(page, 'Đổi mật khẩu').click();
  const hop = dialog(page), o = (ten: string) => hop.getByLabel(ten, { exact: true }), gui = hop.getByRole('button', { name: 'Đổi mật khẩu' });
  await expect(o('Mật khẩu hiện tại')).toBeFocused();
  await gui.click();
  for (const s of ['Nhập mật khẩu hiện tại', 'Mật khẩu mới cần ít nhất 10 ký tự']) await expect(hop.getByText(s, { exact: true })).toBeVisible();
  await page.locator('input[type="password"]').nth(0).fill('sai-mat-khau');
  await expect(hop.getByText('Nhập mật khẩu hiện tại', { exact: true })).toHaveCount(0); // gõ lại thì xoá lỗi ô đó
  await expect(hop.getByText('Mật khẩu mới cần ít nhất 10 ký tự')).toBeVisible();
  await page.locator('input[type="password"]').nth(1).fill(MOI);
  await page.locator('input[type="password"]').nth(2).fill(`${MOI}x`);
  await gui.click();
  await expect(hop.getByText('Hai ô mật khẩu mới không khớp')).toBeVisible();
  await page.locator('input[type="password"]').nth(2).fill(MOI);
  await page.keyboard.press('Enter');
  await expect(hop.getByText('Mật khẩu hiện tại không đúng')).toBeVisible();
  await page.locator('input[type="password"]').nth(0).fill(MAT_KHAU);
  for (const n of [1, 2]) await page.locator('input[type="password"]').nth(n).fill('password123');
  await gui.click();
  await expect(page.locator('#pw-next')).toBeVisible(); // máy chủ từ chối mật khẩu dễ đoán, báo ở ô mật khẩu mới
  // đang gửi thì không đóng được hộp
  // [2026-12-28 02:48 AM Johnny Chu - Chu Hoàng Anh] L1-CA-THOANG-QUA — lời hứa tạo trước khi bấm: thả sớm hơn lúc bộ chặn chạy thì vẫn thả được
  let tha = () => {};
  const cho = new Promise<void>((ok) => { tha = ok; });
  await page.route('**/auth/change-password', async (r) => { await cho; await r.continue(); });
  for (const n of [1, 2]) await page.locator('input[type="password"]').nth(n).fill(MOI);
  await gui.click();
  await expect(hop.getByRole('button', { name: 'Đang đổi…' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(hop).toBeVisible();
  tha();
  await expect(hop).toHaveCount(0);
  await expect(page.getByText('Đã đổi mật khẩu.')).toBeVisible();
  // máy này: gọi tiếp và tải lại đều không phải đăng nhập
  await page.getByRole('link', { name: 'Đơn hàng', exact: true }).click();
  await dangO(page, 'Đơn hàng', null);
  await page.reload();
  await dangO(page, 'Đơn hàng', null);
  await may2.reload();
  await expect(may2.locator('input[type="password"]')).toBeVisible();
  await may2.context().close();
  expect(await query('SELECT failed_login_count FROM users WHERE email = $1', [EMAIL])).toEqual([{ failed_login_count: 0 }]);
  await card(page).click();
  await btn(page, 'Đăng xuất').click();
  await signIn(page, EMAIL); // mật khẩu cũ
  await expect(page.getByText('Email hoặc mật khẩu không đúng')).toBeVisible();
});
