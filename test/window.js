// 앱 창을 띄우고, 사람처럼 누르고 읽는 도구예요.
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url), { _electron } = require('playwright');
const shots = process.argv[2]; if (shots) await mkdir(shots, { recursive: true });

export async function openWindow(args, env) {
  const logs = [], app = await _electron.launch({ executablePath: require('electron'), args: [...args, '--no-sandbox', '--password-store=basic', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], env: { ...process.env, ...env } });
  app.process().stderr.on('data', (d) => logs.push(String(d))); const page = await app.firstWindow(); page.setDefaultTimeout(10_000);
  page.on('pageerror', (e) => { throw e; }); page.on('console', (m) => { if (m.type() === 'error') logs.push('page: ' + m.text()); });
  await page.waitForSelector('html:not([hidden])', { state: 'attached' });
  return {
    app, page, logs,
    shot: async (n) => { if (shots) { await page.waitForTimeout(700); await page.screenshot({ path: join(shots, n + '.png') }); } },
    see: (text) => page.getByText(text, { exact: false }).filter({ visible: true }).first().waitFor(),
    press: (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true }).first().click(),
    title: (text) => page.locator('.pop[data-on=true] h2', { hasText: text }).waitFor(),
    closed: () => page.locator('.pop[data-on=false]').waitFor({ state: 'attached' }),
  };
}

export async function step(name, run) { const t = Date.now(); await run(); console.log(`ok  ${name} (${Date.now() - t}ms)`); }
export async function failed(w, e) {
  if (shots) await w?.page.screenshot({ path: join(shots, 'failed.png') }).catch(() => {});
  console.error(e, '\n', (w?.logs ?? []).filter((l) => !/dbus|gpu|vaapi|gl_|GL Driver/i.test(l)).slice(-15).join('')); process.exitCode = 1;
}
