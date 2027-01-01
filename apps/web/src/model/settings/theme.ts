// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 07:47 PM Johnny Chu - Chu Hoàng Anh] P5-GD — MODEL giao diện máy bán: bảng màu theo dịp, đè lên token của lõi. PORT màu từ open-pos@104b3075:includes/class-tgs-pos-shop-theme.php:88-390 (khoá mv2). Chỉ đổi màu, không đổi cách bán hay tính tiền; ảnh nền và hiệu ứng động của hệ cũ chưa có.
import { newId, type KeyedCall } from '../http';
import type { ShopInfo } from '../print/shop';

export interface Theme { primary: string; dark: string; weak: string; line: string; card: string; canvas: string; strip?: readonly [string, string] }
const HEX = /^#[0-9a-f]{6}$/;
export const DEFAULT_THEME = 'mac_dinh';
const p = (primary: string, dark: string, weak: string, line: string, card: string, canvas: string, strip?: readonly [string, string]): Theme => ({ primary, dark, weak, line, card, canvas, strip });
/** null = dùng nguyên màu của lõi. */
export const THEMES = {
  mac_dinh: null,
  trung_thu: p('#7C3AED', '#6D28D9', '#F5F3FF', '#DDD6FE', '#FBF9FF', '#F0EBFA', ['#7C3AED', '#F4A521']),
  quoc_khanh: p('#C1121F', '#8F1116', '#FDF1EF', '#F1C6C0', '#FFF9F5', '#F7EDE8', ['#C1121F', '#F4A521']),
  meo_than_tai: p('#C8102E', '#9E0C24', '#FDF1EF', '#F1C6C0', '#FFF9F1', '#F7ECDD', ['#C8102E', '#E0A83A']),
  xanh_la: p('#2F6B33', '#245227', '#F1F8EF', '#CFE6C7', '#FBFEFA', '#EEF6EB', ['#2F6B33', '#86BE7A']),
  van_hoa_viet_nam: p('#8A5A14', '#6B450F', '#FBF3E4', '#E8D3AE', '#FFFCF6', '#F5EAD4', ['#8A5A14', '#D9668A']),
  noel: p('#1E6B3A', '#155230', '#EEF7F1', '#C5E1CF', '#FBFEFC', '#E4F0E8', ['#B71C1C', '#FFFFFF']),
  tet_am_lich: p('#B3141B', '#8E0F15', '#FFF4EC', '#F4C7B8', '#FFFAF5', '#FCE9DC', ['#B3141B', '#E0A83A']),
  co_dien: p('#14508F', '#0F3E70', '#E4EEFA', '#4C86C6', '#FFFFFF', '#F2F7FD'),
} as const satisfies Record<string, Theme | null>;
export type ThemeKey = keyof typeof THEMES;
export const THEME_KEYS = Object.keys(THEMES) as ThemeKey[];

/** Giao diện của chi nhánh có quầy này; khoá lạ hoặc chưa đọc được thì về mặc định. */
export function themeAt(info: ShopInfo | null, quay: string | null | undefined): ThemeKey {
  const branch = info?.counters.find((c) => c.code === quay)?.branch, key = info?.branches.find((b) => b.branch === branch)?.theme;
  return key && Object.hasOwn(THEMES, key) ? (key as ThemeKey) : DEFAULT_THEME;
}

// [2027-01-01 10:39 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-XEM — menu nhắc tới khi chi nhánh mở trang chọn giao diện một lần; máy chủ cũ hoặc chưa đọc được thì không nhắc, người không bán hàng thì không ghi nhận được nên cũng không nhắc
export const themeUnseen = (info: ShopInfo | null, quay: string | null | undefined, permissions: readonly string[] | undefined): boolean => permissions?.includes('kiot:ban-hang-lap') === true && info?.branches.find((b) => b.branch === info.counters.find((c) => c.code === quay)?.branch)?.theme_seen === false;
export const markThemeSeen = async (call: KeyedCall, branch: string): Promise<void> => { await call('kiot.shop-theme.seen', { branch }, { key: newId(), timeoutMs: 10_000 }); };

/** Màu chủ đạo riêng của chi nhánh có quầy này; trống = theo giao diện. */
export function accentAt(info: ShopInfo | null, quay: string | null | undefined): string {
  const branch = info?.counters.find((c) => c.code === quay)?.branch, a = info?.branches.find((b) => b.branch === branch)?.accent ?? '';
  return HEX.test(a) ? a : '';
}

/** Dải hai màu ở mép trên đầu trang. */
export const stripOf = (t: Theme): string => (t.strip ? `repeating-linear-gradient(90deg,${t.strip[0]} 0 24px,${t.strip[1]} 24px 48px)` : '');
export function themeCss(key: ThemeKey): string {
  const t = THEMES[key];
  if (!t) return '';
  return `:root{--primary:${t.primary};--primary-hover:${t.dark};--primary-soft:${t.weak};--accent:${t.weak};--border:${t.line};--card:${t.card};--background:${t.canvas}}${t.strip ? `.ks::before{content:'';display:block;height:4px;background:${stripOf(t)}}` : ''}`;
}

/** Độ sáng tương đối theo WCAG. */
const lum = (hex: string): number => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i]!, 0);
/** Tương phản với nền trắng: dưới 4,5 thì chữ mang màu này khó đọc. */
export const onWhite = (hex: string): number => 1.05 / (lum(hex) + 0.05);
/** Màu chủ đạo đè lên giao diện; chữ trên nút tự chọn trắng hay đen, bên nào rõ hơn. */
export const accentCss = (hex: string): string => (HEX.test(hex) ? `:root{--primary:${hex};--primary-hover:color-mix(in srgb,${hex} 82%,#000);--primary-soft:color-mix(in srgb,${hex} 10%,#fff);--accent:color-mix(in srgb,${hex} 10%,#fff);--primary-foreground:${onWhite(hex) >= 4.5 ? '#ffffff' : '#000000'}}` : '');
/** #rgb hay #rrggbb, có hay không có dấu thăng; không đọc được thì null. */
export function readHex(text: string): string | null {
  const s = text.trim().toLowerCase().replace(/^#/, '');
  return /^[0-9a-f]{6}$/.test(s) ? `#${s}` : /^[0-9a-f]{3}$/.test(s) ? `#${[...s].map((c) => c + c).join('')}` : null;
}

export interface ThemeReport { counts: { untouched: number; default: number; changed: number }; rows: { branch: string; name: string; theme: ThemeKey; accent: string; state: 'untouched' | 'default' | 'changed' }[] }
export const themeReport = async (call: KeyedCall): Promise<ThemeReport> => (await call('kiot.shop-theme.report', {}, { timeoutMs: 20_000 })) as ThemeReport;
export const saveAccent = async (call: KeyedCall, branch: string, color: string): Promise<string> =>
  ((await call('kiot.shop-accent.set', { branch, color }, { key: newId(), timeoutMs: 20_000 })) as { color: string }).color;
export const saveTheme = async (call: KeyedCall, branch: string, theme: ThemeKey): Promise<ThemeKey> =>
  ((await call('kiot.shop-theme.set', { branch, theme }, { key: newId(), timeoutMs: 20_000 })) as { theme: ThemeKey }).theme;
