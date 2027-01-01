// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 01:45 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — E2E bán dự phòng: chuyển đơn đang chờ, khách theo SĐT, số phiếu dự trữ, dọn hoá đơn. Trình duyệt, API và PostgreSQL thật.
import { expect, test, type Page } from '@playwright/test';
import { query, salesOf } from './csdl';
import { HANG, client, receipt, scan, search } from './mau';
import { DAI_SO, GOI, congTac, dai, donMatMang, donMoi, sanSang, soPhieu, thuDu } from './mat-mang-mau';

test.beforeAll(async ({ request }) => { await congTac(request, true); });
let tat: () => Promise<unknown> = async () => undefined;
test.afterEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }); await tat(); tat = async () => undefined; });
test.afterAll(async ({ request }) => { await congTac(request, false); });

const BAN = /\/api\/v1\/kiot\/ban-hang$/;
const tong = (p: Page) => p.getByTestId('total');
const nut = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const cho = (p: Page) => p.locator('.ks-pending');
/** Tồn của khăn ướt ở bảng tìm hàng. */
const ton = (p: Page) => p.getByRole('option', { name: new RegExp(HANG.khan.name) }).first().locator('td').nth(4);
/** Máy chủ vẫn cấp đủ dải; máy chỉ nhận về `n` số đầu, như một dải đã dùng gần hết. */
async function giuSo(page: Page, n: number) {
  const xin: number[] = [];
  await page.route(DAI_SO, async (r) => {
    xin.push((r.request().postDataJSON() as { count: number }).count);
    const x = await r.fetch(), b = (await x.json()) as { data: { codes: string[] } };
    await r.fulfill({ response: x, json: { ...b, data: { ...b.data, codes: b.data.codes.slice(0, xin.length === 1 ? n : undefined) } } });
  });
  return xin;
}

test('đơn đang chờ máy chủ: nhiều lỗi liên tiếp thì máy bật dự phòng và mời bấm Bán dự phòng; bấm là chốt đúng đơn đó, biên nhận ghi rõ, có mạng gửi bù thành một đơn', async ({ page, context }) => {
  await sanSang(page, 'MMBAM');
  await scan(page, HANG.khan.barcode, HANG.khan.barcode);
  await expect(tong(page)).toContainText('70.000');
  let gui = 0;
  await page.route(BAN, () => { gui++; }); // yêu cầu treo, không tới máy chủ
  await page.keyboard.press('F7');
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Xác nhận (Enter)' })).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect.poll(() => gui).toBe(1);
  const goi = page.waitForResponse((r) => GOI.test(r.url()) && r.ok());
  await page.reload(); // thu ngân tải lại trang: đơn còn nguyên, chờ người bấm
  await goi; // trả lời về muộn sẽ tính là máy chủ còn sống
  await expect(cho(page)).toContainText('Chưa rõ đơn đã tạo hay chưa');
  await expect(cho(page)).toContainText('Bấm Gửi lại');
  await expect(dai(page)).toHaveCount(0);

  // hoá đơn khác hỏi máy chủ ba lần đều không có trả lời
  await context.setOffline(true);
  await nut(page, 'Mở hoá đơn khác (+)').click();
  await scan(page, HANG.ta.barcode, HANG.khan.barcode, HANG.ta.barcode);
  await expect(dai(page)).toHaveAttribute('data-active', 'true');
  await expect(tong(page)).toContainText('465.000');
  await page.locator('.ks-tab button').first().click();
  await expect(cho(page)).toContainText('Máy chủ không phản hồi. Bấm Bán dự phòng để chốt đơn này trên máy và in bill; có mạng thì tự gửi, không tạo đơn thứ hai.');
  await expect(nut(page, 'Gửi lại')).toHaveCount(0);
  await nut(page, 'Bán dự phòng').click();
  const so = await soPhieu(page);
  await expect(receipt(page)).toContainText('Chế độ dự phòng: đơn đã lưu trên máy, sẽ tự gửi khi có mạng lại.');
  await expect(receipt(page)).toContainText('Gửi 2 lần do mạng chập chờn, không tạo trùng.');
  await expect(receipt(page)).not.toContainText('Đơn đã lưu, tồn đã trừ.');
  await donMoi(page);
  await expect(dai(page)).toContainText('1 đơn chờ gửi (70.000)');
  expect(await salesOf('MMBAM')).toEqual([]);

  await page.unroute(BAN);
  await context.setOffline(false);
  await expect.poll(async () => (await salesOf('MMBAM')).map((x) => [x.sale_no, Number(x.total)]), { timeout: 30_000 }).toEqual([[so, 70000]]);
  expect(gui).toBe(1);
});

test('mất mạng vẫn ghi được khách theo SĐT, tên không bắt buộc: gửi bù thì vào đúng khách đã có, khách chưa có thì thêm mới, cả hai được tích điểm', async ({ page, context, request }) => {
  const post = await client(request), cu = { phone: '0955000101', name: 'Chị Bảy' }, moi = '0955000102';
  const luu = async (earn: boolean) => post('/api/v1/kiot/diem/chuong-trinh', { base_version: Number((await query('SELECT coalesce(max(version), 0)::int AS v FROM kiot_point_program'))[0]!.v), settings: { earn, redeem: false, tier_multiplier: false, label: 'điểm' }, tiers: [], policies: [{ code: 'TIEN', title: 'Tích', kind: 'amount', active: earn, keep_days: 20 }] });
  await luu(true);
  tat = () => luu(false);
  await post('/api/v1/kiot/khach', cu);
  await sanSang(page, 'MMKHACH');
  await context.setOffline(true);
  await scan(page, HANG.khan.barcode, HANG.khan.barcode, HANG.khan.barcode);
  await expect(dai(page)).toHaveAttribute('data-active', 'true');

  const o = page.getByRole('combobox', { name: 'Khách hàng' }), ghi = page.getByRole('form', { name: 'Ghi khách theo SĐT' });
  await o.fill('095500010');
  await expect(ghi).toHaveCount(0); // chưa đủ số
  for (const phone of [cu.phone, moi]) {
    await o.fill(phone);
    await expect(ghi).toContainText(`Mất mạng: ghi khách theo SĐT ${phone}`);
    await ghi.getByRole('button', { name: 'Ghi khách theo SĐT' }).click();
    await expect(o).toHaveValue(phone);
    await expect(page.getByText(`Mất mạng: đơn ghi SĐT ${phone}, máy chủ khớp khách và tích điểm khi gửi bù.`)).toBeVisible();
    await thuDu(page);
    await expect(receipt(page)).toContainText(`Khách ${phone}`);
    await donMoi(page);
    await expect(o).toHaveValue('');
    if (phone === cu.phone) { await scan(page, HANG.khan.barcode, HANG.khan.barcode, HANG.khan.barcode); await expect(tong(page)).toContainText('105.000'); }
  }
  await context.setOffline(false);
  const don = () => query(`SELECT s.partner_code, s.partner_name, s.partner_phone, (SELECT sum(e.points)::int FROM kiot_point_entry e WHERE e.partner_code = s.partner_code) AS diem FROM kiot_sale s JOIN kiot_quay q ON q.id = s.quay_id WHERE q.code = 'MMKHACH' ORDER BY s.id`);
  await expect.poll(async () => (await don()).length, { timeout: 30_000 }).toBe(2);
  const [a, b] = await don();
  expect(a).toMatchObject({ partner_name: cu.name, partner_phone: cu.phone });
  expect(b).toMatchObject({ partner_code: moi, partner_name: `Khách ${moi}`, partner_phone: moi });
  expect([a!.diem, b!.diem]).toEqual([105, 105]);
  expect((await donMatMang('MMKHACH')).map((x) => x.reasons)).toEqual([[], []]);
});

test('chốt lúc mất mạng: hoá đơn trống và sẵn bán tiếp, số phiếu đã dùng bỏ khỏi dải, còn từ 10 số thì ghi "sắp hết", có mạng lại thì xin bù cho đủ 50', async ({ page, context }) => {
  const xin = await giuSo(page, 11);
  await sanSang(page, 'MMSO');
  expect(xin).toEqual([50]);
  await context.setOffline(true);
  await scan(page, HANG.khan.barcode, HANG.khan.barcode, HANG.khan.barcode);
  await expect(dai(page)).toHaveAttribute('data-active', 'true');
  await expect(dai(page)).toContainText('Còn 11 số phiếu dự trữ.');
  await expect(dai(page)).not.toContainText('sắp hết');
  await search(page).fill(HANG.khan.sku);
  await expect(ton(page)).toHaveText(/^\d+$/);
  const truoc = Number(await ton(page).innerText());
  await search(page).fill('');
  const tab = page.locator('.ks-tab[data-active]'), mot = await thuDu(page);
  await donMoi(page);
  await expect(page.locator('.ks-lines tbody tr')).toHaveCount(0);
  await expect(tong(page)).toHaveText('0');
  await expect(tab).not.toContainText('(');
  await expect(page.getByRole('combobox', { name: 'Tìm sản phẩm' })).toBeFocused();
  await expect(dai(page)).toContainText('Còn 10 số phiếu dự trữ (sắp hết).');
  await search(page).fill(HANG.khan.sku);
  await expect(ton(page)).toHaveText(String(truoc - 3)); // tồn đã trừ đơn còn nằm trên máy
  await search(page).fill('');
  await scan(page, HANG.khan.barcode);
  await expect(tong(page)).toContainText('35.000');
  const hai = await thuDu(page);
  expect(hai).not.toBe(mot);
  await donMoi(page);
  await expect(dai(page)).toContainText('Còn 9 số phiếu dự trữ (sắp hết).');

  await context.setOffline(false);
  await expect.poll(async () => (await salesOf('MMSO')).map((x) => x.sale_no), { timeout: 30_000 }).toEqual([mot, hai]);
  await expect.poll(() => xin).toEqual([50, 41]);
  await expect(dai(page)).toHaveCount(0);
});

test('hết số phiếu dự trữ: máy báo bill in mã tạm DP, vẫn bán được; gửi bù thì máy chủ cấp số và máy nêu cả hai số', async ({ page, context }) => {
  await giuSo(page, 1);
  await sanSang(page, 'MMHET');
  await context.setOffline(true);
  await scan(page, HANG.khan.barcode, HANG.khan.barcode, HANG.khan.barcode);
  await expect(dai(page)).toContainText('Còn 1 số phiếu dự trữ (sắp hết).');
  const mot = await thuDu(page);
  await donMoi(page);
  await expect(dai(page)).toContainText('Hết số phiếu dự trữ: bill in mã tạm DP…, máy chủ cấp số khi gửi bù.');
  await scan(page, HANG.khan.barcode);
  await expect(tong(page)).toContainText('35.000');
  const tam = await thuDu(page);
  expect(tam).toMatch(/^DP/);
  await expect(receipt(page)).toContainText(tam);
  await donMoi(page);

  await context.setOffline(false);
  await expect.poll(async () => (await salesOf('MMHET')).length, { timeout: 30_000 }).toBe(2);
  const [a, b] = await salesOf('MMHET');
  expect(a!.sale_no).toBe(mot);
  expect(String(b!.sale_no)).not.toMatch(/^DP/);
  await expect(page.getByTestId('offline-renumbered')).toContainText(`Phiếu đã in số ${tam}, máy chủ ghi là ${String(b!.sale_no)}`);
});
