// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:36 PM Johnny Chu - Chu Hoàng Anh] L1-HOI-HINH-THUC — E2E hỏi lại trước khi chọn hình thức thu: chủ khai câu ở Thiết lập, quầy hỏi trước khi tick; trên API + PostgreSQL thật.
import { expect, test } from '@playwright/test';
import { paymentsOf, query } from './csdl';
import { HANG, confirm, dialog, open, receipt, scan } from './mau';

const CHU = 'chu-hoi-hinh-thuc@vi-du.test', CAU = 'Tiền về tài khoản công ty tổng, khách đã đồng ý chưa?', tat = () => query(`UPDATE tenants SET settings = settings #- '{kiot,method_ask}' WHERE code = 'e2e'`);
test.beforeAll(async () => {
  await tat();
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]);
});
test.afterAll(tat);

test('chuyển khoản có câu hỏi: tick, gõ tiền hay bấm F8 đều hỏi trước; Huỷ thì không chọn, đồng ý mới dùng; hình thức không có câu thì không hỏi', async ({ page }) => {
  await open(page, 'HOIHT', CHU);
  await page.goto('/#/thiet-lap/hoi-hinh-thuc');
  await page.getByLabel('Chuyển khoản', { exact: true }).fill(CAU);
  await expect(page.getByRole('button', { name: 'Lưu', exact: true })).toBeDisabled();
  await page.getByLabel('Lý do đổi').fill('tách tài khoản nhận tiền');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu' })).toBeVisible();
  await page.goto('/#/ban-hang');
  await page.reload();

  await scan(page, HANG.khan.barcode);
  await expect(page.getByTestId('total')).toContainText('35.000');
  await page.keyboard.press('F9');
  const hop = page.getByRole('dialog', { name: 'Thanh toán nhiều hình thức' }), hoi = page.getByRole('dialog', { name: 'Chọn "Chuyển khoản"?' }).or(page.getByRole('alertdialog', { name: 'Chọn "Chuyển khoản"?' }));
  const ck = hop.getByRole('checkbox', { name: 'Chuyển khoản', exact: true }), tien = hop.getByLabel('Số tiền Chuyển khoản', { exact: true });
  await expect(hop.getByRole('checkbox', { name: 'Thẻ', exact: true })).toBeChecked();
  await expect(hoi).toHaveCount(0);
  await ck.click();
  await expect(hoi).toContainText(CAU);
  await hoi.getByRole('button', { name: /^Huỷ/ }).click();
  await expect(hoi).toHaveCount(0);
  await expect(ck).not.toBeChecked();
  await tien.fill('10000');
  await expect(hoi).toContainText(CAU);
  await hoi.getByRole('button', { name: 'Đúng, chọn hình thức này' }).click();
  await expect(ck).toBeChecked();
  await tien.fill('10000');
  await expect(hop.getByLabel('Số tiền Thẻ', { exact: true })).toHaveValue(/25\.000/);
  await ck.click(); // bỏ tick thì không hỏi
  await expect(ck).not.toBeChecked();
  await expect(hoi).toHaveCount(0);
  await ck.click();
  await hoi.getByRole('button', { name: 'Đúng, chọn hình thức này' }).click();
  await tien.fill('10000');
  await hop.getByRole('button', { name: 'Xác nhận (Enter)' }).click();
  await expect(receipt(page)).toBeVisible();
  await page.keyboard.press('Enter');
  expect(await paymentsOf('HOIHT')).toMatchObject([{ method: 'CK', amount: '10000.00' }, { method: 'POS', amount: '25000.00' }]);

  await scan(page, HANG.khan.barcode);
  await expect(page.getByTestId('total')).toContainText('35.000');
  await page.keyboard.press('F8');
  await expect(hoi).toContainText(CAU);
  await hoi.getByRole('button', { name: /^Huỷ/ }).click();
  await expect(ck).not.toBeChecked();
  await expect(confirm(page)).toBeDisabled();
  await ck.click();
  await hoi.getByRole('button', { name: 'Đúng, chọn hình thức này' }).click();
  await expect(tien).toHaveValue(/35\.000/);
  await confirm(page).click();
  await expect(receipt(page)).toBeVisible();
  await expect(dialog(page)).not.toHaveCount(0);
});
