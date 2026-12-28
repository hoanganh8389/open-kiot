// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:47 PM Johnny Chu - Chu Hoàng Anh] L2-CA-DON-ONLINE — E2E các phần của màn Đơn online chưa có ca: dòng số và tab ghim đếm đủ loại việc, tiếng báo, nhãn bom, thanh bước, thẻ khách, hội thoại, khiếu nại, cửa hàng huỷ, máy chưa chọn quầy. Bot là phần giả lập.
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { client, dialog, HANG, open, signIn } from './mau';

const BOT = 9001, B = 'CNOC', BOT_EMAIL = 'bot-ca@vi-du.test';
test.beforeAll(async () => {
  await query("UPDATE kiot_quay SET chi_nhanh = $1 WHERE tenant_id = 9001 AND code = 'OLCA'", [B]);
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Bot giả lập', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [BOT_EMAIL]);
});
test.beforeEach(() => query('DELETE FROM kiot_online_order WHERE tenant_id = 9001 AND chi_nhanh = $1', [B]));
const don = async (code: string, phone: string, status = 'new', them = '') => {
  const id = String((await query(`INSERT INTO kiot_online_order (tenant_id, code, chi_nhanh, waiting, source, external_ref, customer_name, phone, address, ship_fee, lines, status, page_name, created_by)
    VALUES ($1, $2, $3, false, 'FB', $2 || '-x', 'Chị Mai', $4, '12 Lê Lợi', 0, $5::jsonb, $6, '', 'bot') RETURNING id::text`, [BOT, code, B, phone, JSON.stringify([{ sku: HANG.khan.sku, name: HANG.khan.name, unit: 'Gói', qty: '1', price: '35000' }]), status]))[0]!.id);
  if (them) await query(`UPDATE kiot_online_order SET ${them} WHERE id = $1`, [id]);
  return id;
};
const tin = async (id: string, ref: string, sender: string, text: string) => {
  await query('INSERT INTO kiot_online_message (tenant_id, online_id, message_ref, sent_at, sender, text) VALUES ($1, $2, $3, now(), $4, $5)', [BOT, id, ref, sender, text]);
  await query(`INSERT INTO kiot_online_event (tenant_id, online_id, kind, side, data, actor, actor_name) VALUES ($1, $2, 'messages', 'bot', '{"count":1}', 'bot', 'Bot')`, [BOT, id]);
};
const hang = (p: Page, code: string) => p.getByTestId(`ol-${code}`), ghim = (p: Page) => p.getByRole('tablist', { name: 'Trang đang mở' }).getByRole('tab', { name: /^Đơn online/ });
/** Thay loa của trình duyệt bằng sổ ghi: mỗi tiếng phát ra là một tần số. */
const ngheLoa = (p: Page) => p.addInitScript(() => {
  const w = window as unknown as { ting: number[]; AudioContext: unknown }; w.ting = [];
  w.AudioContext = class { currentTime = 0; destination = {}; close() { return Promise.resolve(); }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: () => ({}) }; }
    createOscillator() { const o = { frequency: { value: 0 }, connect: (x: unknown) => x, start() { w.ting.push(o.frequency.value); }, stop() {}, onended: null }; return o; } };
});
const ting = (p: Page) => p.evaluate(() => (window as unknown as { ting: number[] }).ting.length);

test('tab ghim và dòng số đếm đủ đơn mới, yêu cầu, khiếu nại, phản hồi; bấm số phản hồi để lọc; nhãn bom nằm trên dòng đơn; khách phản hồi thêm thì kêu một tiếng', async ({ page }) => {
  await ngheLoa(page);
  await page.clock.install();
  await don('OCBOM', '0912000001', 'new', "status = 'cancelled', cancel_kind = 'bom', cancel_reason = 'thử'");
  const moi = await don('OCMOI1', '0912000001'); await don('OCMOI2', '0912000002');
  const yc = await don('OCYC', '0912000003', 'confirmed'), kn = await don('OCKN', '0912000004', 'shipping'), ph = await don('OCPH', '0912000005', 'confirmed');
  await query(`INSERT INTO kiot_online_request (tenant_id, online_id, kind, payload) VALUES (9001, $1, 'cancel', '{"reason":"đổi ý"}')`, [yc]);
  await query(`INSERT INTO kiot_online_complaint (tenant_id, online_id, kind, content) VALUES (9001, $1, 'late', 'Chờ lâu quá')`, [kn]);
  await tin(ph, 'p1', 'customer', 'Em đổi giờ nhận');
  await open(page, 'OLCA');
  await expect(ghim(page)).toContainText('(5)'); // 2 mới + 1 yêu cầu + 1 khiếu nại + 1 phản hồi
  await expect(page.locator('.ks-page[data-hot]')).toBeVisible();
  expect(await ting(page)).toBe(0); // việc có sẵn từ trước không phải vừa tới
  await tin(moi, 'm1', 'customer', 'Còn hàng không ạ');
  await page.clock.runFor(31_000);
  await expect(page.getByRole('status').filter({ hasText: 'Khách vừa phản hồi 1 đơn online' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { ting: number[] }).ting)).toEqual([1320]);
  await page.clock.runFor(31_000);
  expect(await ting(page)).toBe(1); // không có gì mới thì không kêu lại

  await ghim(page).click();
  const so = page.getByTestId('ol-counts');
  await expect(so).toContainText('Mới 2 · Đã xác nhận 2 · Đang giao 1');
  await expect(so).toContainText('1 yêu cầu chờ duyệt');
  await expect(so).toContainText('1 khiếu nại');
  await expect(hang(page, 'OCMOI1')).toContainText('Đã bom 1 lần');
  await expect(hang(page, 'OCMOI2')).not.toContainText('Đã bom');
  await expect(hang(page, 'OCMOI2')).toContainText('12 Lê Lợi');
  await so.getByRole('button', { name: '2 đơn khách phản hồi' }).click();
  await expect(page.getByLabel('Trạng thái')).toHaveValue('feedback');
  await expect(hang(page, 'OCPH')).toBeVisible();
  await expect(hang(page, 'OCMOI1')).toBeVisible();
  for (const c of ['OCMOI2', 'OCYC', 'OCKN']) await expect(hang(page, c)).toHaveCount(0);
  await tin(yc, 'y1', 'customer', 'Duyệt giúp em');
  await page.clock.runFor(31_000);
  await expect(hang(page, 'OCYC')).toBeVisible();
  expect(await ting(page)).toBe(2); // đang ở màn này: màn này kêu, tab ghim không kêu thêm
});

test('chi tiết đơn: thanh bốn bước đổi theo việc, thẻ khách đủ tên, SĐT, số lần bom, địa chỉ, giờ hẹn; hội thoại ghi rõ ai nói; để mở thì tin mới tự hiện sau 30 giây', async ({ page }) => {
  await page.clock.install();
  await don('OCBOM2', '0912000011', 'new', "status = 'cancelled', cancel_kind = 'bom', cancel_reason = 'thử'");
  const id = await don('OCCT', '0912000011', 'new', "customer_name = 'Chị Hồng', appointment_at = '2099-12-31T01:00:00Z', appointment_note = 'gọi trước'");
  await tin(id, 't1', 'customer', 'Còn hàng không shop'); await tin(id, 't2', 'bot', 'Dạ còn ạ'); await tin(id, 't3', 'staff', 'Em gói hàng rồi nhé');
  await open(page, 'OLCA');
  await page.goto('/#/don-online');
  await hang(page, 'OCCT').getByRole('button', { name: 'OCCT' }).click();
  const d = page.getByTestId('ol-detail'), buoc = d.locator('.ol-steps li'), dang = d.locator('.ol-steps li[aria-current="step"]');
  await expect(buoc).toHaveText(['Mới', 'Đã xác nhận', 'Đang giao', 'Hoàn tất']);
  await expect(dang).toHaveText('Mới');
  await dialog(page).getByRole('button', { name: 'Xác nhận đơn' }).click();
  await expect(dang).toHaveText('Đã xác nhận');
  await dialog(page).getByRole('button', { name: 'Giao đi' }).click();
  await expect(dang).toHaveText('Đang giao');
  await expect(d.locator('.ol-steps li[data-past]')).toHaveText(['Mới', 'Đã xác nhận']);

  const the = d.locator('section').filter({ has: page.getByTestId('ol-customer') });
  for (const x of ['Chị Hồng', 'Đã bom 1 lần', '0912000011', '12 Lê Lợi', 'Hẹn 08:00 31/12', 'gọi trước']) await expect(the).toContainText(x);
  const noi = d.locator('.ol-talk > div');
  await expect(noi).toHaveCount(3);
  for (const [i, [ai, loi]] of ([['Khách', 'Còn hàng không shop'], ['Bot', 'Dạ còn ạ'], ['Nhân viên', 'Em gói hàng rồi nhé']] as const).entries()) { await expect(noi.nth(i).locator('small')).toHaveText(new RegExp(`^${ai} · `)); await expect(noi.nth(i)).toContainText(loi); }

  await tin(id, 't4', 'customer', 'Em nhận được rồi');
  await expect(noi).toHaveCount(3);
  await page.clock.runFor(31_000);
  await expect(noi).toHaveCount(4);
  await expect(noi.last()).toContainText('Em nhận được rồi');
});

test('khiếu nại kèm ảnh: mở xem được ảnh, chuyển Đang xử lý rồi mới Xong; cửa hàng huỷ đơn phải ghi lý do từ 3 ký tự, không tính bom', async ({ page, request }) => {
  const id = await don('OCANH', '0912000021', 'shipping'), bot = await client(request, BOT_EMAIL);
  await bot('/api/v1/kiot/don-online/bot/don/OCANH/khieu-nai', { event_id: `e-oc-${Date.now()}`, kind: 'damaged', content: 'Hộp bị móp', files: [{ name: 'mop.png', data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' }] });
  await open(page, 'OLCA');
  await page.goto('/#/don-online');
  await hang(page, 'OCANH').getByRole('button', { name: 'Chi tiết' }).click();
  const kn = page.locator('.ol-complaint');
  await expect(kn).toContainText('Hàng hỏng, móp');
  await expect(kn).toContainText('Hộp bị móp');
  await kn.getByRole('button', { name: /^Xem / }).click();
  await expect(kn.locator('img')).toHaveJSProperty('naturalWidth', 1);
  await kn.getByRole('button', { name: 'Đang xử lý' }).click();
  await expect(kn.locator('span').first()).toContainText('Đang xử lý');
  await expect(kn.getByRole('button', { name: 'Đang xử lý' })).toHaveCount(0);
  await expect(kn.getByRole('button', { name: 'Xong' })).toBeDisabled();
  expect(await query('SELECT status FROM kiot_online_complaint WHERE online_id = $1', [id])).toEqual([{ status: 'processing' }]);
  await kn.getByLabel('Kết quả xử lý').fill('đổi hộp mới');
  await kn.getByRole('button', { name: 'Xong' }).click();
  await expect(page.locator('.ol-complaint')).toContainText('Kết quả xử lý: đổi hộp mới');

  await dialog(page).getByRole('button', { name: 'Khách không nhận / Huỷ' }).click();
  const huy = page.getByRole('dialog', { name: 'Huỷ đơn OCANH' }), nut = huy.getByRole('button', { name: 'Huỷ đơn' });
  await huy.getByRole('button', { name: 'Cửa hàng huỷ' }).click();
  await expect(huy).toContainText('không tính bom');
  await huy.getByLabel('Lý do huỷ').fill(' ab ');
  await expect(nut).toBeDisabled();
  await huy.getByLabel('Lý do huỷ').fill('hết hàng');
  await nut.click();
  await expect(page.getByTestId('ol-detail')).toContainText('Đã huỷ · Cửa hàng huỷ');
  await expect(page.getByTestId('ol-customer')).not.toContainText('Đã bom');
  expect(await query('SELECT status, cancel_kind, cancel_reason FROM kiot_online_order WHERE id = $1', [id])).toEqual([{ status: 'cancelled', cancel_kind: 'shop', cancel_reason: 'hết hàng' }]);
});

test('máy chưa chọn quầy: màn Đơn online bắt chọn quầy trước, chưa có nút lập đơn; chọn xong thì lập được cho chi nhánh của quầy đó', async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('combobox', { name: 'Quầy', exact: true })).toBeVisible();
  await page.goto('/#/don-online');
  await expect(page.locator('.ks-pick')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lập đơn tay' })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Quầy', exact: true }).selectOption('OLCA');
  await page.getByRole('button', { name: 'Lập đơn tay' }).click();
  const h = dialog(page);
  await h.getByLabel('Số điện thoại').fill('0912000031');
  await h.getByRole('combobox').fill(HANG.khan.sku); await page.keyboard.press('Enter');
  await h.getByRole('button', { name: 'Lập đơn tay' }).click();
  await expect(page.getByRole('status')).toContainText('Đã lập đơn');
  expect(await query("SELECT chi_nhanh, source FROM kiot_online_order WHERE phone = '0912000031'")).toEqual([{ chi_nhanh: B, source: 'tay' }]);
});
