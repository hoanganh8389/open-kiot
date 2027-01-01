// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 06:21 PM Johnny Chu - Chu Hoàng Anh] L1-CACH-BAY — dấu data-shell-sheet: phím tắt của màn bán không chạy sau lưng câu hỏi.
// [2026-12-28 07:47 PM Johnny Chu - Chu Hoàng Anh] L4-MAN-CHAM — VIEW hỏi lại khi địa chỉ màn bán có man-cham=bat hoặc tat: đổi cho cả cửa hàng nên không tự lưu khi mở một liên kết. PORT open-pos@104b3075:includes/class-tgs-pos-mobile-v2.php:130-155 (tham số địa chỉ, quyền, mã xác nhận).
import { useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn, Sheet } from '@bizcity/web-shell/ui-kit';
import { shopInfo, useShopInfo } from '../../../controller/print/shop-info';
import type { KeyedCall } from '../../../model/http';
import { SALE_HASH } from '../../../model/route';
import { cashierError } from '../../../model/sale/errors';
import type { TouchAsk as Ask } from '../../../model/sale/layout';
import type { Fmt } from '../../../model/sale/money';
import { SETTINGS_WRITE } from '../../../model/settings/doc-code';
import { saleSwitchApi } from '../../../model/settings/sale-switch';

/** Về địa chỉ sạch: tải lại trang không hỏi lại lần nữa. */
const leave = () => location.replace(SALE_HASH);

export function TouchAsk({ call, ask, permissions, t, f }: { call: KeyedCall; ask: Ask | null; permissions: readonly string[] | undefined; t: ShellT; f: Fmt }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), info = useShopInfo();
  if (ask !== 'bat' && ask !== 'tat') return null;
  const on = ask === 'bat', can = permissions?.includes(SETTINGS_WRITE) === true, same = info?.touch_on_pc === on;
  const save = async () => {
    setBusy(true); setError(null);
    try {
      const got = await saleSwitchApi(call, 'touch_on_pc').save(on, t('mc_url_reason')), now = shopInfo.now();
      if (now) shopInfo.set({ ...now, touch_on_pc: got });
      leave();
    } catch (e) { const x = cashierError(e, [], t, f); setError([x.title, x.hint].filter(Boolean).join('. ')); } finally { setBusy(false); }
  };
  return (
    <Sheet open title={t(on ? 'mc_ask_on' : 'mc_ask_off')} onClose={leave} error={error}
      footer={<><Btn onClick={leave}>{t(can && !same ? 'mc_ask_no' : 'o_close')}</Btn>{can && !same ? <Btn tone="primary" disabled={busy} onClick={() => void save()}>{t(on ? 'mc_ask_on' : 'mc_ask_off')}</Btn> : null}</>}>
      <p data-shell-sheet>{t(same ? (on ? 'mc_already_on' : 'mc_already_off') : can ? (on ? 'mc_ask_on_text' : 'mc_ask_off_text') : 'mc_ask_denied')}</p>
    </Sheet>
  );
}
