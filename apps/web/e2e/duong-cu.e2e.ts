// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 02:37 AM Johnny Chu - Chu Hoàng Anh] L1-DUONG-CU — E2E: từng địa chỉ OpenPOS (open-pos@104b3075:react/src/app/router.tsx) mở đúng màn trên API thật; tải lại vẫn ở đó; địa chỉ lạ báo 404.
import { expect, type Page } from '@playwright/test';
import { dialog, HANG, KHACH, open, search, vaoChiNhanh, vaoNhom } from './mau';
import { test } from './may-tinh';

const muc = (p: Page) => p.locator('.ks-top nav a[aria-current="page"]');
const con = (p: Page) => p.locator('main nav a[aria-current="page"]');
/** Địa chỉ OpenPOS, địa chỉ Kiot, mục đang mở trên menu, mục con đang mở. */
const MAN: readonly (readonly [cu: string, moi: string, menu: string, con?: string])[] = [
  ['orders', '#/don-hang', 'Đơn hàng'], ['returns', '#/hoan-hang', 'Hoàn hàng'], ['customers', '#/khach', 'Khách hàng'], ['customer-lookup', '#/tra-cuu', 'Tra cứu lịch sử toàn quốc'],
  ['overview', '#/tong-quan', 'Tổng quan'], ['shift', '#/ca', 'Ca bán'], ['payments', '#/giao-dich', 'Giao dịch thanh toán'], ['einvoice-status', '#/gui-thue', 'Gửi thuế'], ['qr-config', '#/cau-hinh-qr', 'Cấu hình QR'], ['training', '#/dao-tao', 'Đào tạo'],
  ['sales-report', '#/bao-cao/dong', 'Báo cáo bán hàng', 'Báo cáo bán hàng'], ['sales-summary', '#/bao-cao/phieu', 'Tổng hợp bán hàng', 'Tổng hợp bán hàng'], ['sales-collection', '#/bao-cao/thu', 'Báo cáo thu tiền bán hàng', 'Báo cáo thu tiền bán hàng'],
  ['category-sales', '#/bao-cao/nhom', 'Bán hàng theo danh mục', 'Bán hàng theo danh mục'], ['daily-sales', '#/bao-cao/ngay', 'Doanh số theo ngày', 'Doanh số theo ngày'],
  ['selling-policies', '#/bao-cao/cs', 'Chính sách bán hàng', 'Chính sách bán hàng'], ['cskh-log', '#/bao-cao/cskh', 'Sổ chăm sóc khách hàng', 'Sổ chăm sóc khách hàng'],
  ['settings', '#/thiet-lap', 'Thiết lập', 'Mã phiếu'], ['activity-log', '#/thiet-lap/nhat-ky', 'Thiết lập', 'Nhật ký hoạt động'], ['shop-theme', '#/thiet-lap/giao-dien', 'Thiết lập', 'Giao diện máy bán'],
  ['cash-fund', '#/quy', 'Quản lý quỹ'], ['money-transfer', '#/chuyen-tien', 'Phiếu chuyển tiền'],
  ['internal-transfers', '#/chuyen-kho', 'Phiếu chuyển kho', 'Các lần chuyển'], ['transfer-requests', '#/chuyen-kho', 'Phiếu chuyển kho', 'Các lần chuyển'],
  ['transfer-log', '#/chuyen-kho/nhat-ky', 'Phiếu chuyển kho', 'Nhật ký thay đổi'], ['internal-transfer-report', '#/chuyen-kho/bao-cao', 'Phiếu chuyển kho', 'Báo cáo chuyển kho nội bộ'],
  ['stock-report', '#/kho/ton', 'Kho', 'Báo cáo tồn kho'], ['stock-ledger', '#/kho/so', 'Kho', 'Sổ kho theo mặt hàng'], ['stock-card', '#/kho/the', 'Kho', 'Thẻ kho chi tiết'], ['adjustment-export', '#/kho/dc', 'Kho', 'Xuất điều chỉnh'],
  ['stock-max-existing', '#/kho/max', 'Kho', 'Đăng ký max hàng có sẵn'], ['stock-max-new', '#/kho/max-moi', 'Kho', 'Đăng ký max hàng mới'], ['shelf-layout', '#/kho/ke', 'Kho', 'Kệ kiểm kho'],
];

test('từng địa chỉ OpenPOS mở đúng màn, tải lại vẫn ở đó', async ({ page }) => {
  test.slow(); // hơn ba mươi màn, mỗi màn mở hai lần
  await open(page, 'KHUNG', 'quan-ly@vi-du.test');
  for (const [cu, moi, menu, mucCon] of MAN) await test.step(cu, async () => {
    await page.goto('about:blank');
    await page.goto(`/pos/${cu}`);
    for (const lan of ['mở', 'tải lại']) {
      await expect(muc(page), `${cu}: ${lan}`).toHaveText(menu);
      if (mucCon) await expect(con(page), `${cu}: ${lan}`).toHaveText(mucCon);
      expect(new URL(page.url()).hash).toBe(moi);
      if (lan === 'mở') await page.reload();
    }
    await expect(page.locator('.kiot-crash')).toHaveCount(0);
  });
});

test('/pos/sale và /pos/ mở màn bán, giữ phần hỏi; giỏ đang dở còn nguyên khi vào từ màn khác', async ({ page }) => {
  await open(page, 'KHUNG');
  await search(page).fill(HANG.khan.barcode);
  await search(page).press('Enter');
  const dong = page.getByRole('button', { name: `Bỏ ${HANG.khan.name}` });
  await expect(dong).toHaveCount(1);
  await page.goto('about:blank');
  await page.goto('/pos/orders');
  await expect(muc(page)).toHaveText('Đơn hàng');
  await page.getByRole('navigation').getByRole('link', { name: 'Bán hàng', exact: true }).click();
  await expect(dong).toHaveCount(1);
  for (const cu of ['/pos/sale?ma-khach=KH-HOA', '/pos/']) {
    await page.goto('about:blank');
    await page.goto(cu);
    await expect(muc(page)).toHaveText('Bán hàng');
    await expect(page.getByLabel('Tên KH')).toHaveValue(KHACH.name);
    await expect(dong).toHaveCount(1);
  }
  await dong.click();
});

test('đường lập phiếu mở sẵn form; đóng form thì về danh sách; đường lạ báo 404', async ({ page }) => {
  await open(page, 'KHUNG', 'quan-ly@vi-du.test');
  await page.goto('/pos/money-transfer-create');
  await vaoChiNhanh(page, 'CNK', dialog(page).first());
  await expect(muc(page)).toHaveText('Phiếu chuyển tiền');
  await page.goto('/pos/transfer-request-form');
  await expect(muc(page)).toHaveText('Phiếu chuyển kho');
  await expect(dialog(page).getByRole('button', { name: 'Tạo đề nghị điều chuyển', exact: true })).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Đóng', exact: true }).first().click();
  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(() => new URL(page.url()).hash).toBe('#/chuyen-kho');
  await page.goto('/pos/khong-co-man-nay');
  await expect(page.getByRole('alert')).toContainText('404 - Không có trang này');
});

test('menu đầu trang mở màn tra cứu khách và Giao dịch thanh toán', async ({ page }) => {
  await open(page, 'KHUNG', 'quan-ly@vi-du.test');
  for (const [ten, dia] of [['Tra cứu lịch sử toàn quốc', '#/tra-cuu'], ['Giao dịch thanh toán', '#/giao-dich']] as const) {
    if (dia === '#/giao-dich') await vaoNhom(page, 'Báo cáo', ten); else await page.locator('.ks-top nav').getByRole('link', { name: ten, exact: true }).click();
    await expect(muc(page)).toHaveText(ten);
    expect(new URL(page.url()).hash).toBe(dia);
  }
});

test('máy chủ web: mọi đường /pos/ trả cùng một trang, tệp mã thiếu thì 404, /api tới API', async ({ request }) => {
  const trang = await (await request.get('/')).text();
  expect(trang).toContain('<title>Open-Kiot</title>');
  for (const d of ['/pos', '/pos/', '/pos/orders', '/pos/stock-card?sku=SUA900', '/pos/dev/api']) {
    const r = await request.get(d);
    expect([d, r.status(), await r.text()]).toEqual([d, 200, trang]);
  }
  expect((await request.get(/src="([^"]+)"/.exec(trang)![1]!)).status()).toBe(200);
  expect((await request.get('/assets/OrdersPage-ban-cu.js')).status()).toBe(404);
  expect(await (await request.get('/api/v1/system/core-routes')).json()).toBeTruthy();
});
