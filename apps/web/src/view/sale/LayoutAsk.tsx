// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 06:21 PM Johnny Chu - Chu Hoàng Anh] L1-CACH-BAY — dấu data-shell-sheet: phím tắt của màn bán không chạy sau lưng câu hỏi.
// [2026-12-28 08:09 PM Johnny Chu - Chu Hoàng Anh] L2-KIEU-BAY — VIEW hộp hỏi một lần: màn bán bày kiểu Đơn giản hay Nhiều thông tin (render(), open-pos@104b3075:includes/class-tgs-pos-pc-ux-choice.php:246-345). Không tích sẵn kiểu nào.
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Badge, Btn, Sheet } from '@bizcity/web-shell/ui-kit';
import { useLayoutAsk } from '../../controller/sale/useLayoutAsk';
import type { KeyedCall } from '../../model/http';
import { cashierError } from '../../model/sale/errors';
import type { Fmt } from '../../model/sale/money';
import { LAYOUT_CHOICES } from '../../model/settings/sale-layout';

export function LayoutAsk({ call, t, f }: { call: KeyedCall; t: ShellT; f: Fmt }) {
  const x = useLayoutAsk(call);
  if (!x.open) return null;
  const e = x.error ? cashierError(x.error, [], t, f) : null;
  return (
    <Sheet open title={t('lo_ask')} busy={x.busy} onClose={x.close} error={e ? [e.title, e.hint].filter(Boolean).join('. ') : null}
      footer={<><Btn disabled={x.busy} onClick={x.close}>{t('lo_later')}</Btn><Btn tone="primary" disabled={!x.picked || x.busy} onClick={() => void x.save()}>{t('lo_yes')}</Btn></>}>
      <p data-shell-sheet>{t('lo_ask_sub')}</p>
      <div role="radiogroup" aria-label={t('lo_ask')} style={{ display: 'grid', gap: 'var(--space-3)' }}>
        {LAYOUT_CHOICES.map((k) => (
          <label key={k} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 'var(--space-3)', padding: 'var(--space-3)', cursor: 'pointer', border: x.picked === k ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
            <input type="radio" name="kieu-bay" checked={x.picked === k} disabled={x.busy} onChange={() => x.pick(k)} />
            <span style={{ display: 'grid', gap: 4 }}><b>{t(`lo_n.${k}`)} {k === 'detail' ? <Badge>{t('lo_now')}</Badge> : null}</b><Shot kind={k} /><small>{t(`lo_d.${k}`)}</small></span>
          </label>
        ))}
      </div>
      <p><small>{t('lo_change')}</small></p>
    </Sheet>
  );
}

const bar = (h: number, tone = 'var(--border)') => ({ display: 'block', height: h, background: tone, borderRadius: 2 });
/** Hình mẫu vẽ bằng khối màu: không phải ảnh chụp nên không cũ đi khi màn bán đổi. */
function Shot({ kind }: { kind: 'simple' | 'detail' }) {
  const box = { display: 'grid', gap: 6, padding: 8, background: 'var(--muted)', borderRadius: 6 } as const;
  if (kind === 'simple') {
    return <span aria-hidden style={{ ...box, gridTemplateColumns: '1fr 2fr' }}><span style={{ display: 'grid', gap: 6, alignContent: 'space-between' }}><i style={bar(8)} /><i style={bar(8)} /><i style={bar(14, 'var(--primary)')} /></span>
      <span style={{ display: 'grid', gap: 6, gridTemplateColumns: 'repeat(4, 1fr)' }}>{Array.from({ length: 8 }, (_, i) => <i key={i} style={bar(22)} />)}</span></span>;
  }
  return <span aria-hidden style={{ ...box, gridTemplateColumns: 'repeat(7, 1fr)' }}>{Array.from({ length: 28 }, (_, i) => <i key={i} style={bar(8, i < 7 ? 'var(--primary)' : undefined)} />)}</span>;
}
