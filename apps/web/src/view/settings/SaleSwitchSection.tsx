// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 10:45 PM Johnny Chu - Chu Hoàng Anh] P5-QUATHUE — VIEW mục Quà có gửi thuế (chỉ nhắc, hay chặn không cho ra đơn) và mục Tiền ship thu hộ (tắt, hay bật): cùng một công tắc. Đổi phải ghi lý do.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Btn, State } from '@bizcity/web-shell/ui-kit';
import { shopInfo, useShopInfo } from '../../controller/print/shop-info';
import { useLoaded } from '../../controller/useLoaded';
import { shopInfoApi } from '../../model/print/shop';
import { cashierError } from '../../model/sale/errors';
import { touchHash } from '../../model/sale/layout';
import { offlineSwitchApi, saleSwitchApi, type SaleSwitch, type SwitchApi } from '../../model/settings/sale-switch';
import type { SectionProps } from './SettingsPage';
import './switch.css';

export const GiftTaxSection = (p: SectionProps) => <SwitchSection {...p} field="gift_tax_block" word={{ title: 'gt_title', intro: 'gt_intro', off: 'gt_warn', on: 'gt_block', saved: 'gt_saved' }} />;
export const ShipSection = (p: SectionProps) => <SwitchSection {...p} field="ship_collect" word={{ title: 'sh_title', intro: 'sh_intro', off: 'sh_off', on: 'sh_on', saved: 'gt_saved' }} />;
// [2026-12-28 07:45 PM Johnny Chu - Chu Hoàng Anh] L2-GIAM-TAY
export const ManualAllSwitch = (p: SectionProps) => <SwitchSection {...p} field="manual_promo_all" word={{ title: 'ms_title', intro: 'ms_intro', off: 'ms_off', on: 'ms_on', saved: 'gt_saved' }} />;
// [2026-12-28 05:58 PM Johnny Chu - Chu Hoàng Anh] L2-ONLINE-TAB — công tắc Đơn online; lưu xong thì menu và tab đổi ngay trên máy này
// [2026-12-28 07:00 PM Johnny Chu - Chu Hoàng Anh] L2-ONLINE-CON-DO — đang tắt mà còn đơn dở thì báo số đơn; đọc lại từ máy chủ sau khi lưu và khi mở mục này để số không cũ
export function OnlineSection(p: SectionProps) {
  const { call, t } = p, shop = useShopInfo(), left = shop?.online_left ?? 0, reread = useCallback(async () => shopInfo.set(await shopInfoApi(call).get()), [call]);
  useEffect(() => { void reread().catch(() => { /* nuot-loi: giữ số đang có, mục cài đặt vẫn dùng được */ }); }, [reread]);
  return (
    <>
      <SwitchSection {...p} field="online_orders" done={(on) => { const now = shopInfo.now(); if (now) shopInfo.set({ ...now, online_orders: on }); void reread().catch(() => { /* nuot-loi: công tắc đã lưu, máy này đã đổi theo ở dòng trên */ }); }} word={{ title: 'oo_title', intro: 'oo_intro', off: 'oo_off', on: 'oo_on', saved: 'gt_saved' }} />
      {left > 0 ? <p role="note">{t(shop?.online_orders === false ? 'oo_left_off' : 'oo_left', { n: left })}</p> : null}
    </>
  );
}
// [2026-12-31 10:33 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — công tắc bán khi mất mạng, mặc định tắt; lưu xong thì đọc lại thông tin cửa hàng để máy này đổi ngay
export function OfflineSaleSection(p: SectionProps) {
  const { call } = p, api = useMemo(() => offlineSwitchApi(call), [call]);
  return <SwitchSection {...p} field="offline_sale" own={api} done={() => { void shopInfoApi(call).get().then(shopInfo.set, () => { /* nuot-loi: công tắc đã lưu, máy này nhận khi tải lại */ }); }} word={{ title: 'mm_title', intro: 'mm_intro', off: 'mm_off', on: 'mm_on', saved: 'mm_saved' }} />;
}
// [2027-01-01 10:35 AM Johnny Chu - Chu Hoàng Anh] L1-CACH-BAY — hai công tắc màn chạm; lưu xong máy này đổi ngay
export function TouchSection(p: SectionProps) {
  const put = (k: 'touch_sale' | 'touch_on_pc') => (on: boolean) => { const now = shopInfo.now(); if (now) shopInfo.set({ ...now, [k]: on }); };
  return (
    <>
      <SwitchSection {...p} field="touch_sale" done={put('touch_sale')} word={{ title: 'mc_title', intro: 'mc_intro', off: 'mc_off', on: 'mc_on', saved: 'gt_saved' }} />
      <SwitchSection {...p} field="touch_on_pc" done={put('touch_on_pc')} word={{ title: 'mc_pc_title', intro: 'mc_pc_intro', off: 'mc_pc_off', on: 'mc_pc_on', saved: 'gt_saved' }} />
      <p><a href={touchHash('xem')}>{p.t('mc_try')}</a></p>
    </>
  );
}
interface Words { title: string; intro: string; off: string; on: string; saved: string }

function SwitchSection({ call, canEdit, t, f, field, own, word, done }: SectionProps & { field: SaleSwitch | 'offline_sale'; /** Action riêng của công tắc này. */ own?: SwitchApi; word: Words; done?: (on: boolean) => void }) {
  const api = useMemo(() => own ?? saleSwitchApi(call, field as SaleSwitch), [call, field, own]), [turn, setTurn] = useState(0), { got } = useLoaded<boolean>(`${field}:${turn}`, api.get);
  if (!got) return <State kind="loading" />;
  if ('error' in got) { const e = cashierError(got.error, [], t, f); return <State kind="error" error={{ message: e.title, hint: e.hint, code: e.code }} action={<Btn tone="primary" onClick={() => setTurn((n) => n + 1)}>{t('retry')}</Btn>} />; }
  return (
    <section aria-label={t(word.title)}>
      <p>{t(word.intro)}</p>
      <Editor first={got.data} save={async (on, reason) => { const got = await api.save(on, reason); done?.(got); return got; }} canEdit={canEdit} name={field} word={word} t={t} f={f} />
      {canEdit ? null : <p><small>{t('st_read_only')}</small></p>}
    </section>
  );
}

function Editor({ first, save, canEdit, name, word, t, f }: { name: string; word: Words; first: boolean; save: (on: boolean, reason: string) => Promise<boolean> } & Pick<SectionProps, 'canEdit' | 't' | 'f'>) {
  const [now, setNow] = useState(first), [next, setNext] = useState(first), [reason, setReason] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = async () => {
    setBusy(true); setNote(null);
    try { const got = await save(next, reason.trim()); setNow(got); setNext(got); setReason(''); setNote({ ok: true, text: t(word.saved) }); } catch (e) { const x = cashierError(e, [], t, f); setNote({ ok: false, text: [x.title, x.hint].filter(Boolean).join('. ') }); } finally { setBusy(false); }
  };
  return (
    <form className="ks-form ks-switch" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      {[false, true].map((on) => <label key={String(on)}><input type="radio" name={name} checked={next === on} disabled={!canEdit || busy} onChange={() => { setNext(on); setNote(null); }} /> {t(on ? word.on : word.off)}</label>)}
      {canEdit && next !== now ? <label>{t('ei_issuer_reason')}<input value={reason} maxLength={500} autoComplete="off" onChange={(e) => setReason(e.target.value)} /></label> : null}
      {note ? <p role={note.ok ? 'status' : 'alert'}>{note.text}</p> : null}
      {canEdit ? <Btn type="submit" tone="primary" disabled={busy || next === now || reason.trim().length < 3}>{t('dc_save')}</Btn> : null}
    </form>
  );
}
