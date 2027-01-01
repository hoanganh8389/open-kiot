// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 10:11 AM Johnny Chu - Chu Hoàng Anh] L1-CHAN-TRANG — VIEW dòng "Open Backend phiên bản x" ở cuối mọi màn quầy, dùng chân trang chung của lõi. Thanh Bàn soi chỉ ở trang quản trị: màn bán cần chiều cao cho giỏ hàng.
import { OpenSilkFooter } from '@bizcity/web-shell/footer';
import { useAbout } from '../../controller/shell/useAbout';
import type { KeyedCall } from '../../model/http';

export function VersionFooter({ call }: { call: KeyedCall }) {
  const about = useAbout(call);
  return <OpenSilkFooter key={about ? 'co' : 'cho'} call={call} initial={about ?? {}} inspector={false} />;
}
