// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 10:11 AM Johnny Chu - Chu Hoàng Anh] L1-CHAN-TRANG — E2E: số phiên bản khớp gói lõi đang cài, nằm trọn trong màn ở mọi khổ.
// [2027-01-01 05:04 PM Johnny Chu - Chu Hoàng Anh] L1-CHAN-TRANG-2 — thêm khổ thấp 390×480 để trang nào cũng dài hơn màn: không phụ thuộc dữ liệu ca trước để lại.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { open } from './mau';

const { version } = JSON.parse(readFileSync('apps/api/node_modules/@bizcity/platform/package.json', 'utf8')) as { version: string };

const MAN = ['ban-hang', 'don-hang', 'don-online', 'hoan-hang', 'khach', 'tra-cuu', 'ca', 'quy', 'chuyen-tien', 'kho', 'chuyen-kho', 'tong-quan', 'bao-cao', 'chinh-sach', 'gui-thue', 'giao-dich', 'thiet-lap', 'cau-hinh-qr', 'dao-tao', 'duyet-mat-mang'];

test('mọi màn quầy có dòng "Open Backend phiên bản" đúng số, không phải cuộn mới thấy; cả phiên hỏi máy chủ một lần', async ({ page }) => {
  test.setTimeout(160_000); // 20 màn × 4 khổ
  let hoi = 0;
  page.on('request', (r) => { if (r.method() === 'GET' && r.url().includes('/about')) hoi++; });
  await open(page, 'KHUNG');
  const dong = page.locator('.bz-footer').filter({ visible: true });
  for (const [w, h] of [[1440, 900], [1280, 720], [390, 844], [390, 480]] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const hash of MAN) {
      await page.goto(`/#/${hash}`);
      await expect(dong, `${hash} ${w}`).toHaveText(`Open Backend phiên bản ${version}`);
      await expect(dong, `${hash} ${w}`).toBeInViewport({ ratio: 0.99 });
      if (hash === 'ban-hang' && w < 861) { // chân trang không đè khối thanh toán
        const tra = (await page.locator('.ks-pay').filter({ visible: true }).boundingBox())!, chan = (await dong.boundingBox())!;
        expect(tra.y + tra.height <= chan.y + 1 || tra.y >= h, `chân trang đè khối thanh toán, cao ${h}`).toBe(true);
      }
      if (['ban-hang', 'bao-cao', 'giao-dich', 'kho'].includes(hash)) await page.screenshot({ path: `output/e2e/chan-trang-${w}x${h}-${hash}.png` });
    }
  }
  expect(hoi).toBe(1);
});
