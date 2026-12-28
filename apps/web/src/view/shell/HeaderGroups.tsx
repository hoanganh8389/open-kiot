// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:24 PM Johnny Chu - Chu Hoàng Anh] L4-MENU-QUY — VIEW hai nhóm menu chia cột trên thanh đầu trang quầy; số cột theo số tiểu mục có mục (PosHeader.tsx:64-70 của OpenPOS, biến --mega-cols).
import { useCallback, useState, type CSSProperties } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import type { HeaderGroup } from '../../model/header-menu';
import { HeaderMenu } from './HeaderMenu';

/** `here`: nhóm chứa màn đang mở; `hrefOf`: màn đã mở thành tab thì về đúng chỗ đang xem dở. */
export function HeaderGroups({ groups, here, page, hrefOf, t }: { groups: readonly HeaderGroup[]; here?: string; page: string; hrefOf: (href: string) => string; t: ShellT }) {
  const [open, setOpen] = useState<string | null>(null);
  return <>{groups.map((g) => <Group key={g.key} g={g} on={here === g.key} page={page} open={open === g.key} setOpen={setOpen} hrefOf={hrefOf} t={t} />)}</>;
}
function Group({ g, on, page, open, setOpen, hrefOf, t }: { g: HeaderGroup; on: boolean; page: string; open: boolean; setOpen: (f: (now: string | null) => string | null) => void; hrefOf: (href: string) => string; t: ShellT }) {
  const onOpen = useCallback((v: boolean) => setOpen((now) => (v ? g.key : now === g.key ? null : now)), [g.key, setOpen]);
  return (
    <HeaderMenu label={t(g.label)} current={on} open={open} onOpen={onOpen}>
      <div className="ks-mega" style={{ '--mega-cols': g.cols.length } as CSSProperties}>
        {g.cols.map(([title, items]) => (
          <section key={title} aria-label={t(title)}><b>{t(title)}</b>{items.map(([href, label]) => <a key={href} href={hrefOf(href)} aria-current={on && href === page ? 'page' : undefined} onClick={() => onOpen(false)}>{t(label)}</a>)}</section>
        ))}
      </div>
    </HeaderMenu>
  );
}
