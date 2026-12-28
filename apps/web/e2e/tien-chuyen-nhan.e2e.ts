// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 09:05 PM Johnny Chu - Chu Hoàng Anh] L4-QUY-R — E2E phần còn lại của Phiếu chuyển tiền: quầy chưa khai chi nhánh, chi nhánh nhận chỉ xem, phiếu ngày trước không sửa, lưu xong form dựng trống.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { dialog, open, vaoChiNhanh, vaoNhom } from './mau';

const slips = () => query(`SELECT transfer_no AS no, amount::int AS amount, to_bank AS bank, description AS note FROM kiot_quy_chuyen WHERE from_code = 'CNE' ORDER BY id`);
const save = (p: Page) => dialog(p).getByRole('button', { name: 'Lưu phiếu (Chờ kế toán xác nhận)' });
const row = (p: Page, no: unknown) => p.locator('tr').filter({ hasText: String(no) });
const add = (p: Page) => p.getByRole('button', { name: 'Tạo phiếu mới' });
async function slipPage(page: Page, quay: 'CTC' | 'CTD', branch: string) {
  await open(page, quay);
  await vaoNhom(page, 'Quỹ - Ngân hàng', 'Phiếu chuyển tiền');
  await vaoChiNhanh(page, branch, add(page));
}

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => {
  for (const [kind, code, name] of [['branch', 'CNE', 'Cửa hàng Đông'], ['branch', 'CNF', 'Cửa hàng Nam'], ['bank', 'VCB', 'Vietcombank']]) {
    await query(`INSERT INTO kiot_ke_toan_danh_muc (tenant_id, kind, code, name, updated_by) VALUES (9001, $1, $2, $3, 'e2e') ON CONFLICT DO NOTHING`, [kind, code, name]);
  }
});

test('quầy chưa khai chi nhánh: báo vì sao không có phiếu và chỗ khai mã, không lẫn phiếu của chi nhánh khác', async ({ page }) => {
  await slipPage(page, 'CTC', 'Chưa khai chi nhánh');
  await expect(page.getByRole('alert')).toContainText('Quầy chưa khai chi nhánh nên chưa có phiếu nào để xem. Khai mã chi nhánh ở Cài đặt quầy');
  await expect(page.getByText('Chưa có phiếu chuyển tiền.')).toBeVisible();
  await page.getByRole('combobox', { name: /^Chi nhánh/ }).selectOption('CNE');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('mở thẳng địa chỉ lập phiếu: lưu xong về danh sách, lập tiếp thì form trống, không dính phiếu vừa lưu', async ({ page }) => {
  await slipPage(page, 'CTC', 'CNE');
  await page.goto('/#/chuyen-tien?tao=1');
  const box = dialog(page);
  await box.getByLabel('Chi nhánh nhận').fill('CNF');
  await box.getByLabel('Số tiền').fill('200000');
  await box.getByLabel('Diễn giải').fill('tiền lẻ cho cửa hàng Nam');
  await save(page).click();
  await expect(box).toHaveCount(0);
  const [a] = await slips();
  await expect(row(page, a!.no)).toContainText('CNF — Cửa hàng Nam');
  expect(page.url()).toMatch(/#\/chuyen-tien$/);

  await add(page).click();
  await expect(box.getByLabel('Chi nhánh gửi')).toHaveValue('CNE — Cửa hàng Đông');
  await expect(box.getByLabel('Chi nhánh nhận')).toHaveValue('');
  await expect(box.getByLabel('Số tiền')).toHaveValue('');
  await expect(box.getByLabel('Diễn giải')).toHaveValue(/^CNE Cửa hàng Đông nộp tiền doanh số ngày /);
  await box.getByLabel('Chi nhánh nhận').fill('CNF');
  await box.getByLabel('Ngân hàng nhận (nộp)').fill('VCB');
  await box.getByLabel('Số tiền').fill('50000');
  await save(page).click();
  await expect(box).toHaveCount(0);
  expect(await slips()).toMatchObject([{ amount: 200000, bank: '', note: 'tiền lẻ cho cửa hàng Nam' }, { amount: 50000, bank: 'VCB' }]);
});

test('chi nhánh nhận thấy phiếu gửi tới mình và chỉ xem; phiếu lập hôm trước thì bên gửi cũng không sửa được', async ({ page }) => {
  const [a, b] = await slips();
  await slipPage(page, 'CTD', 'CNF');
  await expect(row(page, a!.no)).toContainText('200.000');
  await expect(row(page, b!.no)).toContainText('VCB — Vietcombank');
  await expect(page.getByText('Hiện 2/2 phiếu.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Sửa phiếu/ })).toHaveCount(0);
  await row(page, a!.no).click();
  for (const x of ['CNE — Cửa hàng Đông', 'CNF — Cửa hàng Nam', 'Tiền mặt két', '200.000đ', 'tiền lẻ cho cửa hàng Nam', 'Lan']) await expect(dialog(page)).toContainText(x);
  await dialog(page).getByRole('button', { name: 'Đóng' }).last().click();

  // chứng từ không cho đổi ngày: chép phiếu đầu thành một phiếu của hôm trước
  await query(`INSERT INTO kiot_quy_chuyen OVERRIDING SYSTEM VALUE SELECT (jsonb_populate_record(c, jsonb_build_object('id', c.id + 1000000, 'transfer_ref', 'kiot.cash-transfer:01HZZZZZZZZZZZZZZZZZZZZZZZ', 'transfer_no', 'CT-HOMTRUOC', 'transfer_date', c.transfer_date - 1))).* FROM kiot_quy_chuyen c WHERE transfer_no = $1`, [a!.no]);
  await page.getByRole('combobox', { name: /^Chi nhánh/ }).selectOption('CNE');
  await expect(page.getByRole('button', { name: `Sửa phiếu ${b!.no}` })).toBeVisible();
  await expect(page.getByRole('button', { name: `Sửa phiếu ${a!.no}` })).toBeVisible();
  await expect(row(page, 'CT-HOMTRUOC')).toContainText('Chờ kế toán xác nhận');
  await expect(page.getByRole('button', { name: 'Sửa phiếu CT-HOMTRUOC' })).toHaveCount(0);
});
