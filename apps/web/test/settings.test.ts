// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 06:25 PM Johnny Chu - Chu Hoàng Anh] P5-MP — ô nhập mã phiếu và địa chỉ màn Thiết lập.
import { describe, expect, it } from 'vitest';
import { cashierError } from '../src/model/sale/errors';
import { docCodeApi, isSettingsHash, problemOf, type DocCodeForm } from '../src/model/settings/doc-code';
import { windowProblem } from '../src/model/settings/sale-window';
import { readMin } from '../src/model/settings/min-total';
import { chosenNames } from '../src/model/settings/shown-groups';
import { readSkus } from '../src/model/settings/under24';
import { normAt } from '../src/model/settings/book-close';

const f = (x: Partial<DocCodeForm>): DocCodeForm => ({ style: 'bt', shop_code: '26001', last_sale: '', last_return: '', last_receipt: '', last_payment: '', ...x });
describe('P5-MP mục Mã phiếu', () => {
  it('kiểm ô: mã cửa hàng 1–5 chữ số, số cuối là số nguyên; kiểu theo năm không cần gì', () => {
    expect([f({}), f({ shop_code: 'CNTEST' }), f({ shop_code: '' }), f({ last_sale: '-1' }), f({ last_return: '2,5' }), f({ last_receipt: '26001T-01' }), f({ last_payment: '12' }), f({ style: 'kiot', shop_code: '' })].map(problemOf)).toEqual([null, 'shop_code', 'shop_code', 'last_sale', 'last_return', 'last_receipt', 'last_payment', null]);
  });
  it('ô số để trống thì không gửi số; có nhập thì gửi dạng số', async () => {
    const sent: unknown[] = [], api = docCodeApi(async (_id, input) => { sent.push(input); return {}; });
    await api.save('CN1', f({})); await api.save('CN1', f({ style: 'htsoft', last_sale: ' 20504 ', last_return: '0', last_receipt: ' 26001t01k234 ' })); await api.save('CN1', f({ style: 'kiot', last_sale: '9' }));
    expect(sent).toEqual([{ branch: 'CN1', style: 'bt', shop_code: '26001' }, { branch: 'CN1', style: 'htsoft', shop_code: '26001', last_sale: 20504, last_return: 0, last_receipt: '26001T01K234' }, { branch: 'CN1', style: 'kiot', shop_code: '26001' }]);
  });
  it('địa chỉ màn', () => { expect(['#/thiet-lap', '#/thiet-lap/ma-phieu', '#/thiet-lap-khac'].map(isSettingsHash)).toEqual([true, true, false]); });
});

describe('P5-KG mục Khung giờ bán', () => {
  it('kiểm ô giờ: bỏ trống cả hai là về mặc định, thiếu một ô hoặc sai giờ thì báo ô đó', () => {
    expect([['06:30', '22:15'], ['', ' '], ['7:5', '23:00'], ['', '22:00'], ['08:00', '24:00']].map(([open, close]) => windowProblem({ open: open!, close: close! }))).toEqual([null, null, null, 'open', 'close']);
  });
  it('ngoài giờ: câu báo nêu khung giờ và giờ hiện tại', () => {
    const t = ((k: string, p?: object) => `${k}${JSON.stringify(p ?? {})}`) as never;
    const e = cashierError(Object.assign(new Error('x'), { code: 'FORBIDDEN', status: 403, details: { code: 'SALE_WINDOW_CLOSED', open: '06:30', close: '22:15', now: '23:01' } }), [], t, {} as never);
    expect(`${e.title}${e.hint}`).toMatch(/SALE_WINDOW_CLOSED.*06:30.*22:15/);
  });
});

describe('L3-DANH-MUC-BAN mục Nhóm hàng ở màn bán', () => {
  it('ghi tên nhóm đã chọn, nhóm đã ngừng dùng thì ghi mã', () => {
    expect(chosenNames(['BOT', 'CU'], [{ code: 'BOT', name: 'Sữa bột', parent: null }])).toBe('Sữa bột, CU');
  });
});

describe('P5-TT mục Đơn tối thiểu', () => {
  it('đọc ô nhập: có hay không có dấu chấm nghìn đều được; âm, lẻ, quá 1 triệu thì không nhận', () => {
    expect(['1000', '1.000', ' 0 ', '1.000.000', '', '-1', '1,5', '1.00', '1000001', 'abc'].map(readMin)).toEqual([1000, 1000, 0, 1_000_000, null, null, null, null, null, null]);
  });
});

describe('P5-HDDT-24 mục Hàng dưới 24 tháng', () => {
  it('dán từ bảng tính hay gõ tay: tách theo dòng, phẩy, tab; bỏ ô trống và mã trùng, giữ dấu cách trong mã', () => {
    expect(readSkus(' SUA1\r\nSUA2,SUA1;; SUA 3\tSUA4\n\n')).toEqual(['SUA1', 'SUA2', 'SUA 3', 'SUA4']);
    expect(readSkus(' \n , ')).toEqual([]);
  });
});

describe('P5-KSO mục Khoá sổ', () => {
  it('trình duyệt bỏ phần giây khi giây bằng 0: gửi lên vẫn đủ giây', () => {
    expect([normAt('2026-12-31T17:00'), normAt('2026-12-31T17:00:05'), normAt('')]).toEqual(['2026-12-31T17:00:00', '2026-12-31T17:00:05', '']);
  });
});
