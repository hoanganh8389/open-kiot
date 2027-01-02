// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-02 05:32 PM Johnny Chu - Chu Hoàng Anh] MAT-HANG-HOI — VIEW nút Đổi mã, Đổi trạng thái ở trang chi tiết danh mục: mở hộp hỏi giá trị mới rồi mới gửi. Đặt ở khe header-trailing của lõi.
import { useContext, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import type { Call } from '@bizcity/web-shell/components';
import type { ActionMeta } from '@bizcity/web-shell/model';
import { registerSlotWidget, slots, type SlotContext } from '@bizcity/web-shell/slots';
import { Btn, Sheet } from '@bizcity/web-shell/ui-kit';
import { AdminAsksContext, useAsk } from '../../controller/shell/admin-asks';
import { vi } from '../../i18n/vi';
import { ASK_SCREENS, nextStatuses, statusName } from '../../model/admin-form';

interface Props { call: Call; action: ActionMeta; row: Record<string, unknown>; onClose: () => void; onDone: () => void }

function AskSheet({ call, action, row, onClose, onDone }: Props) {
  const x = useAsk(call, action, String(row.id), onDone), [value, setValue] = useState('');
  const field = action.verb === 'status' ? 'status' : 'code', now = String(row[field] ?? ''), next = nextStatuses(now);
  const submit = (e: FormEvent) => { e.preventDefault(); if (value.trim()) x.send({ [field]: value.trim() }); };
  return (
    <Sheet open title={action.label} onClose={onClose} error={x.error} footer={<><Btn onClick={onClose}>{vi.askCancel}</Btn><Btn type="submit" form="kiot-ask" tone="primary" busy={x.busy} disabled={!value.trim()}>{vi.askSave}</Btn></>}>
      <form id="kiot-ask" className="bz-field kiot-ask" autoComplete="off" onSubmit={submit}>
        {field === 'code' ? <>
          <label htmlFor="kiot-ask-v">{vi.askCode}</label>
          <input id="kiot-ask-v" value={value} maxLength={64} onChange={(e) => setValue(e.target.value)} />
          <span className="bz-hint">{vi.askCodeHint.replace('{code}', now)}</span>
        </> : next.length === 0 ? <p>{vi.askStatusEnd}</p> : <>
          <label htmlFor="kiot-ask-v">{vi.askStatus}</label>
          <select id="kiot-ask-v" value={value} onChange={(e) => setValue(e.target.value)}>
            <option value="">{vi.askPick}</option>
            {next.map((s) => <option key={s} value={s}>{statusName(s)}</option>)}
          </select>
          <span className="bz-hint">{vi.askStatusHint.replace('{now}', statusName(now))}</span>
        </>}
      </form>
    </Sheet>
  );
}

function AskButtons({ ctx }: { ctx: SlotContext }) {
  const { asks, reload } = useContext(AdminAsksContext), [on, setOn] = useState<ActionMeta | null>(null);
  const row = ctx.record as Record<string, unknown> | undefined;
  if (!row || row.archived) return null;
  return <>
    {asks.map((a) => <button key={a.id} type="button" onClick={() => setOn(a)}>{a.label}</button>)}
    {on ? createPortal(<AskSheet call={ctx.call as Call} action={on} row={row} onClose={() => setOn(null)} onDone={() => { setOn(null); reload(); }} />, document.body) : null}
  </>;
}

const ID = 'kiot.hoi-gia-tri';
for (const screen of ASK_SCREENS) {
  const id = `${ID}.${screen.replace('.', '-')}`;
  if (!slots.ids().includes(id)) registerSlotWidget({ id, slot: `detail:${screen}:header-trailing`, render: (ctx) => <AskButtons ctx={ctx} /> });
}
