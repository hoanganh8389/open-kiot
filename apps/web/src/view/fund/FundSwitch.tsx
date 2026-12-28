// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 02:37 AM Johnny Chu - Chu Hoàng Anh] L4-QUY-BAT — VIEW sổ quỹ đang tắt và nút tắt, bật. ADAPT open-pos@104b3075:react/src/features/quy/CashFundPage.tsx:141 FundDisabled; Kiot có thêm nút bật cho người có quyền sửa cấu hình.
import { useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn, Confirm, State } from '@bizcity/web-shell/ui-kit';
import type { FundView } from '../../controller/fund/useFund';
import { useSend } from '../../controller/useSend';
import { shopInfo } from '../../controller/print/shop-info';
import { withFund } from '../../model/header-menu'; // L4-MENU-QUY: menu đổi ngay sau khi bật tắt
import { TRANSFER_HASH } from '../../model/route';
import type { Fmt } from '../../model/sale/money';
import { SETTINGS_WRITE } from '../../model/settings/doc-code';
import { sendNote } from '../send-note';

interface P { v: FundView; branch: string; t: ShellT; f: Fmt }
const allowed = (v: FundView) => Boolean(v.who?.permissions?.includes(SETTINGS_WRITE));

/** Nút tắt hoặc bật, hỏi lại trước; không có quyền thì không có nút. */
export function FundSwitch({ v, branch, on, t, f }: P & { on: boolean }) {
  const [asking, setAsking] = useState(false);
  const end = () => { setAsking(false); v.refresh(); };
  const x = useSend(`${v.scope}:quy-${on ? 'bat' : 'tat'}:${branch}`, (_: null, key) => v.api.turn(branch, on, key).then((r) => { const now = shopInfo.now(); if (now) shopInfo.set(withFund(now, branch, on)); return r; }), end);
  if (!allowed(v)) return null;
  const k = on ? 'qb_on' : 'qb_off';
  return (
    <>
      <Btn tone={on ? 'primary' : undefined} onClick={() => setAsking(true)}>{t(k)}</Btn>
      {asking ? <Confirm open title={t(k)} consequence={sendNote(x, t, f) ?? t(`${k}_text`)} confirmLabel={t(x.held ? 'send_again' : `${k}_yes`)} busy={x.busy || !x.ready} onCancel={end} onConfirm={() => void x.submit(null)} /> : null}
    </>
  );
}

export function FundOff({ v, branch, t, f }: P) {
  return (
    <State kind="empty" title={t('qb_title')} desc={t(allowed(v) ? 'qb_hint' : 'qb_hint_ask')}
      action={<span className="ks-pick"><FundSwitch v={v} branch={branch} on t={t} f={f} /><Btn onClick={() => { location.hash = TRANSFER_HASH; }}>{t('qb_transfer')}</Btn></span>} />
  );
}
