// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 01:47 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — E2E khuyến mại từ bản lưu trên máy: câu trên giỏ, nhịp tải lại, bật tắt dự phòng bằng tay, hạn mức đã lưu. Nhịp chờ chạy bằng đồng hồ của Playwright.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { query, salesOf } from './csdl';
import { HANG_RIENG, client, itemId, row, scan } from './mau';
import { GOI, congTac, dai, donMatMang, donMoi, sanSang, thuDu } from './mat-mang-mau';

test.beforeAll(async ({ request }) => { await congTac(request, true); });
let xong: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { for (const f of xong) await f(); xong = []; });
test.afterAll(async ({ request }) => { await congTac(request, false); });

const tong = (p: Page) => p.getByTestId('total'), ghiChu = (p: Page) => p.getByTestId('offline-promo'), hanMuc = (p: Page) => p.getByTestId('promo-limit');
const nut = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const PHUT = 60_000;
/** Lập chương trình giảm phần trăm; trả về hàm lưu trữ nó. */
async function giam(request: APIRequestContext, code: string, sku: string, pct: string, options: object = {}) {
  const post = await client(request), p = await post('/api/v1/kiot/khuyen-mai', { code, name: `Giảm ${pct}%`, kind: 'percent', rules: [{ type: 'percent', item_id: await itemId(sku), pct }], active: true, allow_stack: false, options });
  let con = true;
  const bo = async () => { if (con) { con = false; await post(`/api/v1/kiot/khuyen-mai/${p.id}/luu-tru`, {}); } };
  xong.push(bo);
  return bo;
}
/** Số lần máy hỏi gói, số lần hỏi hỏng, số lần có trả lời, giờ máy chủ của lần trả lời gần nhất. */
function xemGoi(page: Page) {
  const x = { hoi: 0, hong: 0, ve: 0, gio: '' };
  page.on('request', (r) => { if (GOI.test(r.url())) x.hoi++; });
  page.on('requestfailed', (r) => { if (GOI.test(r.url())) x.hong++; });
  page.on('response', async (r) => { if (!GOI.test(r.url()) || !r.ok()) return; x.gio = new Date(((await r.json()) as { data: { server_time: string } }).data.server_time).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }); x.ve++; });
  return x;
}

test('chương trình đổi ở máy chủ thì máy tải lại theo nhịp; mất mạng giỏ tính theo bản lưu và ghi giờ lưu; bản lưu quá cũ thì bán giá thường và nói rõ', async ({ page, context, request }) => {
  const sp = HANG_RIENG.MMBAT;
  await page.clock.install();
  const goi = xemGoi(page), bo10 = await giam(request, 'MMB10', sp.sku, '10');
  await sanSang(page, 'MMMOI');
  await scan(page, sp.barcode);
  await expect(tong(page)).toHaveText('90.000');
  await expect(ghiChu(page)).toHaveCount(0); // máy chủ tính: không có câu nào
  await bo10();
  await giam(request, 'MMB20', sp.sku, '20');
  const dau = goi.ve;
  await page.clock.runFor(2 * PHUT);
  await expect.poll(() => goi.ve).toBe(dau + 1);
  await page.waitForTimeout(300); // gói ghi xuống máy sau khi có trả lời

  await context.setOffline(true);
  await scan(page, sp.barcode);
  await expect(tong(page)).toHaveText('160.000');
  await expect(row(page, sp.name)).toContainText('KM −');
  await expect(ghiChu(page)).toContainText('Khuyến mại theo dữ liệu lưu lúc');
  await expect(ghiChu(page)).toContainText(goi.gio);
  await expect(ghiChu(page)).toContainText('(mất mạng), máy chủ kiểm lại khi gửi bù.');

  await page.clock.fastForward(61 * PHUT);
  await scan(page, sp.barcode);
  await expect(tong(page)).toHaveText('300.000');
  await expect(ghiChu(page)).toHaveText('Mất mạng: chưa tính được khuyến mại cho giỏ này, bán giá thường (không quà).');
  await expect(row(page, sp.name)).not.toContainText('KM −');
});

test('không tải được danh mục mới thì báo đang dùng bản lưu lúc mấy giờ và thử lại mỗi 60 giây; tải được thì về nhịp 2 phút', async ({ page }) => {
  await page.clock.install();
  const goi = xemGoi(page);
  await sanSang(page, 'MMMOI');
  await page.route(GOI, (r) => r.abort('connectionreset'));
  const dau = goi.hoi;
  await page.clock.runFor(2 * PHUT);
  await expect.poll(() => goi.hoi).toBe(dau + 1);
  await expect(dai(page)).toContainText('Không tải được danh mục mới');
  await expect(dai(page)).toContainText(goi.gio);
  await expect(dai(page)).toHaveAttribute('data-active', 'false');
  await page.clock.runFor(50_000);
  expect(goi.hoi).toBe(dau + 1);
  await page.clock.runFor(11_000);
  await expect.poll(() => goi.hong).toBe(2); // lần hỏi trước xong hẳn thì nhịp sau mới hỏi tiếp
  expect(goi.hoi).toBe(dau + 2);
  await page.unroute(GOI);
  await page.clock.runFor(61_000);
  await expect(dai(page)).toHaveCount(0);
  expect(goi.hoi).toBe(dau + 3);
  await page.clock.runFor(61_000); // tải được rồi thì về nhịp 2 phút
  expect(goi.hoi).toBe(dau + 3);
  await page.clock.runFor(61_000);
  await expect.poll(() => goi.hoi).toBe(dau + 4);
});

test('thu ngân bật dự phòng bằng tay rồi tắt: lúc bật giỏ tính theo bản lưu, tắt xong giỏ do máy chủ tính lại ngay', async ({ page, request }) => {
  const sp = HANG_RIENG.MMBAT;
  await page.clock.install();
  const goi = xemGoi(page), bo10 = await giam(request, 'MMT10', sp.sku, '10');
  await sanSang(page, 'MMBAT');
  await scan(page, sp.barcode);
  await expect(tong(page)).toHaveText('90.000');
  await page.route(GOI, (r) => r.abort('connectionreset'));
  await page.clock.runFor(2 * PHUT);

  await nut(page, 'Bật dự phòng').click();
  await expect(dai(page)).toHaveAttribute('data-active', 'true');
  await expect(dai(page)).toContainText('Đang bán chế độ dự phòng (bật tay)');
  await expect(nut(page, 'Bật dự phòng')).toHaveCount(0);
  await bo10();
  await giam(request, 'MMT20', sp.sku, '20');
  await scan(page, sp.barcode);
  await expect(tong(page)).toHaveText('180.000'); // theo bản lưu 10%
  await expect(ghiChu(page)).toContainText(goi.gio);

  await nut(page, 'Tắt dự phòng').click();
  await expect(tong(page)).toHaveText('160.000'); // máy chủ tính lại theo chương trình mới, không phải chạm vào giỏ
  await expect(ghiChu(page)).toHaveCount(0);
  await expect(dai(page)).toHaveAttribute('data-active', 'false');
  await expect(nut(page, 'Tắt dự phòng')).toHaveCount(0);
  await thuDu(page);
  expect((await salesOf('MMBAT')).map((x) => Number(x.total))).toEqual([160000]);
});

test('mất mạng dùng hạn mức đã lưu: còn mấy suất thì giảm mấy suất; hết suất thì coi như không áp, đơn gửi bù không mang chương trình', async ({ page, context, request }) => {
  const sp = HANG_RIENG.MMHAN, id = await itemId(sp.sku), post = await client(request);
  await page.clock.install();
  const goi = xemGoi(page);
  await giam(request, 'MMHM', sp.sku, '10', { limits: { discount_qty: { total: '2' } } });
  await sanSang(page, 'MMHAN');
  await context.setOffline(true);
  await scan(page, sp.barcode, sp.barcode, sp.barcode);
  await expect(tong(page)).toHaveText('280.000');
  await expect(hanMuc(page)).toHaveText('Chương trình MMHM hết hạn mức, còn giảm 2 sản phẩm (phần còn lại giá thường).');
  await context.setOffline(false);
  await expect(dai(page)).toHaveCount(0, { timeout: 30_000 });

  // quầy khác bán hết hai suất; số còn lại về máy ở nhịp giữ gói kế tiếp
  const lines = [{ line_key: '1', item_id: id, qty: '2' }], g = (await post('/api/v1/kiot/ban-hang/bao-gia', { quay: 'MMHANB', lines, promo: {} })) as never as { promo: { selected: string[]; fingerprint: string } };
  await post('/api/v1/kiot/ban-hang', { quay: 'MMHANB', lines, payments: [{ method: 'TM', amount: '180000' }], promo: { selected: g.promo.selected, fingerprint: g.promo.fingerprint } });
  const dau = goi.ve;
  await page.clock.runFor(2 * PHUT);
  await expect.poll(() => goi.ve).toBeGreaterThan(dau);
  await page.waitForTimeout(300);

  await context.setOffline(true);
  await scan(page, sp.barcode);
  await expect(tong(page)).toHaveText('400.000');
  await expect(hanMuc(page)).toHaveText('Chương trình MMHM hết hạn mức, không áp cho đơn này.');
  await expect(row(page, sp.name)).not.toContainText('KM −');
  await scan(page, sp.barcode);
  await expect(tong(page)).toHaveText('500.000');
  const so = await thuDu(page);
  await donMoi(page);
  await context.setOffline(false);
  await expect.poll(async () => (await salesOf('MMHAN')).map((x) => [x.sale_no, Number(x.total)]), { timeout: 30_000 }).toEqual([[so, 500000]]);
  expect(await query(`SELECT k.program_id FROM kiot_sale_khuyen_mai k JOIN kiot_sale s ON s.id = k.sale_id JOIN kiot_quay q ON q.id = s.quay_id WHERE q.code = 'MMHAN'`)).toEqual([]);
  expect(await donMatMang('MMHAN')).toEqual([{ review_status: '', reasons: [], seller_unverified: false }]);
});
