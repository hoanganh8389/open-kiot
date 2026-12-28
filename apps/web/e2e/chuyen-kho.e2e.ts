// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 03:21 PM Johnny Chu - Chu Hoàng Anh] L1-CHUYEN-KHO — E2E màn Phiếu chuyển kho trên API + PostgreSQL thật: đề nghị, duyệt, xuất, nhận thiếu rồi nhận nốt, từ chối, huỷ, ghi chú, lọc, Excel; tồn kho đếm ở CSDL.
import fs from 'node:fs';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { query } from './csdl';
import { HANG, client, dialog, itemId, open, vaoChiNhanh } from './mau';

const stage = (p: Page, name: string) => p.getByRole('group', { name: 'Lọc nhanh' }).getByRole('button', { name: new RegExp(`^${name}`) });
const row = (p: Page, no: string) => p.locator('tr').filter({ hasText: no });
const stock = async (kho: string) => Object.fromEntries((await query(`SELECT i.code, b.qty_base::float AS q FROM kiot_stock_balance b JOIN cc_items i ON i.id = b.item_id WHERE b.kho = $1`, [kho])).map((r) => [r.code, r.q]));
const button = (p: Page, name: string) => dialog(p).last().getByRole('button', { name, exact: true }).last();
async function screen(page: Page, branch: string, email = 'quan-ly@vi-du.test') {
  await open(page, 'CKB', email);
  await page.getByRole('link', { name: 'Phiếu chuyển kho' }).click();
  await vaoChiNhanh(page, branch, page.getByRole('combobox', { name: 'Chi nhánh', exact: true }));
}
const branch = (page: Page, b: string) => page.getByRole('combobox', { name: 'Chi nhánh', exact: true }).selectOption(b);
async function ask(request: APIRequestContext, lines: [string, string][]) {
  const lan = await client(request, 'lan@vi-du.test');
  return lan('/api/v1/kiot/de-nghi-chuyen', { chi_nhanh: 'CNX', to_chi_nhanh: 'CNY', note: 'bên này bán chậm', lines: await Promise.all(lines.map(async ([sku, qty]) => ({ line_key: sku, item_id: await itemId(sku), qty }))) });
}
const { ao, khan } = HANG;

test.describe.configure({ mode: 'serial' });

test('đề nghị đi hết đường: duyệt, duyệt xuất, nhận thiếu có cảnh báo, nhận nốt; tồn hai kho đúng từng bước', async ({ page, request }) => {
  const boss = await client(request);
  await boss('/api/v1/kiot/ton-kho/kiem-ke', { kho: 'KX', lines: [{ item_id: await itemId(ao.sku), counted: '50' }, { item_id: await itemId(khan.sku), counted: '30' }] });
  const dn = await ask(request, [[ao.sku, '10'], [khan.sku, '4']]), no = String(dn.request_no);
  await screen(page, 'CNY');
  await page.getByRole('button', { name: 'Cần xử lý' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Cần xử lý (mọi ngày): 1 dòng' })).toBeVisible();
  await expect(row(page, no).locator('td')).toHaveText([no, '', 'CNX → CNY (KY)', /./, '14 / 2 dòng', 'Chờ duyệt', '']);
  await row(page, no).click();
  const req = page.getByRole('region', { name: 'Đề nghị điều chuyển' });
  for (const x of [no, 'CNX', 'CNY (KY)', 'Lan', 'Chờ duyệt', 'Xuất chuyển kho', 'bên này bán chậm']) await expect(req).toContainText(x);
  await expect(req.locator('tbody tr').first().locator('td')).toHaveText([ao.sku, ao.name, ao.unit, '10', '', 'Tự động', '']);
  await expect(req.locator('th')).toHaveText(['Mã hàng', 'Tên hàng', 'ĐVT', 'Số lượng', 'Ghi chú dòng', 'Số lô', 'Hạn dùng']); // không có cột tồn của bên gửi
  const down = page.waitForEvent('download');
  await req.getByRole('button', { name: 'Xuất Excel' }).click();
  const file = await down, text = fs.readFileSync((await file.path())!, 'utf8');
  expect(file.suggestedFilename()).toContain(no);
  for (const x of [ao.sku, ao.name, khan.sku, khan.name]) expect(text).toContain(x);
  await req.getByRole('button', { name: 'Duyệt đề nghị' }).click();
  await button(page, 'Duyệt đề nghị').click();
  await expect(req.getByRole('button', { name: 'Duyệt đề nghị' })).toHaveCount(0);
  const [ck] = await query(`SELECT transfer_no AS no, status FROM kiot_chuyen_kho WHERE to_branch = 'CNY'`);
  expect(ck).toMatchObject({ status: 'draft' });
  const ckNo = String(ck!.no), slip = page.getByRole('region', { name: 'Phiếu chuyển kho' });
  await button(page, 'Đóng').click();

  await expect(page.locator('.ks-fund')).toContainText('Cần xử lý (mọi ngày): 0 dòng');
  await page.getByRole('button', { name: 'Xem tất cả' }).click();
  await branch(page, 'CNX');
  await expect(row(page, no).locator('td')).toHaveText([no, ckNo, 'CNX → CNY (KY)', /./, '14 / 2 dòng', 'Nháp', '']);
  await row(page, no).click();
  const fact = (name: string) => slip.locator('dl > div').filter({ has: page.locator('dt', { hasText: name }) }).locator('dd');
  await expect(fact('Chứng từ')).toHaveText(`Đề nghị ${no}`); await expect(fact('Giá trị')).toHaveText('1.140.000đ');
  await slip.getByRole('button', { name: 'Duyệt xuất hàng' }).click();
  await expect(dialog(page).last()).toContainText('hàng bị trừ khỏi tồn kho bên gửi');
  expect(await stock('KX')).toEqual({ [ao.sku]: 50, [khan.sku]: 30 });
  await button(page, 'Duyệt xuất hàng').click();
  await expect(page.getByTestId('ck-status')).toHaveText('Đang chuyển');
  expect(await stock('KX')).toEqual({ [ao.sku]: 40, [khan.sku]: 26 });
  await button(page, 'Đóng').click();

  await branch(page, 'CNY');
  await expect(stage(page, 'Chờ nhận')).toContainText('1');
  await stage(page, 'Chờ nhận').click();
  await row(page, ckNo).click();
  const got = slip.getByLabel(`Thực nhận ${ao.sku}`), take = slip.getByRole('button', { name: 'Duyệt nhận hàng' });
  await expect(got).toHaveValue('10');
  for (const [v, say] of [['11', 'Số thực nhận phải từ 0 đến số còn chờ trên phiếu.'], ['', 'Ghi số thực nhận của từng dòng'], ['-1', 'Ghi số thực nhận của từng dòng']] as const) {
    await got.fill(v);
    await expect(slip.getByRole('alert')).toContainText(say);
    await expect(take).toBeDisabled();
  }
  await got.fill('8');
  let lost = 0;
  await page.route('**/api/v1/kiot/chuyen-kho/nhan', async (route) => {
    if (lost > 0) return route.continue();
    lost = (await route.fetch()).status();
    await route.abort('connectionreset');
  });
  await take.click();
  await expect(dialog(page).last()).toContainText(`Nhận THIẾU 1 dòng: ${ao.sku} 8/10.`);
  await dialog(page).last().getByLabel('Ghi chú nhận hàng').fill('thiếu hai cái');
  await button(page, 'Duyệt nhận hàng').click();
  await expect(dialog(page).last()).toContainText('Chưa nhận được trả lời của máy chủ');
  expect(lost).toBe(200);
  await button(page, 'Gửi lại').click();
  await expect(page.getByTestId('ck-status')).toHaveText('Đang nhận');
  expect(await stock('KY')).toEqual({ [ao.sku]: 8, [khan.sku]: 4 });
  await expect(got).toHaveValue('2');
  await slip.getByLabel('Ghi chú', { exact: true }).fill('hai cái về sau'); // chưa bấm Lưu ghi chú
  await take.click();
  await expect(dialog(page).last()).toContainText('Nhận đủ số lượng trên phiếu.');
  await button(page, 'Duyệt nhận hàng').click();
  await expect(page.getByTestId('ck-status')).toHaveText('Đã nhận');
  expect(await stock('KY')).toEqual({ [ao.sku]: 10, [khan.sku]: 4 });
  expect(await query('SELECT note FROM kiot_chuyen_kho WHERE transfer_no = $1', [ckNo])).toEqual([{ note: 'hai cái về sau' }]);
  expect(await query(`SELECT count(DISTINCT n)::int AS n, bool_or(note = 'thiếu hai cái') AS ghi FROM kiot_chuyen_kho_nhan`)).toEqual([{ n: 2, ghi: true }]);
});

test('từ chối: đề nghị phải ghi lý do đủ 5 ký tự; phiếu về từ chối nhận thì hàng quay lại kho gửi; huỷ phiếu phải có lý do', async ({ page, request }) => {
  const dn = await ask(request, [[ao.sku, '1']]), boss = await client(request), item = await itemId(ao.sku);
  const ship = (qty: string) => boss('/api/v1/kiot/chuyen-kho', { from_kho: 'KX', from_branch: 'CNX', to_kho: 'KY', to_branch: 'CNY', lines: [{ line_key: 'a', item_id: item, qty }] });
  const a = await ship('5'), b = await ship('3');
  expect(await stock('KX')).toMatchObject({ [ao.sku]: 32 });
  await screen(page, 'CNY');
  await row(page, String(dn.request_no)).click();
  await dialog(page).getByRole('button', { name: 'Từ chối đề nghị' }).click();
  await button(page, 'Từ chối').click();
  await expect(dialog(page).last()).toContainText('Ghi lý do, ít nhất 5 ký tự.');
  await dialog(page).last().getByLabel('Lý do từ chối').fill('còn đủ hàng');
  await button(page, 'Từ chối').click();
  await expect(page.getByRole('region', { name: 'Đề nghị điều chuyển' })).toContainText('còn đủ hàng');
  await button(page, 'Đóng').click();
  await row(page, String(a.transfer_no)).click();
  await dialog(page).getByRole('button', { name: 'Từ chối nhận' }).click();
  await expect(dialog(page).last()).toContainText('Hàng trả về tồn kho bên gửi.');
  await button(page, 'Từ chối nhận').click();
  await expect(page.getByTestId('ck-status')).toHaveText('Bị từ chối');
  expect(await stock('KX')).toMatchObject({ [ao.sku]: 37 });
  await button(page, 'Đóng').click();

  await branch(page, 'CNX');
  await row(page, String(b.transfer_no)).click();
  await dialog(page).getByRole('button', { name: 'Huỷ phiếu' }).click();
  await button(page, 'Huỷ phiếu').click();
  await expect(dialog(page).last()).toContainText('Ghi lý do, ít nhất 1 ký tự.');
  await dialog(page).last().getByLabel('Lý do huỷ').fill('gửi nhầm');
  await button(page, 'Huỷ phiếu').click();
  await expect(page.getByTestId('ck-status')).toHaveText('Đã huỷ');
  expect(await stock('KX')).toMatchObject({ [ao.sku]: 40 });
});

test('thu ngân: ghi chú phiếu và từng dòng, bộ lọc nhanh, tìm, khoảng ngày sai thì báo, Excel đúng các dòng đang lọc; không có nút duyệt xuất hay huỷ', async ({ page, request }) => {
  const boss = await client(request), item = await itemId(khan.sku);
  const c = await boss('/api/v1/kiot/chuyen-kho', { from_kho: 'KX', from_branch: 'CNX', to_kho: 'KY', to_branch: 'CNY', lines: [{ line_key: 'a', item_id: item, qty: '6' }] }), no = String(c.transfer_no);
  await screen(page, 'CNX', 'lan@vi-du.test');
  await expect(stage(page, 'Tất cả')).toContainText('5');
  await expect(stage(page, 'Đang chuyển')).toContainText('1');
  await expect(stage(page, 'Đã xong')).toContainText('1');
  await expect(stage(page, 'Từ chối / Huỷ')).toContainText('3');
  await row(page, no).click();
  const slip = page.getByRole('region', { name: 'Phiếu chuyển kho' });
  await expect(slip.getByRole('button')).toHaveText(['Lưu ghi chú']);
  await slip.getByLabel('Ghi chú', { exact: true }).fill('đi xe chiều');
  await slip.getByLabel(`Ghi chú dòng ${khan.sku}`).fill('thùng rách');
  await slip.getByRole('button', { name: 'Lưu ghi chú' }).click();
  const saved = () => query('SELECT c.note, d.note AS line FROM kiot_chuyen_kho c JOIN kiot_chuyen_kho_dong d ON d.transfer_id = c.id WHERE c.transfer_no = $1', [no]);
  await expect.poll(saved).toEqual([{ note: 'đi xe chiều', line: 'thùng rách' }]);
  await slip.getByLabel('Ghi chú', { exact: true }).fill('đi xe sáng mai');
  await slip.getByRole('button', { name: 'Lưu ghi chú' }).click();
  await expect.poll(saved).toEqual([{ note: 'đi xe sáng mai', line: 'thùng rách' }]);
  await button(page, 'Đóng').click();

  await stage(page, 'Từ chối / Huỷ').click();
  await expect(page.locator('tbody tr')).toHaveCount(3);
  await stage(page, 'Tất cả').click();
  await page.getByLabel('Tìm số phiếu / chi nhánh').fill(no.toLowerCase());
  await expect(page.locator('tbody tr')).toHaveCount(1);
  const down = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Xuất Excel' }).click();
  const text = fs.readFileSync((await (await down).path())!, 'utf8');
  expect(text).toContain(no);
  expect(text.match(/<tr>/g)).toHaveLength(2);
  await page.getByLabel('Tìm số phiếu / chi nhánh').fill('khongco');
  await expect(page.getByText('Không có lần chuyển nào khớp bộ lọc.')).toBeVisible();
  await page.getByRole('button', { name: 'Xuất Excel' }).click();
  await expect(page.getByRole('alert')).toContainText('Không có dòng nào để xuất.');
  await page.getByLabel('Tìm số phiếu / chi nhánh').fill('');

  const from = page.getByLabel('Từ ngày'), to = page.getByLabel('Đến ngày'), by = page.getByRole('button', { name: 'Lọc theo ngày' });
  await from.fill('05/02/2026');
  await to.fill('01/02/2026');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('alert')).toContainText('"Từ ngày" phải nhỏ hơn hoặc bằng "Đến ngày".');
  await expect(by).toBeDisabled();
  await to.fill('06/02/2026');
  await page.keyboard.press('Tab');
  await by.click();
  await expect(stage(page, 'Tất cả')).toContainText('0');
  await from.fill('');
  await to.fill('');
  await page.keyboard.press('Tab');
  await by.click();
  await expect(stage(page, 'Tất cả')).toContainText('5');
});
