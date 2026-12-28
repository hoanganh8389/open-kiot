// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 03:10 PM Johnny Chu - Chu Hoàng Anh] L1-CHUYEN-TIEN — E2E màn Phiếu chuyển tiền trên API + PostgreSQL thật: chưa nối Kế toán, lập từ màn quỹ, sửa, mất trả lời, Kế toán xác nhận thì khoá.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { HANG, client, dialog, itemId, open, spyPrint, vaoChiNhanh, vaoNhom } from './mau';

const slips = () => query(`SELECT transfer_no AS no, transfer_ref AS ref, version AS v, from_code AS cn_gui, to_code AS cn_nhan, from_bank AS nh_gui, to_bank AS nh_nhan, amount::int AS amount, shift, reason_code AS chi, recv_reason_code AS thu, description AS note,
  to_char(transfer_date, 'YYYY-MM-DD') AS day FROM kiot_quy_chuyen WHERE from_code = 'CNC' ORDER BY id`);
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
const NGAY = TODAY.split('-').reverse().join('/');
const save = (p: Page) => dialog(p).getByRole('button', { name: 'Lưu phiếu (Chờ kế toán xác nhận)' });
const row = (p: Page, no: string) => p.locator('tr').filter({ hasText: no });
async function slipPage(page: Page, email?: string) {
  await open(page, 'CTA', email);
  await vaoNhom(page, 'Quỹ - Ngân hàng', 'Phiếu chuyển tiền');
  await vaoChiNhanh(page, 'CNC', page.getByRole('button', { name: 'Tạo phiếu mới' }));
}

test.describe.configure({ mode: 'serial' });

test('chưa nối Kế toán thì màn và form đều báo thiếu danh mục, không lập được phiếu', async ({ page }) => {
  await slipPage(page);
  await expect(page.getByRole('alert')).toContainText('Chưa nối phần mềm kế toán nên chưa có danh mục chi nhánh, ngân hàng, lý do.');
  await expect(page.getByText('Chưa có phiếu chuyển tiền.')).toBeVisible();
  await page.getByRole('button', { name: 'Tạo phiếu mới' }).click();
  await expect(dialog(page).getByRole('alert')).toContainText('Chưa nối phần mềm kế toán');
  await dialog(page).getByLabel('Số tiền').fill('100000');
  await save(page).click();
  await expect(dialog(page)).toContainText('Chọn chi nhánh gửi trong danh sách.');
  expect(await slips()).toEqual([]);
});

test('nộp ngân hàng từ màn quỹ: form điền sẵn, kiểm từng ô, lưu xong thì két giảm ngay và phiếu hiện ở cả hai màn', async ({ page, request }) => {
  for (const [kind, code, name] of [['branch', 'CNC', 'Cửa hàng Chợ'], ['branch', 'CNQ', 'Cửa hàng Quận'], ['branch', 'HO', 'Văn phòng'], ['bank', 'VCB', 'Vietcombank'], ['bank', 'TCB', 'Techcombank'],
    ['reason_payment', 'CPCT', 'Chi chuyển tiền'], ['reason_payment', 'CPNH', 'Chi nộp ngân hàng'], ['reason_receipt', 'TPCT', 'Thu chuyển tiền'], ['reason_receipt', 'TPNH', 'Thu ngân hàng']]) {
    await query(`INSERT INTO kiot_ke_toan_danh_muc (tenant_id, kind, code, name, updated_by) VALUES (9001, $1, $2, $3, 'e2e')`, [kind, code, name]);
  }
  await (await client(request))('/api/v1/kiot/ban-hang', { quay: 'CTA', lines: [{ line_key: 'a', item_id: await itemId(HANG.khan.sku), unit: 'Gói', qty: '20' }], payments: [{ method: 'TM', amount: '700000' }] });
  await open(page, 'CTA');
  await vaoNhom(page, 'Quỹ - Ngân hàng', 'Quản lý quỹ');
  await vaoChiNhanh(page, 'CNC', page.getByTestId('fund-balance'));
  await expect(page.getByTestId('fund-balance')).toHaveText('700.000đ');
  await expect(page.getByTestId('fund-today')).toHaveText('700.000đ');
  await page.getByRole('button', { name: 'Tạo phiếu nộp ngân hàng' }).click();

  const box = dialog(page);
  await expect(box.getByLabel('Chi nhánh gửi')).toHaveValue('CNC — Cửa hàng Chợ');
  await expect(box.getByLabel('Diễn giải')).toHaveValue(`CNC Cửa hàng Chợ nộp tiền doanh số ngày ${NGAY}`);
  await expect(box.getByLabel('Ngày chuyển')).toHaveValue(NGAY);
  await expect(box.getByLabel('Ngày chuyển')).toBeDisabled();
  await expect(box.getByLabel('Số phiếu')).toHaveValue('Tự cấp khi lưu');
  const gio = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', hour12: false }).format(new Date())) % 24;
  await expect(box.getByLabel('Ca làm việc')).toHaveValue(gio < 14 ? 'Ca 1' : 'Ca 2');
  expect(await box.locator('#ks-banks option').evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value))).toEqual(['TCB — Techcombank', 'VCB — Vietcombank']);
  await save(page).click();
  await expect(box).toContainText('Chọn chi nhánh nhận trong danh sách.');
  await box.getByLabel('Chi nhánh nhận').fill('cnc');
  await expect(box).toContainText('Chi nhánh gửi và nhận trùng nhau.');
  await box.getByLabel('Chi nhánh nhận').fill('van phong');
  await expect(box).toContainText('Nhập số tiền hợp lệ.');
  await box.getByLabel('Số tiền').fill('500500');
  await box.getByLabel('Ngân hàng nhận (nộp)').fill('Vietcom');
  await expect(box).toContainText('Chọn ngân hàng trong danh sách, hoặc để trống nếu là tiền mặt.');
  await box.getByLabel('Ngân hàng nhận (nộp)').fill('vcb');
  await box.getByLabel('Chi nhánh gửi').fill('CNQ');
  await expect(box.getByLabel('Diễn giải')).toHaveValue(`CNQ Cửa hàng Quận nộp tiền doanh số ngày ${NGAY}`);
  await box.getByLabel('Chi nhánh gửi').fill('CNC');
  await box.getByLabel('Ca làm việc').selectOption('Ca 1');
  await box.getByLabel('Lý do (chi)').selectOption('CPNH');
  await box.getByLabel('Lý do thu').selectOption('TPNH');
  await save(page).click();

  await expect(dialog(page)).toHaveCount(0);
  const [p] = await slips();
  expect(p).toMatchObject({ v: 1, cn_gui: 'CNC', cn_nhan: 'HO', nh_gui: '', nh_nhan: 'VCB', amount: 500500, shift: 'Ca 1', chi: 'CPNH', thu: 'TPNH', note: `CNC Cửa hàng Chợ nộp tiền doanh số ngày ${NGAY}`, day: TODAY });
  await expect(page.getByRole('status')).toContainText(`Đã lập phiếu ${p!.no}, chờ kế toán xác nhận.`);
  await expect(row(page, String(p!.no)).locator('td')).toHaveText([String(p!.no), 'CNC — Cửa hàng Chợ', 'HO — Văn phòng', 'Tiền mặt két', 'VCB — Vietcombank', '500.500', 'Chờ kế toán xác nhận', NGAY, 'Sửa']);
  await vaoNhom(page, 'Quỹ - Ngân hàng', 'Quản lý quỹ');
  await expect(page.getByTestId('fund-balance')).toHaveText('199.500đ');
  const card = page.getByRole('region', { name: 'Phiếu chuyển quỹ đi ngân hàng' });
  await expect(card).toContainText(String(p!.no));
  await expect(card).toContainText('−500.500đ');
  await expect(card).toContainText('Tự động trừ quỹ');
  await card.getByRole('button', { name: 'Xem tất cả' }).click();
  await expect(row(page, String(p!.no))).toBeVisible();
});

test('sửa trong ngày: giữ số phiếu, mất trả lời bấm lại vẫn một lần sửa; Kế toán xác nhận thì khoá, mở lại chỉ lập được phiếu mới', async ({ page }) => {
  await slipPage(page);
  const [p] = await slips(), no = String(p!.no);
  await page.getByRole('button', { name: `Sửa phiếu ${no}` }).click();
  const box = dialog(page), update = box.getByRole('button', { name: 'Cập nhật phiếu' });
  await expect(box.getByLabel('Số tiền')).toHaveValue('500.500');
  await expect(box.getByLabel('Số phiếu')).toHaveValue(no);
  await expect(box.getByLabel('Ngân hàng nhận (nộp)')).toHaveValue('VCB — Vietcombank');
  await box.getByLabel('Số tiền').fill('300000');
  await box.getByLabel('Diễn giải').fill('nộp lại');
  await box.getByLabel('Chi nhánh gửi').fill('CNC');
  await expect(box.getByLabel('Diễn giải')).toHaveValue('nộp lại');
  let lost = 0;
  await page.route('**/api/v1/kiot/quy/chuyen-tien/sua', async (route) => {
    if (lost > 0) return route.continue();
    lost = (await route.fetch()).status();
    await route.abort('connectionreset');
  });
  await update.click();
  await expect(box).toContainText('Chưa nhận được trả lời của máy chủ');
  expect(lost).toBe(200);
  await box.getByRole('button', { name: 'Gửi lại' }).click();
  await expect(page.getByRole('status')).toContainText(`Đã cập nhật phiếu ${no}.`);
  expect(await slips()).toMatchObject([{ no, v: 2, amount: 300000, note: 'nộp lại' }]);

  await row(page, no).click();
  await expect(box.getByRole('button', { name: 'Đóng' }).last()).toBeVisible();
  for (const x of ['CNC — Cửa hàng Chợ', 'Tiền mặt két', 'HO — Văn phòng', 'VCB — Vietcombank', '300.000đ', NGAY, 'Ca 1', 'CPNH', 'TPNH', no, 'Chờ kế toán xác nhận', 'nộp lại']) await expect(box).toContainText(x);
  await expect(box).not.toContainText('Ngày xác nhận');
  await box.getByRole('button', { name: 'Đóng' }).last().click();

  await query(`UPDATE kiot_quy_chuyen SET confirmed_by = 'Kế toán Hà', confirmed_at = now() WHERE transfer_no = $1`, [no]);
  await page.getByRole('button', { name: 'Làm mới' }).click();
  await expect(row(page, no)).toContainText('Kế toán đã xác nhận');
  await expect(page.getByRole('button', { name: `Sửa phiếu ${no}` })).toHaveCount(0);
  await row(page, no).click();
  await expect(box).toContainText('Kế toán Hà');
  await box.getByRole('button', { name: 'Đóng' }).last().click();
  await page.goto(`/#/chuyen-tien?sua=${encodeURIComponent(String(p!.ref))}`);
  await expect(box).toContainText('Phiếu này không còn sửa được');
  await expect(box.getByLabel('Số tiền')).toHaveValue('');
  await expect(save(page)).toBeVisible();
});

// [2026-12-28 06:06 PM Johnny Chu - Chu Hoàng Anh] L3-CA-CHUYEN-TIEN — chi nhánh hai quầy cùng mở ca: chọn két bị rút, màn chốt ca của đúng quầy đó hiện và trừ khoản chuyển
test('nộp ngân hàng trong ca: chọn quầy có két bị rút, két phải có của quầy đó giảm và phiếu chốt ca in dòng Chuyển tiền; quầy kia giữ nguyên', async ({ page, request }) => {
  await query(`INSERT INTO kiot_ke_toan_danh_muc (tenant_id, kind, code, name, updated_by) VALUES (9001, 'branch', 'CNTK', 'Cửa hàng hai quầy', 'e2e')`);
  const post = await client(request), printed = await spyPrint(page);
  for (const quay of ['CTKA', 'CTKB']) await post('/api/v1/kiot/ca/mo', { quay, opening_cash: '2000000' });
  await open(page, 'CTKA');
  await vaoNhom(page, 'Quỹ - Ngân hàng', 'Phiếu chuyển tiền');
  await vaoChiNhanh(page, 'CNTK', page.getByRole('button', { name: 'Tạo phiếu mới' }));
  await page.getByRole('button', { name: 'Tạo phiếu mới' }).click();
  const box = dialog(page), till = box.getByLabel('Rút từ két quầy');
  await expect(till).toHaveValue('CTKA');
  await box.getByLabel('Chi nhánh nhận').fill('HO');
  await box.getByLabel('Số tiền').fill('1500000');
  await box.getByLabel('Ngân hàng gửi (rút)').fill('VCB');
  await expect(till).toHaveCount(0);
  await box.getByLabel('Ngân hàng gửi (rút)').fill('');
  await till.selectOption('');
  await save(page).click();
  await expect(box).toContainText('Chọn quầy có két bị rút tiền.');
  await till.selectOption('CTKA');
  await save(page).click();
  await expect(box).toHaveCount(0);
  await page.getByRole('link', { name: 'Ca bán' }).click();
  await expect(page.getByTestId('shift-transfer')).toHaveText('-1.500.000');
  await expect(page.locator('.ks-stats')).toContainText('Chuyển tiền (1 phiếu)');
  await expect(page.getByTestId('shift-expected')).toHaveText('500.000');
  await page.getByLabel('Số tờ 500.000', { exact: true }).fill('1');
  await page.getByRole('button', { name: 'Chốt ca', exact: true }).click();
  await expect(page.getByTestId('shift-done')).toContainText('Khớp két');
  await page.getByRole('button', { name: 'In phiếu chốt ca' }).click();
  await expect.poll(() => printed.map((x) => x.text).join('|')).toContain('Chuyển tiền (1 phiếu)');
  expect(await query("SELECT q.code, c.status, c.expected_cash::int AS expected FROM kiot_ca c JOIN kiot_quay q ON q.id = c.quay_id WHERE q.code LIKE 'CTK_' ORDER BY 1")).toEqual([{ code: 'CTKA', status: 'closed', expected: 500000 }, { code: 'CTKB', status: 'open', expected: null }]);
});
