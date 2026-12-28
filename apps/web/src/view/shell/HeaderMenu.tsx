// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 07:40 PM Johnny Chu - Chu Hoàng Anh] L1-KHUNG — VIEW menu thả ở đầu trang (ADAPT open-pos@104b3075:react/src/features/sale/header/PosHeader.tsx, keepInViewport.ts): mở một menu thì menu kia đóng, bấm ra ngoài hoặc Esc thì đóng, Esc trả con trỏ về nút.
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';

const EDGE = 8;

export function HeaderMenu({ label, title, fresh, current, open, onOpen, children }: { label: ReactNode; title?: string; /** Có mục mới bên trong: nút đeo chấm, chữ này là lời giải thích. */ fresh?: string; /** Màn đang mở nằm trong menu này. */ current?: boolean; open: boolean; onOpen: (open: boolean) => void; children: ReactNode }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) onOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { onOpen(false); button.current?.focus(); } };
    document.addEventListener('click', outside);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('click', outside); document.removeEventListener('keydown', esc); };
  }, [open, onOpen]);
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const p = panel.current;
      if (!p) return;
      p.style.transform = '';
      const r = p.getBoundingClientRect(), room = document.documentElement.clientWidth;
      const shift = r.left < EDGE ? EDGE - r.left : r.right > room - EDGE ? Math.max(room - EDGE - r.right, EDGE - r.left) : 0;
      if (shift) p.style.transform = `translateX(${shift}px)`;
    };
    place();
    addEventListener('resize', place);
    return () => removeEventListener('resize', place);
  }, [open]);
  return (
    <div className="ks-menu" ref={root}>
      <button ref={button} type="button" className="ks-menu-btn" title={fresh ?? title} data-new={fresh ? true : undefined} data-here={current || undefined} aria-expanded={open} aria-controls={id} onClick={() => onOpen(!open)}>{label}</button>
      <div id={id} ref={panel} className="ks-menu-panel" hidden={!open}>{children}</div>
    </div>
  );
}
