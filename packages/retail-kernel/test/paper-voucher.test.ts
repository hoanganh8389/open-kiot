// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer kernel
// [2026-12-28 01:37 AM Johnny Chu - Chu Hoàng Anh] L3-VOUCHER-GIAY — luật voucher giấy, số đối chiếu tính tay từ open-pos@104b3075:react/packages/pos-core/src/split.ts:47-117.
import { describe, expect, it } from 'vitest';
import { checkPaper, paperFill, paperIssue, settlePayments, type PaymentInput } from '../src/index.js';

const V20 = { code: '20K', name: 'Voucher 20K', denomination: '20000' }, V37 = { code: '37K', name: 'Voucher 37K', denomination: '37000' };
const ma = (f: () => unknown) => { try { f(); return 'được'; } catch (e) { return (e as { code: string }).code; } };

describe('voucher giấy có mệnh giá', () => {
  it('tick một loại: điền số tờ tối đa còn vừa phần thiếu; thiếu ít hơn một tờ, đã đủ hoặc đã thừa thì 0', () => {
    expect([paperFill('430000', '37000'), paperFill('40000', '20000'), paperFill('19999', '20000'), paperFill('0', '20000'), paperFill('-5000', '20000')])
      .toEqual([{ count: 11, amount: '407000' }, { count: 2, amount: '40000' }, { count: 0, amount: '0' }, { count: 0, amount: '0' }, { count: 0, amount: '0' }]);
  });
  it('gõ tiền: ít nhất một tờ, đúng bội số mệnh giá, lệch thì gợi ý bội gần nhất phía dưới', () => {
    expect([paperIssue('60000', '20000'), paperIssue('0', '20000'), paperIssue('50000', '20000'), paperIssue('10000', '37000')])
      .toEqual([null, { code: 'none' }, { code: 'multiple', nearest: '40000' }, { code: 'multiple', nearest: '0' }]);
  });
  it('máy chủ kiểm lại: bội số và số tờ phải khớp số tiền', () => {
    expect([ma(() => checkPaper(V20, '60000', 3)), ma(() => checkPaper(V20, '60000', 2)), ma(() => checkPaper(V20, '50000', 2)), ma(() => checkPaper(V20, '0', 0))]).toEqual(['được', 'VOUCHER_COUNT', 'VOUCHER_DENOMINATION', 'VOUCHER_DENOMINATION']);
  });
  it('bất biến: phần điền sẵn luôn qua được phép kiểm và không vượt phần thiếu; thêm một tờ là vượt', () => {
    for (let i = 1; i <= 400; i++) {
      const thieu = (i * 7919) % 900_000, d = i % 2 ? 20_000 : 37_000, r = paperFill(String(thieu), String(d));
      expect(Number(r.amount) <= thieu && thieu < Number(r.amount) + d).toBe(true);
      if (r.count) expect([paperIssue(r.amount, String(d)), ma(() => checkPaper({ ...V20, denomination: String(d) }, r.amount, r.count))]).toEqual([null, 'được']);
    }
  });
  it('hai loại voucher giấy là hai phần thu; cùng một loại hai lần thì bị từ chối; tổng vẫn phải khớp đúng từng đồng', () => {
    const p = (t: string, amount: string): PaymentInput => ({ method: 'VOUCHER', amount, paperType: t });
    expect(settlePayments('97000', [p(V20.code, '60000'), p(V37.code, '37000')])).toMatchObject({ paidTotal: '97000', change: '0' });
    expect([ma(() => settlePayments('40000', [p('20K', '20000'), p('20K', '20000')])), ma(() => settlePayments('100000', [p('20K', '60000'), p('37K', '37000')]))]).toEqual(['PAYMENT_METHOD_DUPLICATE', 'PAYMENT_MISMATCH']);
  });
  // [2026-12-28 07:52 PM Johnny Chu - Chu Hoàng Anh] L2-CA-DON-ONLINE
  it('chia tiền: số 0, số âm, lẻ dưới một đồng, hai phần QR đều bị từ chối, kể cả khi cộng lại vừa đúng tổng', () => {
    const p = (method: string, amount: string, tendered?: string): PaymentInput => ({ method, amount, ...(tendered ? { tendered } : {}) }), thu = (...x: PaymentInput[]) => ma(() => settlePayments('100000', x));
    expect([thu(p('TM', '100000'), p('CK', '0')), thu(p('TM', '110000'), p('CK', '-10000')), thu(p('TM', '50000.50'), p('CK', '49999.50')), thu(p('TM', '100000', '100000.50'))]).toEqual(Array(4).fill('PAYMENT_AMOUNT_INVALID'));
    expect([thu(p('QR', '60000'), p('QR', '40000')), thu(p('TM', '60000.00'), p('QR', '40000')), ma(() => settlePayments('100000', [p('TM', '50000.50')], '49999.50'))]).toEqual(['PAYMENT_METHOD_DUPLICATE', 'được', 'PAYMENT_AMOUNT_INVALID']);
  });
});
