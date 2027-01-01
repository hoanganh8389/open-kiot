// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 11:07 AM Johnny Chu - Chu Hoàng Anh] L4-QUY — nạp dữ liệu sổ quỹ két của một chi nhánh: cấu hình sổ, khoản ghi tay, tiền mặt bán / hoàn theo ngày.
//   Bán tiền mặt = tiền TM thực thu của đơn (đã trừ thối) ở các quầy thuộc chi nhánh, trừ đơn huỷ; hoàn = phiếu trả hoàn TM ở quầy thuộc chi nhánh.
// [2026-12-27 11:17 AM Johnny Chu - Chu Hoàng Anh] L4-QUY — ngày của tiền bán / hoàn = ngày lập phiếu thu / chi theo giờ Việt Nam như open-pos (ledger_cash_daily, cash-fund-service.php:530 DATE(created_at));
//   không gửi chi nhánh ⇒ cửa hàng chỉ có một chi nhánh thì lấy chi nhánh đó (open-pos: một site một sổ).
// [2026-12-27 04:06 PM Johnny Chu - Chu Hoàng Anh] L4-QUY-NO — tiền mặt thu nợ khách vào cột doanh thu tiền mặt theo ngày lập phiếu thu, như open-pos@104b3075: khoản thu thêm là phiếu thu loại 7
//   (class-tgs-pos-ajax-order.php:6680, 6688, 6697) và sổ quỹ cộng mọi phiếu thu loại 7 (class-tgs-pos-cash-fund-service.php:580 DATE(created_at), 604 cash_sale_daily). Quầy lập phiếu thu quyết định chi nhánh.
// [2026-12-27 04:20 PM Johnny Chu - Chu Hoàng Anh] L4-QUY-NO — đọc hình thức đang có hiệu lực (kiot_sale_payment_hl, kiot_debt_receipt_hl): khoản sửa từ tiền mặt sang hình thức khác rời sổ quỹ, vẫn thuộc ngày thu gốc
//   như ca đang mở (open-pos class-tgs-pos-ajax-receipt-method.php:394 update, 580 split; sổ quỹ đọc thẳng hình thức đã sửa).
// [2026-12-28 10:41 AM Johnny Chu - Chu Hoàng Anh] L4-QUY-SHIP — tiền ship thu hộ bằng tiền mặt (kiot_sale_ship) nằm trong két nên vào sổ quỹ cùng ngày, cùng chi nhánh với đơn; huỷ đơn thì rời sổ.
import { sql } from 'kysely';
import { AppError, Errors } from '@bizcity/platform/core/errors';
import { capabilitiesOf, fromScaled, SCALE, toScaled, type CutoverState, type ManualEntry } from '@open-kiot/retail-kernel';
import { cutoverAt } from '../ban-hang/cai-dat.js';
import type { Tx } from '../ban-hang/nap.js';

export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
export const money = (s: string) => fromScaled(toScaled(s, SCALE.money), SCALE.money);

/**
 * Chi nhánh của sổ quỹ. Bỏ trống ⇒ chi nhánh duy nhất của các quầy ('' khi quầy không khai chi nhánh); nhiều chi nhánh ⇒ phải chọn.
 * Chi nhánh không có quầy nào ⇒ 404 (tránh mở sổ cho mã gõ nhầm).
 */
export async function fundBranch(tx: Tx, t: string, cn: string | undefined): Promise<string> {
  const { rows } = await sql<{ cn: string }>`SELECT DISTINCT chi_nhanh AS cn FROM kiot_quay WHERE tenant_id = ${t}::bigint ORDER BY 1`.execute(tx);
  if (cn !== undefined) {
    if (cn && !rows.some((r) => r.cn === cn)) throw Errors.notFound(`chi nhánh ${cn}`);
    return cn;
  }
  if (rows.length > 1) throw Errors.validation('Cửa hàng có nhiều chi nhánh: hãy chọn chi nhánh', { code: 'BRANCH_REQUIRED', branches: rows.map((r) => r.cn) });
  return rows[0]?.cn ?? '';
}

/**
 * Một người ghi (ADR-0010): mọi quầy của chi nhánh đang để Open POS ghi ⇒ không ghi sổ quỹ ở Kiot. Trả `post` = Kế toán được nhận chứng từ hay phải giữ.
 */
export async function fundLedger(tx: Tx, t: string, cn: string): Promise<'post' | 'hold'> {
  const { rows } = await sql<{ id: string }>`SELECT id::text FROM kiot_quay WHERE tenant_id = ${t}::bigint AND chi_nhanh = ${cn} AND archived_at IS NULL`.execute(tx);
  const states: CutoverState[] = [];
  for (const id of rows.length ? rows.map((r) => r.id) : [null]) states.push((await cutoverAt(tx as never, t, id)).state);
  const caps = states.map(capabilitiesOf);
  if (!caps.some((c) => c.sell)) {
    throw Errors.conflict('Cửa hàng đang ghi sổ quỹ ở Open POS: Kiot chưa được ghi', { code: 'CUTOVER_NO_SELL', state: states[0] });
  }
  return caps.some((c) => c.post) ? 'post' : 'hold';
}

export interface SoQuy { open_date: string; alert_amount: string; alert_days: number }
/** Sổ của chi nhánh; lần đầu chốt ngày mở sổ = hôm nay (get_open_date, cash-fund-service.php:232). */
export async function openSo(tx: Tx, t: string, cn: string, actor: string): Promise<SoQuy> {
  await sql`INSERT INTO kiot_quy_so (tenant_id, chi_nhanh, open_date, updated_by) VALUES (${t}::bigint, ${cn}, ${today()}::date, ${actor})
    ON CONFLICT (tenant_id, chi_nhanh) DO NOTHING`.execute(tx);
  const r = await sql<SoQuy>`SELECT to_char(open_date, 'YYYY-MM-DD') AS open_date, alert_amount::text, alert_days
    FROM kiot_quy_so WHERE tenant_id = ${t}::bigint AND chi_nhanh = ${cn}`.execute(tx);
  await chanTat(tx, t, cn);
  return { ...r.rows[0]!, alert_amount: money(r.rows[0]!.alert_amount) };
}

/** Sổ đang tắt ⇒ 403 ở mọi đường của sổ quỹ như open-pos@104b3075:includes/class-tgs-pos-quy-rest.php:117 fund_guard; phiếu chuyển tiền không qua đây. */
export async function chanTat(tx: Tx, t: string, cn: string): Promise<void> {
  const r = await sql<{ bat: boolean }>`SELECT bat FROM kiot_quy_so WHERE tenant_id = ${t}::bigint AND chi_nhanh = ${cn}`.execute(tx);
  if (r.rows[0]?.bat === false) throw new AppError('FORBIDDEN', 'Sổ quỹ của chi nhánh đang tắt. Số liệu cũ còn nguyên, bật lại là xem tiếp', 403, { code: 'FUND_OFF', chi_nhanh: cn });
}

// [2027-01-01 07:10 PM Johnny Chu - Chu Hoàng Anh] PT-NO — cho khoang cửa hàng qua cổng
export async function fundOff(tx: Tx, t: string): Promise<ReadonlySet<string>> {
  return new Set((await sql<{ cn: string }>`SELECT chi_nhanh AS cn FROM kiot_quy_so WHERE tenant_id = ${t}::bigint AND NOT bat`.execute(tx)).rows.map((r) => r.cn));
}

export interface Khoan { entry_ref: string; entry_code: string; entry_type: string; direction: string; amount: string; entry_date: string; note: string; created_by: string; created_at: string }
/** Khoản ghi tay còn hiệu lực, cũ → mới. */
export async function loadKhoan(tx: Tx, t: string, cn: string): Promise<Khoan[]> {
  const r = await sql<Omit<Khoan, 'created_at'> & { created_at: Date }>`SELECT entry_ref, entry_code, entry_type, direction, amount::text, to_char(entry_date, 'YYYY-MM-DD') AS entry_date,
           note, created_by, created_at
      FROM kiot_quy_khoan WHERE tenant_id = ${t}::bigint AND chi_nhanh = ${cn} AND deleted_at IS NULL ORDER BY entry_date, id`.execute(tx);
  return r.rows.map((k) => ({ ...k, amount: money(k.amount), created_at: k.created_at.toISOString() }));
}
export const asManual = (ks: readonly Khoan[]): ManualEntry[] => ks.map((k) => ({ date: k.entry_date, type: k.entry_type as ManualEntry['type'], amount: k.amount }));

/** Tiền mặt bán (gồm thu nợ khách, tiền ship thu hộ) và hoàn theo ngày lập (giờ Việt Nam), từ ngày `from`, của các quầy thuộc chi nhánh. */
export async function cashDaily(tx: Tx, t: string, cn: string, from: string): Promise<{ sales: Record<string, string>; refunds: Record<string, string> }> {
  const start = sql`(${from}::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')`;
  const sales = await sql<{ d: string; a: string }>`
    SELECT to_char(x.luc AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS d, sum(x.amount)::text AS a FROM (
      SELECT p.created_at AS luc, p.amount, s.quay_id FROM kiot_sale_payment_hl p JOIN kiot_sale s ON s.id = p.sale_id AND s.tenant_id = p.tenant_id
       WHERE p.tenant_id = ${t}::bigint AND s.sale_status <> 'voided' AND p.method_code = 'TM' AND p.created_at >= ${start}
      UNION ALL
      SELECT n.created_at, n.amount, n.quay_id FROM kiot_debt_receipt_hl n WHERE n.tenant_id = ${t}::bigint AND n.method_code = 'TM' AND n.created_at >= ${start}
      UNION ALL
      SELECT h.created_at, h.amount, s.quay_id FROM kiot_sale_ship h JOIN kiot_sale s ON s.id = h.sale_id AND s.tenant_id = h.tenant_id
       WHERE h.tenant_id = ${t}::bigint AND s.sale_status <> 'voided' AND h.method_code = 'TM' AND h.created_at >= ${start}) x
      JOIN kiot_quay q ON q.id = x.quay_id AND q.tenant_id = ${t}::bigint WHERE q.chi_nhanh = ${cn} GROUP BY 1`.execute(tx);
  const refunds = await sql<{ d: string; a: string }>`
    SELECT to_char(r.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS d, sum(r.total)::text AS a
      FROM kiot_return r JOIN kiot_quay q ON q.id = r.quay_id AND q.tenant_id = r.tenant_id
     WHERE r.tenant_id = ${t}::bigint AND q.chi_nhanh = ${cn} AND r.refund_method = 'TM' AND r.created_at >= ${start} GROUP BY 1`.execute(tx);
  const map = (rows: { d: string; a: string }[]) => Object.fromEntries(rows.map((x) => [x.d, money(x.a)]));
  return { sales: map(sales.rows), refunds: map(refunds.rows) };
}
