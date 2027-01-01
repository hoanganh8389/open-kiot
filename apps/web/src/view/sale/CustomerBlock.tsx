// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:29 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-2 — ghi chú tổng về khối khách như mockup; các nút tra cứu đứng cùng hàng với ghi chú.
// [2026-12-27 12:13 PM Johnny Chu - Chu Hoàng Anh] L1-KHACH — VIEW khối khách hàng ở chân màn bán: ô tìm (F4), khách mới theo SĐT, thông tin khách chỉ đọc. ADAPT open-pos@104b3075:react/src/features/sale/{parts/SaleCustomerBlock,legacy/LegacyCustomerSearch}.tsx.
// [2027-01-01 01:43 PM Johnny Chu - Chu Hoàng Anh] L2-CA-MAT-MANG — ô ghi khách theo SĐT khi mất mạng.
import { useState } from 'react';
import type { ShellT } from '@bizcity/web-shell/i18n-core';
import { Btn } from '@bizcity/web-shell/ui-kit';
import type { Sale } from '../../controller/sale/useSale';
import { isLocked } from '../../model/sale/cart';
import { cashierError } from '../../model/sale/errors';
import { showMoney, type Fmt } from '../../model/sale/money';
import { CUSTOMERS_HASH, customersHash, LOOKUP_HASH, ORDERS_HASH } from '../../model/route';
import { PointsLine } from './PointsPanel';
import { NoteField } from './SummaryParts';
import { CustomerSheet } from '../customers/CustomerSheet';

export function CustomerBlock({ s, t, f }: { s: Sale; t: ShellT; f: Fmt }) {
  const { customer: box, tab } = s;
  const { care } = s, c = tab.customer;
  const locked = isLocked(tab) || Boolean(tab.exchange); // đơn đổi giữ khách của đơn gốc
  const canEdit = care.canEdit && !locked && !care.opening;
  const field = (label: string, value: string, edit?: string) => (
    <div className="ks-field"><label><span>{label}</span><input readOnly tabIndex={-1} value={value} title={value || undefined} /></label>
      {edit && c ? <Btn size="sm" disabled={!canEdit} aria-label={t(edit)} title={t(canEdit ? 'cb_edit_hint' : care.isNew ? 'cb_edit_new' : 'cb_edit_off')} onClick={() => void care.openEdit()}>{t('cb_edit')}</Btn> : null}</div>
  );
  const history = () => { location.hash = c ? customersHash(c.phone, care.code ?? '') : CUSTOMERS_HASH; };
  const lookup = () => { location.hash = LOOKUP_HASH; };
  return (
    <div className="ks-customer">
      <div className="ks-search">
        <label className="ks-field"><span>{t('customer_label')}</span>
          <input ref={box.ref} type="text" role="combobox" aria-expanded={box.items !== null} aria-controls="ks-customers" autoComplete="off" spellCheck={false} disabled={locked} readOnly={Boolean(c)}
            placeholder={t('customer_ph')} title={c?.name} value={c ? c.phone || c.name : box.q} onChange={(e) => box.setQ(e.target.value)}
            onBlur={() => { if (!box.creating) box.close(); }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); if (!c) box.enter(); }
              else if (e.key === 'ArrowDown') { e.preventDefault(); box.move(1); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); box.move(-1); }
              else if (e.key === 'Escape') box.close();
            }} />
        </label>
        {(c || box.q) && !locked ? <button type="button" className="ks-x ks-customer-x" aria-label={t(c ? 'customer_drop' : 'customer_wipe')} title={t(c ? 'customer_drop' : 'customer_wipe')} onClick={c ? box.clear : box.reset}>×</button> : null}
        <button type="button" className="ks-x ks-customer-globe" aria-label={t('cb_globe')} title={t('cb_globe')} onClick={lookup}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg></button>
        {!c && !locked ? <button type="button" className="ks-customer-add" title={t('cb_add_hint')} onClick={() => care.openAdd(box.q)}>{t('cb_add')}</button> : null}
        {c && box.byPhone ? <p className="ks-warn" role="status">{t('off_customer_said', { phone: box.byPhone })}</p> : null}
        {box.offlinePhone ? <OfflineCustomer key={box.offlinePhone} phone={box.offlinePhone} take={box.takePhone} t={t} /> : box.error ? <p className="ks-warn" role="alert">{cashierError(box.error, [], t, f).title}</p> : null}
        {c && box.existed ? <p className="ks-warn" role="status">{t('customer_existed', { phone: box.existed.phone, name: box.existed.name, code: box.existed.code })}</p> : null}
        {!c && box.creating ? <NewCustomer s={s} t={t} /> : !c && box.items ? (
          <div className="ks-found ks-found-up" onMouseDown={(e) => e.preventDefault()}>
            <table id="ks-customers" role="listbox" aria-label={t('customers_found')}><tbody>
              {box.items.map((x, i) => (
                <tr key={x.code} role="option" aria-selected={i === box.cursor} onMouseEnter={() => box.setCursor(i)} onClick={() => box.choose(x)}><td>{x.phone || x.code}</td><td>{x.name}</td><td className="ks-num">{x.order_count > 0 ? t('customer_orders_n', { n: x.order_count }) : ''}</td></tr>
              ))}
              {box.items.length === 0 ? <tr><td className="ks-none">{t('customer_none')}</td></tr> : null}
            </tbody></table>
            <div className="ks-found-foot">
              <Btn size="sm" onClick={box.reset}>{t('walk_in')}</Btn>
              {box.canCreate ? <Btn size="sm" tone="primary" disabled={!box.phone} title={box.phone ? undefined : t('customer_need_phone')} onClick={box.startCreate}>{t('customer_new')}</Btn> : null}
            </div>
          </div>
        ) : null}
        {care.error ? <p className="ks-warn" role="alert">{cashierError(care.error, [], t, f).title}</p> : null}
        {care.said ? <p className="ks-warn" role="status">{t(`cb_${care.said.how}`, { name: care.said.name, phone: care.said.phone })}</p> : null}
      </div>
      <div className="ks-customer-info">
        {field(t('customer_code'), c ? c.code ?? (c.saved ? c.phone : t('customer_is_new')) : t('customer_walk_code'))}
        {field(t('customer_name'), c ? c.name : t('customer_walk_name'), 'cb_edit_name')}
        {field(t('c_address'), c?.address ?? '', 'cb_edit_address')}
        {field(t('cb_tax'), c?.taxCode ?? '', 'cb_edit_tax')}
        {field(t('c_email'), c?.email ?? '', 'cb_edit_email')}
      </div>
      <NoteField s={s} t={t} />
      <div className="ks-customer-more">
        <div className="ks-customer-links">
          <Btn size="sm" onClick={() => { location.hash = ORDERS_HASH; }}>{t('cb_today')}</Btn>
          <Btn size="sm" title={t(c ? 'cb_shop_of' : 'cb_shop_all')} onClick={history}>{t('cb_shop')}</Btn>
          <Btn size="sm" title={t('cb_all_hint')} onClick={lookup}>{t('cb_all')}</Btn>
          {care.owed ? <Btn size="sm" tone="danger" title={t('cb_owes_hint')} onClick={history}>{t('cb_owes', { amount: showMoney(care.owed, f) })}</Btn> : null}
        </div>
        <PointsLine s={s} t={t} f={f} />
      </div>
      {care.ask ? <CustomerSheet api={s.customers} ask={care.ask} canEdit={care.editOn} onDone={care.done} onClose={care.closeForm} t={t} f={f} /> : null}
    </div>
  );
}

function OfflineCustomer({ phone, take, t }: { phone: string; take: (name: string) => void; t: ShellT }) {
  const [name, setName] = useState('');
  return (
    <form className="ks-found ks-found-up ks-new-customer" aria-label={t('off_customer')} onSubmit={(e) => { e.preventDefault(); take(name); }}>
      <label className="ks-field"><span>{t('off_customer_name', { phone })}</span><input value={name} maxLength={200} placeholder={t('off_customer_ph')} onChange={(e) => setName(e.target.value)} /></label>
      <Btn type="submit" size="sm" tone="primary">{t('off_customer')}</Btn>
    </form>
  );
}

function NewCustomer({ s, t }: { s: Sale; t: ShellT }) {
  const [name, setName] = useState('');
  return (
    <form className="ks-found ks-found-up ks-new-customer" onSubmit={(e) => { e.preventDefault(); void s.customer.create(name); }} onKeyDown={(e) => { if (e.key === 'Escape') s.customer.reset(); }}>
      <label className="ks-field"><span>{t('customer_new_name', { phone: s.customer.phone ?? '' })}</span><input autoFocus value={name} maxLength={200} onChange={(e) => setName(e.target.value)} /></label>
      <Btn type="submit" size="sm" tone="primary" disabled={!name.trim() || s.customer.checking}>{t('customer_use_new')}</Btn>
    </form>
  );
}
