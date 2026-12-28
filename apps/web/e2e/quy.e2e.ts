// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 03:08 PM Johnny Chu - Chu Hoàng Anh] L1-QUY — E2E màn Quản lý quỹ trên API + PostgreSQL thật: chọn chi nhánh, số dư sau bán / hoàn / ghi tay, xoá, cài đặt, Excel, tự làm mới.
import fs from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { HANG, client, dialog, itemId, open, vaoNhom } from './mau';

const card = (p: Page, name: string) => p.getByRole('region', { name });
const stat = (p: Page, name: string) => p.getByRole('group', { name });
const balance = (p: Page) => p.getByTestId('fund-balance');
const entries = () => query(`SELECT entry_type AS type, amount::int AS amount, to_char(entry_date, 'YYYY-MM-DD') AS day, note, created_by AS by, deleted_at IS NOT NULL AS gone FROM kiot_quy_khoan WHERE chi_nhanh = 'CNQ' ORDER BY id`);
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
const back = (n: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
const vn = (d: string) => d.split('-').reverse().join('/');
async function fund(page: Page, email?: string) {
  await open(page, 'QUYA', email);
  await vaoNhom(page, 'Quỹ - Ngân hàng', 'Quản lý quỹ');
  const pick = page.getByRole('button', { name: 'CNQ', exact: true });
  await expect(pick.or(balance(page))).toBeVisible();
  if (await pick.isVisible()) await pick.click();
  await expect(balance(page)).toBeVisible();
}

test.describe.configure({ mode: 'serial' });

test('chọn chi nhánh một lần; tiền bán, tiền hoàn tự vào sổ; ghi tay sai thì báo; ghi đúng thì số dư, sổ theo ngày và lịch sử đổi theo', async ({ page, request }) => {
  const post = await client(request), id = await itemId(HANG.khan.sku);
  const sell = (quay: string, qty: string, payments: object[]) => post('/api/v1/kiot/ban-hang', { quay, lines: [{ line_key: 'a', item_id: id, unit: 'Gói', qty }], payments });
  await fund(page);
  await expect(balance(page)).toHaveText('0đ');
  await expect(card(page, 'Sổ quỹ theo ngày')).toContainText('Kỳ này chưa có giao dịch tiền mặt nào.');
  await expect(card(page, 'Lịch sử quỹ')).toContainText('Chưa có khoản nào. Bấm "Ghi sổ quỹ"');
  const sale = await sell('QUYA', '10', [{ method: 'TM', amount: '350000' }]);
  await sell('QUYB', '2', [{ method: 'TM', amount: '40000' }, { method: 'CK', amount: '30000' }]);
  await post('/api/v1/kiot/tra-hang', { quay: 'QUYB', sale_no: sale.sale_no, lines: [{ line_key: 'a', qty: '1' }], reason: 'lỗi', refund_method: 'TM' });
  await page.getByRole('button', { name: 'Làm mới' }).click();
  await expect(balance(page)).toHaveText('355.000đ');
  await expect(page.getByTestId('fund-today')).toHaveText('390.000đ');
  await expect(stat(page, 'Hoàn tiền khách')).toContainText('35.000đ');

  await page.getByRole('button', { name: 'Ghi sổ quỹ' }).click();
  const box = dialog(page), save = box.getByRole('button', { name: 'Ghi vào sổ' });
  await save.click();
  await expect(box).toContainText('Nhập số tiền lớn hơn 0.');
  await box.getByLabel('Số tiền').fill('1500');
  await expect(box).toContainText('Tiền mặt phải chia hết cho 1.000. Số 1.500 có lẻ');
  await box.getByLabel('Số tiền').fill('');
  await box.getByRole('button', { name: '+500k' }).click();
  await box.getByRole('button', { name: '+1.000k' }).click();
  await expect(box.getByLabel('Số tiền')).toHaveValue('1.500.000');
  await box.getByRole('radio', { name: /^Tiền bán hàng còn tồn trong két/ }).check();
  await expect(box).toContainText('Doanh thu tiền mặt hôm nay hệ thống đã tự cộng rồi.');
  await box.getByRole('radio', { name: /^Công ty cấp quỹ/ }).check();
  await box.getByLabel('Diễn giải').fill('Quỹ đầu tháng');
  await save.click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(balance(page)).toHaveText('1.855.000đ');
  await expect(stat(page, 'Công ty cấp quỹ')).toContainText('1.500.000đ');
  await expect(card(page, 'Lịch sử quỹ')).toContainText('+1.500.000đ');

  await page.getByRole('button', { name: 'Ghi sổ quỹ' }).click();
  await box.getByRole('radio', { name: /^Nộp ngân hàng/ }).check();
  await expect(box).toContainText('Nếu bạn đã tạo phiếu Chuyển quỹ cho khoản này thì quỹ đã tự trừ');
  await box.getByLabel('Số tiền').fill('200000');
  await save.click();
  await expect(balance(page)).toHaveText('1.655.000đ');
  await expect(stat(page, 'Đã nộp ngân hàng')).toContainText('200.000đ');
  await expect(card(page, 'Sổ quỹ theo ngày').locator('tbody tr td')).toHaveText([`${vn(TODAY)} HÔM NAY`, '0', '390.000', '1.500.000', '35.000', '200.000', '—', '1.655.000']);
  expect(await entries()).toMatchObject([{ type: 'company_float', amount: 1500000, day: TODAY, note: 'Quỹ đầu tháng', gone: false }, { type: 'bank_deposit', amount: 200000, gone: false }]);
});

test('khoản ghi cho ngày trước kỳ nằm trong tồn đầu ngày; nút nhanh đổi khoảng; xoá có hỏi lại và tính lại số dư; Excel cùng số', async ({ page }) => {
  await fund(page, 'quan-ly@vi-du.test');
  await page.getByRole('button', { name: 'Ghi sổ quỹ' }).click();
  await dialog(page).getByRole('radio', { name: /^Thu khác/ }).check();
  await dialog(page).getByLabel('Số tiền').fill('100000');
  await dialog(page).getByLabel('Ngày ghi sổ').fill(vn(back(10)));
  await page.keyboard.press('Tab');
  await dialog(page).getByRole('button', { name: 'Ghi vào sổ' }).click();
  await expect(balance(page)).toHaveText('1.755.000đ');
  await expect(card(page, 'Sổ quỹ theo ngày').locator('tbody tr')).toHaveCount(2);
  await expect(page.getByText('Kỳ đang xem có những ngày trước ngày mở sổ.')).toBeVisible();
  await page.getByRole('button', { name: '7 ngày', exact: true }).click();
  await expect(page.getByLabel('Từ ngày')).toHaveValue(vn(back(6)));
  await expect(card(page, 'Sổ quỹ theo ngày').locator('tbody tr')).toHaveCount(1);
  await expect(page.getByTestId('fund-before')).toContainText('đã nằm trong "Tồn đầu ngày" (100.000đ)');
  await page.getByRole('button', { name: 'Hôm nay', exact: true }).click();
  await expect(page.getByLabel('Từ ngày')).toHaveValue(vn(TODAY));
  await page.getByLabel('Đến ngày').fill(vn(back(5)));
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Từ ngày')).toHaveValue(vn(back(5)));
  await page.getByRole('button', { name: '30 ngày', exact: true }).click();

  const down = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Xuất Excel' }).click();
  const file = await down, text = fs.readFileSync((await file.path())!, 'utf8');
  expect(file.suggestedFilename()).toMatch(/^so-quy-.*cnq-\d{8}-\d{8}\.xls$/);
  expect(text).toContain('Tiền mặt đang giữ trong két: 1.755.000đ');
  expect(text).toContain('Quỹ đầu tháng');

  const ask = page.getByRole('alertdialog');
  await card(page, 'Lịch sử quỹ').locator('li').filter({ hasText: 'Thu khác' }).getByRole('button', { name: /^Xoá khoản/ }).click();
  await ask.getByRole('button', { name: 'Huỷ' }).click();
  await expect(balance(page)).toHaveText('1.755.000đ');
  await card(page, 'Lịch sử quỹ').locator('li').filter({ hasText: 'Thu khác' }).getByRole('button', { name: /^Xoá khoản/ }).click();
  await expect(ask).toContainText('Số dư quỹ sẽ được tính lại.');
  await ask.getByRole('button', { name: 'Xoá', exact: true }).click();
  await expect(balance(page)).toHaveText('1.655.000đ');
  expect((await entries()).map((e) => e.gone)).toEqual([false, false, true]);
});

test('cài đặt mốc nhắc đổi tình trạng quỹ; màn tự làm mới mỗi phút; ghi mà mất trả lời rồi bấm lại vẫn một khoản', async ({ page, request }) => {
  await page.clock.install();
  await fund(page);
  await expect(page.getByTestId('fund-status')).toHaveAttribute('data-tone', 'good');
  await page.getByRole('button', { name: 'Cài đặt', exact: true }).click();
  const box = dialog(page);
  await expect(box.getByLabel('Nhắc khi quá số ngày chưa nộp')).toHaveValue('3');
  await expect(box.getByLabel('Nhắc khi giữ quá')).toHaveValue('20.000.000');
  await box.getByLabel('Nhắc khi quá số ngày chưa nộp').fill('61');
  await expect(box).toContainText('Số ngày nhắc từ 1 đến 60.');
  await expect(box.getByRole('button', { name: 'Lưu' })).toBeDisabled();
  await box.getByLabel('Nhắc khi quá số ngày chưa nộp').fill('5');
  await box.getByLabel('Nhắc khi giữ quá').fill('1000000');
  await box.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByTestId('fund-status')).toHaveAttribute('data-tone', 'warning');
  expect(await query(`SELECT alert_amount::int AS amount, alert_days AS days FROM kiot_quy_so WHERE chi_nhanh = 'CNQ'`)).toEqual([{ amount: 1000000, days: 5 }]);

  await (await client(request))('/api/v1/kiot/ban-hang', { quay: 'QUYA', lines: [{ line_key: 'a', item_id: await itemId(HANG.khan.sku), unit: 'Gói', qty: '1' }], payments: [{ method: 'TM', amount: '35000' }] });
  await expect(balance(page)).toHaveText('1.655.000đ');
  const seen = (v: string) => page.evaluate((x) => Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => x }), v);
  await seen('hidden');
  let asked = 0;
  page.on('request', (r) => { if (new URL(r.url()).pathname === '/api/v1/kiot/quy') asked++; });
  await page.clock.runFor(125_000);
  expect(asked).toBe(0); // thẻ đang ẩn thì không hỏi máy chủ
  await seen('visible');
  await page.clock.runFor(61_000);
  await expect(balance(page)).toHaveText('1.690.000đ');

  let lost = 0;
  await page.route('**/api/v1/kiot/quy/khoan', async (route) => {
    if (lost > 0) return route.continue();
    lost = (await route.fetch()).status();
    await route.abort('connectionreset');
  });
  await page.getByRole('button', { name: 'Ghi sổ quỹ' }).click();
  await box.getByRole('radio', { name: /^Chi khác/ }).check();
  await box.getByLabel('Số tiền').fill('90000');
  await box.getByRole('button', { name: 'Ghi vào sổ' }).click();
  await expect(box).toContainText('Chưa nhận được trả lời của máy chủ');
  expect(lost).toBe(201);
  await box.getByRole('button', { name: 'Gửi lại' }).click();
  await expect(balance(page)).toHaveText('1.600.000đ');
  expect((await entries()).filter((e) => e.type === 'other_out')).toHaveLength(1);
});
