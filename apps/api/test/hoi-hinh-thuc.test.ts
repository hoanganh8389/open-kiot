// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-28 07:36 PM Johnny Chu - Chu Hoàng Anh] L1-HOI-HINH-THUC — câu hỏi lại theo hình thức thu: thu ngân đọc được, chỉ người sửa cấu hình đổi được. API thật trên PostgreSQL thử.
import { afterAll, beforeAll, expect, it } from 'vitest';
import { khung } from './quy-khung.js';

const A = 959900 + (Date.now() % 90);
let k: Awaited<ReturnType<typeof khung>>;
const URL = '/kiot/cai-dat/ban-hang', doc = async () => (await k.ok(k.goi('tn', 'GET', URL))).method_ask;
const doi = (ten: string, method_ask: object) => k.goi(ten, 'PUT', URL, { method_ask, reason: 'thử câu hỏi' });
beforeAll(async () => { k = await khung('kiothht', { ql: { tenant: A, role: 'kiot_quan_ly', them: ['kiot:cau-hinh-sua'] }, tn: { tenant: A, role: 'kiot_thu_ngan' } }); });
afterAll(() => k?.dong());

it('chưa khai thì không có câu nào; khai từng hình thức, câu khác giữ nguyên; bỏ trống là xoá; công tắc khác không đổi', async () => {
  expect(await doc()).toBeUndefined();
  await k.ok(doi('ql', { CK: '  Tiền về công ty tổng? ' }));
  expect(await doc()).toEqual({ CK: 'Tiền về công ty tổng?' });
  await k.ok(doi('ql', { POS: 'Thẻ của máy nào?' }));
  expect(await doc()).toEqual({ CK: 'Tiền về công ty tổng?', POS: 'Thẻ của máy nào?' });
  await k.ok(doi('ql', { CK: '' }));
  expect(await k.ok(k.goi('tn', 'GET', URL))).toMatchObject({ sell_on_credit: false, online_orders: true, method_ask: { POS: 'Thẻ của máy nào?' } });
});
it('thu ngân không đổi được; câu quá dài hoặc không có gì để đổi thì từ chối, câu đang có còn nguyên', async () => {
  const cu = await doc();
  expect((await doi('tn', { CK: 'x' })).statusCode).toBe(403);
  expect((await doi('ql', { CK: 'x'.repeat(301) })).statusCode).toBe(400);
  expect((await doi('ql', {})).statusCode).toBe(400);
  expect(await doc()).toEqual(cu);
});
