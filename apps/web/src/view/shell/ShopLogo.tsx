// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:24 PM Johnny Chu - Chu Hoàng Anh] L4-MENU-QUY — VIEW logo cửa hàng ở đầu trang quầy, lấy ở Thiết lập › Cửa hàng; chi nhánh đặt riêng thì hiện của chi nhánh. ADAPT open-pos@104b3075:react/src/features/sale/header/PosHeader.tsx:178. Chưa khai hoặc tải không được thì không hiện gì, không có ảnh mẫu.
import { useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { shopAt, type ShopInfo } from '../../model/print/shop';

export function ShopLogo({ info, quay, t }: { info: ShopInfo | null; quay: string | undefined; t: ShellT }) {
  const src = shopAt(info, quay)?.logo ?? '', [bad, setBad] = useState('');
  return src && bad !== src ? <img className="ks-logo" src={src} alt={t('mq_logo')} referrerPolicy="no-referrer" onError={() => setBad(src)} /> : null;
}
