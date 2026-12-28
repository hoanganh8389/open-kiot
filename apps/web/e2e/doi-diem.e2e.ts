// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 06:37 PM Johnny Chu - Chu Hoàng Anh] L1-DIEM — E2E điểm thành viên ở màn bán trên API + PostgreSQL thật: điểm sẽ tích, hạng, điểm sắp hết hạn, đổi quà, đổi voucher rồi dùng voucher.
import { readFileSync } from 'node:fs';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { query } from './csdl';
import { chuongTrinh as lapChuongTrinh } from './mau-diem';
import { HANG, confirm, dialog, itemId, open, receipt, scan } from './mau';

const BA = { phone: '0944000001', name: 'Chị Ba Điểm' }, TU = { phone: '0944000002', name: 'Anh Tư Điểm' };
const total = (p: Page) => p.getByTestId('total');
const khung = (p: Page) => p.getByRole('region', { name: 'Điểm thành viên' });
const dong = (p: Page) => p.getByTestId('points-line');
const hop = (p: Page) => dialog(p).filter({ has: p.getByTestId('redeem') });
const o = (p: Page) => p.getByRole('combobox', { name: 'Khách hàng' });
const chon = async (p: Page, k: { phone: string; name: string }) => { await o(p).fill(k.phone); await p.getByRole('option', { name: k.name }).click(); };
const mo = (p: Page) => p.getByRole('button', { name: /^Khuyến mãi \(/ }).click();
const thu = async (p: Page) => { await p.keyboard.press('F7'); await expect(confirm(p)).toBeEnabled(); await p.keyboard.press('Enter'); await expect(receipt(p)).toBeVisible(); };
const so = (code: string) => query('SELECT kind, points::float AS points FROM kiot_point_entry WHERE partner_code = $1 ORDER BY id', [code]);

let tat: () => Promise<void> = async () => undefined;
const chuongTrinh = async (request: APIRequestContext, them: object = {}) => { const c = await lapChuongTrinh(request, them); tat = c.tat; return { post: c.post }; };
test.afterEach(async () => { await tat(); tat = async () => undefined; });

test('khách lẻ thấy điểm dự kiến và lời mời; chọn khách thấy hạng, điểm đang có, điểm sắp hết hạn; đổi quà thành dòng 0đ, không đổi tổng, trừ điểm và trừ tồn', async ({ page, request }) => {
  const { post } = await chuongTrinh(request), ao = await itemId(HANG.ao.sku), mu = await itemId(HANG.mu.sku);
  await post('/api/v1/kiot/khach', BA);
  await post('/api/v1/kiot/ban-hang', { quay: 'DDQUA', partner_code: BA.phone, partner_name: BA.name, partner_phone: BA.phone, lines: [{ line_key: '1', item_id: ao, qty: '3' }], payments: [{ method: 'TM', amount: '300000' }] });
  await open(page, 'DDQUA');
  await scan(page, HANG.ao.barcode);
  await mo(page);
  await expect(khung(page)).toContainText('Đơn này dự kiến tích +100 điểm');
  await expect(khung(page)).toContainText('Chưa chọn khách — chọn khách hàng (SĐT) để được cộng điểm và đổi quà.');
  await expect(dong(page)).toHaveCount(0);
  await chon(page, BA);
  await expect(dong(page)).toHaveText('Mới · Có 300 điểm · đơn này +100');
  await expect(khung(page)).toContainText('còn 100 lên Vàng');
  await expect(khung(page)).toContainText('300 điểm hết hạn ngày');
  await expect(khung(page)).toContainText('Đơn này tích +100 điểm');
  await khung(page).getByRole('button', { name: 'Đổi điểm (3 quà đủ điểm)' }).click();
  await expect(hop(page)).toContainText('Chị Ba Điểm có 300 điểm · còn lại sau khi đổi: 300');
  await hop(page).getByRole('checkbox', { name: 'Mũ len tặng' }).check();
  await expect(hop(page)).toContainText('còn lại sau khi đổi: 150');
  await expect(hop(page).getByRole('checkbox', { name: 'Giảm 30.000' })).toBeDisabled(); // cần 200, chỉ còn 150
  await expect(hop(page).getByRole('checkbox', { name: 'Mũ len lẻ' })).toBeEnabled();
  await hop(page).getByRole('checkbox', { name: 'Mũ len lẻ' }).check();
  await hop(page).getByRole('checkbox', { name: 'Mũ len lẻ' }).uncheck();
  await hop(page).getByRole('button', { name: 'Xong' }).click();
  await expect(khung(page)).toContainText('Đổi: Mũ len tặng (−150 điểm)');
  const qua = page.getByTestId('redeem-gift');
  await expect(qua).toHaveCount(1);
  await expect(qua).toContainText('Mũ len');
  await expect(qua).toContainText('Quà đổi điểm');
  await expect(page.getByTestId('qty-total')).toHaveText('3');
  await expect(total(page)).toHaveText('100.000');
  const ton = async () => Number((await query(`SELECT qty_base::float AS q FROM kiot_stock_balance WHERE item_id = $1 AND kho = 'KE2E'`, [mu]))[0]!.q);
  const truoc = await ton();
  await thu(page);
  await expect(page.getByTestId('receipt-total')).toHaveText('100.000');
  expect(await so(BA.phone)).toEqual([{ kind: 'earn', points: 300 }, { kind: 'redeem', points: -150 }, { kind: 'earn', points: 100 }]);
  expect(truoc - (await ton())).toBe(2);
  // Lên hạng Vàng: hệ số ×2 hiện ngay cho đơn kế, điểm đọc lại sau khi bán
  await page.keyboard.press('Enter');
  await scan(page, HANG.ao.barcode);
  await chon(page, BA);
  await expect(dong(page)).toHaveText('Vàng · Có 250 điểm · đơn này +200');
  await expect(khung(page)).toContainText('(×2 hạng Vàng)');
});

// [2026-12-28 01:15 AM Johnny Chu - Chu Hoàng Anh] L3-TRA-QL
test('hoàn đơn có quà đổi điểm: dòng quà không cho nhập, trả hết hàng mua cũng không kéo quà theo', async ({ page, request }) => {
  const { post } = await chuongTrinh(request), khach = { partner_code: '0900000779', partner_name: 'Cô Quà', partner_phone: '0900000779' }, ao = await itemId(HANG.ao.sku);
  const ban = (qty: string, them: object = {}) => post('/api/v1/kiot/ban-hang', { quay: 'DDQUA', ...khach, lines: [{ line_key: '1', item_id: ao, qty }], payments: [{ method: 'TM', amount: `${Number(qty) * 100000}` }], ...them });
  await ban('3');
  const s = await ban('1', { redeem: ['DOI.MU'] });
  await open(page, 'DDQUA', 'quan-ly@vi-du.test');
  await page.goto(`/#/hoan-hang?don=${s.sale_no}`);
  const dongQua = page.getByTestId('return').locator('tbody tr').filter({ hasText: 'Quà đổi điểm, không trả' });
  await expect(dongQua).toHaveCount(1);
  await expect(dongQua).toContainText(HANG.mu.name);
  await expect(dongQua.locator('input')).toHaveCount(0);
  await page.getByLabel(`Hoàn ${HANG.ao.name}`).fill('1');
  await page.getByLabel('Lý do', { exact: true }).fill('chật');
  await page.getByRole('button', { name: 'Xác nhận hoàn' }).click();
  await expect(page.getByTestId('return-total')).toHaveText('100.000');
  expect(await query('SELECT l.is_gift FROM kiot_return_line l JOIN kiot_return r ON r.id = l.return_id JOIN kiot_sale s ON s.id = r.sale_id WHERE s.sale_no = $1', [s.sale_no])).toEqual([{ is_gift: false }]);
});

test('đổi voucher rồi dùng ở đơn sau như mã giảm giá: chưa đủ đơn tối thiểu thì báo lý do; quà đã chọn mà khách hết điểm thì không cho thanh toán; đổi khách thì bỏ', async ({ page, request }) => {
  const { post } = await chuongTrinh(request), ao = await itemId(HANG.ao.sku);
  await post('/api/v1/kiot/khach', TU);
  const ban = (qty: string, tien: string, them: object = {}) => post('/api/v1/kiot/ban-hang', { quay: 'DDVOU', partner_code: TU.phone, partner_name: TU.name, partner_phone: TU.phone, lines: [{ line_key: '1', item_id: ao, qty }], payments: [{ method: 'TM', amount: tien }], ...them });
  await ban('3', '300000');
  await open(page, 'DDVOU');
  await scan(page, HANG.ao.barcode);
  await chon(page, TU);
  await mo(page);
  await khung(page).getByRole('button', { name: 'Đổi điểm (3 quà đủ điểm)' }).click();
  await hop(page).getByRole('checkbox', { name: 'Giảm 30.000' }).check();
  await hop(page).getByRole('button', { name: 'Xong' }).click();
  await expect(khung(page)).toContainText('Đổi: Giảm 30.000 (−200 điểm)');
  await expect(total(page)).toHaveText('100.000'); // voucher để dùng lần sau
  await thu(page);
  await page.keyboard.press('Enter');
  const [v] = await query('SELECT code FROM kiot_point_voucher WHERE partner_code = $1', [TU.phone]);
  const ma = String(v!.code);
  await scan(page, HANG.khan.barcode); // 35.000
  await chon(page, TU);
  const the = khung(page).getByTestId('point-voucher');
  await expect(the).toContainText(ma);
  await expect(the).toContainText('đơn từ 100.000');
  const dung = page.getByRole('button', { name: `Dùng voucher ${ma}` });
  await expect(dung).toHaveText('Dùng');
  await dung.click();
  await expect(dung).toHaveText('Đang dùng');
  await expect(dung).toBeDisabled();
  const coupon = page.getByTestId('coupon').filter({ hasText: ma });
  await expect(coupon).toHaveAttribute('data-bad', 'true');
  await expect(coupon).toContainText('Đơn chưa đạt 100.000đ');
  await expect(total(page)).toHaveText('35.000');
  await scan(page, HANG.ao.barcode);
  await expect(coupon).toContainText('−30.000');
  await expect(total(page)).toHaveText('105.000');
  // Quầy khác đổi hết điểm của khách trong lúc quà đang chọn ở đây
  await khung(page).getByRole('button', { name: /^Đổi điểm/ }).click();
  await hop(page).getByRole('checkbox', { name: 'Mũ len tặng' }).check();
  await hop(page).getByRole('button', { name: 'Xong' }).click();
  await expect(page.getByTestId('redeem-gift')).toHaveCount(1);
  await ban('1', '35000', { redeem: ['DOI.MU'], lines: [{ line_key: '1', item_id: await itemId(HANG.khan.sku), qty: '1' }] });
  await page.keyboard.press('F7');
  await expect(confirm(page)).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert').filter({ hasText: 'Khách không đủ điểm để đổi' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('alert').filter({ hasText: 'Không đủ điểm: cần 150' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Thanh toán', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Bỏ quà đổi điểm' }).click();
  await expect(page.getByTestId('redeem-gift')).toHaveCount(0);
  await expect(total(page)).toHaveText('105.000');
  await thu(page);
  await expect(receipt(page).getByText('Khách', { exact: true }).locator('..')).toHaveText(`Khách${TU.name}`);
  await expect(page.getByTestId('receipt-total')).toHaveText('105.000');
  expect(await query('SELECT status FROM kiot_point_voucher WHERE partner_code = $1', [TU.phone])).toEqual([{ status: 'used' }]);
  expect(await query(`SELECT l.discount_gross::int AS d FROM kiot_sale_line l JOIN kiot_sale s ON s.id = l.sale_id JOIN kiot_quay q ON q.id = s.quay_id WHERE q.code = 'DDVOU' AND l.discount_gross > 0 ORDER BY d`)).toEqual([{ d: 7777 }, { d: 22223 }]);
});

test('màn Khách hàng: có cột hạng và lọc theo hạng, Excel chỉ gồm dòng đang lọc, mở khách thấy điểm hiện có và hạng', async ({ page, request }) => {
  const { post } = await chuongTrinh(request), ao = await itemId(HANG.ao.sku);
  const X = { phone: '0944000771', name: 'Cô Hạng Vàng' }, Y = { phone: '0944000772', name: 'Cô Hạng Mới', address: '7 <Chợ> Lớn', email: 'moi@vi-du.test' };
  for (const c of [X, Y]) await post('/api/v1/kiot/khach', c);
  await post('/api/v1/kiot/ban-hang', { quay: 'DDQUA', partner_code: X.phone, partner_name: X.name, partner_phone: X.phone, lines: [{ line_key: '1', item_id: ao, qty: '5' }], payments: [{ method: 'TM', amount: '500000' }] });
  await open(page, 'DDQUA');
  await page.getByRole('link', { name: 'Khách hàng' }).click();
  const rows = page.locator('.ks-orders tbody tr'), filter = page.locator('.bz-grid-filter input');
  await page.getByLabel('Tìm khách').fill('094400077');
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({ hasText: X.name }).locator('td[data-l="Hạng"]')).toHaveText('Vàng');
  await expect(rows.filter({ hasText: Y.name }).locator('td[data-l="Hạng"]')).toHaveText('Mới');
  const excel = page.getByRole('button', { name: 'Xuất Excel' });
  const save = async () => { const [d] = await Promise.all([page.waitForEvent('download'), excel.click()]); return { name: d.suggestedFilename(), text: readFileSync((await d.path())!, 'utf8') }; };
  const all = await save();
  expect(all.name).toMatch(/^khach-hang-\d{12}\.xls$/);
  expect(all.text.match(/<tr>/g)).toHaveLength(3);
  for (const s of ['STT', 'Mua gần nhất', X.phone, Y.phone, '7 &#60;Chợ&#62; Lớn', Y.email]) expect(all.text).toContain(s);

  await filter.nth(2).fill('Vàng');
  await expect(rows).toHaveCount(1);
  const one = await save();
  expect([one.text.match(/<tr>/g)!.length, one.text.includes(X.name), one.text.includes(Y.name)]).toEqual([2, true, false]);
  // từng cột còn lại đều lọc được
  await filter.nth(2).fill('');
  for (const [i, text, name] of [[0, 'hạng mới', Y.name], [1, '0771', X.name], [3, '1', X.name], [4, /./, X.name], [5, 'moi@', Y.name], [6, 'chợ', Y.name]] as const) {
    await expect(rows).toHaveCount(2);
    const day = typeof text === 'string' ? text : (await rows.filter({ hasText: X.name }).locator('td[data-l="Mua gần nhất"]').innerText()).match(/\d{2}\/\d{2}\/\d{4}/)![0];
    await filter.nth(i).fill(day);
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText(name);
    await filter.nth(i).fill('');
  }
  await filter.nth(0).fill('không có ai'); await excel.click();
  await expect(page.getByRole('alert')).toContainText('Không có khách nào để xuất.');
  await filter.nth(0).fill(''); await rows.filter({ hasText: X.name }).click();
  await expect(page.getByTestId('c-orders')).toHaveText('1');
  await expect(page.getByTestId('c-spent')).toHaveText('500.000');
  await expect(page.getByTestId('c-points')).toHaveText('500');
  await expect(page.getByText('Điểm hiện có (hạng Vàng)')).toBeVisible();
});
