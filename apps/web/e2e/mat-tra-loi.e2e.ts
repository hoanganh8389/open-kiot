// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 05:38 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-TRA-LOI — E2E: máy chủ đã ghi mà trả lời không về, người dùng đóng hộp (hoặc tải lại trang) rồi làm lại ⇒ CSDL vẫn đúng một bản ghi. Từng loại: khoản quỹ, phiếu chuyển tiền, hoàn hàng, đổi hàng, nhận hàng chuyển kho.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { HANG, client, confirm, dialog, itemId, open, receipt, scan, vaoChiNhanh, vaoNhom } from './mau';

const QL = 'quan-ly@vi-du.test';
const hop = (p: Page) => dialog(p).last();
const nut = (p: Page, name: string) => hop(p).getByRole('button', { name, exact: true }).last();
/** Lần ghi đầu tới máy chủ và được ghi, trả lời thì mất. */
async function matTraLoi(p: Page, path: string) {
  const s = { ghi: 0, khoa: [] as string[] };
  await p.route(`**${path}`, async (r) => {
    if (r.request().method() !== 'POST') return r.continue();
    s.khoa.push(r.request().headers()['idempotency-key'] ?? '');
    if (s.ghi > 0) return r.continue();
    s.ghi = (await r.fetch()).status();
    await r.abort('connectionreset');
  });
  return s;
}
const CHUA_RO = 'Chưa nhận được trả lời của máy chủ';
const mauQuy = () => query(`SELECT amount::int AS amount, note FROM kiot_quy_khoan WHERE chi_nhanh = 'CNM' AND deleted_at IS NULL ORDER BY id`);
const phieuTien = () => query(`SELECT to_code AS nhan, amount::int AS amount, description AS note FROM kiot_quy_chuyen WHERE from_code = 'CNM' ORDER BY id`);

async function manQuy(page: Page) {
  await vaoNhom(page, 'Quỹ - Ngân hàng', 'Quản lý quỹ');
  await vaoChiNhanh(page, 'CNM', page.getByTestId('fund-balance'));
}

test('khoản quỹ: đóng hộp rồi ghi lại, kể cả sau khi tải lại trang, vẫn đúng một khoản; khoản sau là khoản mới', async ({ page }) => {
  await open(page, 'MATQUY', QL);
  await manQuy(page);
  const mang = await matTraLoi(page, '/api/v1/kiot/quy/khoan');
  await page.getByRole('button', { name: 'Ghi sổ quỹ' }).click();
  await hop(page).getByLabel('Số tiền').fill('500000');
  await hop(page).getByLabel('Diễn giải').fill('Quỹ đầu ca');
  await nut(page, 'Ghi vào sổ').click();
  await expect(hop(page)).toContainText(CHUA_RO);
  expect(mang.ghi).toBe(201);
  await nut(page, 'Huỷ (Esc)').click();
  await expect(dialog(page)).toHaveCount(0);

  await page.reload();
  await vaoChiNhanh(page, 'CNM', page.getByTestId('fund-balance'));
  await page.getByRole('button', { name: 'Ghi sổ quỹ' }).click();
  const so = hop(page).getByLabel('Số tiền');
  await expect(so).toHaveValue('500.000'); // đúng nội dung lần gửi trước, không sửa được
  await expect(so).toBeDisabled();
  await expect(hop(page).getByLabel('Diễn giải')).toHaveValue('Quỹ đầu ca');
  await expect(hop(page)).toContainText(CHUA_RO);
  await nut(page, 'Gửi lại').click();
  await expect(dialog(page)).toHaveCount(0);
  expect(await mauQuy()).toEqual([{ amount: 500000, note: 'Quỹ đầu ca' }]);
  expect(new Set(mang.khoa).size).toBe(1);

  await page.getByRole('button', { name: 'Ghi sổ quỹ' }).click();
  await expect(so).toHaveValue(''); await so.fill('200000');
  await nut(page, 'Ghi vào sổ').click();
  await expect(dialog(page)).toHaveCount(0);
  expect(await mauQuy()).toHaveLength(2);
});

test('phiếu chuyển tiền: đóng form rồi lập lại vẫn đúng một phiếu', async ({ page }) => {
  for (const [kind, code, name] of [['branch', 'CNM', 'Cửa hàng Mới'], ['branch', 'HO', 'Văn phòng'], ['reason_payment', 'CPCT', 'Chi chuyển tiền'], ['reason_receipt', 'TPCT', 'Thu chuyển tiền']]) {
    await query(`INSERT INTO kiot_ke_toan_danh_muc (tenant_id, kind, code, name, updated_by) VALUES (9001, $1, $2, $3, 'e2e') ON CONFLICT DO NOTHING`, [kind, code, name]);
  }
  await open(page, 'MATQUY', QL);
  await vaoNhom(page, 'Quỹ - Ngân hàng', 'Phiếu chuyển tiền');
  await vaoChiNhanh(page, 'CNM', page.getByRole('button', { name: 'Tạo phiếu mới' }));
  const mang = await matTraLoi(page, '/api/v1/kiot/quy/chuyen-tien');
  await page.getByRole('button', { name: 'Tạo phiếu mới' }).click();
  await hop(page).getByLabel('Chi nhánh nhận').fill('HO');
  await hop(page).getByLabel('Số tiền').fill('300000');
  await hop(page).getByLabel('Diễn giải').fill('nộp cuối ngày');
  await nut(page, 'Lưu phiếu (Chờ kế toán xác nhận)').click();
  await expect(hop(page)).toContainText(CHUA_RO);
  expect(mang.ghi).toBe(201);
  await nut(page, 'Huỷ (Esc)').click();
  await expect(dialog(page)).toHaveCount(0);

  await page.getByRole('button', { name: 'Tạo phiếu mới' }).click();
  await expect(hop(page).getByLabel('Số tiền')).toHaveValue('300.000');
  await expect(hop(page).getByLabel('Số tiền')).toBeDisabled();
  await expect(hop(page).getByLabel('Chi nhánh nhận')).toHaveValue('HO — Văn phòng');
  await nut(page, 'Gửi lại').click();
  await expect(page.getByRole('status')).toContainText('Đã lập phiếu');
  expect(await phieuTien()).toEqual([{ nhan: 'HO', amount: 300000, note: 'nộp cuối ngày' }]);
  expect(new Set(mang.khoa).size).toBe(1);
});

const phieuTra = (saleNo: string) => query(`SELECT r.total::int AS total, r.reason FROM kiot_return r JOIN kiot_sale s ON s.id = r.sale_id WHERE s.sale_no = $1 ORDER BY r.id`, [saleNo]);
const banKhan = async (request: Parameters<typeof client>[0], quay: string) => (await client(request))('/api/v1/kiot/ban-hang', { quay, lines: [{ line_key: 'a', item_id: await itemId(HANG.khan.sku), unit: 'Gói', qty: '2' }], payments: [{ method: 'TM', amount: '70000' }] });

test('hoàn hàng: đóng hộp rồi hoàn lại vẫn đúng một phiếu, kể cả khi lần trước đã hoàn hết đơn', async ({ page, request }) => {
  const nua = await banKhan(request, 'MATTRA'), het = await banKhan(request, 'MATTRA');
  await open(page, 'MATTRA', QL);
  for (const [don, sl, tien] of [[nua, '1', '35.000'], [het, '2', '70.000']] as const) {
    await page.unrouteAll();
    const mang = await matTraLoi(page, '/api/v1/kiot/tra-hang'); const mo = `/#/hoan-hang?don=${don.sale_no}`;
    await page.goto(mo);
    await hop(page).getByLabel(`Hoàn ${HANG.khan.name}`).fill(sl);
    await hop(page).getByLabel('Lý do').fill('mua nhầm');
    await nut(page, 'Xác nhận hoàn').click();
    await expect(hop(page)).toContainText(CHUA_RO);
    expect(mang.ghi).toBe(201);
    await nut(page, 'Huỷ (Esc)').click();
    await expect(dialog(page)).toHaveCount(0);

    await page.goto(mo);
    await expect(hop(page)).toContainText(CHUA_RO);
    await expect(hop(page).getByLabel('Lý do')).toHaveValue('mua nhầm');
    await expect(hop(page).getByLabel('Lý do')).toBeDisabled();
    await expect(page.getByTestId('return-refund')).toHaveText(tien);
    await expect(nut(page, 'Đổi hàng')).toBeDisabled(); // không được đổi chính món có thể đã hoàn
    await nut(page, 'Gửi lại').click();
    await expect(page.getByTestId('return-total')).toHaveText(tien);
    await hop(page).getByRole('button', { name: 'Đóng' }).last().click();
    expect(await phieuTra(don.sale_no!)).toEqual([{ total: Number(tien.replace('.', '')), reason: 'mua nhầm' }]);
    expect(new Set(mang.khoa).size).toBe(1);
  }
});

test('đổi hàng: mất trả lời rồi tải lại trang, gửi lại vẫn một phiếu hoàn và một đơn mới', async ({ page, request }) => {
  const don = await banKhan(request, 'MATDOI');
  await open(page, 'MATDOI', QL);
  await page.goto(`/#/hoan-hang?don=${don.sale_no}`);
  await hop(page).getByLabel(`Hoàn ${HANG.khan.name}`).fill('1');
  await hop(page).getByLabel('Lý do').fill('đổi loại khác'); await nut(page, 'Đổi hàng').click();
  await expect(page.getByTestId('exchange-banner')).toBeVisible();
  await scan(page, HANG.ta.barcode);
  await expect(page.getByTestId('total')).toHaveText('180.000');
  let ghi = 0;
  await page.route('**/api/v1/kiot/doi-hang', async (r) => { if (ghi === 0) ghi = (await r.fetch()).status(); await r.abort('connectionreset'); });
  await page.keyboard.press('F7');
  await expect(confirm(page)).toBeEnabled(); await page.keyboard.press('Enter');
  await expect.poll(() => ghi).toBe(201);
  await page.reload(); await page.unrouteAll();
  await page.getByRole('button', { name: 'Gửi lại' }).first().click();
  await expect(receipt(page)).toBeVisible();
  expect(await phieuTra(don.sale_no!)).toEqual([{ total: 35000, reason: 'đổi loại khác' }]);
  expect(await query(`SELECT s.total::int AS total FROM kiot_sale s JOIN kiot_quay q ON q.id = s.quay_id WHERE q.code = 'MATDOI' ORDER BY s.id`)).toEqual([{ total: 70000 }, { total: 215000 }]);
});

const tonKho = async (kho: string) => Number((await query(`SELECT b.qty_base::float AS q FROM kiot_stock_balance b JOIN cc_items i ON i.id = b.item_id WHERE b.kho = $1 AND i.code = $2`, [kho, HANG.mu.sku]))[0]?.q ?? 0);

test('nhận thiếu hàng chuyển kho: đóng hộp hỏi rồi nhận lại không cộng tồn hai lần; phần còn lại vẫn nhận được', async ({ page, request }) => {
  const boss = await client(request), item = await itemId(HANG.mu.sku);
  await boss('/api/v1/kiot/ton-kho/kiem-ke', { kho: 'KM', lines: [{ item_id: item, counted: '20' }] });
  const p = await boss('/api/v1/kiot/chuyen-kho', { from_kho: 'KM', from_branch: 'CNM', to_kho: 'KN', to_branch: 'CNN', lines: [{ line_key: 'a', item_id: item, qty: '10' }] });
  await open(page, 'MATNHAN', QL);
  await page.getByRole('link', { name: 'Phiếu chuyển kho' }).click();
  await vaoChiNhanh(page, 'CNN', page.getByRole('combobox', { name: 'Chi nhánh', exact: true }));
  await page.locator('tr').filter({ hasText: String(p.transfer_no) }).click();
  const phieu = page.getByRole('region', { name: 'Phiếu chuyển kho' }), nhan = phieu.getByRole('button', { name: 'Duyệt nhận hàng' });
  const mang = await matTraLoi(page, '/api/v1/kiot/chuyen-kho/nhan');
  await phieu.getByLabel(`Thực nhận ${HANG.mu.sku}`).fill('4');
  await nhan.click();
  await hop(page).getByLabel('Ghi chú nhận hàng').fill('xe sau chở nốt');
  await nut(page, 'Duyệt nhận hàng').click();
  await expect(hop(page)).toContainText(CHUA_RO);
  expect(mang.ghi).toBe(200);
  await nut(page, 'Huỷ (Esc)').click();

  // đóng hộp thì phiếu đọc lại từ máy chủ: thấy ngay 4 cái đã nhận, không mời nhận lại 4 cái đó
  await expect(page.getByTestId('ck-status')).toHaveText('Đang nhận');
  await expect(phieu.getByLabel(`Thực nhận ${HANG.mu.sku}`)).toHaveValue('6');
  expect(await tonKho('KN')).toBe(4);
  await nhan.click();
  await expect(hop(page)).toContainText('Nhận đủ số lượng trên phiếu.');
  await nut(page, 'Duyệt nhận hàng').click();
  await expect(page.getByTestId('ck-status')).toHaveText('Đã nhận');
  expect(await tonKho('KN')).toBe(10);
  expect(new Set(mang.khoa).size).toBe(2);
});

test('duyệt xuất khi máy chủ chưa nhận được: đóng hộp, mở lại thì gửi đúng lệnh cũ, trừ kho một lần', async ({ page, request }) => {
  const lan = await client(request, 'lan@vi-du.test'), item = await itemId(HANG.mu.sku);
  const p = await lan('/api/v1/kiot/chuyen-kho', { from_kho: 'KM', from_branch: 'CNM', to_kho: 'KN', to_branch: 'CNN', mode: 'draft', lines: [{ line_key: 'a', item_id: item, qty: '2' }] });
  const truoc = await tonKho('KM');
  await open(page, 'MATQUY', QL);
  await page.getByRole('link', { name: 'Phiếu chuyển kho' }).click();
  await vaoChiNhanh(page, 'CNM', page.getByRole('combobox', { name: 'Chi nhánh', exact: true }));
  await page.locator('tr').filter({ hasText: String(p.transfer_no) }).click();
  const phieu = page.getByRole('region', { name: 'Phiếu chuyển kho' }), khoa: string[] = [];
  await page.route('**/api/v1/kiot/chuyen-kho/duyet-xuat', async (r) => { khoa.push(r.request().headers()['idempotency-key'] ?? ''); if (khoa.length === 1) return r.abort('connectionreset'); return r.continue(); });
  await phieu.getByRole('button', { name: 'Duyệt xuất hàng' }).click();
  await nut(page, 'Duyệt xuất hàng').click();
  await expect(hop(page)).toContainText(CHUA_RO);
  await nut(page, 'Huỷ (Esc)').click();
  await expect(page.getByTestId('ck-status')).toHaveText('Nháp');
  await phieu.getByRole('button', { name: 'Duyệt xuất hàng' }).click();
  await nut(page, 'Gửi lại').click();
  await expect(page.getByTestId('ck-status')).toHaveText('Đang chuyển');
  expect(await tonKho('KM')).toBe(truoc - 2);
  expect(khoa[1]).toBe(khoa[0]);
});
