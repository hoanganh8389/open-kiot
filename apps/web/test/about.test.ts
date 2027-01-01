// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 10:11 AM Johnny Chu - Chu Hoàng Anh] L1-CHAN-TRANG
import { expect, it, vi } from 'vitest';
import { aboutOnce } from '../src/controller/shell/useAbout';

it('mọi tab dùng chung một lượt hỏi phiên bản; hỏi hỏng thì lượt sau hỏi lại', async () => {
  const call = vi.fn().mockRejectedValueOnce(new Error('mất mạng')).mockResolvedValue({ data: { openSilk: { version: '9.9.9' } } });
  await expect(aboutOnce(call)).rejects.toThrow('mất mạng');
  const [a, b] = await Promise.all([aboutOnce(call), aboutOnce(call)]);
  expect([a.openSilk?.version, b]).toEqual(['9.9.9', a]);
  expect(call).toHaveBeenCalledTimes(2);
});
