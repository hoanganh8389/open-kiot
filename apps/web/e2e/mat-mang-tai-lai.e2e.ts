// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 01:47 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — E2E tải lại trang đúng lúc mất mạng: vẫn vào quầy cũ, bán tiếp, đơn mang dấu chưa kiểm được người bán; khác ngày hoặc đã đăng xuất thì không.
import { expect, test, type Page } from '@playwright/test';
import { salesOf } from './csdl';
import { HANG, receipt, scan, search } from './mau';
import { congTac, dai, donMatMang, donMoi, sanSang, thuDu } from './mat-mang-mau';

test.beforeAll(async ({ request }) => { await congTac(request, true); });
test.afterAll(async ({ request }) => { await congTac(request, false); });

const API = /\/api\//;
/** Máy chủ nghiệp vụ không trả lời; trang vẫn tải được (bản thử phục vụ trang từ cổng khác). */
const dut = (p: Page) => p.route(API, (r) => r.abort('connectionrefused'));
const banLuu = (p: Page) => p.evaluate(() => localStorage.getItem('open-kiot:mo-lai'));
const moLai = (p: Page) => expect.poll(() => banLuu(p)).not.toBeNull();
/** Tải lại, chờ trang hỏi máy chủ và không được trả lời, rồi chắc là màn bán không hiện. */
async function khongVao(p: Page) {
  await Promise.all([p.waitForEvent('requestfailed', (r) => API.test(r.url())), p.reload()]);
  await p.waitForTimeout(1_500);
  await expect(search(p)).toHaveCount(0);
}

test('tải lại trang lúc mất mạng: vào thẳng quầy đang đứng ở chế độ dự phòng, giỏ còn nguyên, bán được; có mạng thì gửi đúng người, đúng số và tự tắt dự phòng', async ({ page }) => {
  await sanSang(page, 'MMTAI');
  await moLai(page);
  await scan(page, HANG.khan.barcode);
  await expect(page.getByTestId('total')).toContainText('35.000');
  await page.waitForTimeout(500); // giỏ ghi xuống máy theo nhịp
  await dut(page);
  await page.reload();
  await expect(search(page)).toBeFocused();
  await expect(page.getByRole('combobox', { name: 'Quầy', exact: true })).toHaveValue('MMTAI');
  await expect(dai(page)).toHaveAttribute('data-active', 'true');
  await expect(dai(page)).toContainText('Còn 50 số phiếu dự trữ.');
  await scan(page, HANG.khan.barcode);
  await expect(page.getByTestId('total')).toContainText('70.000');
  const so = await thuDu(page);
  await expect(receipt(page)).toContainText('Chế độ dự phòng: đơn đã lưu trên máy');
  await donMoi(page);
  expect(await salesOf('MMTAI')).toEqual([]);

  await page.unroute(API);
  await page.getByRole('button', { name: 'Gửi lại ngay', exact: true }).click();
  await expect.poll(async () => (await salesOf('MMTAI')).map((x) => [x.sale_no, Number(x.total)]), { timeout: 30_000 }).toEqual([[so, 70000]]);
  expect(await donMatMang('MMTAI')).toEqual([{ review_status: '', reasons: [], seller_unverified: true }]);
  await expect(dai(page)).toHaveCount(0);
  // máy chủ đã nhận ra người bán: đơn sau bán có mạng bình thường
  await scan(page, HANG.khan.barcode);
  await expect(page.getByTestId('total')).toContainText('35.000');
  await thuDu(page);
  await expect(receipt(page)).toContainText('Đơn đã lưu, tồn đã trừ.');
  expect(new Set((await salesOf('MMTAI')).map((x) => x.created_by)).size).toBe(1);
  expect(await donMatMang('MMTAI')).toHaveLength(1);
});

test('bản lưu của hôm trước: tải lại trang lúc mất mạng không vào được màn bán; bản lưu không giữ vé hay mật khẩu', async ({ page }) => {
  await sanSang(page, 'MMTAIB');
  await moLai(page);
  const luu = (await banLuu(page))!;
  expect(JSON.stringify((JSON.parse(luu) as { replies: unknown }).replies).replace('mustChangePassword', '')).not.toMatch(/token|password|eyJ/i); // không giữ vé, không giữ mật khẩu
  await page.evaluate(() => { const k = 'open-kiot:mo-lai', x = JSON.parse(localStorage.getItem(k)!) as { day: string }; localStorage.setItem(k, JSON.stringify({ ...x, day: '2020-01-01' })); });
  await dut(page);
  await khongVao(page);
});

test('cửa hàng tắt công tắc hoặc thu ngân đăng xuất thì máy bỏ bản lưu: lúc mất mạng người sau không vào được bằng tên người trước', async ({ page, request }) => {
  await sanSang(page, 'MMTAIB');
  await moLai(page);
  await congTac(request, false);
  try { await page.reload(); await expect.poll(() => banLuu(page)).toBeNull(); } finally { await congTac(request, true); }
  await page.reload();
  await moLai(page);
  await page.getByRole('button', { name: 'Nhân viên phụ trách' }).click();
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page.locator('input[type="password"]')).toBeVisible();
  expect(await banLuu(page)).toBeNull();
  await dut(page);
  await khongVao(page);
});
