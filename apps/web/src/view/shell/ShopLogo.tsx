// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 10:13 AM Johnny Chu - Chu Hoàng Anh] L1-MENU-QUY — VIEW logo cửa hàng ở đầu trang quầy, lấy ở Thiết lập › Cửa hàng; chi nhánh đặt riêng thì hiện của chi nhánh. ADAPT open-pos@104b3075:react/src/features/sale/header/PosHeader.tsx:176-179. Chưa khai hoặc ảnh hỏng thì về ô chữ cái đầu của mẫu đã duyệt.
import { useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { shopAt, type ShopInfo } from '../../model/print/shop';

export function ShopLogo({ info, quay, name, t }: { info: ShopInfo | null; quay: string | undefined; name: string; t: ShellT }) {
  const src = shopAt(info, quay)?.logo ?? '', [bad, setBad] = useState('');
  return src && bad !== src ? <img className="ks-logo" src={src} alt={t('mq_logo')} referrerPolicy="no-referrer" onError={() => setBad(src)} /> : <i aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</i>;
}
