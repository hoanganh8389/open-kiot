// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-26 11:59 PM Johnny Chu - Chu Hoàng Anh] SR-K1B — phiên web Kiot: khung sau đăng nhập, gắn vé, 401 ⇒ làm mới một lần, làm mới hỏng ⇒ hết phiên, core.auth.* không tự làm mới.
import { describe, expect, it } from 'vitest';
import { createSessionCall, restore, stageAfter } from '../src/model/session';

const login = (t: string, must = false) => ({ accessToken: t, user: { id: '1', email: 'a@vi-du.test' }, mustChangePassword: must });
const unauth = Object.assign(new Error('401'), { status: 401, code: 'UNAUTHORIZED' });

function harness(opts: { refreshTo?: string | null; failWith?: unknown } = {}) {
  let token: string | null = 'cu';
  const seen: (string | null)[] = [];
  let expired = 0, refreshed = 0;
  const call = createSessionCall({
    makeCall: (t) => async (id) => { seen.push(t); if (t === 'cu' && id !== 'core.auth.me') throw opts.failWith ?? unauth; if (id === 'core.auth.me') throw unauth; return { ok: t }; },
    getToken: () => token,
    refresh: async () => { refreshed++; return opts.refreshTo ? login(opts.refreshTo) : null; },
    onToken: (r) => { token = r.accessToken; },
    onExpired: () => { expired++; },
  });
  return { call, seen, get: () => ({ token, expired, refreshed }) };
}

describe('SR-K1B phiên web', () => {
  it('mật khẩu tạm ⇒ bắt đổi trước khi vào app', () => {
    expect(stageAfter(login('x', true)).kind).toBe('change-password');
    expect(stageAfter(login('x')).kind).toBe('app');
  });

  it('401 ⇒ làm mới một lần, gọi lại với vé mới', async () => {
    const h = harness({ refreshTo: 'moi' });
    expect(await h.call('kiot.quay.list', {})).toEqual({ ok: 'moi' });
    expect(h.seen).toEqual(['cu', 'moi']);
    expect(h.get()).toMatchObject({ token: 'moi', refreshed: 1, expired: 0 });
  });

  it('làm mới hỏng ⇒ hết phiên, ném lỗi gốc', async () => {
    const h = harness({ refreshTo: null });
    await expect(h.call('kiot.quay.list', {})).rejects.toBe(unauth);
    expect(h.get()).toMatchObject({ refreshed: 1, expired: 1 });
  });

  it('lỗi khác 401 không làm mới', async () => {
    const forbidden = Object.assign(new Error('403'), { status: 403, code: 'FORBIDDEN' });
    const h = harness({ refreshTo: 'moi', failWith: forbidden });
    await expect(h.call('kiot.quay.list', {})).rejects.toBe(forbidden);
    expect(h.get().refreshed).toBe(0);
  });

  it('core.auth.* bị 401 không tự làm mới (không vòng lặp)', async () => {
    const h = harness({ refreshTo: 'moi' });
    await expect(h.call('core.auth.me', {})).rejects.toBe(unauth);
    expect(h.get().refreshed).toBe(0);
  });

  it('khôi phục: cookie còn ⇒ kết quả đăng nhập; không ⇒ null', async () => {
    expect(await restore(async () => login('r'))).toMatchObject({ accessToken: 'r' });
    expect(await restore(async () => { throw unauth; })).toBeNull();
  });
});
