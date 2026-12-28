// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:32 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — màn duyệt đơn mất mạng: câu lý do dễ hiểu, số lệch, đơn chờ không bị giới hạn ngày, dấu nhắc.
import { describe, expect, it } from 'vitest';
import { pendingReview } from '../src/controller/offline-review/pending';
import { saleT } from '../src/i18n/sale';
import { gapOf, isOfflineReviewHash, OFFLINE_REVIEW_HASH, offlineReviewApi, offlineShown, REASONS, whyOf, type Filter } from '../src/model/offline-review/api';
import { tabKey } from '../src/model/page-tabs';
import { ORDERS_HASH } from '../src/model/route';
import { gapText } from '../src/view/offline-review/text';
import { REASONS as SERVER } from '../../api/src/ban-mat-mang/ly-do';

const vi = saleT('vi'), en = saleT('en'), f = { locale: 'vi' };
const calls = (pages: { items: unknown[]; next_cursor: string | null; pending: number }[]) => {
  const sent: [string, Record<string, unknown>][] = [];
  return { sent, api: offlineReviewApi((id, input) => { sent.push([id, input]); return Promise.resolve(pages[Math.min(sent.length, pages.length) - 1]); }) };
};
const filter = (x: Partial<Filter> = {}): Filter => ({ status: 'pending', unverified: false, from: '2026-12-22', to: '2026-12-28', ...x });

describe('P-OFF — màn duyệt đơn mất mạng', () => {
  it('mọi lý do của máy chủ có câu tiếng Việt và tiếng Anh, không lộ mã; mã lạ thì dùng câu của máy chủ', () => {
    expect([...REASONS]).toEqual([...SERVER]);
    for (const reason of SERVER) for (const t of [vi, en]) expect(whyOf({ reason, message: '' }, t)).not.toMatch(/mm_why|_/);
    expect(whyOf({ reason: 'PRICE_MISMATCH', message: 'câu máy chủ', items: ['AO', 'KHAN'] }, vi)).toBe('Giá bán khác giá của cửa hàng lúc lập đơn (AO, KHAN)');
    expect(whyOf({ reason: 'SALE_RULE', message: 'Tổng đơn dưới mức tối thiểu 50000đ' }, vi)).toBe('Trái quy định bán hàng: Tổng đơn dưới mức tối thiểu 50000đ');
    expect(whyOf({ reason: 'MA_MOI', message: 'Lý do mới' }, vi)).toBe('Lý do mới');
  });
  it('chênh lệch: thu thiếu, thu thừa, bằng nhau, không tính lại được', () => {
    const o = (total: string, recomputed_total: string | null) => ({ total, recomputed_total }) as never;
    expect([gapOf(o('90000', '100000')), gapOf(o('100000', '90000')), gapOf(o('100000', '100000')), gapOf(o('1', null))]).toEqual(['-10000', '10000', '0', null]);
    expect([gapText(o('90000', '100000'), vi, f), gapText(o('100000', '90000'), vi, f), gapText(o('1', '1'), vi, f), gapText(o('1', null), vi, f)]).toEqual(['Thu thiếu 10.000', 'Thu thừa 10.000', 'Bằng nhau', '—']);
  });
  it('đơn chờ duyệt không gửi khoảng ngày; đơn đã duyệt và tất cả thì theo ngày; lật hết trang, quá năm trang thì báo còn đơn', async () => {
    const a = calls([{ items: [1], next_cursor: '1.5', pending: 3 }, { items: [2], next_cursor: null, pending: 9 }]);
    expect(await a.api.list(filter({ unverified: true }))).toEqual({ items: [1, 2], pending: 3, truncated: false });
    expect(a.sent.map(([, i]) => i)).toEqual([{ status: 'pending', limit: 200, unverified: 'true' }, { status: 'pending', limit: 200, unverified: 'true', cursor: '1.5' }]);
    const b = calls([{ items: [1], next_cursor: '0.5', pending: 0 }]);
    expect(await b.api.list(filter({ status: 'approved' }))).toMatchObject({ items: [1, 1, 1, 1, 1], truncated: true });
    expect(b.sent[0]![1]).toEqual({ status: 'approved', limit: 200, from: '2026-12-22', to: '2026-12-28' });
  });
  it('địa chỉ nằm trong tab Đơn hàng, không lẫn với mã đơn; công tắc của cửa hàng thiếu trường thì coi như tắt', () => {
    expect([isOfflineReviewHash(OFFLINE_REVIEW_HASH), isOfflineReviewHash(`${OFFLINE_REVIEW_HASH}?x=1`), isOfflineReviewHash(ORDERS_HASH), isOfflineReviewHash('#/don-hang/mat-mang-2')]).toEqual([true, true, false, false]);
    expect(tabKey(OFFLINE_REVIEW_HASH)).toBe(tabKey(ORDERS_HASH));
    expect([offlineShown(null), offlineShown({} as never), offlineShown({ offline_sale: true } as never)]).toEqual([false, false, true]);
  });
  it('dấu nhắc chỉ báo người nghe khi số đổi', () => {
    let n = 0; const off = pendingReview.subscribe(() => { n++; });
    pendingReview.put(2); pendingReview.put(2); pendingReview.put(0); off(); pendingReview.put(4);
    expect([n, pendingReview.now()]).toEqual([2, 4]);
  });
});
