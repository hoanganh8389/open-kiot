// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:03 PM Johnny Chu - Chu Hoàng Anh] L1-CA — đếm két, nội dung chốt ca, phiếu chốt ca.
import { describe, expect, it } from 'vitest';
import { cashCountTotal } from '@open-kiot/retail-kernel';
import type { ShiftReport } from '../src/model/shift/api';
import { DENOMS, closeBody, countOf, reasonLacks } from '../src/model/shift/count';
import { buildSlip } from '../src/model/shift/slip';
import { shiftStockSheet } from '../src/model/shift/stock-sheet';
import { renderBill } from '../src/model/print/bill-html';

const OK = { unsure: 0, unsureTotal: '0' };
const report: ShiftReport = {
  ca_id: '7', quay: 'Q1', opened_at: '2026-12-27T01:00:00.000Z', opened_by: 'user:1', opening_cash: '500000', order_count: 3, total: '1300000',
  by_payment: [{ method: 'CK', amount: '200000' }, { method: 'TM', amount: '800000' }], cash_sales: '800000', return_count: 1, cash_refunds: '35000', expected_cash: '1265000',
  debt_sales: '300000', debt_order_count: 1, debt_collected: [], cash_debt_collected: '0', blockers: [], closed_at: '2026-12-27T10:00:00.000Z', closed_by: 'user:1', counted_cash: '1255500', difference: '-9500', note: '', forced: false,
  cash_count: [{ denom: 500000, qty: 2 }, { denom: 50000, qty: 5 }], cash_other: '5500',
};

describe('L1-CA đếm két', () => {
  it('mệnh giá 500k đến 1k, cộng tiền lẻ, chỉ giữ dòng có tờ; tổng bằng tổng máy chủ tự tính', () => {
    expect([...DENOMS]).toEqual([500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000]);
    const c = countOf({ qty: { 500000: '2', 200000: '0', 50000: ' 5 ' }, other: '5500' });
    expect(c).toMatchObject({ filled: true, bad: false, lines: [{ denom: 500000, qty: 2 }, { denom: 50000, qty: 5 }], total: '1255500' });
    expect(cashCountTotal(c.lines, c.other)).toBe(c.total);
  });
  it('chưa gõ ô nào là chưa đếm; két trống ghi 0 ở tiền lẻ là đã đếm', () => {
    expect(countOf({ qty: {}, other: '' }).filled).toBe(false);
    expect(countOf({ qty: {}, other: '0' })).toMatchObject({ filled: true, bad: false, total: '0', lines: [] });
  });
  it('ô không đọc được, số tờ lẻ hoặc âm thì báo hỏng, không tự bỏ qua', () => {
    for (const x of ['abc', '1,5', '-2']) expect(countOf({ qty: { 1000: x }, other: '' }).bad).toBe(true);
    expect(countOf({ qty: {}, other: 'x' }).bad).toBe(true);
  });
});

describe('L1-CA nội dung chốt', () => {
  const c = countOf({ qty: { 1000: '3' }, other: '' });
  it('không có việc dở thì không gửi force; có thì gửi kèm lý do', () => {
    expect(closeBody({ ca_id: '7', blockers: [] }, c, '  ', OK)).toEqual({ ca_id: '7', counted_cash: '3000', cash_count: [{ denom: 1000, qty: 3 }], cash_other: '0' });
    expect(closeBody({ ca_id: '7', blockers: [{ kind: 'awaiting_payment', ref: 'A', message: '' }] }, c, ' khách hẹn ', OK)).toMatchObject({ force: true, note: 'khách hẹn' });
  });
  it('đơn chưa rõ kết quả trên máy được ghi vào ghi chú ca, không giả làm việc dở của máy chủ', () => {
    const b = closeBody({ ca_id: '7', blockers: [] }, c, 'mất mạng', { unsure: 2, unsureTotal: '465000' });
    expect(b.note).toBe('Còn 2 đơn chưa rõ kết quả (tổng 465.000). Lý do: mất mạng');
    expect(b).not.toHaveProperty('force');
  });
});

// [2026-12-28 11:32 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-4
describe('L1-MAT-MANG-4 chốt ca khi còn đơn mất mạng chưa gửi', () => {
  const c = countOf({ qty: {}, other: '0' }), off = { waiting: 1, refused: 1, total: '155500' };
  it('khai số đơn, tổng tiền, lý do cho máy chủ và ghép vào ghi chú ca; đơn bị từ chối vẫn tính vì tiền đã nằm trong két', () => {
    expect(closeBody({ ca_id: '7', blockers: [] }, c, '  hết giờ, mai gửi  ', OK, off)).toMatchObject({ note: 'Còn 2 đơn mất mạng chưa gửi (155.500): hết giờ, mai gửi', offline_pending: { count: 2, total: '155500', reason: 'hết giờ, mai gửi' } });
    expect(closeBody({ ca_id: '7', blockers: [] }, c, 'mai gửi', { unsure: 1, unsureTotal: '35000' }, off).note).toBe('Còn 1 đơn chưa rõ kết quả (tổng 35.000). Còn 2 đơn mất mạng chưa gửi (155.500): mai gửi');
    expect(closeBody({ ca_id: '7', blockers: [] }, c, '', OK, { waiting: 0, refused: 0, total: '0' })).not.toHaveProperty('offline_pending');
  });
  it('vừa giới hạn của máy chủ: ghi chú 500 ký tự, lý do 300; lý do dưới 3 ký tự thì chưa cho chốt', () => {
    const b = closeBody({ ca_id: '7', blockers: [] }, c, 'x'.repeat(400), { unsure: 1, unsureTotal: '1' }, { ...off, total: '9'.repeat(60) });
    expect([b.note!.length, b.offline_pending!.reason.length]).toEqual([500, 300]);
    expect([reasonLacks(' ab ', off), reasonLacks('abc', off), reasonLacks('a', { waiting: 0, refused: 0, total: '0' }), reasonLacks(' ', { waiting: 0, refused: 0, total: '0' })]).toEqual([true, false, false, true]);
  });
});

describe('L1-CA phiếu chốt ca', () => {
  const ctx = { store: 'Cửa hàng A', counter: 'Quầy 1', cashier: 'Lan', warnings: [] as string[] };
  it('đủ số liệu, đếm két theo mệnh giá, chênh lệch, chỗ ký; không có bảng hàng', () => {
    const html = renderBill(buildSlip(report, ctx));
    const text = html.replace(/<[^>]+>/g, '|');
    for (const s of ['PHIẾU CHỐT CA', 'Lan', 'Số đơn||3', 'Doanh thu||1.300.000', 'Tiền mặt||800.000', 'Hoàn hàng (1 phiếu, tiền mặt)||-35.000', 'Ghi nợ (1 đơn)||300.000', 'Tiền đầu ca||500.000',
      'Két phải có||1.265.000', 'Đếm được||1.255.500', 'Chênh lệch||-9.500', '500.000 × 2||1.000.000', '50.000 × 5||250.000', 'Tiền lẻ khác||5.500', 'Thu ngân ký', 'Quản lý ký']) expect(text).toContain(s);
    expect(html).not.toContain('<table');
    expect(text).not.toContain('Thu nợ tiền mặt');
    expect(renderBill(buildSlip({ ...report, cash_debt_collected: '20000' }, ctx)).replace(/<[^>]+>/g, '|')).toContain('Thu nợ tiền mặt||20.000');
  });
  it('lý do chốt khi còn việc dở và việc chuyển ca sau nằm trên phiếu', () => {
    const text = renderBill(buildSlip({ ...report, forced: true, note: 'chờ <QR>' }, { ...ctx, warnings: ['Còn 1 hoá đơn'] }));
    expect(text).toContain('Chốt khi còn việc dở</span><span>chờ &lt;QR&gt;');
    expect(text).toContain('Chuyển ca sau</span><span>Còn 1 hoá đơn');
  });
});

// [2026-12-28 01:55 AM Johnny Chu - Chu Hoàng Anh] L2-SHIP
describe('L2-SHIP phiếu chốt ca', () => {
  const nhan = (r: ShiftReport) => buildSlip(r, { store: 'A', counter: 'Q', warnings: [] }).summary.filter((x) => x.label.includes('ship'));
  it('có tiền ship thì ghi riêng một dòng; không có, hoặc phiếu chốt cũ, thì không có dòng', () => {
    expect(nhan({ ...report, ship_collected: '30000' })).toEqual([{ label: 'Trong đó tiền ship thu hộ', value: '30.000' }]);
    expect([nhan({ ...report, ship_collected: '0' }), nhan(report)]).toEqual([[], []]);
  });
});

// [2026-12-28 06:06 PM Johnny Chu - Chu Hoàng Anh] L3-CA-CHUYEN-TIEN
it('phiếu chốt ca: có chuyển tiền thì thêm dòng âm trước Két phải có; phiếu chốt cũ hoặc không chuyển thì không có dòng', () => {
  const rows = (r: ShiftReport) => buildSlip(r, { store: 'A', counter: 'Q', warnings: [] }).payment;
  const x = rows({ ...report, cash_transfer_out: '1500000', cash_transfers: [{ transfer_ref: 'r', transfer_no: 'CT-1', amount: '1500000' }] }), i = x.findIndex((l) => l.label === 'Két phải có');
  expect(x[i - 1]).toEqual({ label: 'Chuyển tiền (1 phiếu)', value: '-1.500.000' });
  expect([rows(report), rows({ ...report, cash_transfer_out: '0', cash_transfers: [] })].map((l) => l.some((z) => z.label.startsWith('Chuyển tiền')))).toEqual([false, false]);
});

// [2026-12-28 06:24 PM Johnny Chu - Chu Hoàng Anh] L3-CA-CHUYEN-TIEN
it('Excel tồn kho cuối ca: bỏ mặt hàng tồn 0, giữ tồn âm và số lẻ, có dòng tổng và người xuất', () => {
  const row = (sku: string, qty: string) => ({ sku, name: `Hàng ${sku}`, unit: 'Gói', qty });
  const x = shiftStockSheet([row('A', '3'), row('B', '0'), row('C', '-1.5')], { store: 'Cửa hàng A', kho: 'K1', by: 'Lan', at: new Date('2026-12-28T10:00:00Z') });
  expect([x[1], x[3]]).toEqual([['Cửa hàng: Cửa hàng A (K1)'], ['Người xuất: Lan']]);
  expect(x.slice(6)).toEqual([[{ n: '1' }, 'A', 'Hàng A', 'Gói', { n: '3' }], [{ n: '2' }, 'C', 'Hàng C', 'Gói', { n: '-1.5' }], ['', '', 'TỔNG CỘNG', '', { n: '1.5' }]]);
});
