// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:17 PM Johnny Chu - Chu Hoàng Anh] L2-DON-DAY-DU — E2E khuyến mãi theo hạn dùng của lô (POS-UIA-444): quầy quét mã thường, chỉ phần kho xuất từ lô cận hạn được giảm, kho trừ lô cận hạn trước. API + PostgreSQL thật.
import { expect, test } from '@playwright/test';
import { query } from './csdl';
import { HANG_RIENG, client, confirm, itemId, open, receipt, row, scan } from './mau';

const H = HANG_RIENG.KMLO;
const ngay = (n: number) => new Date(Date.now() + (n * 24 + 7) * 3_600_000).toISOString().slice(0, 10);

test('giảm hàng cận hạn: quầy bán 3 thì 2 món của lô cận hạn được giảm, kho trừ lô cận hạn trước; hết lô đó thì bán giá thường', async ({ page, request }) => {
  const post = await client(request), id = await itemId(H.sku), tong = page.getByTestId('total');
  await post('/api/v1/kiot/ton-kho/kiem-ke', { kho: 'KE2E', lines: [{ item_id: id, counted: '10', lots: [{ lot_no: 'XA', exp_date: ngay(300), qty: '5' }, { lot_no: 'CAN', exp_date: ngay(20), qty: '2' }] }] });
  const km = await post('/api/v1/kiot/khuyen-mai', { code: 'KMLO20', name: 'Cận hạn giảm 20%', kind: 'percent', active: true, allow_stack: false, rules: [{ type: 'percent', item_id: id, pct: '20', lots: { exp_within_days: 30 } }] });
  const ban = async (gia: string) => {
    await page.keyboard.press('F7');
    const tiep = page.getByRole('button', { name: 'Tiến hành thanh toán' });
    await expect(tiep.or(confirm(page))).toBeVisible();
    if (await tiep.isVisible()) await tiep.click();
    await expect(confirm(page)).toBeEnabled();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('receipt-total')).toHaveText(gia);
    await page.keyboard.press('Enter');
    await expect(receipt(page)).toHaveCount(0);
  };
  try {
    await open(page, 'KMLO');
    await scan(page, H.barcode);
    await expect(tong).toHaveText('80.000');
    await scan(page, H.barcode, H.barcode);
    await expect(tong).toHaveText('260.000'); // 2 món lô cận hạn giảm 20%, món thứ ba lấy lô xa hạn
    await expect(row(page, H.name)).toContainText('KM −40.000');
    await ban('260.000');
    await scan(page, H.barcode);
    await expect(tong).toHaveText('100.000');
    await expect(row(page, H.name)).not.toContainText('KM −');
    await ban('100.000');
  } finally { await post(`/api/v1/kiot/khuyen-mai/${km.id}/luu-tru`, {}); }

  const [mot, hai] = await query(`SELECT s.id, s.doc_ref, s.total::int AS total FROM kiot_sale s JOIN kiot_quay q ON q.id = s.quay_id WHERE q.code = 'KMLO' ORDER BY s.id`);
  expect([mot!.total, hai!.total]).toEqual([260000, 100000]);
  const lo = (ref: unknown) => query('SELECT l.lot_no AS lo, (-m.qty_base)::int AS q FROM kiot_lot_move m JOIN kiot_lot l ON l.id = m.lot_id WHERE m.doc_ref = $1 ORDER BY m.id', [ref]);
  expect(await lo(mot!.doc_ref)).toEqual([{ lo: 'CAN', q: 2 }, { lo: 'XA', q: 1 }]);
  expect(await lo(hai!.doc_ref)).toEqual([{ lo: 'XA', q: 1 }]);
  expect(await query('SELECT sale_id, program_code AS ma, qty_base::int AS q, discount::int AS giam FROM kiot_sale_khuyen_mai WHERE sale_id = ANY($1)', [[mot!.id, hai!.id]])).toEqual([{ sale_id: mot!.id, ma: 'KMLO20', q: 2, giam: 40000 }]);
});
