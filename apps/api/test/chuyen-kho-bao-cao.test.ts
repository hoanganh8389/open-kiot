// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 06:53 PM Johnny Chu - Chu Hoàng Anh] L4-MAN-NKCK — báo cáo chuyển kho theo dòng hàng qua HTTP thật trên PostgreSQL: chiều, nhóm trạng thái, khoảng ngày, giá, tổng trang, phân trang theo phiếu, quyền xem.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { day, khung, pgq } from './quy-khung.js';

const A = 1_010_000 + (Date.now() % 9000), P = '/kiot/chuyen-kho';
let k: Awaited<ReturnType<typeof khung>>, X: string, Y: string, K1: string, K2: string;
type O = Record<string, unknown>;
type BC = { from: string; to: string; total: number; page: number; pages: number; totals: { lines: number; qty: string; amount: string }; rows: (O & { transfer_ref: string; sku: string })[] };
const bc = async (ten: string, q: O = {}, cn = 'CN1') => (await k.ok(k.goi(ten, 'GET', `${P}/bao-cao?${new URLSearchParams({ chi_nhanh: cn, ...(q as Record<string, string>) })}`))) as BC;
const lap = async (them: O = {}, ai = 'ql1') => (await k.ok(k.goi(ai, 'POST', P, { from_kho: K1, to_kho: K2, lines: [{ line_key: 'a', item_id: X, qty: '1.5', note: 'móp' }, { line_key: 'b', item_id: Y, qty: '2' }], ...them }))).transfer_ref as string;
const buoc = (ten: string, v: string, ref: string, them: O = {}) => k.ok(k.goi(ten, 'POST', `${P}/${v}`, { transfer_ref: ref, ...them }));
const refs = (b: BC) => [...new Set(b.rows.map((r) => r.transfer_ref))];

beforeAll(async () => {
  const q = (branchScope?: string[]) => ({ tenant: A, role: 'kiot_quan_ly' as const, ...(branchScope ? { branchScope } : {}) });
  k = await khung('kiotbcck', { ql: q(), ql1: q(['CN1']), tn2: { tenant: A, role: 'kiot_thu_ngan', branchScope: ['CN2'] }, tn3: { tenant: A, role: 'kiot_thu_ngan', branchScope: ['CN3'] } });
  [K1, K2] = [`K1${k.RUN}`, `K2${k.RUN}`];
  await k.quay(A, `A${k.RUN}`, K1, 'CN1'); await k.quay(A, `B${k.RUN}`, K2, 'CN2'); await k.quay(A, `C${k.RUN}`, `K3${k.RUN}`, 'CN3');
  X = await k.hang('ql', `X${k.RUN}`, K1, '1000'); Y = await k.hang('ql', `Y${k.RUN}`, K1, '1000');
});
afterAll(() => k?.dong());

describe('L4-MAN-NKCK báo cáo chuyển kho nội bộ', () => {
  it('mỗi dòng hàng một dòng: nơi đối ứng theo phía đang xem, giá bán × số lượng, ghi chú phiếu và dòng, tổng của trang; phiếu nháp bên nhận chưa thấy', async () => {
    const di = await lap({ note: 'xe sáng' }), nhap = await lap({ mode: 'draft', lines: [{ line_key: 'a', item_id: X, qty: '9' }] });
    const b = await bc('ql1');
    expect(b).toMatchObject({ from: day(0), to: day(0), total: 2, page: 1, pages: 1, totals: { lines: 3, qty: '12.5', amount: '1250000' } });
    expect(refs(b)).toEqual([nhap, di]);
    expect(b.rows[1]).toMatchObject({ transfer_ref: di, direction: 'out', partner_branch: 'CN2', partner_kho: K2, sku: `X${k.RUN}`, unit: 'Chai', qty_base: '1.5', price: '100000', amount: '150000', doc_note: 'xe sáng', note: 'móp', status_label: 'Đang chuyển', request_no: null });
    const v = await bc('tn2', {}, 'CN2');
    expect(refs(v)).toEqual([di]); expect(v.rows[0]).toMatchObject({ direction: 'in', partner_branch: 'CN1', partner_kho: K1, status_label: 'Chờ nhận' });
    await buoc('ql1', 'huy', nhap); await buoc('ql1', 'huy', di);
  });
  it('lọc chiều và nhóm trạng thái: chờ = nháp, đang chuyển, đang nhận; duyệt = đã nhận đủ; huỷ = huỷ hoặc từ chối', async () => {
    const cho = await lap(), nua = await lap(), xong = await lap(), tu = await lap();
    await buoc('tn2', 'nhan', nua, { lines: [{ line_key: 'a', qty: '1' }] }); await buoc('tn2', 'nhan', xong); await buoc('tn2', 'tu-choi', tu, { reason: 'không đặt' });
    expect(refs(await bc('ql1', { status: 'pending' }))).toEqual([nua, cho]); expect(refs(await bc('ql1', { status: 'approved' }))).toEqual([xong]);
    const huy = await bc('ql1', { status: 'rejected' }); expect(refs(huy)[0]).toBe(tu); expect(huy.rows.every((r) => ['cancelled', 'rejected'].includes(String(r.status)))).toBe(true);
    expect((await bc('ql1', { direction: 'in' })).rows).toEqual([]); expect(refs(await bc('tn2', { direction: 'in', status: 'approved' }, 'CN2'))).toEqual([xong]); expect((await bc('tn2', { direction: 'out' }, 'CN2')).rows).toEqual([]);
  });
  it('khoảng ngày tính cả hai đầu; mỗi trang 50 phiếu, trang vượt quá thì về trang đầu; chi nhánh khác bị chặn', async () => {
    await pgq("SET session_replication_role = replica; UPDATE kiot_chuyen_kho SET doc_date = doc_date - 3 WHERE tenant_id = " + A, [], true);
    expect((await bc('ql1')).rows).toEqual([]); expect((await bc('ql1', { from: day(-3), to: day(-3) })).total).toBe(6); expect((await bc('ql1', { from: day(-2), to: day(0) })).total).toBe(0); expect((await bc('ql1', { from: day(-9), to: day(-4) })).total).toBe(0);
    for (let i = 0; i < 51; i++) await lap({ lines: [{ line_key: 'a', item_id: X, qty: '1' }] });
    const m = await bc('ql1'); expect([m.total, m.pages, m.rows.length, m.totals.qty]).toEqual([51, 2, 50, '50']);
    expect((await bc('ql1', { page: '2' }))).toMatchObject({ total: 51, page: 2, totals: { lines: 1, amount: '100000' } }); expect((await bc('ql1', { page: '9' })).page).toBe(1);
    expect((await k.goi('tn3', 'GET', `${P}/bao-cao?chi_nhanh=CN1`)).statusCode).toBe(403); expect((await bc('tn3', { from: day(-9) }, 'CN3')).rows).toEqual([]);
  });

  it('chi tiết phiếu: giá trị theo giá bán ở kho gửi, khớp báo cáo; chứng từ là đề nghị, phiếu gốc hoặc lập trực tiếp; có dòng chưa có giá thì không báo tổng', async () => {
    const xem = async (ref: string, ten = 'ql1') => { const p = await k.ok(k.goi(ten, 'GET', `${P}/phieu/${ref}`)); return [p.total_amount, p.source]; };
    const Z = await k.hang('ql', `Z${k.RUN}`, K1, '10'); await k.ok(k.goi('ql', 'POST', '/kiot/gia', { item_id: Z, unit: 'Chai', kho: K2, gia: '70000' }));
    const di = await lap({ lines: [{ line_key: 'a', item_id: X, qty: '1.5' }, { line_key: 'b', item_id: Z, qty: '3' }] }), no = (await k.ok(k.goi('ql1', 'GET', `${P}/phieu/${di}`))).transfer_no;
    expect(await xem(di)).toEqual(['450000', { kind: 'direct', no: '' }]); expect(await xem(di, 'tn2')).toEqual(['450000', { kind: 'direct', no: '' }]);
    expect((await bc('ql1')).rows.filter((r) => r.transfer_ref === di).reduce((a, r) => a + Number(r.amount), 0)).toBe(450000);
    await buoc('tn2', 'nhan', di);
    // phiếu trả đi từ kho nhận nên lấy giá của kho nhận
    const tra = await k.ok(k.goi('tn2', 'POST', `${P}/tra`, { transfer_ref: di, lines: [{ line_key: 'b', qty: '1' }], note: 'sai mẫu' }));
    expect(await xem(tra.transfer_ref, 'ql')).toEqual(['70000', { kind: 'return', no }]);
    const dn = await k.ok(k.goi('ql1', 'POST', '/kiot/de-nghi-chuyen', { to_chi_nhanh: 'CN2', lines: [{ line_key: 'a', item_id: X, qty: '2' }] }));
    const duyet = await k.ok(k.goi('ql', 'POST', '/kiot/de-nghi-chuyen/duyet', { request_ref: dn.request_ref }));
    expect(await xem(duyet.transfer.transfer_ref)).toEqual(['200000', { kind: 'request', no: dn.request_no }]);
    const g = await k.ok(k.goi('ql', 'POST', '/catalog/item', { code: `G${k.RUN}`, name: 'Hàng chưa có giá', uom: 'Chai' })), G = String(g.item_id ?? g.id);
    await k.ok(k.goi('ql', 'POST', '/kiot/hang-ban', { item_id: G, tax_code: 'R08' }));
    const chua = await lap({ mode: 'draft', lines: [{ line_key: 'a', item_id: X, qty: '1' }, { line_key: 'b', item_id: G, qty: '1' }] }); expect((await xem(chua))[0]).toBeNull();
    await buoc('ql1', 'huy', chua); await buoc('ql', 'huy', tra.transfer_ref); await buoc('ql', 'huy', duyet.transfer.transfer_ref); await buoc('ql1', 'huy', di);
  });
});
