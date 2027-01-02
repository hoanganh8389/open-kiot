// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 02:54 AM Johnny Chu - Chu Hoàng Anh] L2-DIEM-MAN — E2E mục Tích điểm ở Thiết lập: bật tích điểm, khai hạng, lập chương trình tích và đổi quà, mất trả lời, người khác sửa trước. API + PostgreSQL thật.
import { expect, test } from '@playwright/test';
import { query } from './csdl';
import { client, dialog, HANG, itemId, open } from './mau';

const CHU = 'chu-diem@vi-du.test', PATH = '/api/v1/kiot/diem/chuong-trinh';
interface Row { version: number; content: { settings: Record<string, unknown>; tiers: object[]; policies: Record<string, unknown>[] } }
const latest = async () => (await query('SELECT version, content FROM kiot_point_program ORDER BY version DESC LIMIT 1'))[0] as unknown as Row | undefined;
let dau = 0;
test.beforeAll(async () => {
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ', password_hash, 'owner', now() FROM users WHERE email = 'quan-ly@vi-du.test' ON CONFLICT DO NOTHING`, [CHU]);
  dau = (await latest())?.version ?? 0;
});
/** Sổ chương trình chỉ thêm: lưu bản tắt hết, tệp khác bán hàng không tích điểm theo chương trình của ca này. */
test.afterAll(async ({ playwright }) => {
  const r = await playwright.request.newContext({ baseURL: test.info().project.use.baseURL }), x = await latest();
  if (x && x.version > dau) await (await client(r, CHU))(PATH, { ...x.content, settings: { earn: false }, policies: x.content.policies.map((p) => ({ ...p, active: false })), base_version: x.version });
  await r.dispose();
});

test('khai hạng, chương trình tích và đổi quà; mất trả lời vẫn một phiên bản; người khác sửa trước thì phải tải lại', async ({ page, request }) => {
  await open(page, 'DIEMMAN', CHU);
  await page.goto('/#/thiet-lap/tich-diem');
  // [2027-01-02 05:38 PM Johnny Chu - Chu Hoàng Anh] DIEM-NHAN-O — nhãn nằm trên ô, không dính vào ô
  const kheHo = await page.getByLabel(/^Tên gọi/).evaluate((el) => { const c = document.createRange(); c.selectNode(el.parentElement!.firstChild!); return el.getBoundingClientRect().top - c.getBoundingClientRect().bottom; });
  expect(kheHo).toBeGreaterThanOrEqual(2);
  if (process.env.KIOT_ANH) await page.screenshot({ path: `${process.env.KIOT_ANH}/F28-tich-diem.png` });
  await page.getByLabel('Tích điểm khi bán ở quầy').check();
  await page.getByRole('button', { name: 'Thêm hạng' }).click();
  for (const [k, v] of [['Mã hạng', 'vip'], ['Tên hạng', 'Khách quý'], ['Từ tổng điểm', '1.000'], ['Nhân điểm', '1,5']] as const) await page.getByLabel(`${k} dòng ${await page.getByRole('table', { name: 'Hạng khách' }).getByRole('row').count() - 1}`).fill(v);
  await page.route(`**${PATH}`, async (r) => { if (r.request().method() !== 'POST') return r.fallback(); await r.fetch(); await r.abort('connectionreset'); await page.unroute(`**${PATH}`); });
  await page.getByRole('button', { name: 'Lưu cài đặt và hạng' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByRole('button', { name: 'Lưu cài đặt và hạng' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu cài đặt và hạng.' })).toBeVisible();
  const a = (await latest())!;
  expect([a.version, a.content.settings.earn, a.content.tiers.at(-1)]).toEqual([dau + 1, true, { key: 'vip', name: 'Khách quý', min_points: 1000, multiplier: '1.5' }]);

  await page.getByRole('button', { name: 'Lập chương trình điểm' }).click();
  const hop = dialog(page);
  await hop.getByRole('textbox', { name: 'Mã chương trình' }).fill('E2ETD');
  await hop.getByRole('textbox', { name: 'Tên chương trình' }).fill('Tích theo tiền');
  await hop.getByLabel('Cứ đủ bao nhiêu tiền').fill('0');
  await hop.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(hop.getByRole('alert')).toContainText('số tiền cho mỗi lần tích phải lớn hơn 0'); // câu của máy chủ, hộp còn nguyên
  await hop.getByLabel('Cứ đủ bao nhiêu tiền').fill('10.000');
  await hop.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu chương trình E2ETD.' })).toBeVisible();

  await page.getByRole('button', { name: 'Lập chương trình điểm' }).click();
  await hop.getByRole('combobox', { name: 'Cách tính' }).selectOption('gift');
  await hop.getByRole('textbox', { name: 'Mã chương trình' }).fill('E2EDQ');
  await hop.getByRole('textbox', { name: 'Tên chương trình' }).fill('Đổi quà');
  await hop.getByRole('button', { name: 'Thêm phần thưởng' }).click();
  await hop.getByLabel('Mã phần thưởng').fill('KHAN');
  await hop.getByLabel('Tên quà').fill('Khăn ướt');
  await hop.getByLabel('Điểm cần đổi', { exact: true }).fill('100');
  await hop.getByLabel('Điểm cần đổi cho hạng Khách quý (trống = như trên)').fill('80');
  await hop.getByLabel(/Mặt hàng tặng: /).fill(HANG.khan.sku);
  await page.keyboard.press('Enter');
  await hop.getByRole('button', { name: new RegExp(`^\\+ ${HANG.khan.sku}`) }).click();
  await hop.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu chương trình E2EDQ.' })).toBeVisible();
  const b = (await latest())!;
  expect(b.version).toBe(dau + 3);
  expect(b.content.policies.slice(-2)).toMatchObject([{ code: 'E2ETD', kind: 'amount', active: true, earn_rate: '1', earn_unit: '10000' }, { code: 'E2EDQ', kind: 'gift', rewards: [{ code: 'KHAN', points: 100, tier_points: { vip: 80 }, item_id: await itemId(HANG.khan.sku), qty: 1 }] }]);

  const post = await client(request, CHU);
  await post(PATH, { ...b.content, settings: { ...b.content.settings, label: 'sao' }, base_version: b.version });
  await page.getByRole('button', { name: 'Tắt chương trình E2ETD' }).click();
  await expect(page.getByRole('alert')).toContainText('Người khác vừa sửa chương trình điểm');
  await page.getByRole('button', { name: 'Tải lại' }).click();
  await expect(page.getByLabel('Tên gọi điểm trên màn và bill')).toHaveValue('sao');
  await page.getByRole('button', { name: 'Tắt chương trình E2ETD' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã tắt chương trình E2ETD.' })).toBeVisible();
  const c = (await latest())!;
  expect([c.version, c.content.settings.label, c.content.policies.find((p) => p.code === 'E2ETD')!.active]).toEqual([dau + 5, 'sao', false]);
});
