// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-27 05:17 PM Johnny Chu - Chu Hoàng Anh] P5-HDDT-MC — một lượt phát hành: nhận việc → gọi nhà cung cấp NGOÀI giao dịch → chốt. Lần trước chưa rõ kết quả thì tra theo mã giao dịch trước; có rồi thì lấy số đó, không phát hành thêm.
import { sql } from 'kysely';
import { eachSite } from '@bizcity/platform/core/events';
import { currentRequest, withRequestContext } from '@bizcity/platform/core/request-context';
import { anyMovedToZ } from '../ban-hang/bill-z.js';
import type { Tx } from '../ban-hang/nap.js';
import { queueBill } from '../bao-zalo/gui.js';
import { bookClosed } from '../khoa-so/chan.js';
import { mayPost } from '../ke-toan/duoc-ghi.js';
import { claim, dueTenants, markIssuing, nextOf, settle, writeLog, type Claimed, type Result } from './ghi.js';
import { inTx } from './ngu-canh.js';
import { validEmail } from '@open-kiot/retail-kernel';
import { CALL_TIMEOUT_MS, defaultProvider, InvoiceRejected, within, type InvoiceProvider, type ProviderFactory } from './nha-cung-cap.js';
import { mailOut, mailTenants, sendMails } from './thu.js';
import { acrossShops, DUE_WORK } from '../moi-cua-hang.js';
import { issuerOf, STALE_Z } from './xem-truoc.js';

export { CALL_TIMEOUT_MS };
const BATCH = 20;
const bounded = (p: InvoiceProvider, ms: number): InvoiceProvider => ({ name: p.name, simulated: p.simulated, find: (x) => within(ms, p.find(x)), findByNo: (x) => within(ms, p.findByNo(x)), issue: (x) => within(ms, p.issue(x)), sendTax: (x) => within(ms, p.sendTax(x)), pdf: (x) => within(ms, p.pdf(x)), email: (x, to) => within(ms, p.email(x, to)) });
const say = (e: unknown) => (e instanceof Error ? e.message : String(e));
const failure = (e: unknown): Result => (e instanceof InvoiceRejected ? { kind: 'rejected', code: e.code, message: e.message } : { kind: 'unknown', message: say(e) });

// [2026-12-27 09:59 PM Johnny Chu - Chu Hoàng Anh] P5-KSO
/** Khoá sổ sau lúc bấm gửi thì không gửi nữa, như hệ cũ xét ở đúng chỗ gọi đi. Hoá đơn đã có số thì số vẫn giữ, chỉ dừng bước gửi cơ quan thuế. */
const closedStop = (tenantId: string, c: Claimed, state: 'issue_error' | 'cqt_error'): Promise<Result | null> => inTx(async (tx) => {
  const message = await bookClosed(tx, tenantId, { einvoice: c.id });
  return message === null ? null : { kind: 'stopped', state, code: 'BOOK_CLOSED', message };
});
// [2027-01-01 12:17 PM Johnny Chu - Chu Hoàng Anh] L2-GUI-LAI-Z
/** Dòng của bản sắp gửi đã sang bill Z sau lúc lập: dừng để người lập gửi lại từ các dòng còn phải khai. Hoá đơn điều chỉnh đi theo phiếu trả nên không xét. */
async function movedToZ(tx: Tx, tenantId: string, c: Claimed): Promise<boolean> {
  if (c.adjusts) return false;
  const sale = (await sql<{ id: string }>`SELECT sale_id::text AS id FROM kiot_einvoice WHERE tenant_id = ${tenantId}::bigint AND id = ${c.id}::bigint`.execute(tx)).rows[0];
  return sale !== undefined && anyMovedToZ(tx, tenantId, sale.id, c.lines.map((l) => l.line_key));
}
/** Lúc sắp phát hành mà cửa hàng đã giao việc cho Kế toán, tắt hoá đơn, hoặc quầy không còn ghi sổ ở Kiot thì dừng: hai nơi không cùng phát hành một đơn. */
const stopReason = (tenantId: string, c: Claimed): Promise<Result | null> => inTx(async (tx) => {
  const issuer = await issuerOf(tx, tenantId);
  if (issuer === 'accounting') return { kind: 'stopped', state: c.adjusts ? 'issue_error' : 'accounting', message: 'Cửa hàng đã giao Kế toán phát hành hoá đơn' };
  if (issuer !== 'kiot') return { kind: 'stopped', state: 'issue_error', message: 'Cửa hàng đã tắt phát hành hoá đơn' };
  if (!(await mayPost(tx, tenantId, { quayId: c.quay_id }))) return { kind: 'stopped', state: 'issue_error', message: 'Quầy không ghi sổ ở Kiot lúc này' };
  if (await movedToZ(tx, tenantId, c)) return { kind: 'stopped', state: 'issue_error', ...STALE_Z };
  return null;
});

async function issueStep(tenantId: string, c: Claimed, p: InvoiceProvider): Promise<{ step: 'lookup' | 'issue'; r: Result } | null> {
  if (c.uncertain) {
    try {
      const inv = await p.find(c.txn_id);
      if (inv) return { step: 'lookup', r: { kind: 'issued', inv } };
    } catch (e) { return { step: 'lookup', r: { kind: 'unknown', message: say(e) } }; }
  }
  const stop = await closedStop(tenantId, c, 'issue_error') ?? await stopReason(tenantId, c);
  if (stop) return { step: 'issue', r: stop };
  if (!(await inTx((tx) => markIssuing(tx, c)))) return null;
  try {
    return { step: 'issue', r: { kind: 'issued', inv: await p.issue({ txnId: c.txn_id, docNo: c.doc_no, buyer: c.buyer, lines: c.lines, net: c.net, tax: c.tax, gross: c.gross, ...(c.adjusts ? { adjusts: c.adjusts } : {}) }) } };
  } catch (e) { return { step: 'issue', r: failure(e) }; }
}

/** Chỉ tra, không phát hành: theo mã giao dịch của đơn, hoặc theo số người dùng đưa rồi gắn vào đơn (hoá đơn đã lập trên trang của nhà cung cấp). */
async function searchStep(tenantId: string, c: Claimed, p: InvoiceProvider): Promise<{ step: 'lookup'; r: Result }> {
  const missing = (message: string): Result => ({ kind: 'rejected', code: 'INVOICE_NOT_FOUND', message });
  try {
    if (c.task === 'lookup') {
      const inv = await p.find(c.txn_id);
      return { step: 'lookup', r: inv ? { kind: 'issued', inv } : missing('Nhà cung cấp chưa có hoá đơn của chứng từ này') };
    }
    const got = await p.findByNo(c.attach_no);
    if (!got) return { step: 'lookup', r: missing(`Không tìm thấy hoá đơn ${c.attach_no} ở nhà cung cấp`) };
    const diff = Number(got.gross) !== Number(c.gross);
    return { step: 'lookup', r: { kind: 'issued', inv: { invoiceNo: got.invoiceNo, invoiceDate: got.invoiceDate, taxAccepted: true }, ...(diff ? { warn: `Tổng tiền trên hoá đơn ${got.invoiceNo} là ${Number(got.gross)}, khác đơn là ${Number(c.gross)}` } : {}) } };
  } catch (e) { return { step: 'lookup', r: { kind: 'unknown', message: say(e) } }; }
}

// [2026-12-27 08:47 PM Johnny Chu - Chu Hoàng Anh] P5-HDDT-GK
/** Hoá đơn bán vừa xong thì tự gửi cho khách, email trống thì thôi. Thư hỏng không đổi trạng thái hoá đơn; tiến trình chết đúng lúc này thì thư không đi, người bán gửi tay ở hộp hoá đơn. */
async function mailBuyer(tenantId: string, c: Claimed, invoiceNo: string, p: InvoiceProvider): Promise<void> {
  const to = (c.buyer.email ?? '').trim();
  if (c.task !== 'issue' || c.adjusts || !validEmail(to)) return;
  const r = await mailOut(p, invoiceNo, [to]);
  await inTx((tx) => writeLog(tx, tenantId, c.id, { step: 'email', ...r }));
}

/** 'stop': nhà cung cấp không trả lời, việc còn lại để lượt sau, không giữ vòng nền của cửa hàng khác. */
async function runOne(tenantId: string, p: InvoiceProvider): Promise<'next' | 'stop' | 'empty'> {
  const c = await inTx((tx) => claim(tx, tenantId));
  if (!c) return 'empty';
  const done = c.next_step === 'cqt'
    ? { step: 'cqt' as const, r: await closedStop(tenantId, c, 'cqt_error') ?? await p.sendTax(c.txn_id).then((): Result => ({ kind: 'tax_accepted' }), failure) }
    : c.task === 'issue' ? await issueStep(tenantId, c, p) : await searchStep(tenantId, c, p);
  if (!done) return 'next';
  const kept = await inTx(async (tx) => {
    const n = await settle(tx, tenantId, c, nextOf(c, done.r));
    if (n) await writeLog(tx, tenantId, c.id, { step: done.step, outcome: n.code === 'INVOICE_NO_USED' ? 'rejected' : done.r.kind, code: n.code ?? '', message: n.message || (n.inv?.invoiceNo ?? '') });
    // [2026-12-28 07:18 PM Johnny Chu - Chu Hoàng Anh] L2-BAO-ZALO — lượt gửi thuế đã ngã ngũ, thành công hay lỗi, thì báo kế toán
    if (n && c.task === 'issue' && !c.adjusts && (n.state === 'done' || n.state === 'issue_error' || n.state === 'cqt_error')) await queueBill(tx, tenantId, c.id, 'sent');
    return n;
  });
  if (kept?.state === 'done') await mailBuyer(tenantId, c, kept.inv?.invoiceNo ?? c.invoice_no, p);
  return done.r.kind === 'unknown' ? 'stop' : 'next';
}

async function withProvider(tenantId: string, makeProvider: ProviderFactory, timeoutMs: number, work: (p: InvoiceProvider) => Promise<number>): Promise<number> {
  const siteId = currentRequest()?.siteId, id = `kiot-hoa-don-${tenantId}-${Date.now()}`;
  return withRequestContext({ requestId: id, correlationId: id, tenantId, ...(siteId ? { siteId } : {}) }, async () => { const raw = makeProvider(tenantId); return raw ? work(bounded(raw, timeoutMs)) : 0; });
}
/** Xử lý các hoá đơn đến hạn của một cửa hàng, cũ trước. Trả số lượt đã chạy. */
export const issueDue = (tenantId: string, makeProvider: ProviderFactory = defaultProvider, timeoutMs = CALL_TIMEOUT_MS): Promise<number> => withProvider(tenantId, makeProvider, timeoutMs, async (p) => {
  let n = 0;
  for (let go = true; go && n < BATCH;) {
    const r = await runOne(tenantId, p);
    if (r !== 'empty') n++;
    go = r === 'next';
  }
  return n;
});
/** Gửi các thư người bán đã bấm của một cửa hàng. Trả số thư đã xử lý. */
export const mailDue = (tenantId: string, makeProvider: ProviderFactory = defaultProvider, timeoutMs = CALL_TIMEOUT_MS): Promise<number> => withProvider(tenantId, makeProvider, timeoutMs, (p) => sendMails(tenantId, p));

/** Một vòng của một site: các cửa hàng đến hạn chạy cùng lúc, cửa hàng này hỏng hay treo không chặn cửa hàng khác. */
export async function issueRound(makeProvider: ProviderFactory = defaultProvider, timeoutMs = CALL_TIMEOUT_MS): Promise<void> {
  // [2026-12-29 05:02 AM Johnny Chu - Chu Hoàng Anh] CORE-0.9.18 — tìm cửa hàng có hoá đơn / thư chờ
  const errors: unknown[] = [], { invoices, mails } = await acrossShops(DUE_WORK, async (tx) => ({ invoices: await dueTenants(tx), mails: await mailTenants(tx) }));
  const each = (ts: string[], work: typeof issueDue) => ts.slice(0, 5).map((t) => work(t, makeProvider, timeoutMs).catch((e: unknown) => { errors.push(e); }));
  await Promise.all([...each(invoices, issueDue), ...each(mails, mailDue)]);
  if (errors.length) throw errors[0];
}

/** Vòng nền của runner lõi (server.ts › loops). */
export const einvoiceLoop = {
  name: 'kiot.einvoice',
  everyMs: 3_000,
  run: (onSiteError: (siteId: string, err: unknown) => void): Promise<void> => eachSite(() => issueRound(), onSiteError),
};
