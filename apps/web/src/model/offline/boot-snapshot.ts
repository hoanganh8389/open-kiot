// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 01:38 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — MODEL: thông tin mở màn bán (bảng tuyến, người, quầy, thông tin cửa hàng) giữ trên máy để tải lại trang lúc mất mạng vẫn bán tiếp. ADAPT open-pos@104b3075:react/src/features/fallback/bootSnapshot.ts.
//   Chỉ lưu khi cửa hàng cho bán lúc mất mạng, chỉ dùng trong cùng ngày bán, xoá khi đăng xuất. Không lưu vé hay mật khẩu; đơn lập theo bản lưu mang dấu seller_unverified (docs/contracts/BAN-MAT-MANG-v1.md mục 5).
import type { ActionRoutes } from '@bizcity/web-shell/action-client';
import { noAnswer } from '../ask-again';
import { clockSkew, noteServerTime } from '../clock';
import type { KeyedCall } from '../http';
import { vnNow } from './local-shop';

const KEY = 'open-kiot:mo-lai', ME = 'core.auth.me', SHOP = 'kiot.shop-info.get', BUNDLE = 'kiot.offline.bundle';
const KEPT: readonly string[] = [ME, 'kiot.counter.mine', SHOP];
interface Snapshot { v: 1; /** Ngày bán của lần máy chủ trả lời gần nhất. */ day: string; /** Giờ máy chủ − giờ máy. */ skew: number; routes: ActionRoutes; replies: Record<string, unknown> }
const userOf = (s: Snapshot): string | undefined => (s.replies[ME] as { user?: { id?: string } } | undefined)?.user?.id;
type Box = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** `now` là giờ của máy. */
export function bootSnapshot(box: () => Box, now: () => number) {
  let routes: ActionRoutes | null = null, replies: Record<string, unknown> = {}, held: Snapshot | null = null, savedDay = '';
  const clear = () => { replies = {}; held = null; savedDay = ''; try { box().removeItem(KEY); } catch { /* nuot-loi: không có chỗ lưu thì cũng không có gì để xoá */ } };
  const save = () => {
    if (!routes || KEPT.some((id) => !replies[id])) return;
    const skew = clockSkew(), day = vnNow(now() + skew).date;
    try { box().setItem(KEY, JSON.stringify({ v: 1, day, skew, routes, replies } satisfies Snapshot)); savedDay = day; } catch { /* nuot-loi: máy không cho lưu thì tải lại trang lúc mất mạng phải chờ có mạng, như khi chưa có phần này */ }
  };
  function note(id: string, reply: unknown) {
    if (id === BUNDLE) { if (savedDay && savedDay !== vnNow(now() + clockSkew()).date) save(); return; }
    // cửa hàng tắt công tắc: không để lại gì trên máy
    if (id === SHOP && (reply as { offline_sale?: boolean } | null)?.offline_sale !== true) { const { [SHOP]: _off, ...rest } = replies; clear(); replies = rest; return; }
    replies = { ...replies, [id]: reply };
    save();
  }
  /** Bản lưu đủ phần và cùng ngày bán; không thì null. */
  function usable(): Snapshot | null {
    try {
      const s = JSON.parse(box().getItem(KEY) ?? 'null') as Snapshot | null;
      return s && s.v === 1 && s.routes && userOf(s) && KEPT.every((id) => s.replies[id]) && s.day === vnNow(now() + s.skew).date ? s : null;
    } catch { return null; /* nuot-loi: bản lưu hỏng thì coi như chưa có */ }
  }
  return {
    usable, clear,
    /** Bảng tuyến máy chủ vừa trả. */
    routes(r: ActionRoutes) { routes = r; },
    /** Mở màn bằng bản lưu; false = không có bản dùng được. */
    enter(): boolean {
      held = usable();
      if (!held) return false;
      const t = now();
      noteServerTime(new Date(t + held.skew).toUTCString(), t, t);
      routes = held.routes; replies = held.replies;
      return true;
    },
    /** Đang dùng bản lưu, chưa hỏi lại được máy chủ người này là ai. */
    unverified: () => held !== null,
    /** Máy chủ vừa cấp vé cho `userId`; false = vé của người khác, phải mở lại trang. */
    verified(userId: string): boolean { const same = !held || userOf(held) === String(userId); held = null; return same; },
    /** Ghi lại các trả lời cần để mở màn; lúc đang dùng bản lưu thì trả lời bằng bản đó. */
    watch: (call: KeyedCall): KeyedCall => async (id, input, o) => {
      if (held && KEPT.includes(id)) return held.replies[id];
      const r: unknown = await call(id, input, o);
      if (id === BUNDLE || KEPT.includes(id)) note(id, r);
      return r;
    },
  };
}
export const boot = bootSnapshot(() => localStorage, Date.now);

/** Bảng tuyến từ máy chủ; máy chủ không trả lời đúng mà máy có bản lưu dùng được thì lấy bản lưu. */
export async function bootRoutes(ask: (signal?: AbortSignal) => Promise<Response>, b = boot): Promise<ActionRoutes> {
  const kept = b.usable();
  try {
    const r = await ask(kept ? AbortSignal.timeout(BOOT_WAIT_MS) : undefined);
    if (!r.ok) throw Object.assign(new Error(`Không tải được bảng tuyến (${r.status})`), { status: r.status });
    const got = (await r.json()) as ActionRoutes;
    b.routes(got);
    return got;
  } catch (e) { if (kept && noAnswer(e)) return kept.routes; throw e; }
}
/** Mạng treo thì chờ chừng này rồi mới dùng bản lưu. */
export const BOOT_WAIT_MS = 15_000;
