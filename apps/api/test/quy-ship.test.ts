// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-28 03:26 AM Johnny Chu - Chu Hoàng Anh] L4-QUY-SHIP — tiền ship thu hộ trong sổ quỹ két, qua HTTP và PostgreSQL thật. Số dư sổ quỹ phải bằng két phải có của ca.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { day, khung } from './quy-khung.js';

const A = 760_000 + (Date.now() % 9000);
let k: Awaited<ReturnType<typeof khung>>, Q1 = '', Q2 = '', AO = '';
const so = (cn = 'CN1') => k.ok(k.goi('ql', 'GET', `/kiot/quy?chi_nhanh=${cn}`));
const ket = async (quay: string) => (await k.ok(k.goi('ql', 'GET', `/kiot/ca?quay=${quay}`))).expected_cash;
const ban = (payments: object[], o: object = {}, quay = Q1) => k.ok(k.goi('ql', 'POST', '/kiot/ban-hang', { quay, lines: [{ line_key: '1', item_id: AO, qty: '1' }], payments, ship_collect: '30000', ...o }));

beforeAll(async () => {
  k = await khung('kiotqs', { ql: { tenant: A, role: 'kiot_quan_ly', them: ['kiot:cau-hinh-sua'] } });
  [Q1, Q2] = [`QA${k.RUN}`, `QB${k.RUN}`];
  await k.quay(A, Q1, `K${k.RUN}`, 'CN1');
  await k.quay(A, Q2, `K${k.RUN}`, 'CN2');
  AO = await k.hang('ql', `SHIP${k.RUN}`, `K${k.RUN}`, '100');
  await k.ok(k.goi('ql', 'PUT', '/kiot/cai-dat/ban-hang', { ship_collect: true, reason: 'thử tiền ship' }));
  for (const quay of [Q1, Q2]) await k.ok(k.goi('ql', 'POST', '/kiot/ca/mo', { quay, opening_cash: '0' }));
  await so();
});
afterAll(() => k?.dong());

describe('L4-QUY-SHIP tiền ship thu hộ trong sổ quỹ', () => {
  it('tiền ship thu bằng tiền mặt vào quỹ trong ngày, đúng chi nhánh của quầy; phần chuyển khoản và tiền thối thì không', async () => {
    await ban([{ method: 'TM', amount: '130000', tendered: '150000' }]);
    expect((await so()).balance).toBe('130000');
    await ban([{ method: 'CK', amount: '110000' }, { method: 'TM', amount: '20000' }]); // tiền mặt trả hết vào ship, 10.000 ship còn lại là chuyển khoản
    await ban([{ method: 'CK', amount: '130000' }]);
    await ban([{ method: 'TM', amount: '130000' }], {}, Q2);
    const d = await so();
    expect(d.rows).toEqual([{ date: day(0), opening: '0', cash_sale: '150000', manual_in: '0', cash_refund: '0', deposit: '0', manual_out: '0', closing: '150000' }]);
    expect([await ket(Q1), (await so('CN2')).balance, await ket(Q2)]).toEqual([d.balance, '130000', '130000']);
  });

  it('huỷ đơn thì cả tiền hàng lẫn tiền ship rời quỹ, sổ quỹ lại bằng két của ca', async () => {
    const truoc = (await so()).balance;
    const cho = await ban([{ method: 'TM', amount: '50000' }, { method: 'QR', amount: '80000' }], { qr_wait: true });
    expect(Number((await so()).balance) - Number(truoc)).toBe(50000); // tiền mặt đã cầm; ca chỉ tính khi đơn xong và chưa cho chốt
    await k.ok(k.goi('ql', 'POST', `/kiot/ban-hang/${cho.sale_id}/huy`, {}));
    expect([(await so()).balance, await ket(Q1)]).toEqual([truoc, truoc]);
  });
});
