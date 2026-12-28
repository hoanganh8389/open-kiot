// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:40 PM Johnny Chu - Chu Hoàng Anh] L1-HOI-HINH-THUC — E2E nút Mã giảm giá · điểm của bảng khuyến mại (open-pos@104b3075:react/src/features/promotions/PromotionDialog.tsx:320), trên API + PostgreSQL thật.
import { expect, test } from '@playwright/test';
import { query } from './csdl';
import { HANG_RIENG, client, dialog, itemId, open, scan } from './mau';

const MON = HANG_RIENG.CHONQUA_1;
let xong: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { for (const f of xong) await f(); xong = []; });

test('từ bảng khuyến mại bấm Mã giảm giá · điểm: bảng đóng, khung mở ra có cả ô mã giảm giá lẫn điểm; khung đang mở sẵn thì vẫn mở', async ({ page, request }) => {
  const post = await client(request);
  const diem = async (earn: boolean) => post('/api/v1/kiot/diem/chuong-trinh', { base_version: Number((await query('SELECT coalesce(max(version), 0)::int AS v FROM kiot_point_program'))[0]!.v),
    settings: { earn, redeem: false, tier_multiplier: false, label: 'điểm' }, tiers: [{ key: 'moi', name: 'Mới', min_points: 0 }], policies: [{ code: 'TIEN', title: 'Tích', kind: 'amount', active: earn, keep_days: 20 }] });
  xong.push(() => diem(false));
  await diem(true);
  const km = await post('/api/v1/kiot/khuyen-mai', { code: 'BANGMADIEM', name: 'Lục lạc giảm 10%', kind: 'percent', rules: [{ type: 'percent', item_id: await itemId(MON.sku), pct: '10' }], active: true, allow_stack: false });
  xong.push(() => post(`/api/v1/kiot/khuyen-mai/${km.id}/luu-tru`, {}));
  await open(page, 'BANGDIEM');
  await scan(page, MON.barcode);
  await expect(page.getByTestId('total')).toHaveText('13.500');
  const bang = page.getByTestId('promo-table'), nut = dialog(page).getByRole('button', { name: 'Mã giảm giá · điểm', exact: true }), ma = page.getByRole('textbox', { name: 'Mã giảm giá', exact: true }), khung = page.getByRole('region', { name: 'Điểm thành viên' });
  await expect(ma).toHaveCount(0);
  await expect(khung).toHaveCount(0);
  await page.keyboard.press('F7');
  await expect(bang).toBeVisible();
  await nut.click();
  await expect(bang).toHaveCount(0);
  await expect(ma).toBeVisible();
  await expect(khung).toContainText('Đơn này dự kiến tích');
  await page.getByRole('button', { name: 'Chọn quà / giá KM', exact: true }).click();
  await expect(bang).toBeVisible();
  await nut.click();
  await expect(bang).toHaveCount(0);
  await expect(ma).toBeVisible();
  await expect(khung).toBeVisible();
});
