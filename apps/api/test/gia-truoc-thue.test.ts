// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 05:05 PM Johnny Chu - Chu Hoàng Anh] P9-GIA — GIA-1: đường ghi giá mới bắt buộc nói rõ loại giá, lưu cả hai số, không đổi số bán; đường cũ sửa giá thì giá trước thuế cũ bị xoá; RLS hai cửa hàng.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { khung, pgq } from './quy-khung.js';

const A = 9781, B = 9782;
let k: Awaited<ReturnType<typeof khung>>;
let X: string, Q: string;
const at = '/kiot/bang-gia';
const put = (body: object, who = 'ql') => k.goi(who, 'POST', at, body);
const gia = async (item: string, kho = '') => (await pgq('SELECT id::text, trim_scale(gia)::text AS gia, trim_scale(gia_truoc_thue)::text AS net, loai_gia, trim_scale(muc_thue)::text AS muc FROM kiot_gia WHERE tenant_id = $1 AND item_id = $2 AND kho = $3', [A, item, kho]))[0]!;
const quote = async (qty = '1') => { const d = await k.ok(k.goi('tn', 'POST', '/kiot/ban-hang/bao-gia', { quay: Q, lines: [{ line_key: '1', item_id: X, qty }] })); return [d.totals.before_tax, d.totals.tax, d.totals.total]; };
const details = (r: Awaited<ReturnType<typeof put>>) => r.json().error?.details?.code;

beforeAll(async () => {
  k = await khung('kiotgt', { ql: { tenant: A, role: 'kiot_quan_ly' }, tn: { tenant: A, role: 'kiot_thu_ngan' }, qlB: { tenant: B, role: 'kiot_quan_ly' } });
  Q = `GT${k.RUN}`;
  await k.quay(A, Q, 'KGT');
  X = await k.hang('ql', `GT${k.RUN}`, 'KGT', '9000');
});
afterAll(() => k?.dong());

describe('P9-GIA ghi giá', () => {
  it('thiếu loại giá, loại lạ, sai số lẻ ⇒ từ chối, bảng giá không đổi', async () => {
    const before = await gia(X);
    const base = { item_id: X, unit: 'Chai', gia: '430000' };
    for (const body of [base, { ...base, loai_gia: '' }, { ...base, loai_gia: 'gross' }, { ...base, loai_gia: null }, { ...base, loai_gia: 'gom_thue', gia: '1.12345' }, { ...base, loai_gia: 'truoc_thue', gia: '1.1234567' }, { ...base, loai_gia: 'truoc_thue', gia: '-1' }, { ...base, loai_gia: 'truoc_thue', gia: 1000 }]) {
      const r = await put(body);
      expect(r.statusCode, JSON.stringify(body) + r.body).toBe(400);
    }
    expect(await gia(X)).toEqual(before);
  });
  it('gõ giá đã gồm thuế: quy về trước thuế, lưu cả hai, bán đúng 430.000 = 398.148 + 31.852', async () => {
    const d = await k.ok(put({ item_id: X, unit: 'Chai', loai_gia: 'gom_thue', gia: '430000' }));
    expect(d).toMatchObject({ loai_gia: 'gom_thue', gia_gom_thue: '430000', gia_truoc_thue: '398148.148148', tax_code: 'R08', muc_thue: '8' });
    expect(['8', '10']).toContain(d.muc_thue_hom_nay);
    expect(await gia(X)).toMatchObject({ gia: '430000', net: '398148.148148', loai_gia: 'gom_thue', muc: '8' });
    expect(await quote()).toEqual(['398148', '31852', '430000']);
  });
  it('gõ giá trước thuế: ra cùng số bán; ghi lại thì sửa đúng dòng đó, không thêm dòng', async () => {
    const id = (await gia(X)).id;
    await k.ok(put({ item_id: X, unit: 'Chai', loai_gia: 'truoc_thue', gia: '398148.148148' }));
    expect(await gia(X)).toEqual({ id, gia: '430000', net: '398148.148148', loai_gia: 'truoc_thue', muc: '8' });
    expect(await quote()).toEqual(['398148', '31852', '430000']);
    expect(await quote('5000')).toEqual(['1990740741', '159259259', '2150000000']);
  });
  it('lịch sử giá giữ cả giá trước thuế', async () => {
    const h = await pgq('SELECT trim_scale(gia)::text AS gia, trim_scale(gia_truoc_thue)::text AS net, loai_gia FROM kiot_gia_luu WHERE tenant_id = $1 AND item_id = $2 ORDER BY id DESC LIMIT 2', [A, X]);
    expect(h).toEqual([{ gia: '430000', net: '398148.148148', loai_gia: 'truoc_thue' }, { gia: '430000', net: '398148.148148', loai_gia: 'gom_thue' }]);
  });
  it('đường cũ đổi giá gồm thuế ⇒ giá trước thuế cũ bị xoá, không suy; ghi trùng giá cũ thì giữ', async () => {
    const { id } = await gia(X);
    await k.ok(k.goi('ql', 'PATCH' as 'PUT', `/kiot/gia/${id}`, { gia: '430000' }));
    expect((await gia(X)).net).toBe('398148.148148');
    await k.ok(k.goi('ql', 'PATCH' as 'PUT', `/kiot/gia/${id}`, { gia: '440000' }));
    expect(await gia(X)).toEqual({ id, gia: '440000', net: null, loai_gia: null, muc: null });
    expect((await quote())[2]).toBe('440000');
  });
  it('CSDL từ chối hai giá không khớp nhau và dòng thiếu một trong ba cột', async () => {
    const set = (s: string) => pgq(`UPDATE kiot_gia SET ${s} WHERE tenant_id = $1 AND item_id = $2`, [A, X]);
    await expect(set("gia = 110000, gia_truoc_thue = 100000, loai_gia = 'truoc_thue', muc_thue = 8")).rejects.toThrow(/kiot_gia_truoc_thue_khop/);
    await expect(set('gia = 108000, gia_truoc_thue = 100000, muc_thue = 8')).rejects.toThrow(/kiot_gia_truoc_thue_khop/);
  });
  it('không chịu thuế: hai giá bằng nhau; chưa khai loại thuế, ĐVT lạ, mặt hàng lạ ⇒ từ chối', async () => {
    const r = await k.ok(k.goi('ql', 'POST', '/catalog/item', { code: `KC${k.RUN}`, name: 'Rau', uom: 'Bó' })), id = String(r.item_id ?? r.id), body = { item_id: id, unit: 'Bó', loai_gia: 'truoc_thue', gia: '12000' };
    expect(details(await put(body))).toBe('TAX_CODE_MISSING');
    await k.ok(k.goi('ql', 'POST', '/kiot/hang-ban', { item_id: id, tax_code: 'KCT' }));
    expect(await k.ok(put(body))).toMatchObject({ gia_truoc_thue: '12000', gia_gom_thue: '12000', muc_thue: 'KCT', muc_thue_hom_nay: 'KCT' });
    expect(details(await put({ ...body, unit: 'Tạ' }))).toBe('UNIT_INVALID');
    expect(details(await put({ ...body, item_id: '01JDZ5K8Q2V3X4Y5Z6A7B8C9D0' }))).toBe('ITEM_UNKNOWN');
  });
  it('thu ngân không ghi được giá', async () => {
    expect((await put({ item_id: X, unit: 'Chai', loai_gia: 'gom_thue', gia: '1' }, 'tn')).statusCode).toBe(403);
  });
});

describe('P9-GIA cách ly hai cửa hàng (vai kiot_app)', () => {
  it('cửa hàng B không ghi giá cho mặt hàng của A; không thấy, không sửa được giá trước thuế và lịch sử của A', async () => {
    await k.ok(put({ item_id: X, unit: 'Chai', loai_gia: 'gom_thue', gia: '430000' }));
    expect(details(await put({ item_id: X, unit: 'Chai', loai_gia: 'gom_thue', gia: '1' }, 'qlB'))).toBe('ITEM_UNKNOWN');
    const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await c.connect();
    try {
      for (const [t, n] of [[A, true], [B, false]] as const) {
        await c.query('BEGIN'); await c.query('SET LOCAL ROLE kiot_app'); await c.query("SELECT set_config('bizcity.tenant_id', $1, true)", [String(t)]);
        for (const table of ['kiot_gia', 'kiot_gia_luu']) expect((await c.query(`SELECT count(*)::int AS n FROM ${table} WHERE item_id = $1 AND gia_truoc_thue IS NOT NULL`, [X])).rows[0].n > 0, `${table} ${t}`).toBe(n);
        expect((await c.query("UPDATE kiot_gia SET gia = 108, gia_truoc_thue = 100, loai_gia = 'truoc_thue', muc_thue = 8 WHERE item_id = $1", [X])).rowCount).toBe(n ? 1 : 0);
        if (!n) await expect(c.query("INSERT INTO kiot_gia (tenant_id, item_id, unit, kho, gia) VALUES ($1, $2, 'Chai', 'KB', 1)", [A, X])).rejects.toThrow(/row-level security/);
        await c.query('ROLLBACK');
      }
    } finally { await c.end(); }
    expect((await gia(X)).net).toBe('398148.148148');
  });
});
