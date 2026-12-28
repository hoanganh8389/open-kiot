// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 02:41 AM Johnny Chu - Chu Hoàng Anh] L2-VOUCHER-MAN — E2E mục Voucher ở Thiết lập: lập đợt, phát mã cho khách, mất trả lời không phát hai lần, thu hồi, ngừng đợt. API + PostgreSQL thật.
import { expect, test } from '@playwright/test';
import { query } from './csdl';
import { dialog, HANG, open } from './mau';

const CHU = 'chu-voucher@vi-du.test', SDT = '0977000123';
const ma = async () => (await query(`SELECT v.code, v.phone, v.status, v.revoke_reason FROM kiot_voucher_code v JOIN kiot_voucher_campaign c ON c.id = v.campaign_id WHERE c.code = 'E2EVC' ORDER BY v.id`)) as { code: string; phone: string; status: string; revoke_reason: string }[];
test.beforeAll(async () => {
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]);
});

test('lập đợt, phát mã, thu hồi, ngừng; mất trả lời rồi bấm lại vẫn một mã', async ({ page }) => {
  await open(page, 'VCMAN', CHU);
  await page.goto('/#/thiet-lap/voucher');
  await page.getByRole('button', { name: 'Lập đợt mới' }).click();
  const hop = dialog(page);
  await hop.getByLabel('Mã đợt').fill('E2EVC');
  await hop.getByLabel('Tên đợt').fill('Voucher sữa');
  await hop.getByRole('combobox', { name: 'Loại', exact: true }).selectOption('next_purchase');
  await hop.getByLabel('Số tiền giảm').fill('20.000');
  await hop.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(hop.getByRole('alert')).toHaveText('Chọn ít nhất một hàng áp dụng.');
  await hop.getByLabel(/Hàng áp dụng: /).fill(HANG.sua.sku);
  await page.keyboard.press('Enter');
  await hop.getByRole('button', { name: new RegExp(`^\\+ ${HANG.sua.sku}`) }).click();
  await expect(hop.getByRole('list', { name: 'Hàng áp dụng' })).toContainText(HANG.sua.name);
  await hop.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu đợt E2EVC.' })).toBeVisible();
  const dong = page.getByRole('row').filter({ hasText: 'E2EVC' });
  await expect(dong).toContainText('20.000');

  await dong.getByRole('button', { name: 'Mã của đợt E2EVC' }).click();
  await page.route('**/api/v1/kiot/voucher/dot/*/ma', async (r) => { await r.fetch(); await r.abort('connectionreset'); }, { times: 1 });
  await hop.getByLabel(/^Số điện thoại/).fill(`${SDT}\n12`);
  await hop.getByRole('button', { name: 'Phát mã' }).click();
  await expect(hop.getByRole('alert')).toBeVisible();
  await hop.getByRole('button', { name: 'Phát mã' }).click();
  await expect(hop.getByRole('status').filter({ hasText: 'Đã phát' })).toContainText('Đã phát 1 mã.');
  await expect(hop.getByRole('list', { name: 'Dòng bị bỏ qua' })).toContainText('số điện thoại sai');
  const [m, ...du] = await ma();
  expect([du, m!.phone, m!.status]).toEqual([[], SDT, 'active']);
  await expect(hop.getByRole('table')).toContainText(m!.code);

  await hop.getByRole('button', { name: `Thu hồi mã ${m!.code}` }).click();
  await hop.getByLabel(`Lý do thu hồi mã ${m!.code}`).fill('phát nhầm khách');
  await hop.getByRole('form', { name: `Thu hồi mã ${m!.code}` }).getByRole('button', { name: 'Thu hồi', exact: true }).click();
  await expect(hop.getByRole('table')).toContainText('Đã thu hồi · phát nhầm khách');
  expect((await ma())[0]).toMatchObject({ status: 'revoked', revoke_reason: 'phát nhầm khách' });
  await hop.getByRole('button', { name: 'Đóng hộp' }).click();

  await dong.getByRole('button', { name: 'Sửa đợt E2EVC' }).click();
  await expect(hop.getByLabel('Số tiền giảm')).toBeDisabled(); // đã phát mã thì mức giảm khoá
  await hop.getByLabel('Tên đợt').fill('Voucher sữa Tết');
  await hop.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(dong).toContainText('Voucher sữa Tết');
  await dong.getByRole('button', { name: 'Ngừng đợt E2EVC' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã ngừng đợt E2EVC.' })).toBeVisible();
  await dong.getByRole('button', { name: 'Mã của đợt E2EVC' }).click();
  await expect(hop).toContainText('Đợt đã ngừng nên không phát thêm mã.');
});
