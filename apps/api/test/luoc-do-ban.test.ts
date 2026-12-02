// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-02 12:45 AM Johnny Chu - Chu Hoàng Anh] P2-5 — lược đồ bán trên PostgreSQL thật: ràng buộc tiền / SL ở tầng CSDL, sổ chỉ thêm (trigger), RLS dưới vai kiot_app,
//   loại chứng từ kiot.sale (phản chiếu) + quyền theo loại. Lõi coi "chưa đặt bizcity.tenant_id" là thấy mọi dòng ⇒ test RLS luôn đặt đơn vị rõ ràng.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://kiot:kiot-dev@127.0.0.1:55530/kiot_test';
if (!/test/.test(new URL(url).pathname)) throw new Error(`Từ chối chạy test trên CSDL không phải test: ${url}`);
process.env.DATABASE_URL = url;
process.env.KIOT_APP_ROLE = 'kiot_app';
process.env.JWT_SECRET ??= 'kiot-test-secret-khong-dung-o-ban-that';

const A = 9301, B = 9302;
const ITEM = '01JDZ5K8Q2V3X4Y5Z6A7B8C9D0';
const RUN = Date.now().toString(36).toUpperCase().padStart(8, '0').slice(-8);
const ulid = (n: number) => `01JDZ${RUN}${String(n).padStart(13, '0')}`.replace(/[ILOU]/g, '0');
let c: pg.Client;
let quay: number;

const sql = (text: string, v: unknown[] = []) => c.query(text, v);
async function expectSqlError(text: string, v: unknown[], re: RegExp) {
  await sql('SAVEPOINT t');
  await expect(sql(text, v)).rejects.toThrow(re);
  await sql('ROLLBACK TO SAVEPOINT t');
}
async function newSale(n: number, tenant = A): Promise<number> {
  const r = await sql(`INSERT INTO kiot_sale (tenant_id, doc_ref, sale_no, quay_id, business_date, payment_status, before_tax, tax, total, paid_total, created_by)
    VALUES ($1, $2, $3, $4, '2026-12-02', 'paid', 398148, 31852, 430000, 430000, 'test') RETURNING id`, [tenant, `kiot.sale:${ulid(n)}`, `HD-${RUN}-${n}`, quay]);
  return r.rows[0].id;
}
const LINE = `INSERT INTO kiot_sale_line (tenant_id, sale_id, line_key, item_id, name, unit, unit_qty, unit_ratio, qty_base, unit_price_gross, tax_code, gross, net, tax, is_gift)
  VALUES ($1, $2, $3, $4, 'Sữa bột 400g', 'Lon', $5, $6, $7, 430000, 'R08', $8, $9, $10, $11) RETURNING id`;

beforeAll(async () => {
  const { migrateInstance } = await import('../src/migrate.js');
  await migrateInstance(() => {});
  c = new pg.Client({ connectionString: url });
  await c.connect();
  for (const id of [A, B]) await sql('INSERT INTO tenants (id, code, name) VALUES ($1, $2, $2) ON CONFLICT (id) DO NOTHING', [id, `ban-test-${id}`]);
  quay = (await sql(`INSERT INTO kiot_quay (tenant_id, code, name, created_by) VALUES ($1, $2, 'Quầy test', 'test') RETURNING id`, [A, `T${RUN}`])).rows[0].id;
  await sql('BEGIN');
});

afterAll(async () => {
  await sql('ROLLBACK').catch(() => {});
  await c?.end();
});

describe('P2-5 lược đồ bán — ràng buộc ở CSDL', () => {
  let sale: number;

  it('đơn hợp lệ (ví dụ vàng 430.000 = 398.148 + 31.852): đầu + dòng + thanh toán + chuyển động', async () => {
    sale = await newSale(1);
    await sql(LINE, [A, sale, '1', ITEM, '1', '1', '1', 430000, 398148, 31852, false]);
    await sql(`INSERT INTO kiot_sale_payment (tenant_id, sale_id, method_code, amount, tendered) VALUES ($1, $2, 'TM', 230000, 250000), ($1, $2, 'QR', 200000, NULL)`, [A, sale]);
    await sql(`INSERT INTO kiot_stock_move (tenant_id, item_id, kho, qty_base, reason, source_doc_ref, source_line_key, created_by) VALUES ($1, $2, 'KHO1', -1, 'sale', $3, '1', 'test')`, [A, ITEM, `kiot.sale:${ulid(1)}`]);
  });

  it('SL quy đổi phải = SL bán × tỉ lệ (2 lốc × 6 ≠ 10)', () =>
    expectSqlError(LINE, [A, sale, '2', ITEM, '2', '6', '10', 0, 0, 0, true], /kiot_sale_line_qty/));

  it('trước thuế + thuế phải = thành tiền', () =>
    expectSqlError(LINE, [A, sale, '3', ITEM, '1', '1', '1', 430000, 398148, 31851, false], /kiot_sale_line_money/));

  it('dòng quà phải 0 đồng', () =>
    expectSqlError(LINE, [A, sale, '4', ITEM, '1', '1', '1', 1000, 926, 74, true], /kiot_sale_line_gift/));

  it('đầu đơn: trước thuế + thuế phải = tổng', () =>
    expectSqlError(`INSERT INTO kiot_sale (tenant_id, doc_ref, sale_no, quay_id, business_date, payment_status, before_tax, tax, total, created_by)
      VALUES ($1, $2, 'HD-SAI', $3, '2026-12-02', 'paid', 100, 8, 109, 'test')`, [A, `kiot.sale:${ulid(9)}`, quay], /kiot_sale_totals/));

  it('thanh toán phải > 0; mã phương thức theo danh mục', async () => {
    await expectSqlError(`INSERT INTO kiot_sale_payment (tenant_id, sale_id, method_code, amount) VALUES ($1, $2, 'TM', 0)`, [A, sale], /check/i);
    await expectSqlError(`INSERT INTO kiot_sale_payment (tenant_id, sale_id, method_code, amount) VALUES ($1, $2, 'tiền mặt', 1)`, [A, sale], /check/i);
  });

  it('dòng / thanh toán / chuyển động kho CHỈ THÊM: sửa hay xoá đều bị chặn', async () => {
    await expectSqlError('UPDATE kiot_sale_line SET gross = gross WHERE sale_id = $1', [sale], /chỉ thêm/);
    await expectSqlError('DELETE FROM kiot_sale_payment WHERE sale_id = $1', [sale], /chỉ thêm/);
    await expectSqlError('UPDATE kiot_stock_move SET qty_base = -2 WHERE tenant_id = $1', [A], /chỉ thêm/);
  });

  it('chuyển động kho không ghi trùng cho cùng chứng từ + dòng + lý do (gửi lại không trừ kho hai lần)', () =>
    expectSqlError(`INSERT INTO kiot_stock_move (tenant_id, item_id, kho, qty_base, reason, source_doc_ref, source_line_key, created_by) VALUES ($1, $2, 'KHO1', -1, 'sale', $3, '1', 'test')`,
      [A, ITEM, `kiot.sale:${ulid(1)}`], /duplicate key|unique/i));

  it('đầu đơn được đổi trạng thái (huỷ, trạng thái kế toán), không đụng dòng', async () => {
    await sql(`UPDATE kiot_sale SET sale_status = 'voided', accounting_status = 'queued' WHERE id = $1`, [sale]);
    expect((await sql('SELECT sale_status FROM kiot_sale WHERE id = $1', [sale])).rows[0].sale_status).toBe('voided');
  });

  it('RLS dưới vai kiot_app: cửa hàng B không thấy đơn của A, không ghi được dòng mang tenant A', async () => {
    await sql('SET LOCAL ROLE kiot_app');
    await sql(`SELECT set_config('bizcity.tenant_id', $1, true)`, [String(B)]);
    expect((await sql('SELECT count(*)::int AS n FROM kiot_sale WHERE id = $1', [sale])).rows[0].n).toBe(0);
    expect((await sql('SELECT count(*)::int AS n FROM kiot_sale_line WHERE sale_id = $1', [sale])).rows[0].n).toBe(0);
    await expectSqlError(LINE, [A, sale, '5', ITEM, '1', '1', '1', 0, 0, 0, true], /row-level security/i);
    await sql(`SELECT set_config('bizcity.tenant_id', $1, true)`, [String(A)]);
    expect((await sql('SELECT count(*)::int AS n FROM kiot_sale WHERE id = $1', [sale])).rows[0].n).toBe(1);
    await sql('RESET ROLE');
  });
});

describe('P2-5 loại chứng từ kiot.sale', () => {
  it('đăng ký chế độ phản chiếu + quyền theo loại; doc_ref đúng khuôn SPINE', async () => {
    await import('../src/authz.js');
    const { SALE_DOC_TYPE, saleDocRef } = await import('@open-kiot/module-ban-hang');
    const { documentType } = await import('@bizcity/platform/core/document-spine');
    const { documentPermissionOf } = await import('@bizcity/platform/core/auth');
    expect(documentType(SALE_DOC_TYPE).mirror?.statuses).toMatchObject({ confirmed: 'done', voided: 'cancelled' });
    expect(documentPermissionOf(SALE_DOC_TYPE, 'create')).toBe('kiot:ban-hang-lap');
    expect(documentPermissionOf(SALE_DOC_TYPE, 'cancel')).toBe('kiot:don-huy');
    expect(saleDocRef(ITEM)).toBe(`kiot.sale:${ITEM}`);
    expect(() => saleDocRef('khong-phai-ulid')).toThrow();
  });
});
