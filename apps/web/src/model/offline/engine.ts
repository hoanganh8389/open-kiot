// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:06 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3 — MODEL (không React): điều phối bán dự phòng của một quầy: giữ gói và dải số mới, đổi chế độ, lập đơn vào hàng đợi, gửi bù. Theo open-pos@104b3075:react/src/features/fallback/store.ts.
// [2026-12-28 11:31 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-4 — nhiều trang dùng chung một bộ điều phối theo chỗ đang hiện.
import type { LocalStore } from '../../core-candidate/local-store';
import type { OutboxStore, Queued } from '../../core-candidate/outbox-store';
import type { KeyedCall } from '../http';
import type { Quote, Receipt } from '../sale/api';
import type { ConfirmBody, ServerError } from '../sale/attempt';
import { bundleStore, type Bundle } from './bundle';
import { codePool, type CodeRange, type PoolOwner } from './code-pool';
import { sellOffline, takenBy, usesOf, type OfflineBody } from './local-order';
import { openShop, type LocalShop, type Taken } from './local-shop';
import { noteFailure, noteSuccess, resume, setAllowed, shouldProbe, startMode, trip, turnOff, turnOn, type Mode } from './mode';
import { leftOf, replay, type Left, type OfflineSale, type SyncReceipt } from './queue';

export interface OfflineRow extends OfflineSale<OfflineBody> { /** Biên nhận đã in: gửi lại đúng khoá thì trả lại đúng tờ này, không lấy số mới. */ receipt: Receipt }
export interface SyncNews { sent: number; review: string[] }
/** Trạng thái cho màn; đối tượng mới mỗi lần đổi. */
export interface OfflineView {
  allowed: boolean; active: boolean; manual: boolean; left: Left; refused: string[];
  /** Số phiếu giữ sẵn; `ready` = có dải nên bán được khi mất mạng. */ codes: number; ready: boolean;
  /** Giờ máy chủ xác nhận gói gần nhất; null = chưa có gói. */ syncedAt: string | null; /** Lần hỏi gói gần nhất không được. */ stale: boolean;
  /** Gửi bù dừng vì hết phiên hoặc thiếu quyền. */ login: boolean; sending: boolean; news: SyncNews | null;
}
export interface EngineDeps { call: KeyedCall; kv: LocalStore; outbox: OutboxStore<OfflineRow>; /** Giờ máy chủ. */ now: () => number; newId: () => string; device: string; locks?: LockManager }
export interface Place { tenantId: string; userId: string; quay: string }

const NO_LEFT: Left = { waiting: 0, refused: 0, total: '0' };
export const startView: OfflineView = { allowed: false, active: false, manual: false, left: NO_LEFT, refused: [], codes: 0, ready: false, syncedAt: null, stale: false, login: false, sending: false, news: null };

/** Máy chủ không trả lời được, khác với trả lời là không. */
export function noAnswer(e: unknown): boolean {
  const s = ((e ?? {}) as ServerError).status ?? 0;
  return s < 400 || s >= 500 || s === 408;
}
/** Việc không làm được ngay trên máy. Mã phong bì riêng: ở lần gửi lại, lỗi này không chứng minh máy chủ chưa có đơn nên giỏ vẫn khoá (classify). */
export const localRefusal = (e: unknown): unknown => { const x = e as ServerError; return Object.assign(new Error(x.message), { status: 400, code: 'OFFLINE_LOCAL', details: x.details ?? {} }); };
const refusal = (code: string, message: string) => localRefusal({ message, details: { code } });

export function offlineEngine(d: EngineDeps) {
  let view = startView, mode: Mode = startMode, at: Place | null = null, shop: LocalShop | null = null, bundle: Bundle | null = null, store: ReturnType<typeof bundleStore> | null = null, rows: Queued<OfflineRow>[] = [];
  const places: Place[] = [], keyOf = (p: Place) => `${p.tenantId}:${p.userId}:${p.quay}`;
  let keeping: Promise<void> | null = null, sending: Promise<void> | null = null;
  const on = new Set<() => void>(), scope = () => `${at!.tenantId}:${at!.quay}`, pool = () => codePool(d.kv, `${scope()}:so`, d.now);
  const owner = (): PoolOwner => ({ cashierId: at!.userId, caId: shop?.head.shift?.ca_id ?? null });
  const show = (x: Partial<OfflineView> = {}) => { view = { ...view, allowed: mode.allowed, active: mode.active, manual: mode.manual, ...x }; for (const f of [...on]) f(); };
  const taken = (): Taken => takenBy(rows.map((r) => r.item.body), shop?.head.gift_kho != null);
  const waiting = () => view.left.waiting;
  const adopt = (b: Bundle | null) => { if (b !== bundle) { bundle = b; shop = b && openShop(b); } };
  async function recount() {
    rows = at ? await d.outbox.list(scope()) : [];
    const p = at ? await pool().peek(owner()) : { left: 0, ready: false };
    show({ left: leftOf(rows), refused: rows.flatMap((r) => (r.item.refused === undefined ? [] : [`${r.item.no}: ${r.item.refused}`])), codes: p.left, ready: p.ready });
  }
  const success = () => { mode = noteSuccess(mode, waiting()); show(); };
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
  async function pushOnce(all: boolean) {
    const mine = at!;
    show({ sending: true });
    const send = async (q: Queued<OfflineRow>): Promise<SyncReceipt> => {
      const r = (await d.call('kiot.offline.submit', { ...q.item.body, seq: q.seq, sent_at: new Date(d.now()).toISOString() }, { timeoutMs: 20_000 })) as { sale_id: string; outcome?: string; reasons?: { message: string }[] };
      return { sale_id: r.sale_id, ...(r.outcome === 'pending_approval' ? { review: (r.reasons ?? []).map((x) => x.message) } : {}) };
    };
    const r = await replay({ store: d.outbox as OutboxStore<OfflineSale<OfflineBody>>, scope: scope(), send: send as never, retryRefused: all, ...(d.locks ? { locks: d.locks } : {}) });
    if (at !== mine) return;
    await recount();
    show({ sending: false, login: r.stop === 'login', ...(r.sent ? { news: { sent: r.sent, review: r.review } } : {}) });
    if (r.stop === 'down') failure(); else if (r.stop === 'done') { success(); if (r.sent) void engine.keep(); }
  }

  const settle = async () => { const p = places.at(-1); if (!p) engine.close(); else if (!at || keyOf(p) !== keyOf(at)) await engine.open(p); };
  const engine = {
    view: () => view,
    subscribe(f: () => void) { on.add(f); return () => { on.delete(f); }; },
    shop: () => shop, taken,
    /** Gói đang có trên máy thì dùng ngay, rồi mới hỏi bản mới. */
    async open(p: Place) {
      at = p; shop = null; bundle = null; rows = []; store = bundleStore(d.kv, scope()); mode = setAllowed(startMode, mode.allowed); show({ ...startView });
      const b = await store.load().catch(() => null);
      if (at !== p) return;
      adopt(b);
      await recount();
      mode = resume(mode, waiting());
      show({ syncedAt: b?.confirmedAt ?? null });
      if (mode.allowed) await engine.keep();
      if (rows.length) await engine.push();
    },
    /** Mỗi trang đang mở gắn chỗ của mình; chỗ vào sau hoặc vừa hiện lại thì dùng. Trang cuối cùng rời đi mới đóng. */
    join(p: Place): () => void {
      places.push(p); void settle();
      return () => { places.splice(places.indexOf(p), 1); void settle(); };
    },
    /** Trang của chỗ này vừa hiện lại. */
    front(p: Place) { const i = places.indexOf(p); if (i >= 0) { places.push(...places.splice(i, 1)); void settle(); } },
    /** Gói và hàng đợi đang giữ là của quầy này; quầy khác thì không trả lời thay được. */
    serves: (quay: string) => at?.quay === quay,
    close() { at = null; shop = null; bundle = null; rows = []; show({ ...startView }); },
    /** Công tắc của cửa hàng. Tắt thì thôi bán dự phòng; đơn đã lập vẫn gửi. */
    allow(v: boolean) { if (v === mode.allowed) return; mode = setAllowed(mode, v); if (v) mode = resume(mode, waiting()); show(); if (v && at) void engine.keep(); },
    /** Lấy gói mới, xin thêm số khi còn ít. */
    keep: (): Promise<void> => (!at || !mode.allowed ? Promise.resolve() : (keeping ??= keepAll().finally(() => { keeping = null; }))),
    /** `all`: gửi cả đơn máy chủ đã từ chối (thu ngân bấm). */
    push: (all = false): Promise<void> => (!at || rows.length === 0 ? Promise.resolve() : (sending ??= pushOnce(all).finally(() => { sending = null; if (view.sending) show({ sending: false }); }))),
    /** Thử nối lại khi dự phòng tự bật và không còn đơn chờ. */
    probe: (): Promise<void> => (shouldProbe(mode, waiting()) ? engine.keep() : Promise.resolve()),
    turnOn() { if (shop) { mode = turnOn(mode); show(); } },
    turnOff() { mode = turnOff(mode, waiting()); show(); },
    success, failure, now: d.now,
    trip() { if (shop) { mode = trip(mode); show(); } },
    seen() { show({ news: null }); },
    /** Lập đơn trên máy; xong khi đơn đã nằm trên đĩa. Khoá đã có trong hàng đợi thì trả lại biên nhận cũ. */
    async sell(body: ConfirmBody, key: string, shown: Quote): Promise<Receipt> {
      const mine = scope(), had = async () => (await d.outbox.list(mine)).find((r) => r.key === key)?.item.receipt, old = await had();
      if (old) return old;
      if (!shop || !bundle || body.quay !== at?.quay) throw refusal('OFFLINE_NO_DATA', 'Máy chưa có danh mục để bán khi mất mạng');
      const now = d.now(), base = { key, body, shown, uses: usesOf(shop, body, shown, now), bundleVersion: bundle.version, now }, s = shop;
      try { sellOffline(s, { ...base, range: { rangeId: '', code: null } }); } catch (e) { throw localRefusal(e); } // đơn sai luật thì không tốn số phiếu
      const from = await pool().take(owner());
      if (!from) throw refusal('OFFLINE_NO_RANGE', 'Máy chưa giữ số phiếu cho ca này nên chưa bán được khi mất mạng');
      const made = sellOffline(s, { ...base, range: from });
      let added: boolean;
      try { added = await d.outbox.add(mine, key, { v: 1, body: made.body, total: made.body.result.total, soldAt: made.body.created_at, no: made.body.printed_no, tries: 0, receipt: made.receipt }); } catch { throw refusal('OFFLINE_NOT_SAVED', 'Máy không ghi được đơn xuống ổ đĩa'); }
      await recount();
      return added ? made.receipt : (await had()) ?? made.receipt;
    },
  };
  return engine;
}
export type OfflineEngine = ReturnType<typeof offlineEngine>;
