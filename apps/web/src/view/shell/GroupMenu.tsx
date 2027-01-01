// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:24 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-2 — VIEW năm nhóm thả xuống ở đầu trang quầy; màn hẹp thì một nút Menu mở đủ các nhóm. Mục quản trị nằm trong nhóm Thiết lập, vẫn lấy từ máy chủ theo quyền.
import { useContext, useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { usePendingCount } from '../../controller/offline-review/pending';
import { AdminAllowedContext } from '../../controller/shell/admin-access';
import { useAdminMenu } from '../../controller/shell/useAdminMenu';
import { PageNewsContext } from '../../controller/shell/usePageNews';
import { PageTabsContext, useTabShown } from '../../controller/shell/usePageTabs';
import { useNarrow } from '../../controller/shell/useNarrow';
import type { KeyedCall } from '../../model/http';
import { currentHref, inGroup, menuFor, type MenuColumn, type MenuGroup, type MenuItem, type Screen } from '../../model/menu';
import { hasNews, isNewPage } from '../../model/page-news';
import { tabKey } from '../../model/page-tabs';
import { PendingCount } from '../offline-review/PendingCount';
import { HeaderMenu } from './HeaderMenu';
import { Icon } from './Icon';

const ALL = 'all';
/** Màn có nhiều phần, mỗi phần một mục riêng trên menu. */
const PARTS: readonly Screen[] = ['stock', 'stock-move', 'reports'];
export function GroupMenu({ here, hidden, call, t, newTheme }: { /** Chi nhánh chưa mở trang chọn giao diện: chấm ở mục Thiết lập. */ newTheme?: boolean; here: Screen; /** Màn đang ẩn theo quyền hay công tắc của cửa hàng. */ hidden: ReadonlySet<Screen>; call: KeyedCall; t: ShellT }) {
  const [open, setOpen] = useState<string | null>(null), narrow = useNarrow(), tabs = useContext(PageTabsContext), seen = useContext(PageNewsContext);
  const allowed = useContext(AdminAllowedContext), admin = useAdminMenu(call, allowed && (open === 'setup' || open === ALL)), pending = usePendingCount(call, useTabShown() && !hidden.has('offline-review'));
  const groups = menuFor({ hidden, admin: allowed ? admin ?? [] : null }), now = currentHref(here, location.hash);
  /** Màn đã mở và để đúng phần đó thì về chỗ đang xem dở; khác phần thì mở đúng phần vừa bấm. */
  const go = ({ screen, href }: MenuItem) => { const x = tabs?.tabs.find((y) => y.key === tabKey(href)), path = (h: string) => h.split('?')[0]; return x?.seen && tabs!.active !== x.key && (path(x.hash) === path(href) || !PARTS.includes(screen!)) ? x.hash : href; };
  const isNew = (x: MenuItem) => isNewPage(x.href, seen) || (x.screen === 'settings' && newTheme === true); // L1-GIAO-DIEN-XEM
  /** Chưa tải danh sách mục quản trị thì chưa biết trong nhóm có gì: báo theo danh sách màn mới. */
  const fresh = (g: MenuGroup) => g.columns.some((c) => c.items.some(isNew)) || (g.key === 'setup' && allowed && !admin?.length && hasNews(seen));
  const has = (g: MenuGroup) => !hidden.has('offline-review') && inGroup(g, 'offline-review');
  const column = (c: MenuColumn, title: string) => (
    <section key={c.key} aria-label={title}><b>{title}</b>{c.items.map((x) => (
      <a key={x.href} href={go(x)} aria-current={x.href === now ? 'page' : undefined} {...(isNew(x) ? { 'data-new': true, title: t('menu_new') } : {})}>
        <Icon name={x.icon} /><span>{x.text ?? t(x.label)}</span>{x.screen === 'offline-review' ? <PendingCount n={pending} id="om-menu-count" t={t} /> : null}
      </a>))}
    </section>
  );
  const columns = (g: MenuGroup) => g.columns.map((c) => column(c, c.title ? t(c.title) : t(g.label)));
  const wait = allowed && admin === null ? <span className="bz-hint">{t('admin_loading')}</span> : null;
  const set = (key: string) => (on: boolean) => setOpen((o) => (on ? key : o === key ? null : o));
  if (narrow) return (
    <nav className="ks-groups" aria-label={t('screens')}>
      <HeaderMenu open={open === ALL} onOpen={set(ALL)} fresh={groups.some(fresh) ? t('menu_new_in') : undefined} label={<><Icon name="menu" />{t('mn_menu')}<PendingCount n={pending} t={t} /></>}>
        {groups.map((g) => <div key={g.key} className="ks-menu-cols" role="group" aria-label={t(g.label)}>{columns(g)}</div>)}{wait}
      </HeaderMenu>
    </nav>
  );
  return (
    <nav className="ks-groups" aria-label={t('screens')}>{groups.map((g) => (
      <HeaderMenu key={g.key} open={open === g.key} onOpen={set(g.key)} here={inGroup(g, here)} fresh={fresh(g) ? t('menu_new_in') : undefined} label={<><Icon name={g.icon} />{t(g.label)}{has(g) ? <PendingCount n={pending} t={t} /> : null}</>}>
        <div className="ks-menu-cols">{columns(g)}</div>{g.key === 'setup' ? wait : null}
      </HeaderMenu>))}
    </nav>
  );
}
