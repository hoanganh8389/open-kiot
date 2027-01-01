// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:47 PM Johnny Chu - Chu Hoàng Anh] L1-SOAT-CHEO-3 — E2E phần còn thiếu của POS-UIA-083, 221, 431: khoá nút lúc chờ máy chủ xác nhận, ngày trên màn quanh nửa đêm, gõ tay mã voucher đổi điểm. API + PostgreSQL thật.
// [2027-01-01 10:12 AM Johnny Chu - Chu Hoàng Anh] L2-SOAT-CHEO-3 — đưa lên bản hiện tại; thêm ca mã trùng giữa voucher đổi điểm và chương trình khuyến mãi: voucher được dùng trước, kiểm tới CSDL.
import { expect, test } from '@playwright/test';
import { query, salesOf } from './csdl';
import { chuongTrinh } from './mau-diem';
import { HANG, confirm, dialog, itemId, loseReplies, open, receipt, scan } from './mau';

let xong: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { for (const f of xong) await f(); xong = []; });

test('hoá đơn đang chờ máy chủ xác nhận: nút Thanh toán khoá kèm lý do, F7 không mở hộp; xác nhận xong thì hoá đơn sau thanh toán được', async ({ page }) => {
  await open(page, 'CHOXN');
  const net = await loseReplies(page, 1, true), tra = page.getByRole('button', { name: 'Thanh toán', exact: true }), lyDo = page.locator('.ks-why');
  await scan(page, HANG.khan.barcode);
  await expect(page.getByTestId('total')).toContainText('35.000');
  await page.keyboard.press('F7');
  await expect(confirm(page)).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect.poll(() => net.processed).toBe(1);
  await expect(tra).toBeDisabled();
  await expect(tra).toHaveAttribute('title', 'Hoá đơn đang chờ máy chủ xác nhận');
  await page.reload();
  await expect(page.getByText('Chưa rõ đơn đã tạo hay chưa')).toBeVisible();
  await expect(tra).toBeDisabled();
  await expect(tra).toHaveAttribute('title', 'Hoá đơn đang chờ máy chủ xác nhận');
  await expect(lyDo).toHaveText('Hoá đơn đang chờ máy chủ xác nhận');
  await page.keyboard.press('F7');
  await page.keyboard.press('F9');
  await expect(dialog(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Gửi lại', exact: true }).click();
  await expect(receipt(page)).toBeVisible();
  await page.keyboard.press('Enter');
  expect(await salesOf('CHOXN')).toHaveLength(1);
  await scan(page, HANG.khan.barcode);
  await expect(page.getByTestId('total')).toContainText('35.000');
  await expect(tra).toBeEnabled();
});

test.describe('máy bán đặt giờ Việt Nam', () => {
  test.use({ timezoneId: 'Asia/Ho_Chi_Minh' });
  test('Ngày xuất theo giờ máy: 23h30 vẫn là ngày đó, 0h30 đã sang ngày mới dù giờ UTC còn ngày trước', async ({ page }) => {
    const ngay = (n: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(Date.now() + n * 86_400_000)), hien = (d: string) => d.split('-').reverse().join('/');
    await page.clock.install({ time: new Date(`${ngay(0)}T23:30:00+07:00`) });
    await open(page, 'CHOXN');
    await expect(page.getByLabel('Ngày xuất', { exact: true })).toHaveValue(`${hien(ngay(0))} 23:30`);
    await page.clock.fastForward(60 * 60_000);
    await expect(page.getByLabel('Ngày xuất', { exact: true })).toHaveValue(`${hien(ngay(1))} 00:30`);
  });
});

test('một ô Mã giảm giá: gõ mã voucher đổi điểm thì áp voucher của khách, trùng mã chương trình vẫn lấy voucher trước; gõ mã khuyến mãi thì áp chương trình, mã lạ thì báo không có', async ({ page, request }) => {
  const { post, tat } = await chuongTrinh(request), khach = { phone: '0944000077', name: 'Cô Bảy Mã' }, ao = await itemId(HANG.ao.sku);
  xong.push(tat);
  const km = await post('/api/v1/kiot/khuyen-mai', { code: 'GOMA5', name: 'Giảm 5.000', kind: 'voucher', active: true, allow_stack: true, rules: [{ type: 'voucher', mode: 'amount', value: '5000' }] });
  xong.push(() => post(`/api/v1/kiot/khuyen-mai/${km.id}/luu-tru`, {}));
  await post('/api/v1/kiot/khach', khach);
  const ban = (qty: string, tien: string, them: object = {}) => post('/api/v1/kiot/ban-hang', { quay: 'GOMA', partner_code: khach.phone, partner_name: khach.name, partner_phone: khach.phone, lines: [{ line_key: '1', item_id: ao, qty }], payments: [{ method: 'TM', amount: tien }], ...them });
  await ban('3', '300000');
  await ban('1', '100000', { redeem: ['PV.V30'] });
  const ma = String((await query('SELECT code FROM kiot_point_voucher WHERE partner_code = $1', [khach.phone]))[0]!.code);
  const trung = await post('/api/v1/kiot/khuyen-mai', { code: ma, name: 'Chương trình trùng mã', kind: 'voucher', active: true, allow_stack: true, rules: [{ type: 'voucher', mode: 'amount', value: '7000' }] });
  xong.push(() => post(`/api/v1/kiot/khuyen-mai/${trung.id}/luu-tru`, {}));
  await open(page, 'GOMA');
  await scan(page, HANG.ao.barcode);
  await page.getByRole('combobox', { name: 'Khách hàng', exact: true }).fill(khach.phone);
  await page.getByRole('option', { name: khach.name }).click();
  await page.getByRole('button', { name: /^Khuyến mãi \(/ }).click();
  const o = page.getByRole('textbox', { name: 'Mã giảm giá', exact: true }), the = (x: string) => page.getByTestId('coupon').filter({ hasText: x }), go = async (x: string) => { await o.fill(x); await o.press('Enter'); }, tong = page.getByTestId('total');
  await go(ma.toLowerCase());
  await expect(the(ma)).toContainText('Giảm 30.000 −30.000');
  await expect(tong).toHaveText('70.000');
  await go('KHONGCO9');
  await expect(the('KHONGCO9')).toHaveAttribute('data-bad', 'true');
  await expect(tong).toHaveText('70.000');
  await page.getByRole('button', { name: 'Bỏ mã KHONGCO9', exact: true }).click();
  await page.getByRole('button', { name: `Bỏ mã ${ma}`, exact: true }).click();
  await expect(tong).toHaveText('100.000');
  await go('goma5');
  await expect(the('GOMA5')).toContainText('Giảm 5.000');
  await expect(tong).toHaveText('95.000');
  await page.getByRole('button', { name: 'Bỏ mã GOMA5', exact: true }).click();
  await go(ma);
  await expect(tong).toHaveText('70.000');
  await page.keyboard.press('F7');
  await expect(confirm(page)).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect(receipt(page)).toBeVisible();
  const [don] = await query(`SELECT s.id, s.total::int AS total FROM kiot_sale s JOIN kiot_quay q ON q.id = s.quay_id WHERE q.code = 'GOMA' ORDER BY s.id DESC LIMIT 1`);
  expect(don!.total).toBe(70000);
  expect(await query('SELECT status, used_sale_id AS don FROM kiot_point_voucher WHERE code = $1', [ma])).toEqual([{ status: 'used', don: don!.id }]);
  expect(await query('SELECT program_code FROM kiot_sale_khuyen_mai WHERE sale_id = $1', [don!.id])).toEqual([]);
});
