// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2026-12-14 09:33 PM Johnny Chu - Chu Hoàng Anh] P1-10 — API chạy trên Universal App Runner của lõi: chạy THẬT apps/api/src/main.ts ở hồ sơ production (tiến trình riêng, vai kiot_app).
//   Chưa cài module ⇒ không khởi động; mã module khác bản đã cài ⇒ không khởi động; cài đúng ⇒ nghe cổng, sẵn sàng, đủ action.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawn, type ChildProcess } from 'node:child_process';
import { createServer as tcp } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://kiot:kiot-dev@127.0.0.1:55530/kiot_test';
if (!/test/.test(new URL(url).pathname)) throw new Error(`Từ chối chạy test trên CSDL không phải test: ${url}`);
process.env.DATABASE_URL = url;
process.env.KIOT_APP_ROLE = 'kiot_app';
process.env.JWT_SECRET ??= 'kiot-test-secret-khong-dung-o-ban-that';

const API = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let migrateInstance: typeof import('../src/migrate.js').migrateInstance;
let port = 0;
const running = new Set<ChildProcess>();

async function sql(text: string, v: unknown[] = []) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return (await c.query(text, v)).rows; } finally { await c.end(); }
}

/** Chạy main.ts; trả mã thoát + lời báo nếu tiến trình dừng, hoặc 'up' khi health trả lời. */
async function boot(env: Record<string, string> = {}): Promise<{ up: boolean; code: number | null; out: string }> {
  const p = spawn(process.execPath, ['--import', 'tsx', 'src/main.ts'], { cwd: API,
    env: { ...process.env, NODE_ENV: 'production', DB_SET_ROLE: 'kiot_app', PORT: String(port), HOST: '127.0.0.1', ...env } });
  running.add(p);
  let out = '';
  let code: number | null | undefined;
  p.stdout!.on('data', (d) => { out += d; });
  p.stderr!.on('data', (d) => { out += d; });
  p.on('close', (c) => { code = c; running.delete(p); });
  for (let i = 0; i < 300 && code === undefined; i++) {
    const r = await fetch(`http://127.0.0.1:${port}/api/v1/system/health/ready`).catch(() => null);
    if (r?.ok) return { up: true, code: null, out };
    await new Promise((ok) => { setTimeout(ok, 150); });
  }
  return { up: false, code: code ?? null, out };
}
async function stopAll() {
  await Promise.all([...running].map((p) => new Promise((ok) => { p.once('close', ok); p.kill('SIGTERM'); })));
}

beforeAll(async () => {
  port = await new Promise<number>((ok) => { const s = tcp(); s.listen(0, '127.0.0.1', () => { const a = s.address() as { port: number }; s.close(() => ok(a.port)); }); });
  ({ migrateInstance } = await import('../src/migrate.js'));
  await migrateInstance(() => {});
});

afterAll(async () => {
  await stopAll();
  const { closeDatabase } = await import('@bizcity/server');
  await closeDatabase();
});

describe('P1-10 Kiot trên Universal App Runner', () => {
  it('job migrate ghi module kiot vào sổ của lõi: đang dùng, có băm mã', async () => {
    const [row] = await sql("SELECT version, status, build_hash FROM module_registry WHERE key = 'kiot'");
    expect(row).toMatchObject({ version: '0.1.2', status: 'active' }); // [2026-12-15 02:05 PM Johnny Chu - Chu Hoàng Anh] P3-1 — module 0.1.2: manifest khai thêm kiot.sale.quote / confirm
    expect(row.build_hash).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it('production + module chưa cài ⇒ không khởi động, báo mã và cách sửa', async () => {
    await sql("DELETE FROM module_registry WHERE key = 'kiot'");
    const r = await boot();
    expect(r).toMatchObject({ up: false, code: 1 });
    expect(r.out).toContain('UAR_MODULE_NOT_INSTALLED');
  });

  it('production + mã module khác bản đã cài ⇒ không khởi động', async () => {
    await migrateInstance(() => {});
    await sql("UPDATE module_registry SET build_hash = 'sha256:' || repeat('0', 64) WHERE key = 'kiot'");
    const r = await boot();
    expect(r).toMatchObject({ up: false, code: 1 });
    expect(r.out).toContain('UAR_MODULE_NOT_INSTALLED');
    await migrateInstance(() => {}); // hồ sơ dev: ghi lại băm đúng
  });

  it('đã cài ⇒ chạy, sẵn sàng dưới vai kiot_app; đủ action Kiot + danh mục + lõi; /metrics đóng khi chưa có khoá', async () => {
    const r = await boot();
    expect(r.up, r.out).toBe(true);
    const base = `http://127.0.0.1:${port}`;
    const ready = await (await fetch(`${base}/api/v1/system/health/ready`)).json() as { data: { app: string; checks: Record<string, string> } };
    expect(ready.data.app).toBe('open-kiot');
    expect(ready.data.checks).toMatchObject({ database: 'pass', schema: 'pass', modules: 'pass' });
    const routes = Object.keys(await (await fetch(`${base}/api/v1/system/core-routes`)).json() as object);
    expect(routes).toEqual(expect.arrayContaining(['kiot.quay.list', 'kiot.quay.create', 'kiot.system.info', 'catalog.item.list', 'core.meta.about', 'core.meta.menu', 'core.module.list']));
    expect((await fetch(`${base}/metrics`)).status).toBe(404);
    expect((await fetch(`${base}/api/v1/kiot/quay`)).status).toBe(401);
    await stopAll();
  });

  it('module kiot là bắt buộc: không gỡ được khỏi bản cài', async () => {
    const { uninstallModules } = await import('@bizcity/server');
    const { MODULES } = await import('../src/modules.js');
    const rep = await uninstallModules(MODULES, ['kiot'], { by: 'test' });
    expect(rep.uninstalled).toEqual([]);
    expect(rep.errors.join()).toContain('UAR_MODULE_REQUIRED');
  });
});
