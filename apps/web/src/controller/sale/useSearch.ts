// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-31 07:12 PM Johnny Chu - Chu Hoàng Anh] MM-7 — mã quét mà máy chủ không trả lời thì hỏi lại; vẫn không được thì nêu đúng mã và giữ câu báo ở hoá đơn đó tới khi quét lại. Trước đây chỉ báo lỗi chung, quét mã kế tiếp là mất câu báo, giỏ thiếu món.
// [2026-12-27 01:17 PM Johnny Chu - Chu Hoàng Anh] L1-QUET — mỗi mã trong hàng đợi mang theo hoá đơn lúc bấm Enter: máy chủ trả lời chậm thì món vẫn vào đúng hoá đơn đó.
// [2026-12-27 11:16 AM Johnny Chu - Chu Hoàng Anh] P3-2 — CONTROLLER tìm / quét. Gõ ⇒ bảng gợi ý (↑ ↓ di chuyển, Enter thêm dòng đang trỏ, bấm dòng để chọn nhiều mã — LegacyProductSearch.tsx của OpenPOS).
//   Enter khi bảng chưa kịp trả đúng chuỗi đang gõ (máy quét) ⇒ vào hàng đợi rồi xoá ô ngay: quét liền tay nhiều mã không mất mã nào, không thêm nhầm dòng của lần tìm trước.
// [2027-01-01 04:51 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — xoá ô tìm thì bỏ luôn kết quả cũ: bán xong gõ lại đúng chữ đó phải thấy tồn mới (POS-UIA-226).
import { useEffect, useRef, useState } from 'react';
import { askAgain } from '../../model/ask-again';
import type { SaleApi } from '../../model/sale/api';
import type { FoundItem } from '../../model/sale/cart';
import type { ScannedLot } from '../../model/sale/lot';

/** Hoá đơn nhận hàng, ghi lúc ra lệnh. */
export interface Target { id: string; no: number }
export type SearchNote = { kind: 'not-found'; q: string } | { kind: 'many'; q: string; no: number } | { kind: 'left'; q: string } | { kind: 'error'; error: unknown };
const LIMIT = 20;
/** Mã còn chờ trả lời lúc thu ngân sang màn khác, theo quầy + người: quay lại màn bán thì báo, không mất im lặng. */
const leftOver = new Map<string, string[]>();

export function useSearch(api: SaleApi, quay: string | null, owner: string | null, targetNow: () => Target, onPick: (list: FoundItem[], to: Target) => void, onFresh: () => void) {
  const [text, setTextState] = useState('');
  /** Kết quả kèm chuỗi đã hỏi: chỉ dùng khi đúng chuỗi đang gõ. */
  const [found, setFound] = useState<{ q: string; items: FoundItem[] } | null>(null);
  const [cursor, setCursor] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [waiting, setWaiting] = useState(0);
  const [note, setNote] = useState<SearchNote | null>(null);
  /** Lô của mã vừa thêm, theo hoá đơn nhận hàng; thêm mã khác thì thay. */
  const [lot, setLot] = useState<{ to: string; name: string; lot: ScannedLot } | null>(null);
  /** Mã chưa hỏi được máy chủ, theo hoá đơn nhận hàng. */
  const [failed, setFailed] = useState<{ q: string; to: string; error: unknown }[]>([]);
  const typed = useRef('');
  const queue = useRef<{ code: string; to: Target }[]>([]);
  const running = useRef(false);
  const alive = useRef(true);
  const mine = useRef(owner);
  mine.current = owner;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (mine.current && queue.current.length) leftOver.set(mine.current, queue.current.map((x) => x.code));
    };
  }, []);
  useEffect(() => {
    const codes = owner && leftOver.get(owner);
    if (codes) { leftOver.delete(owner); setNote({ kind: 'left', q: codes.join(', ') }); }
  }, [owner]);

  const q = text.trim();
  const items = found?.q === q && q ? found.items : null;
  const show = (r: { q: string; items: FoundItem[] } | null) => { setFound(r); setCursor(0); setPicked([]); };
  const setText = (v: string) => { typed.current = v; setTextState(v); setNote(null); if (!v.trim()) show(null); };
  const clear = () => { setText(''); show(null); };
  /** Không thấy mã: trả chữ về ô để sửa, trừ khi thu ngân đã gõ hay quét tiếp. */
  const missed = (code: string, to: Target) => { if (typed.current === '' && targetNow().id === to.id) { setText(code); show({ q: code, items: [] }); } setNote({ kind: 'not-found', q: code }); };

  useEffect(() => {
    if (!quay || !q || found?.q === q) return;
    let off = false;
    const timer = setTimeout(() => {
      api.search(quay, q, LIMIT).then((r) => { if (!off) show({ q, items: r }); }, (error: unknown) => { if (!off) setNote({ kind: 'error', error }); });
    }, 200);
    return () => { off = true; clearTimeout(timer); };
  }, [q, quay, api]); // eslint-disable-line react-hooks/exhaustive-deps -- found chỉ để khỏi hỏi lại danh sách vừa có

  useEffect(() => { show(null); setFailed([]); }, [quay]); // giá và tồn trong bảng là của quầy cũ

  const take = (list: FoundItem[], to: Target) => {
    const last = list[list.length - 1];
    setLot(last?.lot ? { to: to.id, name: last.name, lot: last.lot } : null);
    onPick(list, to);
  };

  async function drain() {
    if (running.current || !quay) return;
    running.current = true;
    while (alive.current && queue.current.length) {
      const { code, to } = queue.current[0]!;
      setWaiting(queue.current.length);
      try {
        const r = await askAgain(() => api.search(quay, code, LIMIT));
        if (!alive.current) return;
        setFailed((x) => x.filter((f) => f.q !== code || f.to !== to.id));
        const exact = r.filter((x) => x.exact);
        const hit = exact.length === 1 ? exact[0] : r.length === 1 ? r[0] : undefined;
        if (hit) take([hit], to); else if (r.length === 0) missed(code, to);
        else if (typed.current === '' && targetNow().id === to.id) { setText(code); show({ q: code, items: r }); }
        else setNote({ kind: 'many', q: code, no: to.no });
      } catch (error) { setFailed((x) => [...x.filter((f) => f.q !== code || f.to !== to.id), { q: code, to: to.id, error }]); }
      queue.current.shift();
    }
    running.current = false;
    setWaiting(0);
  }

  const add = (list: FoundItem[], keepOpen = false) => { onFresh(); setNote(null); take(list, targetNow()); if (keepOpen) setPicked([]); else clear(); };
  const enter = () => {
    const it = items?.[cursor];
    if (it) return add([it]);
    if (!q) return;
    if (items) return setNote({ kind: 'not-found', q });
    clear();
    if (!running.current) onFresh(); // câu báo của mã trước còn nguyên khi các mã quét liền nhau chưa xong
    queue.current.push({ code: q, to: targetNow() });
    void drain();
  };
  const lost = failed.filter((f) => f.to === targetNow().id);
  return {
    text, setText, items, cursor, setCursor, picked, waiting, note, lot: lot?.to === targetNow().id ? lot : null, enter, add,
    /** Mã của hoá đơn đang mở chưa vào giỏ vì máy chủ không trả lời. */
    failed: lost.length ? { codes: lost.map((f) => f.q), error: lost[lost.length - 1]!.error } : null,
    /** Bỏ chữ đang gõ và câu báo mã chưa vào giỏ (Esc). */
    clear: () => { clear(); setFailed((x) => x.filter((f) => f.to !== targetNow().id)); },
    close: () => show(null),
    move: (d: 1 | -1) => setCursor((c) => (items?.length ? (c + d + items.length) % items.length : 0)),
    togglePick: (id: string) => setPicked((x) => (x.includes(id) ? x.filter((v) => v !== id) : [...x, id])),
    addPicked: (keepOpen: boolean) => add((items ?? []).filter((x) => picked.includes(x.item_id)), keepOpen),
  };
}
