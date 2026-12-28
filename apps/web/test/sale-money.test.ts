// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 11:19 AM Johnny Chu - Chu Hoàng Anh] P3-2 — đọc / hiện tiền, gợi ý tiền khách đưa, chia tiền (đối chiếu settlePayments của máy chủ), câu lỗi thu ngân, phím tắt, đủ chữ vi / en.
import { describe, expect, it } from 'vitest';
import { settlePayments } from '@open-kiot/retail-kernel';
import { saleT } from '../src/i18n/sale';
import * as en from '../src/i18n/sale-en';
import * as vn from '../src/i18n/sale-vi';
import { manualEn } from '../src/i18n/manual-en';
import { manualVi } from '../src/i18n/manual-vi';
import { qrEn } from '../src/i18n/qr-en';
import { qrVi } from '../src/i18n/qr-vi';
import { shiftEn } from '../src/i18n/shift-en';
import { promoEn } from '../src/i18n/promo-en';
import { returnsVi } from '../src/i18n/returns-vi';
import { returnsEn } from '../src/i18n/returns-en';
import { exchangeVi } from '../src/i18n/exchange-vi';
import { exchangeEn } from '../src/i18n/exchange-en';
import { fundVi } from '../src/i18n/fund-vi';
import { fundEn } from '../src/i18n/fund-en';
import { transferVi } from '../src/i18n/transfer-vi';
import { transferEn } from '../src/i18n/transfer-en';
import { stockMoveVi } from '../src/i18n/stock-move-vi';
import { stockMoveEn } from '../src/i18n/stock-move-en';
import { browseVi } from '../src/i18n/browse-vi';
import { extrasVi } from '../src/i18n/extras-vi';
import { browseEn } from '../src/i18n/browse-en';
import { extrasEn } from '../src/i18n/extras-en';
import { customerVi } from '../src/i18n/customer-vi';
import { customerEn } from '../src/i18n/customer-en';
import { billZVi } from '../src/i18n/billz-vi';
import { billZEn } from '../src/i18n/billz-en';
import { pointsVi } from '../src/i18n/points-vi';
import { pointsEn } from '../src/i18n/points-en';
import { voucherVi } from '../src/i18n/voucher-vi';
import { voucherEn } from '../src/i18n/voucher-en';
import { verifyVi } from '../src/i18n/verify-vi';
import { verifyEn } from '../src/i18n/verify-en';
import { decimalVi } from '../src/i18n/decimal-vi';
import { decimalEn } from '../src/i18n/decimal-en';
import { shellVi } from '../src/i18n/shell-vi';
import { lookupVi } from '../src/i18n/lookup-vi';
import { shellEn } from '../src/i18n/shell-en';
import { lookupEn } from '../src/i18n/lookup-en';
import { shiftVi } from '../src/i18n/shift-vi';
import { promoVi } from '../src/i18n/promo-vi';
import { ordersEn } from '../src/i18n/orders-en';
import { ordersVi } from '../src/i18n/orders-vi';
import { KNOWN, cashierError } from '../src/model/sale/errors';
import { minus, quickCash, readMoney, readQty, showMoney, sum } from '../src/model/sale/money';
import { askChanges, askForm } from '../src/model/settings/method-ask';
import { commandOf } from '../src/model/sale/shortcut';
import { askFirst, balanceOf, cashParts, chosenPay, initialSplit, payKeyOf, payLocked, payMethods, remaining, splitMethods, transferChoice, setAmount, splitIssue, splitParts, toggleRow, type SplitRow } from '../src/model/sale/split';

const saleVi = { ...vn.saleVi, ...browseVi, ...ordersVi, ...manualVi, ...qrVi, ...shiftVi, ...shellVi, ...lookupVi, ...decimalVi, ...promoVi, ...returnsVi, ...exchangeVi, ...fundVi, ...transferVi, ...stockMoveVi, ...extrasVi, ...billZVi, ...customerVi, ...verifyVi, ...pointsVi, ...voucherVi };
const saleEn = { ...en.saleEn, ...browseEn, ...ordersEn, ...manualEn, ...qrEn, ...shiftEn, ...shellEn, ...lookupEn, ...decimalEn, ...promoEn, ...returnsEn, ...exchangeEn, ...fundEn, ...transferEn, ...stockMoveEn, ...extrasEn, ...billZEn, ...customerEn, ...verifyEn, ...pointsEn, ...voucherEn };
const vi = { locale: 'vi' };
const VND = '430000';

describe('L1-HOI-HINH-THUC hỏi lại trước khi chọn hình thức', () => {
  const ck = (r: SplitRow) => r.method === 'CK';
  it('hộp mở thẳng vào hình thức có câu hỏi thì chưa tick, chờ trả lời; đồng ý thì nhận cả tổng; hình thức khác thì mở như cũ', () => {
    const o = askFirst(initialSplit(VND, 'CK'), ck);
    expect([o.asking, o.rows.some((r) => r.active)]).toEqual([1, false]);
    expect(toggleRow(o.rows, 1, VND, 'CK')).toEqual(initialSplit(VND, 'CK'));
    expect(askFirst(initialSplit(VND, 'POS'), ck)).toEqual({ rows: initialSplit(VND, 'POS'), asking: null });
  });
  it('màn thiết lập chỉ gửi câu vừa đổi, bỏ trống là xoá câu', () => {
    const now = askForm({ CK: 'Công ty tổng?' });
    expect([askChanges(now, now), askChanges(now, { ...now, POS: ' Thẻ ai? ' }), askChanges(now, { ...now, CK: ' ' })]).toEqual([null, { POS: 'Thẻ ai?' }, { CK: '' }]);
  });
});

describe('P3-2 tiền trên màn', () => {
  it('đọc số người dùng gõ; chữ và số âm không đọc', () => {
    expect(readMoney('500.000', vi)).toBe('500000');
    expect(readMoney('500000', vi)).toBe('500000');
    for (const x of ['', 'abc', '-5']) expect(readMoney(x, vi)).toBeNull();
    expect(showMoney('430000', vi)).toContain('430.000');
  });
  it('số lượng là số nguyên dương', () => {
    expect(readQty('12', vi)).toBe('12');
    for (const x of ['0', '1,5', '-2', '']) expect(readQty(x, vi)).toBeNull();
  });
  it('số lớn và số lẻ không trôi (bigint)', () => {
    expect(minus('9007199254740993.01', '0.02')).toBe('9007199254740992.99');
    expect(sum(['0.1', '0.2'])).toBe('0.3');
  });
  it('gợi ý tiền khách đưa: tối đa 5 mức, không mức nào dưới tổng', () => {
    // open-pos@104b3075:react/src/features/checkout/checkout.ts:175 — bậc 10k, 50k, 100k, 200k, 500k
    expect(quickCash('432500')).toEqual(['432500', '440000', '450000', '500000', '600000']);
    expect(quickCash('430000')).toEqual(['430000', '450000', '500000', '600000']);
    expect(quickCash('0')).toEqual([]);
  });
});

describe('P3-2 chia tiền', () => {
  const at = (rows: SplitRow[], m: string) => rows.findIndex((r) => r.method === m);
  it('phần còn lại tự dồn về dòng cân bằng; máy chủ nhận đúng các phần đó', () => {
    let rows = initialSplit(VND, 'CK');
    expect(rows.find((r) => r.active)).toMatchObject({ method: 'CK', amount: VND });
    rows = setAmount(rows, at(rows, 'TM'), '230000', VND, 'CK');
    expect(splitIssue(rows, VND, '250000')).toBeNull();
    const parts = splitParts(rows, '250000');
    expect(parts).toEqual([{ method: 'TM', amount: '230000', tendered: '250000' }, { method: 'CK', amount: '200000' }]);
    expect(settlePayments(VND, parts as never)).toMatchObject({ change: '20000' });
  });
  it('mọi dãy thao tác: báo khớp ⇔ tổng các phần đúng bằng tổng đơn', () => {
    let x = 7;
    const rnd = (k: number) => (x = (x * 1103515245 + 12345) % 2147483648) % k;
    for (let run = 0; run < 300; run++) {
      const total = String(1 + rnd(5_000_000));
      let rows = initialSplit(total, 'CK');
      for (let step = 0; step < 6; step++) rows = rnd(2) ? toggleRow(rows, rnd(4), total, 'CK') : setAmount(rows, rnd(4), String(rnd(6_000_000)), total, 'CK');
      const parts = splitParts(rows, null);
      if (splitIssue(rows, total, null) === null) expect(sum(parts.map((p) => p.amount))).toBe(total);
      else expect(parts.length === 0 || parts.some((p) => p.amount === '0') || remaining(rows, total) !== '0').toBe(true);
    }
  });
  it('chưa nhập đủ / khách đưa thiếu ⇒ chưa xác nhận được', () => {
    const rows = initialSplit(VND, 'TM');
    expect(splitIssue(setAmount(rows, 0, '1000', VND, 'TM'), VND, null)).toEqual({ code: 'short', amount: '429000' });
    expect(splitIssue(rows, VND, '400000')).toEqual({ code: 'tendered' });
    expect(splitIssue(toggleRow(rows, 0, VND, 'TM'), VND, null)).toEqual({ code: 'none' });
    expect(cashParts(VND, null)).toEqual([{ method: 'TM', amount: VND, tendered: VND }]);
  });
});

// [2026-12-28 01:37 AM Johnny Chu - Chu Hoàng Anh] L1-KHOA-QR
describe('L1-KHOA-QR hình thức theo cấu hình QR của cửa hàng', () => {
  it('có QR thì ẩn Chuyển khoản, F8 là QR; chưa khai thì QR bị khoá, F8 là Chuyển khoản; chưa biết thì không khoá gì', () => {
    expect([true, false, null].map((q) => [payMethods(q), payLocked('QR', q), transferChoice(q)])).toEqual([
      [['TM', 'POS', 'QR'], false, 'QR'], [['TM', 'CK', 'POS', 'QR'], true, 'CK'], [['TM', 'CK', 'POS', 'QR'], false, 'CK'],
    ]);
    expect((['TM', 'QR', 'SPLIT', 'POS'] as const).map((c) => payKeyOf(c, true))).toEqual(['F7', 'F8', 'F9', undefined]);
    expect((['TM', 'CK', 'QR', 'SPLIT'] as const).map((c) => payKeyOf(c, false))).toEqual(['F7', 'F8', undefined, 'F9']);
  });
  it('hình thức đã chọn mà vừa bị ẩn hoặc khoá thì coi như chưa chọn, không tự về Tiền mặt', () => {
    expect([chosenPay('CK', true), chosenPay('QR', false), chosenPay(undefined, null)]).toEqual([undefined, undefined, undefined]);
    expect([chosenPay('QR', true), chosenPay('CK', false), chosenPay('QR', null), chosenPay('SPLIT', false)]).toEqual(['QR', 'CK', 'QR', 'SPLIT']);
  });
  it('đơn đổi hàng ở cửa hàng có QR: vẫn chọn được Chuyển khoản, F8 là Chuyển khoản', () => {
    expect(payMethods(true, true)).toEqual(['TM', 'CK', 'POS', 'QR']);
    expect([transferChoice(true, true), chosenPay('CK', true, true), payKeyOf('CK', true, true), payKeyOf('QR', true, true)]).toEqual(['CK', 'CK', 'F8', undefined]);
  });
  it('dòng cân bằng nhận phần chênh: QR rồi thẻ rồi tiền mặt; đổi hàng không có dòng QR, giữ Chuyển khoản', () => {
    const co = splitMethods(true, false), khong = splitMethods(false, false), doi = splitMethods(true, true);
    expect([co, khong, doi]).toEqual([['TM', 'POS', 'QR'], ['TM', 'CK', 'POS'], ['TM', 'CK', 'POS']]);
    expect([balanceOf('SPLIT', co, true), balanceOf('SPLIT', khong, false), balanceOf('SPLIT', doi, true), balanceOf('SPLIT', ['TM'], false)]).toEqual(['QR', 'POS', 'POS', 'TM']);
    expect(balanceOf('SPLIT', splitMethods(null, false), null)).toBe('POS'); // chưa biết thì không tự dồn vào đơn chờ
    expect(balanceOf('CK', khong, false)).toBe('CK');
    const rows = setAmount(initialSplit(VND, 'QR', co), 0, '130000', VND, 'QR');
    expect(splitParts(rows, null)).toEqual([{ method: 'TM', amount: '130000' }, { method: 'QR', amount: '300000' }]);
  });
  it('gõ tiền một dòng: làm tròn đồng, kẹp trong 0 tới tổng đơn, có tiền là tự tick', () => {
    const go = (v: string) => { const r = setAmount(initialSplit(VND, 'POS'), 0, v, VND, 'POS'); return [r[0]!.amount, r[0]!.active, r.find((x) => x.method === 'POS')!.amount]; };
    expect(['100000.49', '100000.5', '999999999', '-5', '0'].map(go)).toEqual([['100000', true, '330000'], ['100001', true, '329999'], [VND, true, '0'], ['0', false, VND], ['0', false, VND]]);
  });
});

describe('P3-2 câu cho thu ngân', () => {
  const t = saleT('vi');
  const lines = [{ key: 'd1', itemId: 'sua', sku: 'SUA', name: 'Sữa', unit: 'Hộp', units: [], qty: '3', available: '1' }];
  it('thiếu tồn: nêu tên, cần, tồn và chỉ đúng dòng', () => {
    const e = cashierError({ status: 409, code: 'CONFLICT', message: 'x', details: { code: 'STOCK_INSUFFICIENT', items: [{ item_id: 'sua', need: '3', available: '1' }] } }, lines, t, vi);
    expect(e).toMatchObject({ code: 'STOCK_INSUFFICIENT', title: 'Không đủ tồn: Sữa cần 3, tồn 1', lineKeys: ['d1'] });
    expect(e.hint).toBe('Giảm số lượng hoặc bỏ dòng rồi thanh toán lại.');
  });
  it('mã lạ ⇒ giữ câu của máy chủ', () => expect(cashierError({ code: 'CONFLICT', message: 'Câu riêng', details: { code: 'MA_LA' } }, [], t)).toMatchObject({ code: 'MA_LA', title: 'Câu riêng' }));
  it('giảm tay, quà ngoài chương trình bị máy chủ từ chối: nói rõ thiếu quyền kèm cách xử lý, thiếu lý do thì chỉ đúng dòng; hạ quà thiếu lý do giữ câu nêu mã quà', () => {
    const e = (code: string, x: object = {}) => cashierError({ status: 400, code: 'VALIDATION', message: 'QUA-1 (1/2)', details: { code, ...x } }, [], t);
    expect(e('MANUAL_DENIED')).toEqual({ code: 'MANUAL_DENIED', title: 'Tài khoản này chưa được phép tặng quà hoặc giảm ngoài chương trình khuyến mãi', hint: 'Bỏ dòng giảm tay, quà ngoài CTKM rồi thanh toán lại, hoặc nhờ người được phép.', lineKeys: [] });
    expect(e('MANUAL_REASON_REQUIRED', { line_keys: ['k2'] })).toEqual({ code: 'MANUAL_REASON_REQUIRED', title: 'Dòng giảm tay hoặc quà tay thiếu lý do', lineKeys: ['k2'] });
    expect(e('GIFT_REASON_REQUIRED').title).toBe('QUA-1 (1/2)');
  });
  it('mọi mã đã biết có câu ở cả hai ngôn ngữ; hai bộ chữ cùng khoá, cùng chỗ điền', () => {
    for (const c of KNOWN) expect(saleVi).toHaveProperty([`err.${c}`]);
    expect(Object.keys(saleEn).sort()).toEqual(Object.keys(saleVi).sort());
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(saleVi) as (keyof typeof saleVi)[]) expect(holes(saleEn[k]), k).toEqual(holes(saleVi[k]));
  });
});

describe('P3-2 phím tắt', () => {
  const k = (key: string, x = {}) => commandOf({ key, altKey: false, ctrlKey: false, metaKey: false, ...x });
  it('F2 tìm hàng; F7 tiền mặt, F8 chuyển khoản, F9 đa hình thức', () => {
    expect(k('F2')).toEqual({ do: 'search' });
    expect(['F7', 'F8', 'F9'].map((x) => k(x))).toEqual(['TM', 'CK', 'SPLIT'].map((choice) => ({ do: 'pay', choice })));
    expect(k('F7', { ctrlKey: true })).toBeNull();
    expect(k('F7', { repeat: true })).toBeNull();
    expect(k('a')).toBeNull();
  });
});
