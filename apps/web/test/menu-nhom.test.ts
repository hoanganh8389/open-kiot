// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:50 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-2 — mỗi màn có đúng một chỗ trên menu nhóm hoặc tab ghim; thêm màn mà quên xếp nhóm thì đỏ ở đây. Mục quản trị lấy động, mục lạ vẫn hiện.
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { currentHref, GROUPS, inGroup, MENU, menuFor, PIN_ONLY, PINS, type AdminGroup, type MenuGroup, type Screen } from '../src/model/menu';
import { fundShown, withFund, type ShopInfo } from '../src/model/print/shop';

const items = (gs: readonly MenuGroup[]) => gs.flatMap((g) => g.columns.flatMap((c) => c.items.map((x) => ({ ...x, at: `${g.key}/${c.key}` }))));
const I18N = new URL('../src/i18n/', import.meta.url);
/** Mọi chữ của một thứ tiếng, gộp từ các tệp chữ. */
const texts = async (lang: string) => Object.assign({}, ...(await Promise.all(readdirSync(I18N).filter((f) => f.endsWith(`-${lang}.ts`)).map(async (f) => Object.assign({}, ...Object.values((await import(new URL(f, I18N).href)) as Record<string, object>)) as object)))) as Record<string, unknown>;
const none: ReadonlySet<Screen> = new Set();
const admin: AdminGroup[] = [
  { group: 'danh-muc', items: [{ screen: 'mat-hang', label: 'Mặt hàng' }] },
  { group: 'kiot', items: [{ screen: 'kiot.quay', label: 'Quầy bán' }, { screen: 'kiot.kho-qua', label: 'Kho quà' }] },
  { group: 'mo-dun-la', items: [{ screen: 'la.man-moi', label: 'Màn mới của mô-đun lạ' }] },
];

describe('L1-GIAO-DIEN-2 xếp nhóm menu', () => {
  it('mỗi màn trong MENU nằm ở đúng một nhóm, hoặc chỉ ở tab ghim', () => {
    const home = Object.fromEntries(MENU.map(([k]) => [k, GROUPS.filter((g) => inGroup(g, k)).map((g) => g.key)]));
    for (const [k] of MENU) expect({ man: k, nhom: home[k]!.length }).toEqual({ man: k, nhom: PIN_ONLY.includes(k) ? 0 : 1 });
  });
  it('màn chỉ ở tab ghim thì phải có tab ghim thật; Bán hàng là tab đầu', () => {
    for (const k of PIN_ONLY.filter((x) => x !== 'sale')) expect(PINS as readonly string[]).toContain(MENU.find(([m]) => m === k)![1]);
  });
  it('mọi địa chỉ trong nhóm khác nhau và mở đúng mục của chính nó', () => {
    const all = items(GROUPS);
    expect(new Set(all.map((x) => x.href)).size).toBe(all.length);
    for (const x of all) expect(currentHref(x.screen!, x.href)).toBe(x.href);
  });
  it.each(['vi', 'en'])('mọi tên nhóm, tên cột, tên mục có chữ (%s)', async (lang) => {
    const keys = GROUPS.flatMap((g) => [g.label, ...g.columns.flatMap((c) => [...(c.title ? [c.title] : []), ...c.items.map((x) => x.label)])]);
    const d = await texts(lang);
    expect(keys.filter((k) => !d[k])).toEqual([]);
  });
});

describe('L1-GIAO-DIEN-2 ẩn mục và mục quản trị', () => {
  it('màn bị ẩn theo quyền hay công tắc thì mất khỏi nhóm; nhóm hết mục thì mất cả nút', () => {
    const g = menuFor({ hidden: new Set<Screen>(['fund', 'transfer', 'bank-txn', 'offline-review', 'stock']), admin: null });
    expect(g.map((x) => x.key)).toEqual(['overview', 'stock', 'reports', 'setup']);
    expect(items(g).some((x) => ['offline-review', 'stock'].includes(x.screen ?? ''))).toBe(false);
    expect(items(g).filter((x) => x.at.startsWith('stock/')).every((x) => x.screen === 'stock-move')).toBe(true);
  });
  it('không được vào quản trị thì không có mục quản trị nào', () => {
    expect(items(menuFor({ hidden: none, admin: null })).filter((x) => x.screen === null)).toEqual([]);
  });
  it('mục quản trị vào nhóm Thiết lập theo đúng cột; mục của mô-đun lạ vẫn hiện, ở cột Khác', () => {
    const at = Object.fromEntries(items(menuFor({ hidden: none, admin })).filter((x) => x.screen === null).map((x) => [x.text ?? x.label, x.at]));
    expect(at).toEqual({ 'Mặt hàng': 'setup/catalog', 'Quầy bán': 'setup/shop', 'Kho quà': 'setup/other', 'Màn mới của mô-đun lạ': 'setup/other', admin_open: 'setup/other' });
  });
  it('màn có nhiều phần: địa chỉ cũ và địa chỉ thiếu phần rơi về phần đầu', () => {
    expect([currentHref('stock', '#/kho'), currentHref('stock-move', '#/chuyen-kho'), currentHref('reports', '#/bao-cao'), currentHref('orders', '#/don-hang/HD-1'), currentHref('reports', '#/bao-cao/cs')])
      .toEqual(['#/kho/ton', '#/chuyen-kho', '#/bao-cao/dong', '#/don-hang', '#/chinh-sach']);
  });
});

// [2027-01-01 10:14 AM Johnny Chu - Chu Hoàng Anh] L1-MENU-QUY — ẩn theo công tắc mục tiền và công tắc sổ quỹ của chi nhánh
describe('L1-MENU-QUY ẩn nhóm Quỹ - Ngân hàng theo công tắc', () => {
  const T = { name: '', phone: '', address: '', hours: '', website: '', logo: '' };
  const info: ShopInfo = { shop: T, branches: [{ branch: 'A', ...T, fund: true }, { branch: 'B', ...T, fund: false }], counters: [{ code: 'QA', branch: 'A' }, { code: 'QB', branch: 'B' }], money_section: true };
  const see = (i: ShopInfo | null, quay: string | null) => Object.fromEntries(menuFor({ hidden: fundShown(i, quay) ? none : new Set<Screen>(['fund']), admin: null, money: i?.money_section }).map((g) => [g.key, g.columns.map((c) => [c.key, ...c.items.map((x) => x.screen)])]));
  const DU = [['cash', 'fund'], ['bank', 'transfer', 'bank-txn']];
  it('sổ quỹ của chi nhánh đang tắt thì mất mục Quản lý quỹ và cột của nó; chi nhánh khác vẫn đủ; bật tắt xong đổi ngay', () => {
    expect([see(info, 'QA').fund, see(info, 'QB').fund]).toEqual([DU, [DU[1]]]);
    expect([see(withFund(info, 'A', false), 'QA').fund, see(withFund(info, 'B', true), 'QB').fund]).toEqual([[DU[1]], DU]);
  });
  it('tắt mục tiền thì mất cả nhóm, các nhóm khác còn nguyên; chưa đọc được cài đặt hay chưa chọn quầy thì hiện đủ', () => {
    expect(Object.keys(see({ ...info, money_section: false }, 'QA'))).toEqual(['overview', 'stock', 'reports', 'setup']);
    expect([see(null, 'QB').fund, see(info, null).fund]).toEqual([DU, DU]);
  });
  it('Báo cáo chia ba cột Bán hàng, Khách hàng, Thuế; Quỹ - Ngân hàng chia hai cột', () => {
    expect([see(info, 'QA').reports!.map((c) => c[0]), see(info, 'QA').fund!.map((c) => c[0])]).toEqual([['sales', 'people', 'tax'], ['cash', 'bank']]);
  });
});
