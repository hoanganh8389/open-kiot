// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 07:52 PM Johnny Chu - Chu Hoàng Anh] P5-GD — giao diện máy bán: đủ khoá của hệ cũ, chữ đọc được trên mọi bảng màu, khoá lạ về mặc định.
import { describe, expect, it } from 'vitest';
import { TOKENS_CSS } from '@bizcity/web-shell/ui-kit-tokens';
import { saleT } from '../src/i18n/sale';
import type { ShopInfo } from '../src/model/print/shop';
import { accentAt, accentCss, onWhite, readHex, themeAt, themeCss, themeUnseen, THEMES, THEME_KEYS, type Theme } from '../src/model/settings/theme';
import { THEMES as SERVER } from '../../api/src/cua-hang/giao-dien';

const lum = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i]!, 0);
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m) as [number, number]; return (x + 0.05) / (y + 0.05); };
const token = (n: string) => new RegExp(`--${n}:(#[0-9a-f]{6})`).exec(TOKENS_CSS)![1]!;

describe('P5-GD giao diện máy bán', () => {
  it('chín giao diện của hệ cũ, máy chủ và máy bán cùng danh sách, đều có tên và ghi chú ở hai thứ tiếng', () => {
    expect(THEME_KEYS).toEqual([...SERVER]);
    expect(THEME_KEYS).toHaveLength(9);
    for (const t of [saleT('vi'), saleT('en')]) for (const k of THEME_KEYS) for (const x of ['n', 'd']) expect(t(`th_${x}.${k}`)).not.toBe(`th_${x}.${k}`);
  });
  it('chữ thường, chữ xám, chữ màu nhấn và chữ trên nút đạt tương phản 4,5 ở mọi giao diện', () => {
    const [text, grey] = [token('foreground'), token('muted-foreground')], low: string[] = [];
    for (const k of THEME_KEYS) {
      const t: Theme | null = THEMES[k];
      if (!t) continue;
      for (const [a, b] of [[text, t.canvas], [text, t.card], [grey, t.canvas], [grey, t.card], [t.primary, t.card], [t.primary, t.weak], [t.primary, t.canvas], ['#ffffff', t.primary], ['#ffffff', t.dark]] as const) if (ratio(a, b) < 4.5) low.push(`${k} ${a} trên ${b}: ${ratio(a, b).toFixed(2)}`);
    }
    expect(low).toEqual([]);
  });
  it('theo chi nhánh của quầy; chưa đọc được, chưa chọn hay khoá lạ thì mặc định và không thêm màu nào', () => {
    const o = { name: '', phone: '', address: '', hours: '', website: '', logo: '' };
    const info: ShopInfo = { shop: o, branches: [{ branch: 'A', ...o, theme: 'noel' }, { branch: 'B', ...o, theme: '' }, { branch: 'C', ...o, theme: 'toString' }], counters: [['QA', 'A'], ['QB', 'B'], ['QC', 'C']].map(([code, branch]) => ({ code: code!, branch: branch! })) };
    expect(['QA', 'QB', 'QC', 'LA', null].map((q) => themeAt(info, q))).toEqual(['noel', 'mac_dinh', 'mac_dinh', 'mac_dinh', 'mac_dinh']);
    expect([themeAt(null, 'QA'), themeCss('mac_dinh')]).toEqual(['mac_dinh', '']);
    expect(themeCss('noel')).toContain('--primary:#1E6B3A');
  });
  it('màu chủ đạo riêng: chữ trên nút luôn đủ tương phản, mã lạ thì không thêm màu; ô gõ nhận mã ngắn và mã thiếu dấu thăng', () => {
    for (const c of ['#000000', '#2b5ba8', '#767676', '#777777', '#ffd400', '#ffffff']) { const css = accentCss(c), fg = /--primary-foreground:(#\w{6})/.exec(css)![1]!; expect(css).toContain(`--primary:${c};`); expect(ratio(fg, c)).toBeGreaterThanOrEqual(4.5); }
    expect([onWhite('#2b5ba8') > 4.5, onWhite('#ffd400') < 4.5]).toEqual([true, true]);
    expect([accentCss(''), accentCss('red;}'), accentCss('#fff')]).toEqual(['', '', '']);
    expect(['#2B5BA8', ' 2b5ba8 ', '#a1c', 'xanh', '#12345', ''].map(readHex)).toEqual(['#2b5ba8', '#2b5ba8', '#aa11cc', null, null, null]);
    const o = { name: '', phone: '', address: '', hours: '', website: '', logo: '' };
    const info: ShopInfo = { shop: o, branches: [{ branch: 'A', ...o, accent: '#2b5ba8' }, { branch: 'B', ...o, accent: 'x' }], counters: [{ code: 'QA', branch: 'A' }, { code: 'QB', branch: 'B' }] };
    expect(['QA', 'QB', 'LA', null].map((q) => accentAt(info, q))).toEqual(['#2b5ba8', '', '', '']);
  });
  // [2027-01-01 10:40 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-XEM —
  it('nhắc xem trang giao diện: chỉ khi chi nhánh của quầy chưa mở và người này bán hàng; chưa đọc được, máy chủ cũ hay chưa chọn quầy thì không nhắc', () => {
    const o = { name: '', phone: '', address: '', hours: '', website: '', logo: '' }, ban = ['kiot:ban-hang-lap'];
    const info: ShopInfo = { shop: o, branches: [{ branch: 'A', ...o, theme_seen: false }, { branch: 'B', ...o, theme_seen: true }, { branch: 'C', ...o }], counters: [['QA', 'A'], ['QB', 'B'], ['QC', 'C']].map(([code, branch]) => ({ code: code!, branch: branch! })) };
    expect(['QA', 'QB', 'QC', 'LA', null].map((q) => themeUnseen(info, q, ban))).toEqual([true, false, false, false, false]);
    expect([themeUnseen(null, 'QA', ban), themeUnseen(info, 'QA', []), themeUnseen(info, 'QA', undefined)]).toEqual([false, false, false]);
  });
});
