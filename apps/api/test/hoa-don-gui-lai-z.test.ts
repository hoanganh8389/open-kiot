// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 12:17 PM Johnny Chu - Chu Hoàng Anh] L2-GUI-LAI-Z — hoá đơn lỗi mà sau đó có dòng sang bill Z thì không gửi lại nguyên bản cũ: hoá đơn đã phát hành không thu hồi được. Nhà cung cấp là GIẢ LẬP; API và PostgreSQL thử là thật.
//   Luật ở OpenPOS: open-pos@104b3075:react/src/features/einvoice/EinvoiceDialog.tsx (chặn gửi lại khi đơn có mã Z). Ở Kiot bấm "Gửi thuế" thì lập lại từ các dòng còn phải khai.
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { InvoiceProvider } from '../src/hoa-don/nha-cung-cap.js';
import { khung, pgq } from './quy-khung.js';

const A = 1_930_000 + (Date.now() % 9000), SAI = { tax_code: '0000000000', name: 'Công ty Mẫu', address: '1 phố Mẫu' }, DUNG = { ...SAI, tax_code: '0101243150' };
type Row = Record<string, any>;
let k: Awaited<ReturnType<typeof khung>>, HD: typeof import('../src/hoa-don/gui.js'), NCC: typeof import('../src/hoa-don/nha-cung-cap.js'), Q = '', AO = '', QUA = '';
const url = (id: string, viec = '') => `/kiot/hoa-don/don/${id}${viec}`;
const ban = (): Promise<Row> => k.ok(k.goi('ql', 'POST', '/kiot/ban-hang', { quay: Q, lines: [{ line_key: '1', item_id: AO, qty: '1' }, { line_key: '2', item_id: QUA, qty: '1', is_gift: true, manual_reason: 'Khách quen' }], payments: [{ method: 'TM', amount: '100000' }] }));
const lap = (id: string, buyer: object): Promise<Row> => k.ok(k.goi('tn', 'POST', url(id, '/phat-hanh'), { buyer, skip: [] }));
const lai = (id: string) => k.goi('tn', 'POST', url(id, '/gui-lai'), {});
const xem = (id: string): Promise<Row> => k.ok(k.goi('tn', 'GET', url(id)));
const sangZ = (id: string) => k.ok(k.goi('tn', 'POST', `/kiot/ban-hang/${id}/dong/2/bill-z`, {}));
const chay = async (hong: Partial<InvoiceProvider> = {}) => { const p = { ...NCC.simulatedProvider(String(A)), ...hong }; await pgq('UPDATE kiot_einvoice SET next_at = now() WHERE tenant_id = $1', [A]); await HD.issueDue(String(A), () => p); };
/** Dòng thật sự đã tới nhà cung cấp; null = chưa có hoá đơn. */
const daGui = async (id: string) => (await pgq("SELECT (SELECT array_agg(l->>'line_key') FROM jsonb_array_elements(g.request->'lines') l) AS k FROM kiot_einvoice_gia_lap g JOIN kiot_einvoice e ON e.txn_id = g.txn_id JOIN kiot_sale s ON s.id = e.sale_id WHERE s.doc_ref = $1", [id]))[0]?.k ?? null;

beforeAll(async () => {
  k = await khung('kiotglz', { ql: { tenant: A, role: 'kiot_quan_ly', them: ['kiot:cau-hinh-sua'] }, tn: { tenant: A, role: 'kiot_thu_ngan' } });
  HD = await import('../src/hoa-don/gui.js'); NCC = await import('../src/hoa-don/nha-cung-cap.js');
  Q = `GZ${k.RUN}`;
  await k.quay(A, Q, `KG${k.RUN}`, 'CN1');
  [AO, QUA] = [await k.hang('ql', `AO${k.RUN}`, `KG${k.RUN}`, '100'), await k.hang('ql', `QU${k.RUN}`, `KG${k.RUN}`, '100')];
  await k.ok(k.goi('ql', 'PUT', '/kiot/cai-dat/hoa-don', { issuer: 'kiot', reason: 'thử gửi lại' }));
});
afterAll(() => k?.dong());

it('hoá đơn lỗi, chưa có dòng nào sang bill Z: gửi lại được nguyên bản cũ', async () => {
  const s = await ban();
  await lap(s.sale_id, SAI); await chay();
  expect(await xem(s.sale_id)).toMatchObject({ state: 'issue_error', can_retry: true, can_issue: true });
  expect((await lai(s.sale_id)).statusCode).toBeLessThan(300);
  await chay();
  expect(await xem(s.sale_id)).toMatchObject({ state: 'issue_error', code: 'BUYER_TAX_CODE' });
});

it('quà trên hoá đơn lỗi đã sang bill Z: không gửi lại được và không có gì tới nhà cung cấp; bấm Gửi thuế thì hoá đơn không còn dòng đó', async () => {
  const s = await ban();
  await lap(s.sale_id, SAI); await chay();
  await sangZ(s.sale_id);
  expect(await xem(s.sale_id)).toMatchObject({ state: 'issue_error', can_retry: false, can_issue: true });
  const r = await lai(s.sale_id);
  expect([r.statusCode, r.json().error.details]).toEqual([409, { code: 'EINVOICE_HAS_Z', line_keys: ['2'] }]);
  expect(r.json().error.message).toContain('Gửi thuế');
  await chay();
  expect([(await xem(s.sale_id)).state, await daGui(s.sale_id)]).toEqual(['issue_error', null]);
  await lap(s.sale_id, DUNG); await chay();
  expect([(await xem(s.sale_id)).state, await daGui(s.sale_id)]).toEqual(['done', ['1']]);
});

it('chuyển sang bill Z lúc hoá đơn còn chờ gửi: việc ngầm dừng lại, không phát hành bản cũ', async () => {
  const s = await ban();
  await lap(s.sale_id, DUNG);
  await sangZ(s.sale_id);
  await chay();
  expect(await xem(s.sale_id)).toMatchObject({ state: 'issue_error', code: 'EINVOICE_HAS_Z', can_retry: false, can_issue: true });
  expect(await daGui(s.sale_id)).toBeNull();
});

it('lần gửi trước chưa rõ kết quả: Gửi lại vẫn tra trước; có hoá đơn thì nhận số đó, không có thì dừng vì bill Z', async () => {
  const mat = await ban(), chua = await ban(), dut = { find: () => Promise.reject(new Error('đứt mạng')) };
  // nhà cung cấp đã nhận rồi mới đứt: lượt sau phải nhận lại đúng hoá đơn đó
  await lap(mat.sale_id, DUNG);
  await chay({ issue: async (x) => { await NCC.simulatedProvider(String(A)).issue(x); throw new Error('đứt mạng'); } });
  await sangZ(mat.sale_id);
  await chay();
  expect([(await xem(mat.sale_id)).state, await daGui(mat.sale_id)]).toEqual(['done', ['1', '2']]);
  // nhà cung cấp chưa nhận gì, hỏi mãi không được: dừng ở lỗi và vẫn còn chưa rõ
  await lap(chua.sale_id, DUNG);
  await chay({ issue: () => Promise.reject(new Error('đứt mạng')) });
  for (let n = 0; n < 6; n++) await chay(dut);
  await sangZ(chua.sale_id);
  expect(await xem(chua.sale_id)).toMatchObject({ state: 'issue_error', can_retry: true, can_issue: false });
  expect((await lai(chua.sale_id)).statusCode).toBeLessThan(300);
  await chay();
  expect(await xem(chua.sale_id)).toMatchObject({ state: 'issue_error', code: 'EINVOICE_HAS_Z', can_retry: false, can_issue: true });
  expect(await daGui(chua.sale_id)).toBeNull();
});
