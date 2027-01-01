// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 07:47 PM Johnny Chu - Chu Hoàng Anh] L4-MAN-CHAM — CONTROLLER cách bày màn bán: theo bề ngang cửa sổ, công tắc của cửa hàng và địa chỉ đang mở.
import { useEffect, useState } from 'react';
import { isNarrow, layoutOf, touchAskOf } from '../../model/sale/layout';
import { useShopInfo } from '../print/shop-info';

export function useSaleLayout(hash: string) {
  const [width, setWidth] = useState(() => innerWidth), info = useShopInfo(), ask = touchAskOf(hash);
  useEffect(() => { const on = () => setWidth(innerWidth); addEventListener('resize', on); return () => removeEventListener('resize', on); }, []);
  return { layout: layoutOf(width, info, ask), wide: !isNarrow(width), ask };
}
