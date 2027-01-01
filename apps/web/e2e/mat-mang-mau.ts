// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 01:45 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — thêm địa chỉ gói, dải số và thao tác thu tiền, đọc số phiếu cho các ca còn thiếu.
// [2026-12-31 08:09 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3 — phần dùng chung của các E2E bán khi mất mạng.
import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { query } from './csdl';
import { MAT_KHAU, confirm, dialog, open, receipt } from './mau';

export const GOI = /\/api\/v1\/kiot\/ban-mat-mang\/goi(\?|$)/, DAI_SO = /\/api\/v1\/kiot\/ban-mat-mang\/dai-so$/;
export const DON = /\/api\/v1\/kiot\/ban-mat-mang\/don$/;
const CHU = 'chu-mat-mang@vi-du.test';
export async function congTac(request: APIRequestContext, on: boolean) {
  // chỉ người có quyền sửa cấu hình cửa hàng mới bật được công tắc
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]);
  await query('DELETE FROM auth_throttle');
  const d = (await (await request.post('/api/v1/auth/login', { data: { email: CHU, password: MAT_KHAU, tenantCode: 'e2e', refreshTransport: 'body' } })).json()).data as { accessToken: string };
  const r = await request.put('/api/v1/kiot/ban-mat-mang/cong-tac', { data: { on, reason: 'ca thử tự động' }, headers: { authorization: `Bearer ${d.accessToken}`, 'idempotency-key': `mm-${on}-${Date.now()}` } });
  expect(r.ok(), await r.text()).toBe(true);
}

/** Vào quầy và chờ máy giữ đủ gói với dải số. */
export async function sanSang(page: Page, quay: Parameters<typeof open>[1]) {
  const dai = page.waitForResponse((r) => r.url().includes('/ban-mat-mang/dai-so') && r.ok());
  await open(page, quay);
  await dai;
  await page.waitForTimeout(300); // dải số ghi xuống IndexedDB sau khi có trả lời, màn không có dấu hiệu nào để chờ
}
export const dai = (page: Page) => page.getByTestId('offline');

/** Thu đủ tiền mặt, xem xong bảng khuyến mại nếu máy đòi; dừng ở biên nhận và trả lại số trên phiếu. */
export async function thuDu(page: Page): Promise<string> {
  await page.keyboard.press('F7');
  const tiep = dialog(page).getByRole('button', { name: 'Tiến hành thanh toán' });
  await expect(tiep.or(confirm(page)).first()).toBeVisible();
  if (await tiep.isVisible()) await tiep.click();
  await expect(confirm(page)).toBeEnabled();
  await page.keyboard.press('Enter');
  return soPhieu(page);
}
export async function soPhieu(page: Page): Promise<string> {
  await expect(receipt(page)).toBeVisible();
  return /Đã chốt đơn ([\w.-]+)/.exec(await dialog(page).innerText())![1]!;
}
/** Đóng biên nhận, sang đơn mới. */
export async function donMoi(page: Page) { await page.keyboard.press('Enter'); await expect(receipt(page)).toHaveCount(0); }
/** Đơn gửi bù của quầy: trạng thái duyệt, lý do, dấu chưa kiểm được người bán, người lập. */
export const donMatMang = (quay: string) => query(`SELECT m.review_status, m.reasons, m.seller_unverified FROM kiot_don_mat_mang m JOIN kiot_sale s ON s.id = m.sale_id JOIN kiot_quay q ON q.id = s.quay_id WHERE q.code = $1 ORDER BY s.id`, [quay]);
