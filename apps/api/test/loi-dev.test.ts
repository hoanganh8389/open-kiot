// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// [2026-12-07 05:27 PM Johnny Chu - Chu Hoàng Anh] CLL-06 (cll:0002, open-silk ADR-0014) — tools/loi-dev.mjs dùng CLI của lõi (@bizcity/cli) cho MỌI gói workspace có lõi;
//   dùng sai / CI ⇒ dừng (thoát 2) và không đổi node_modules. Nối thật vào bản open-silk build sẵn: thử tay, ghi trong PR (cần bản open-silk cạnh bên).
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TOOL = path.join(ROOT, 'tools', 'loi-dev.mjs');
const run = (args: string[], env: Record<string, string> = {}) => {
  const e = { ...process.env, ...env } as Record<string, string | undefined>;
  if (!('CI' in env)) delete e.CI;
  return spawnSync(process.execPath, [TOOL, ...args], { cwd: ROOT, encoding: 'utf8', env: e as NodeJS.ProcessEnv });
};
const platformAt = (dir: string) => realpathSync(path.join(ROOT, dir, 'node_modules', '@bizcity', 'platform'));

describe('CLL-06 cll:0002 — pnpm core:link / core:unlink qua @bizcity/cli của lõi', () => {
  it('plan: mọi gói workspace đã cài lõi (api, web, hai module) — nối thiếu một gói là chạy hai bản lõi', async () => {
    const { workspaceDirs } = await import(TOOL);
    expect(workspaceDirs(ROOT)).toEqual(['apps/api', 'apps/web', 'modules/ban-hang', 'modules/quay']);
    const r = run(['plan']);
    expect(r.status).toBe(0);
    expect(r.stdout.trim().split(/\r?\n/)).toEqual(['apps/api', 'apps/web', 'modules/ban-hang', 'modules/quay']);
  });

  it('CLI của lõi được cài và chạy (bizcity help)', () => {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'node_modules', '@bizcity', 'cli', 'bin', 'bizcity.mjs'), 'help'], { encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('dev link-core');
  });

  it('dùng sai / thư mục không phải open-silk / CI ⇒ thoát 2, node_modules giữ bản ghim', () => {
    const before = [platformAt('apps/api'), platformAt('modules/quay')];
    expect(run(['link']).status).toBe(2);
    const bad = run(['link', path.join(ROOT, 'khong-co-open-silk')]);
    expect(bad.status).toBe(2);
    expect(bad.stderr).toContain('CLI_CORE_NOT_FOUND');
    const ci = run(['link', ROOT], { CI: '1' });
    expect(ci.status).toBe(2);
    expect(ci.stderr).toContain('CLI_LINK_CORE_REFUSED');
    expect(run(['lam-gi']).status).toBe(2);
    expect([platformAt('apps/api'), platformAt('modules/quay')]).toEqual(before);
    expect(before[0]).toContain(`${path.sep}.pnpm${path.sep}`);
  });
});
