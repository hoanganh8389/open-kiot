// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-31 07:48 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3 — người lập của dải số theo khuôn máy chủ (user:<id>); so với id trần thì máy không bao giờ nhận dải là của mình nên không bán được khi mất mạng.
// [2026-12-31 07:12 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3 — còn đơn chờ mà máy chưa có gói thì không vào dự phòng; nêu câu máy chủ báo khi đơn gửi mãi chưa được nhận.
// [2026-12-30 06:03 PM Johnny Chu - Chu Hoàng Anh] MM-5, MM-6 — thấy và gửi cả đơn của quầy khác cùng đơn vị trên máy này; báo khi số máy chủ khác số đã in; nhớ phiếu đã gửi để bấm lại không ra phiếu thứ hai.
// [2026-12-28 11:06 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3 — MODEL (không React): điều phối bán dự phòng của một quầy: giữ gói và dải số mới, đổi chế độ, lập đơn vào hàng đợi, gửi bù. Theo open-pos@104b3075:react/src/features/fallback/store.ts.
// [2027-01-01 01:39 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — mở màn bằng bản lưu trên máy thì vào thẳng dự phòng, đơn mang dấu chưa kiểm được người bán.
import type { LocalStore } from '../../core-candidate/local-store';
import type { OutboxStore, Queued } from '../../core-candidate/outbox-store';
import { noAnswer } from '../ask-again';
import type { KeyedCall } from '../http';
import type { Quote, Receipt } from '../sale/api';
import type { ConfirmBody, ServerError } from '../sale/attempt';
import { bundleStore, type Bundle } from './bundle';
import { codePool, type CodeRange, type PoolOwner } from './code-pool';
import { sellOffline, takenBy, usesOf, type OfflineBody } from './local-order';
import { openShop, type LocalShop, type Taken } from './local-shop';
import { noteFailure, noteSuccess, resume, setAllowed, shouldProbe, startMode, trip, turnOff, turnOn, type Mode } from './mode';
import { leftOf, MAX_TRIES, owedOf, replay, type Left, type OfflineSale, type Owed, type SyncReceipt } from './queue';

export interface OfflineRow extends OfflineSale<OfflineBody> { /** Biên nhận đã in: gửi lại đúng khoá thì trả lại đúng tờ này, không lấy số mới. */ receipt: Receipt }
export interface SyncNews { sent: number; review: string[]; /** Đơn máy chủ ghi bằng số khác số đã in trên phiếu khách cầm. */ renumbered: { printed: string; now: string }[] }
/** Đơn còn trên máy này của quầy khác, cùng đơn vị. `denied`: người đang đăng nhập không đứng được quầy đó. */
export interface OtherQuay { quay: string; left: Left; refused: string[]; denied: boolean }
/** Trạng thái cho màn; đối tượng mới mỗi lần đổi. */
export interface OfflineView {
  allowed: boolean; active: boolean; manual: boolean; left: Left; refused: string[]; others: OtherQuay[]; /** Đơn mọi quầy máy chủ có trả lời mà nhiều lần chưa nhận, kèm câu của lần gần nhất; máy vẫn tự gửi lại. */ stuck: string[];
  /** Số phiếu giữ sẵn; `ready` = có dải nên bán được khi mất mạng. */ codes: number; ready: boolean;
  /** Giờ máy chủ xác nhận gói gần nhất; null = chưa có gói. */ syncedAt: string | null; /** Lần hỏi gói gần nhất không được. */ stale: boolean;
  /** Gửi bù dừng vì hết phiên hoặc thiếu quyền. */ login: boolean; sending: boolean; news: SyncNews | null;
}
export interface EngineDeps { call: KeyedCall; kv: LocalStore; outbox: OutboxStore<OfflineRow>; /** Giờ máy chủ. */ now: () => number; newId: () => string; device: string; locks?: LockManager; /** Mở màn bằng bản lưu trên máy, máy chủ chưa xác nhận người đang đăng nhập. */ unverified?: () => boolean }
export interface Place { tenantId: string; userId: string; quay: string }

const NO_LEFT: Left = { waiting: 0, refused: 0, total: '0' };
export const startView: OfflineView = { allowed: false, active: false, manual: false, left: NO_LEFT, refused: [], others: [], stuck: [], codes: 0, ready: false, syncedAt: null, stale: false, login: false, sending: false, news: null };

export { noAnswer };
/** Việc không làm được ngay trên máy. Mã phong bì riêng: ở lần gửi lại, lỗi này không chứng minh máy chủ chưa có đơn nên giỏ vẫn khoá (classify). */
export const localRefusal = (e: unknown): unknown => { const x = e as ServerError; return Object.assign(new Error(x.message), { status: 400, code: 'OFFLINE_LOCAL', details: x.details ?? {} }); };
const NOT_SAVED = 'Máy không ghi được đơn xuống ổ đĩa';
/** Quá hạn giữ khoá của máy chủ thì không ai bấm gửi lại được nữa. */
const KEEP_SENT_MS = 7 * 24 * 3600_000, KEEP_SENT = 500;
const refusal = (code: string, message: string) => localRefusal({ message, details: { code } });

export function offlineEngine(d: EngineDeps) {
  let view = startView, mode: Mode = startMode, at: Place | null = null, shop: LocalShop | null = null, bundle: Bundle | null = null, store: ReturnType<typeof bundleStore> | null = null, rows: Queued<OfflineRow>[] = [];
  /** Trình duyệt không cho dùng IndexedDB: chỉ bán có mạng. */
  let broken = false;
  const denied = new Set<string>(), scopeOf = (p: Place, quay: string) => `${p.tenantId}:${quay}`;
  let keeping: Promise<void> | null = null, sending: Promise<void> | null = null;
  const on = new Set<() => void>(), scope = () => scopeOf(at!, at!.quay), pool = () => codePool(d.kv, `${scope()}:so`, d.now);
  const owner = (): PoolOwner => ({ cashierId: `user:${at!.userId}`, caId: shop?.head.shift?.ca_id ?? null });
  const show = (x: Partial<OfflineView> = {}) => { view = { ...view, allowed: mode.allowed, active: mode.active, manual: mode.manual, ...x }; for (const f of [...on]) f(); };
  const taken = (): Taken => takenBy(rows.map((r) => r.item.body), shop?.head.gift_kho != null);
  const waiting = () => view.left.waiting;
  const adopt = (b: Bundle | null) => { if (b !== bundle) { bundle = b; shop = b && openShop(b); } };
  const refusedOf = (l: Queued<OfflineRow>[]) => l.flatMap((r) => (r.item.refused === undefined ? [] : [`${r.item.no}: ${r.item.refused}`]));
  const stuckOf = (l: Queued<OfflineRow>[]) => l.flatMap((r) => (r.item.refused === undefined && r.item.trouble && r.item.tries >= MAX_TRIES ? [`${r.item.no}: ${r.item.trouble}`] : []));
  async function recount() {
    const mine = at;
    if (!mine) return;
    try {
      const own = scope(), list = await d.outbox.list(own), p = await pool().peek(owner()), others: OtherQuay[] = [], stuck = stuckOf(list);
      for (const s of await d.outbox.scopes(`${mine.tenantId}:`)) { if (s === own) continue; const l = await d.outbox.list(s); stuck.push(...stuckOf(l)); if (l.length) others.push({ quay: s.slice(mine.tenantId.length + 1), left: leftOf(l), refused: refusedOf(l), denied: denied.has(s) }); }
      if (at !== mine) return;
      rows = list; broken = false;
      show({ left: leftOf(rows), refused: refusedOf(rows), others, stuck, codes: p.left, ready: p.ready });
    } catch { broken = true; /* nuot-loi: không đọc được kho thì giữ số đang hiện; bán có mạng không phụ thuộc kho này */ }
  }
  /** Phiếu đã gửi xong, theo khoá. */
  const ledger = (s: string) => {
    type Sent = { key: string; receipt: Receipt; at: number }[];
    return {
      get: async (key: string) => ((await d.kv.get(`${s}:da-gui`)) as Sent | undefined)?.find((x) => x.key === key)?.receipt,
      add: (key: string, receipt: Receipt) => d.kv.update(`${s}:da-gui`, (old) => ({ value: [...((old as Sent | undefined) ?? []).filter((x) => x.key !== key && x.at > d.now() - KEEP_SENT_MS), { key, receipt, at: d.now() }].slice(-KEEP_SENT), result: undefined })),
    };
  };
  const success = () => { mode = noteSuccess(mode, waiting()); show(); };
  /** Màn vừa mở: còn đơn chờ, hoặc mở bằng bản lưu, thì vào thẳng dự phòng. */
  const begin = () => { mode = resume(mode, waiting()); if (d.unverified?.()) mode = trip(mode); };
  /** Chưa có gói trên máy thì bật dự phòng cũng không bán được. */
  const failure = () => { if (shop) { mode = noteFailure(mode); show(); } };

  async function range() {
    const p = pool(), ask = await p.begin(owner(), d.newId());
    if (!ask) return;
    const r = (await d.call('kiot.offline.range', { quay: at!.quay, count: ask.count, device: d.device, return_codes: ask.returnCodes }, { key: ask.key, timeoutMs: 15_000 })) as { range_id: string; codes: string[]; expires_at: string; cashier: { id: string }; ca_id: string | null };
    const got: CodeRange = { id: r.range_id, codes: r.codes, expiresAt: r.expires_at, cashierId: r.cashier.id, caId: r.ca_id };
    await p.finish(ask.key, got);
  }
  async function keepOnce() {
    const mine = at!;
    if (broken) { await recount(); if (broken || at !== mine) return; } // không có chỗ lưu thì tải gói về cũng bỏ
    try {
      const b = await store!.sync((a) => d.call('kiot.offline.bundle', { ...a }, { timeoutMs: 30_000 }), mine.quay, d.now());
      if (at !== mine) return;
      adopt(b);
      success();
      show({ syncedAt: b.confirmedAt, stale: false });
      if (!b.head.require_shift || b.head.shift) await range();
    } catch (e) {
      if (at !== mine) return;
      // Cửa hàng vừa tắt công tắc: thôi bán dự phòng ngay, không chờ tải lại trang.
      if ((e as ServerError)?.details?.code === 'OFFLINE_OFF') { mode = setAllowed(mode, false); show(); } else { show({ stale: true }); if (noAnswer(e)) failure(); }
    }
    await recount();
  }
  /** Đổi người hay đổi quầy giữa chừng thì lấy tiếp cho chỗ mới. */
  async function keepAll() { for (let was: Place | null = null; at && at !== was; ) { was = at; await keepOnce(); } }
  /** Gửi quầy đang đứng trước, rồi các quầy khác của cùng đơn vị trên máy này. Mỗi quầy một khoá gửi riêng. */
  async function pushOnce(all: boolean) {
    const mine = at!, own = scope(), news: SyncNews = { sent: 0, review: [], renumbered: [] };
    let login = false, down = false, answered = false, ownSent = false;
    show({ sending: true });
    for (const s of [own, ...view.others.filter((x) => all || !x.denied).map((x) => scopeOf(mine, x.quay))]) {
      let forbidden = false;
      const send = async (q: Queued<OfflineRow>): Promise<SyncReceipt> => {
        try {
          const r = (await d.call('kiot.offline.submit', { ...q.item.body, seq: q.seq, sent_at: new Date(d.now()).toISOString() }, { timeoutMs: 20_000 })) as { sale_id: string; sale_no?: string; outcome?: string; reasons?: { message: string }[] };
          answered = true;
          // ghi trước khi đơn rời hàng đợi: bấm gửi lại đúng khoá sau đó vẫn ra đúng phiếu này
          if (r?.sale_id) await ledger(s).add(q.key, q.item.receipt).catch(() => undefined); // nuot-loi: đơn đã ở máy chủ, không giữ lại hàng đợi vì máy đầy
          if (r?.sale_no && r.sale_no !== q.item.no) news.renumbered.push({ printed: q.item.no, now: r.sale_no });
          return { sale_id: r?.sale_id, ...(r?.outcome === 'pending_approval' ? { review: (r.reasons ?? []).map((x) => x.message) } : {}) };
        } catch (e) { forbidden = (e as ServerError | null)?.status === 403; throw e; }
      };
      const r = await replay({ store: d.outbox as OutboxStore<OfflineSale<OfflineBody>>, scope: s, send: send as never, retryRefused: all, ...(d.locks ? { locks: d.locks } : {}) });
      news.sent += r.sent; news.review.push(...r.review);
      if (r.sent) { denied.delete(s); if (s === own) ownSent = true; }
      if (r.stop === 'login' && forbidden && s !== own) { denied.add(s); continue; }
      if (r.stop === 'login') { login = true; if (!forbidden) break; }
      if (r.stop === 'down') { down = true; break; }
    }
    if (at !== mine) return;
    await recount();
    const was = view.news;
    show({ sending: false, login, ...(news.sent ? { news: { sent: news.sent + (was?.sent ?? 0), review: [...(was?.review ?? []), ...news.review], renumbered: [...(was?.renumbered ?? []), ...news.renumbered] } } : {}) });
    if (down) failure(); else if (answered) { success(); if (ownSent) void engine.keep(); }
  }

  const engine = {
    view: () => view,
    subscribe(f: () => void) { on.add(f); return () => { on.delete(f); }; },
    shop: () => shop, taken,
    /** Gói đang có trên máy thì dùng ngay, rồi mới hỏi bản mới. */
    async open(p: Place) {
      at = p; denied.clear(); shop = null; bundle = null; rows = []; store = bundleStore(d.kv, scope()); mode = setAllowed(startMode, mode.allowed); show({ ...startView });
      const b = await store.load().catch(() => null);
      if (at !== p) return;
      adopt(b);
      await recount();
      if (shop) begin(); // chưa có gói thì không trả lời thay máy chủ được
      show({ syncedAt: b?.confirmedAt ?? null });
      if (mode.allowed) await engine.keep();
      if (rows.length || view.others.length) await engine.push();
    },
    close() { at = null; shop = null; bundle = null; rows = []; show({ ...startView }); },
    /** Công tắc của cửa hàng. Tắt thì thôi bán dự phòng; đơn đã lập vẫn gửi. */
    allow(v: boolean) { if (v === mode.allowed) return; mode = setAllowed(mode, v); if (v && shop) begin(); show(); if (v && at) void engine.keep(); },
    /** Lấy gói mới, xin thêm số khi còn ít. */
    keep: (): Promise<void> => (!at || !mode.allowed ? Promise.resolve() : (keeping ??= keepAll().finally(() => { keeping = null; }))),
    /** `all`: gửi cả đơn máy chủ đã từ chối (thu ngân bấm). */
    push: (all = false): Promise<void> => (!at || rows.length + view.others.length === 0 ? Promise.resolve() : (sending ??= pushOnce(all).finally(() => { sending = null; if (view.sending) show({ sending: false }); }))),
    /** Thử nối lại khi dự phòng tự bật và không còn đơn chờ. */
    probe: (): Promise<void> => (shouldProbe(mode, waiting()) ? engine.keep() : Promise.resolve()),
    turnOn() { if (shop) { mode = turnOn(mode); show(); } },
    turnOff() { mode = turnOff(mode, waiting()); show(); },
    success, failure, now: d.now,
    trip() { if (shop) { mode = trip(mode); show(); } },
    seen() { show({ news: null }); },
    /** Đơn chưa gửi của một quầy, đọc thẳng từ đĩa: trang Ca bán hỏi cả khi màn bán không mở. */
    owed: async (p: Place, since: string): Promise<Owed> => owedOf(await d.outbox.list(scopeOf(p, p.quay)), since),
    /** Gửi bù ngay cho quầy này, kể cả khi màn bán không mở. */
    async settle(p: Place) { if (!at || at.userId !== p.userId || scope() !== scopeOf(p, p.quay)) await engine.open(p); await engine.push(true); },
    /** Lập đơn trên máy; xong khi đơn đã nằm trên đĩa. Khoá đã có trong hàng đợi thì trả lại biên nhận cũ. */
    async sell(body: ConfirmBody, key: string, shown: Quote): Promise<Receipt> {
      const mine = scope(), had = async () => (await d.outbox.list(mine)).find((r) => r.key === key)?.item.receipt;
      let old: Receipt | undefined;
      // đơn có thể đã gửi xong và rời hàng đợi mà màn chưa kịp nhận biên nhận
      try { old = (await had()) ?? (await ledger(mine).get(key)); } catch { throw refusal('OFFLINE_NOT_SAVED', NOT_SAVED); }
      if (old) return old;
      if (!shop || !bundle) throw refusal('OFFLINE_NO_DATA', 'Máy chưa có danh mục để bán khi mất mạng');
      const now = d.now(), base = { key, body, shown, uses: usesOf(shop, body, shown, now), bundleVersion: bundle.version, now, ...(d.unverified?.() ? { unverified: true } : {}) }, s = shop;
      try { sellOffline(s, { ...base, range: { rangeId: '', code: null } }); } catch (e) { throw localRefusal(e); } // đơn sai luật thì không tốn số phiếu
      const from = await pool().take(owner());
      if (!from) throw refusal('OFFLINE_NO_RANGE', 'Máy chưa giữ số phiếu cho ca này nên chưa bán được khi mất mạng');
      const made = sellOffline(s, { ...base, range: from });
      let added: boolean;
      try { added = await d.outbox.add(mine, key, { v: 1, body: made.body, total: made.body.result.total, soldAt: made.body.created_at, no: made.body.printed_no, tries: 0, receipt: made.receipt }); } catch { throw refusal('OFFLINE_NOT_SAVED', NOT_SAVED); }
      await recount();
      return added ? made.receipt : (await had()) ?? made.receipt;
    },
  };
  return engine;
}
export type OfflineEngine = ReturnType<typeof offlineEngine>;
