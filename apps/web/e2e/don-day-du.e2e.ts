// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:17 PM Johnny Chu - Chu Hoàng Anh] L2-DON-DAY-DU — E2E một đơn đủ khách, khuyến mãi tặng quà, quà tay, quà đổi điểm, voucher, ghi chú bấm ở máy bán: máy bán gửi đủ, CSDL ghi đủ, quà trừ kho quà, chứng từ sang Kế toán khớp và mang mã chi nhánh khai ở màn Quầy bán (POS-UIA-222, 443, POS-SRV-345).
//   API và PostgreSQL thật; đầu Kế toán là máy chủ HTTP GIẢ.
import { randomBytes } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';
import { query } from './csdl';
import { HANG, HANG_RIENG, client, confirm, dialog, itemId, open, receipt, row, scan, signIn, spy } from './mau';
import { chuongTrinh } from './mau-diem';
import { muc } from './menu';

const T = 9001, Q = 'DAYDU', CN = 'CNDD', KHO = 'KBDD', KHOQ = 'KQDD', CHU = 'chu-day-du@vi-du.test', KHOA = `kt_${randomBytes(12).toString('hex')}`;
const { DAYDU_1: AO, DAYDU_2: QUA, DAYDU_3: TAY } = HANG_RIENG, MU = HANG.mu, KH = { phone: '0944000088', name: 'Cô Tám Đủ' };
type Row = Record<string, any>;
const nhan: Row[] = [], don: (() => Promise<unknown>)[] = [];
let so: Server, url = '';

test.beforeAll(async () => {
  so = createServer((q, s) => {
    const body: Buffer[] = [];
    q.on('data', (c: Buffer) => body.push(c)).on('end', () => {
      const tra = (data: unknown) => { s.writeHead(200, { 'content-type': 'application/json' }); s.end(JSON.stringify({ data })); };
      if (q.url === '/api/v1/tenant') return tra({ code: 'gia', name: 'Kế toán giả' });
      const docs = q.method === 'POST' ? (JSON.parse(Buffer.concat(body).toString('utf8') || '{}') as { documents?: Row[] }).documents : undefined;
      if (!docs) return tra(q.url?.endsWith('/preflight') ? { findings: [] } : []);
      nhan.push(...docs);
      return tra(docs.map((d) => ({ docKey: d.docKey, version: d.version, status: 'posted' })));
    });
  });
  await new Promise<void>((r) => { so.listen(0, '127.0.0.1', r); });
  url = `http://127.0.0.1:${(so.address() as AddressInfo).port}`;
  await query(`INSERT INTO users (tenant_id, email, full_name, password_hash, role, password_set_at) SELECT tenant_id, $1, 'Chủ đơn đầy đủ', password_hash, 'owner', now() FROM users WHERE tenant_id = $2 AND email = 'quan-ly@vi-du.test'`, [CHU, T]);
  await query('UPDATE kiot_quay SET kho = $2 WHERE tenant_id = 9001 AND code = $1', [Q, KHO]);
  await query('INSERT INTO kiot_kho_qua (tenant_id, chi_nhanh, kho, dang_dung) VALUES (9001, $1, $2, true)', [CN, KHOQ]);
});
test.afterEach(async () => { for (const f of don.splice(0).reverse()) await f(); });
test.afterAll(async () => {
  await query('DELETE FROM kiot_accounting_delivery WHERE tenant_id = $1', [T]);
  await query('DELETE FROM kiot_accounting_shop WHERE tenant_id = $1', [T]);
  so.closeAllConnections(); so.close();
});

/** Chủ cửa hàng khai mã chi nhánh của quầy ở màn Quầy bán, rồi nối Kế toán. */
async function khaiQuayVaNoi(page: Page) {
  const [q] = await query('SELECT id::text FROM kiot_quay WHERE tenant_id = 9001 AND code = $1', [Q]);
  await signIn(page, CHU);
  await expect(muc(page, 'Đơn hàng')).toHaveCount(1);
  await page.goto(`/#/kiot.quay/form/${q!.id}`);
  const o = page.getByLabel('Chi nhánh');
  await expect(page.getByLabel(/^Mã quầy/)).toHaveValue(Q);
  await o.fill('cn dd'); // có dấu cách: không phải mã
  await dialog(page).getByRole('button', { name: 'Sửa quầy bán' }).click();
  await expect(dialog(page).getByRole('alert')).toContainText('không hợp lệ');
  expect(await query('SELECT chi_nhanh FROM kiot_quay WHERE id = $1', [q!.id])).toEqual([{ chi_nhanh: '' }]);
  await o.fill(CN.toLowerCase());
  await dialog(page).getByRole('button', { name: 'Sửa quầy bán' }).click();
  await expect.poll(async () => (await query('SELECT chi_nhanh FROM kiot_quay WHERE id = $1', [q!.id]))[0]!.chi_nhanh).toBe(CN);
  await page.goto('/#/kiot.ket-noi-ke-toan/list');
  await page.getByLabel('Địa chỉ Open Kế toán').fill(url);
  await page.getByLabel('Mã đơn vị ở Kế toán').fill('gia');
  await page.getByLabel('Khoá API').fill(KHOA);
  await page.getByRole('button', { name: 'Kiểm tra và lưu' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu kết nối' })).toBeVisible();
}

test('đơn đủ khách, khuyến mãi, quà, điểm, voucher, ghi chú bấm ở máy bán: gửi đủ, ghi đủ, quà trừ kho quà, chứng từ sang Kế toán mang mã chi nhánh của quầy', async ({ page, request }) => {
  test.setTimeout(120_000);
  const { post, tat } = await chuongTrinh(request), [ao, qua, tay, mu] = await Promise.all([AO, QUA, TAY, MU].map((x) => itemId(x.sku)));
  don.push(tat);
  await khaiQuayVaNoi(page);
  await post('/api/v1/kiot/ton-kho/kiem-ke', { kho: KHO, lines: [[ao, '20'], [qua, '9'], [tay, '9'], [mu, '9']].map(([item_id, counted]) => ({ item_id, counted })) });
  await post('/api/v1/kiot/ton-kho/kiem-ke', { kho: KHOQ, lines: [qua, tay, mu].map((item_id) => ({ item_id, counted: '5' })) });
  await post('/api/v1/kiot/khach', KH);
  const truoc = (qty: string, amount: string, them: object = {}) => post('/api/v1/kiot/ban-hang', { quay: Q, partner_code: KH.phone, partner_name: KH.name, partner_phone: KH.phone, lines: [{ line_key: '1', item_id: ao, qty }], payments: [{ method: 'TM', amount }], ...them });
  await truoc('3', '300000');
  await truoc('1', '100000', { redeem: ['PV.V30'] }); // còn 200 điểm, có một voucher 30.000
  const ma = String((await query('SELECT code FROM kiot_point_voucher WHERE partner_code = $1', [KH.phone]))[0]!.code);
  const km = await post('/api/v1/kiot/khuyen-mai', { code: 'DDTANG', name: 'Mua ba tặng một', kind: 'buy_get', active: true, allow_stack: true, rules: [{ type: 'buy_get', buy: [{ item_id: ao, qty: '3' }], gifts: [{ item_id: qua, qty: 1 }] }] });
  don.push(() => post(`/api/v1/kiot/khuyen-mai/${km.id}/luu-tru`, {}));

  const gui = spy(page), tong = page.getByTestId('total');
  await page.goto('/#/ban-hang');
  await page.getByRole('combobox', { name: 'Quầy', exact: true }).selectOption(Q);
  await scan(page, AO.barcode, AO.barcode, AO.barcode);
  await page.getByRole('combobox', { name: 'Khách hàng', exact: true }).fill(KH.phone);
  await page.getByRole('option', { name: KH.name }).click();
  await page.getByRole('button', { name: 'Thêm quà ngoài CTKM' }).click();
  await dialog(page).getByLabel('Hàng tặng').fill(TAY.barcode);
  await page.keyboard.press('Enter');
  await dialog(page).getByLabel(/^Lý do tặng/).fill('Khách quen');
  await dialog(page).getByRole('button', { name: 'Thêm quà', exact: true }).click();
  await expect(row(page, TAY.name)).toContainText('TẶNG');
  await page.getByRole('textbox', { name: 'Ghi chú tổng', exact: true }).fill('Giao sau 5 giờ');
  await page.getByRole('button', { name: /^Khuyến mãi \(/ }).click();
  const diem = page.getByRole('region', { name: 'Điểm thành viên' }), doi = dialog(page).filter({ has: page.getByTestId('redeem') });
  await diem.getByRole('button', { name: /^Đổi điểm/ }).click();
  await doi.getByRole('checkbox', { name: 'Mũ len lẻ' }).check();
  await doi.getByRole('button', { name: 'Xong' }).click();
  const o = page.getByRole('textbox', { name: 'Mã giảm giá', exact: true });
  await o.fill(ma);
  await o.press('Enter');
  await expect(tong).toHaveText('270.000');
  await page.keyboard.press('F7');
  const bang = page.getByTestId('promo-table'), dong = bang.locator('tbody tr').filter({ hasText: QUA.name });
  await dong.click();
  await expect(dong.getByRole('checkbox')).toBeChecked();
  await dialog(page).getByRole('button', { name: 'Tiến hành thanh toán' }).click();
  await expect(confirm(page)).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect(receipt(page)).toBeVisible();
  await expect(page.getByTestId('receipt-total')).toHaveText('270.000');

  // máy bán gửi gì
  expect(gui).toHaveLength(1);
  const g = JSON.parse(gui[0]!.body) as Row;
  expect(g).toMatchObject({ quay: Q, partner_name: KH.name, partner_phone: KH.phone, note: 'Giao sau 5 giờ', redeem: ['DOI.MU2'], expected_total: '270000', payments: [{ method: 'TM', amount: '270000' }] });
  expect(g.lines.map((l: Row) => [l.item_id, l.qty, l.is_gift === true, l.manual_reason ?? ''])).toEqual([[ao, '3', false, ''], [tay, '1', true, 'Khách quen']]);
  expect([g.promo.selected.length, g.promo.coupons]).toEqual([1, [ma]]);
  expect(JSON.stringify(g)).not.toMatch(/KBDD|KQDD/); // kho do máy chủ quyết

  // CSDL ghi gì
  const [s] = await query(`SELECT s.id, s.doc_ref, s.sale_no, s.version::int AS v, s.partner_code AS kh, s.partner_name AS ten, s.partner_phone AS sdt, s.note, s.total::int AS total FROM kiot_sale s JOIN kiot_quay q ON q.id = s.quay_id WHERE q.code = $1 ORDER BY s.id DESC LIMIT 1`, [Q]);
  expect(s).toMatchObject({ v: 1, kh: KH.phone, ten: KH.name, sdt: KH.phone, note: 'Giao sau 5 giờ', total: 270000 });
  const ghi = await query(`SELECT l.sku, l.unit_qty::int AS sl, l.gross::int AS tien, l.is_gift AS qua, m.kho, -m.qty_base::int AS tru FROM kiot_sale_line l JOIN kiot_stock_move m ON m.tenant_id = l.tenant_id AND m.source_doc_ref = $2 AND m.source_line_key = l.line_key AND m.reason = 'sale' WHERE l.sale_id = $1 ORDER BY l.sku`, [s!.id, s!.doc_ref]);
  const qt = (x: { sku: string }) => ({ sku: x.sku, sl: 1, tien: 0, qua: true, kho: KHOQ, tru: 1 }), theoMa = (a: { sku: string }, b: { sku: string }) => (a.sku < b.sku ? -1 : 1);
  expect([...ghi].sort(theoMa as never)).toEqual([{ sku: AO.sku, sl: 3, tien: 270000, qua: false, kho: KHO, tru: 3 }, qt(QUA), qt(TAY), qt(MU)].sort(theoMa));
  const ton = (id: string) => query('SELECT kho, qty_base::int AS q FROM kiot_stock_balance WHERE item_id = $1 AND kho = ANY($2) ORDER BY kho', [id, [KHO, KHOQ]]);
  for (const id of [qua, tay, mu]) expect(await ton(id!)).toEqual([{ kho: KHO, q: 9 }, { kho: KHOQ, q: 4 }]);
  expect(await query('SELECT program_code AS ma FROM kiot_sale_khuyen_mai WHERE sale_id = $1', [s!.id])).toEqual([{ ma: 'DDTANG' }]);
  expect(await query('SELECT status, used_sale_id AS don FROM kiot_point_voucher WHERE code = $1', [ma])).toEqual([{ status: 'used', don: s!.id }]);
  expect(await query("SELECT points::int AS d FROM kiot_point_entry WHERE partner_code = $1 AND kind = 'redeem' ORDER BY id DESC LIMIT 1", [KH.phone])).toEqual([{ d: -100 }]);

  // Kế toán nhận gì
  const cua = () => nhan.filter((d) => d.docKey === s!.doc_ref);
  await expect.poll(() => cua().length, { timeout: 45_000 }).toBe(1);
  const [d] = cua();
  expect(d).toMatchObject({ docType: 'sale', docNo: s!.sale_no, version: 1, branchCode: CN, partner: { code: KH.phone, name: KH.name, phone: KH.phone }, totals: { total: 270000 } });
  expect(d!.lines.map((l: Row) => ({ sku: l.sku, sl: l.qty, tien: l.amountBeforeTax + l.taxAmount, qua: l.isGift === true, kho: l.warehouseCode })).sort(theoMa)).toEqual(ghi.map(({ tru: _t, ...x }) => x).sort(theoMa as never));
  expect(d!.payments.map((p: Row) => [p.methodCode, p.amount])).toEqual([['TM', 270000]]);
});
