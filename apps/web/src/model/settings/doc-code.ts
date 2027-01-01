// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 06:25 PM Johnny Chu - Chu Hoàng Anh] P5-MP — MODEL kiểu mã phiếu của chi nhánh: hợp đồng API, địa chỉ màn Thiết lập, kiểm ô nhập.
import { newId, type KeyedCall } from '../http';

/** Màn Thiết lập: #/thiet-lap/<mục>. */
export const SETTINGS_HASH = '#/thiet-lap';
export const isSettingsHash = (hash: string): boolean => /^#\/?thiet-lap(\/|\?|$)/.test(hash);
export const SETTINGS_WRITE = 'kiot:cau-hinh-sua', SETTINGS_READ = 'kiot:cau-hinh-xem';

export const STYLES = ['kiot', 'bt', 'htsoft'] as const;
export type Style = (typeof STYLES)[number];
export interface DocCode { branch: string; style: Style; shop_code: string; next_sale: string; next_return: string; last_sale: number; last_return: number; next_receipt: string; next_payment: string }
/** last_sale, last_return: để trống là chạy tiếp số đang có. */
export interface DocCodeForm { style: Style; shop_code: string; last_sale: string; last_return: string; /** Mã phiếu thu, phiếu chi cuối của phần mềm cũ, gõ nguyên mã. */ last_receipt: string; last_payment: string }
export const formOf = (x: DocCode): DocCodeForm => ({ style: x.style, shop_code: x.shop_code, last_sale: '', last_return: '', last_receipt: '', last_payment: '' });
export type Field = 'shop_code' | 'last_sale' | 'last_return' | 'last_receipt' | 'last_payment';
/** Ô sai đầu tiên; null = gửi được. */
export const problemOf = (f: DocCodeForm): Field | null => {
  if (f.style === 'kiot') return null;
  if (!/^[A-Za-z0-9]{1,5}$/.test(f.shop_code.trim())) return 'shop_code';
  return (['last_sale', 'last_return'] as const).find((k) => !/^\d{0,8}$/.test(f[k].trim()))
    ?? (['last_receipt', 'last_payment'] as const).find((k) => !/^([A-Za-z0-9]{8,24})?$/.test(f[k].trim())) ?? null;
};

export const docCodeApi = (call: KeyedCall) => ({
  list: async (): Promise<DocCode[]> => ((await call('kiot.doc-code.list', {}, { timeoutMs: 10_000 })) as { items: DocCode[] }).items,
  save: (branch: string, f: DocCodeForm): Promise<DocCode> => {
    const n = (v: string) => (f.style === 'kiot' || v.trim() === '' ? undefined : Number(v.trim())), sale = n(f.last_sale), ret = n(f.last_return);
    const code = (k: 'last_receipt' | 'last_payment') => (f.style === 'kiot' || !f[k].trim() ? {} : { [k]: f[k].trim().toUpperCase() });
    return call('kiot.doc-code.set', { branch, style: f.style, shop_code: f.shop_code.trim(), ...(sale === undefined ? {} : { last_sale: sale }), ...(ret === undefined ? {} : { last_return: ret }), ...code('last_receipt'), ...code('last_payment') }, { key: newId(), timeoutMs: 20_000 }) as Promise<DocCode>;
  },
});
export type DocCodeApi = ReturnType<typeof docCodeApi>;
