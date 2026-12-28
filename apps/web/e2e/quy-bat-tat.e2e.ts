// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 02:38 AM Johnny Chu - Chu Hoàng Anh] L4-QUY-BAT — E2E tắt, bật sổ quỹ: chủ tắt, thu ngân thấy câu báo và sang được Chuyển tiền, chủ bật lại thì đủ số cũ.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { client, open, vaoNhom } from './mau';

const CHU = 'chu-so-quy@vi-du.test', QBA = 'QBA' as never; // quầy, chi nhánh riêng của ca này
test.beforeAll(async () => {
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]);
  await query("INSERT INTO kiot_quay (tenant_id, code, name, kho, chi_nhanh, created_by) VALUES (9001, 'QBA', 'Quầy QBA', 'KQB', 'CNQB', 'e2e')");
});
test.afterAll(async () => { await query("UPDATE kiot_quay SET archived_at = now() WHERE tenant_id = 9001 AND code = 'QBA'"); });

async function fund(page: Page, email?: string) {
  await open(page, QBA, email);
  await vaoNhom(page, 'Quỹ - Ngân hàng', 'Quản lý quỹ');
  await page.getByRole('button', { name: 'CNQB', exact: true }).click();
}
const ask = (p: Page) => p.getByRole('alertdialog');
const balance = (p: Page) => p.getByTestId('fund-balance'), off = (p: Page) => p.getByText('Sổ quỹ đang tắt');
const turn = (p: Page, name: string) => p.getByRole('button', { name, exact: true });

test('chủ tắt sổ quỹ sau khi hỏi lại; thu ngân thấy sổ đang tắt, không có nút bật, vẫn sang Chuyển tiền; chủ bật lại thì đủ số cũ', async ({ page, browser, request }) => {
  await (await client(request))('/api/v1/kiot/quy/khoan', { chi_nhanh: 'CNQB', entry_type: 'company_float', amount: '700000' });
  const thuNgan = await (await browser.newContext()).newPage();
  await fund(thuNgan);
  await expect(balance(thuNgan)).toHaveText('700.000đ');
  await expect(turn(thuNgan, 'Tắt sổ quỹ')).toHaveCount(0);

  await fund(page, CHU);
  await expect(balance(page)).toHaveText('700.000đ');
  await turn(page, 'Tắt sổ quỹ').click();
  await expect(ask(page)).toContainText('Số liệu giữ nguyên.');
  await ask(page).getByRole('button', { name: 'Huỷ' }).click();
  await expect(balance(page)).toHaveText('700.000đ');
  await turn(page, 'Tắt sổ quỹ').click();
  await ask(page).getByRole('button', { name: 'Tắt', exact: true }).click();
  await expect(off(page)).toBeVisible();
  await expect(balance(page)).toHaveCount(0);

  await turn(thuNgan, 'Làm mới').click();
  await expect(off(thuNgan)).toBeVisible();
  await expect(balance(thuNgan)).toHaveCount(0);
  await expect(turn(thuNgan, 'Bật sổ quỹ')).toHaveCount(0);
  await turn(thuNgan, 'Sang Chuyển tiền').click();
  await expect(thuNgan).toHaveURL(/#\/chuyen-tien/);

  await turn(page, 'Bật sổ quỹ').click();
  await ask(page).getByRole('button', { name: 'Bật', exact: true }).click();
  await expect(balance(page)).toHaveText('700.000đ');
  await thuNgan.context().close();
});
