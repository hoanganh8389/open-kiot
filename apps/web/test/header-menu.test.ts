// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:26 PM Johnny Chu - Chu Hoàng Anh] L4-MENU-QUY — hai nhóm menu chia cột: ẩn Quản lý quỹ theo chi nhánh của quầy, ẩn cả nhóm theo công tắc, bỏ cột trống.
import { describe, expect, it } from 'vitest';
import { headerGroups, withFund } from '../src/model/header-menu';
import type { ShopInfo } from '../src/model/print/shop';

const T = { name: '', phone: '', address: '', hours: '', website: '', logo: '' };
const info = (x: Partial<ShopInfo> = {}): ShopInfo => ({ shop: T, branches: [{ branch: 'A', ...T, fund: true }, { branch: 'B', ...T, fund: false }], counters: [{ code: 'QA', branch: 'A' }, { code: 'QB', branch: 'B' }], money_section: true, ...x });
const see = (i: ShopInfo | null, quay?: string) => Object.fromEntries(headerGroups(i, quay).map((g) => [g.key, g.cols.map(([t, m]) => [t, ...m.map(([, l]) => l)])]));
const DU = [['mq_cash', 'fund'], ['mq_bank', 'transfer']];
describe('L4-MENU-QUY', () => {
  it('sổ quỹ của chi nhánh đang tắt thì ẩn Quản lý quỹ và cột của nó; chi nhánh khác vẫn đủ', () => {
    expect([see(info(), 'QA').fund, see(info(), 'QB').fund]).toEqual([DU, [['mq_bank', 'transfer']]]);
    expect(see(withFund(info(), 'A', false), 'QA').fund).toEqual([['mq_bank', 'transfer']]);
    expect(see(withFund(info(), 'B', true), 'QB').fund).toEqual(DU);
  });
  it('tắt mục tiền thì ẩn cả nhóm Quỹ, báo cáo vẫn còn; chưa đọc được cài đặt hay chưa chọn quầy thì hiện đủ', () => {
    expect(Object.keys(see(info({ money_section: false }), 'QA'))).toEqual(['reports']);
    expect([see(null).fund, see(info()).fund]).toEqual([DU, DU]);
  });
  it('nhóm Báo cáo chia cột Kho, Bán hàng, Khách hàng, Thuế; Kế toán phát hành hoá đơn thì không có cột Thuế', () => {
    expect(see(info()).reports!.map((c) => [c[0], c.length - 1])).toEqual([['rp_menu_stock', 4], ['rp_menu_sales', 7], ['rp_menu_customers', 2], ['rp_menu_tax', 1]]);
    expect(see(info({ einvoice_issuer: 'accounting' })).reports!.map((c) => c[0])).not.toContain('rp_menu_tax');
  });
});
