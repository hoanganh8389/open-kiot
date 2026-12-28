// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-28 07:47 PM Johnny Chu - Chu Hoàng Anh] L1-SOAT-CHEO-3 — máy chủ kiểm chia tiền lúc chốt đơn (POS-RULE-057) và ngày bán theo giờ Việt Nam (POS-UIA-221). API thật trên PostgreSQL thử.
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { khung, pgq } from './quy-khung.js';

const A = 959100 + (Date.now() % 700);
let k: Awaited<ReturnType<typeof khung>>, Q = '', KHO = '', AO = '';
const ban = (payments: object[], qty = '1') => k.goi('tn', 'POST', '/kiot/ban-hang', { quay: Q, lines: [{ line_key: '1', item_id: AO, qty }], payments });
const dem = async () => (await pgq('SELECT (SELECT count(*)::int FROM kiot_sale WHERE tenant_id = $1) AS don, (SELECT qty_base::float8 FROM kiot_stock_balance WHERE tenant_id = $1 AND item_id = $2 AND kho = $3) AS ton', [A, AO, KHO]))[0];
beforeAll(async () => {
  k = await khung('kiotckt', { ql: { tenant: A, role: 'kiot_quan_ly', them: ['kiot:cau-hinh-sua'] }, tn: { tenant: A, role: 'kiot_thu_ngan' } });
  Q = `CK${k.RUN}`; KHO = `KK${k.RUN}`;
  await k.quay(A, Q, KHO, 'CN1');
  AO = await k.hang('ql', `AOK${k.RUN}`, KHO, '1000');
});
afterEach(() => { vi.useRealTimers(); });
afterAll(() => k?.dong());

it('phần thu 0, âm, lẻ đồng, hai phần QR, hình thức lạ, thiếu hoặc thừa tiền: từ chối, không ghi đơn, không trừ tồn', async () => {
  const truoc = await dem(), hai = (a: string, b: string, m1 = 'TM', m2 = 'POS') => [{ method: m1, amount: a }, { method: m2, amount: b }];
  for (const p of [hai('100000', '0'), hai('100001', '-1'), hai('99.50', '99900.50'), hai('60000', '40000', 'QR', 'QR'), hai('60000', '40000', 'TM', 'LA'), hai('60000', '39999'), hai('60000', '40001'), []]) {
    const r = await ban(p);
    expect(r.statusCode, `${JSON.stringify(p)} ${r.body}`).toBeGreaterThanOrEqual(400);
    expect(r.statusCode).toBeLessThan(500);
  }
  expect(await dem()).toEqual(truoc);
  await k.ok(ban(hai('60000', '40000')));
  expect(await dem()).toEqual({ don: Number(truoc!.don) + 1, ton: Number(truoc!.ton) - 1 });
});

it('ngày bán theo giờ Việt Nam: 23h30 vẫn là ngày đó, 0h30 đã sang ngày mới dù giờ UTC còn ngày trước', async () => {
  const luc = async (t: string) => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(t) }); const d = await k.ok(ban([{ method: 'TM', amount: '100000' }])); vi.useRealTimers(); return [d.business_date, (await pgq("SELECT to_char(business_date, 'YYYY-MM-DD') AS d FROM kiot_sale WHERE tenant_id = $1 AND doc_ref = $2", [A, d.sale_id]))[0]!.d]; };
  expect(await luc('2026-11-10T23:30:00+07:00')).toEqual(['2026-11-10', '2026-11-10']);
  expect(await luc('2026-11-11T00:30:00+07:00')).toEqual(['2026-11-11', '2026-11-11']);
  expect(await luc('2026-11-11T06:59:00+07:00')).toEqual(['2026-11-11', '2026-11-11']);
});
