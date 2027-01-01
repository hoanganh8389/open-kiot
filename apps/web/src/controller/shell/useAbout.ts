// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 10:11 AM Johnny Chu - Chu Hoàng Anh] L1-CHAN-TRANG — CONTROLLER phiên bản nền tảng cho chân trang: mỗi phiên hỏi máy chủ một lần, mọi tab dùng chung; hỏi hỏng thì màn mở sau hỏi lại.
import { useEffect, useState } from 'react';
import type { AboutLike } from '@bizcity/web-shell/footer';
import type { KeyedCall } from '../../model/http';

const asked = new WeakMap<KeyedCall, Promise<AboutLike>>();
export function aboutOnce(call: KeyedCall): Promise<AboutLike> {
  const had = asked.get(call);
  if (had) return had;
  const now = call('core.meta.about', {}).then((r) => (r?.data ?? r) as AboutLike);
  asked.set(call, now);
  now.catch(() => asked.delete(call));
  return now;
}

/** `null`: chưa biết (đang hỏi, mất mạng) — chân trang giữ chỗ trống, không báo lỗi. */
export function useAbout(call: KeyedCall): AboutLike | null {
  const [about, setAbout] = useState<AboutLike | null>(null);
  useEffect(() => {
    let live = true;
    aboutOnce(call).then((a) => { if (live) setAbout(a); }, () => { /* nuot-loi: chân trang để trống, không phải nơi báo lỗi */ });
    return () => { live = false; };
  }, [call]);
  return about;
}
