import { BrowserWindow, app, clipboard, dialog, ipcMain, net, safeStorage, session as sessions, shell } from 'electron';
import { cp, mkdir, rename, rm, rmdir } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as auth from './auth.js';
import { set } from './endpoints.js';
import * as game from './game.js';
import { install, isEmpty, readPlan, repair } from './install.js';
import { useFetch } from './net.js';
import { loadPack } from './pack.js';
import { ping } from './ping.js';
import { getShader, useShader } from './shaders.js';
import { accounts, clean, memoryLimits, readJson, writeSafe } from './store.js';

// 테스트에서만 가짜 서버와 따로 만든 폴더를 써요. 설치된 런처에서는 무시해요.
const test = !app.isPackaged && process.env.MCHDF_TEST ? JSON.parse(process.env.MCHDF_TEST) : null;
app.setPath('userData', test?.userData ?? join(app.getPath('appData'), 'mchdf-launcher'));
if (test) set(test.endpoints);

const file = (p) => fileURLToPath(new URL(p, import.meta.url));
const data = (name) => join(app.getPath('userData'), name);
const limits = memoryLimits();
let win, pack, session, settings, store, job = null, running = null, crashed = null, shaderJob = null, login = null, pinging = null, moving = false, saving = Promise.resolve();

const state = { version: app.getVersion(), account: null, skin: null, signing: false, server: { status: 'wait', players: 0 }, job: null, check: { stage: '' }, shader: null, limits, settings: null };
const send = (channel, value) => { if (win && !win.isDestroyed()) win.webContents.send(channel, value); };
let queued = false;
function push(change) {
  Object.assign(state, change);
  if (!queued) { queued = true; setTimeout(() => { queued = false; send('state', state); }, 30); }
}
const popup = (id) => send('popup', id);
const save = () => { push({ settings }); return saving = saving.catch(() => {}).then(() => writeSafe(data('settings.json'), JSON.stringify(settings))); };
const online = () => !!test || net.isOnline();

// ── 로그인 ────────────────────────────────
async function picture(url) {
  if (!url) return null;
  const res = await net.fetch(url.replace(/^http:/, test ? 'http:' : 'https:'), { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`skin ${res.status}`);
  return `data:image/png;base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
}
async function showAccount() {
  const p = session?.profile, id = p?.id;
  push({ account: p ? { id, name: p.name } : null, skin: null });
  if (!p) return;
  const [skin, cape] = await Promise.all([picture(p.skin).catch(() => null), picture(p.cape).catch(() => null)]);
  if (session?.profile.id === id) push({ skin: { id, skin, cape, slim: p.slim } });
}
async function remember(next) { session = next; if (next) await store.save(next); else await store.clear(); }

function loginWindow(request) {
  return new Promise((ok, no) => {
    // 로그인 창의 쿠키는 남기지 않아서, 계정을 바꿀 때 이전 계정이 섞이지 않아요.
    const w = login = new BrowserWindow({ parent: win, modal: true, width: 520, height: 680, title: '로그인', autoHideMenuBar: true, minimizable: false, maximizable: false, backgroundColor: '#FFFFFF', webPreferences: { session: sessions.fromPartition(`login-${Date.now()}`), sandbox: true, contextIsolation: true } });
    let done = false;
    const end = (f, v) => { if (done) return; done = true; login = null; f(v); setImmediate(() => { if (!w.isDestroyed()) w.destroy(); }); };
    const look = (e, url) => { try { const code = auth.answer(url, request.state); if (code) { e.preventDefault(); end(ok, code); } } catch (x) { e.preventDefault(); end(no, x); } };
    w.webContents.on('will-redirect', look); w.webContents.on('will-navigate', look);
    w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
    w.webContents.on('did-fail-load', (_, code, text, url, main) => { if (main && code !== -3) end(no, new auth.AuthError('offline', text)); });
    w.on('closed', () => end(no, new auth.AuthError('closed')));
    w.loadURL(request.url).catch(() => {});
  });
}
async function signIn() {
  if (state.signing) { login?.focus(); return; }
  const before = session;
  if (!pack.microsoftClientId) return popup('notReady');
  halt(); push({ signing: true });
  try {
    const request = auth.begin(pack.microsoftClientId), code = await loginWindow(request);
    await remember(await auth.finish(pack.microsoftClientId, code, request.verifier));
    push({ signing: false }); showAccount();
  } catch (e) {
    console.error('login:', e.message); push({ signing: false });
    // 계정을 바꾸다가 창을 닫으면 쓰던 계정을 그대로 둬요.
    if (!(before && e.kind === 'closed')) popup(e.kind ?? 'loginFail');
  }
}
async function signOut() { halt(); await remember(null); showAccount(); }

// ── 서버 상태 ──────────────────────────────
function look() {
  return pinging ??= (async () => {
    let next;
    for (let n = 0; n < 2 && !next; n++) next = await ping(pack.server).then((r) => ({ status: 'open', players: r.players }), () => null);
    push({ server: next ?? { status: online() ? 'closed' : 'offline', players: 0 } });
    return state.server.status;
  })().finally(() => { pinging = null; });
}

// ── 게임 ─────────────────────────────────
const working = () => !!job || !!running || moving || state.check.stage === 'run';
function halt() { job?.abort(new Error('stopped')); job = null; if (!running) push({ job: null }); }

async function play({ alone = false } = {}) {
  if (working() || state.signing) return;
  if (!session) return signIn();
  const me = job = new AbortController(), { signal } = me, mine = () => job === me;
  let update = false, last = 0, p = 0;
  const show = (v) => { if (mine()) push({ job: { update, ...v } }); };
  try {
    if (!(await readPlan(settings.dir))) show({ stage: 'run', p: 0 }); else show({ stage: 'open' });
    const fresh = await auth.refresh(pack.microsoftClientId, session); signal.throwIfAborted();
    if (fresh !== session) await remember(fresh);
    const plan = await install(pack, settings.dir, {
      signal,
      onStart: (v) => { update = v.update; show({ stage: 'run', p: 0 }); },
      onProgress: ({ group, got, total }) => { p = total ? 100 * got / total : 0; if (Date.now() - last > 100) { last = Date.now(); show({ stage: 'run', p, group, got, total }); } },
    });
    show({ stage: 'open' });
    const visit = settings.join && !alone;
    if (visit && await look() !== 'open') { signal.throwIfAborted(); job = null; push({ job: null }); return popup('server'); }
    await applyShader(signal); signal.throwIfAborted();
    const g = running = await game.start(plan, settings.dir, { session, memory: settings.memory, full: settings.full, server: visit ? pack.server : null, list: pack.server, clientId: pack.microsoftClientId, version: app.getVersion() });
    g.child.once('exit', (code, sig) => ended(g, code, sig));
    await game.waitForWindow(g);
    if (running !== g) return;
    job = null; push({ job: { stage: 'play' } });
    if (settings.hide) win.minimize();
  } catch (e) {
    if (!mine()) return;
    console.error('play:', e.message); job = null;
    if (e.kind === 'expired' || e.kind === 'noGame') { push({ job: null }); await remember(null); showAccount(); return popup(e.kind); }
    if (e.kind && e.kind !== 'offline') { push({ job: null }); return popup(e.kind); }
    push({ job: { update, stage: 'fail', p, reason: online() ? 'problem' : 'offline' } });
  }
}
function ended(g, code, sig) {
  if (running !== g) return;
  running = null; job = null; push({ job: null });
  if (win.isMinimized()) win.restore();
  if (code !== 0 || sig) { crashed = g.at; popup('crash'); }
}

// ── 셰이더 ────────────────────────────────
async function applyShader(signal) {
  const key = settings.shader;
  await useShader(settings.dir, key === 'off' ? null : await getShader(key, pack, settings.dir, { signal }));
}
async function chooseShader(key) {
  if (key === settings.shader || !(key === 'off' || pack.shaders[key])) return;
  shaderJob?.abort(); const me = shaderJob = new AbortController();
  try {
    push({ shader: { key, p: 0 } });
    if (key !== 'off') await getShader(key, pack, settings.dir, { signal: me.signal, onProgress: (p) => { if (shaderJob === me) push({ shader: { key, p } }); } });
    if (shaderJob !== me) return;
    settings.shader = key; push({ shader: null }); await save();
  } catch (e) {
    if (shaderJob !== me) return;
    console.error('shader:', e.message); push({ shader: null }); popup('shaderFail');
  } finally { if (shaderJob === me) shaderJob = null; }
}

// ── 설정 ─────────────────────────────────
async function check() {
  if (working()) return;
  push({ check: { stage: 'run' } });
  try { const fixed = await repair(settings.dir); push({ check: { stage: fixed === null ? 'none' : 'ok', fixed } }); }
  catch (e) { console.error('check:', e.message); push({ check: { stage: 'fail' } }); }
}
async function moveFolder() {
  if (working() || shaderJob) return;
  const { filePaths: [picked] } = await dialog.showOpenDialog(win, { title: '게임 폴더 위치 바꾸기', buttonLabel: '여기로 옮기기', properties: ['openDirectory', 'createDirectory'] });
  if (!picked || working()) return;
  const from = resolve(settings.dir), to = await isEmpty(picked) ? resolve(picked) : join(resolve(picked), '.mchdf');
  const inside = (a, b) => { const r = relative(a, b); return !r || (r !== '..' && !r.startsWith('..' + sep) && !isAbsolute(r)); };
  if (from === to) return;
  if (inside(from, to) || inside(to, from) || !(await isEmpty(to))) return void dialog.showMessageBox(win, { type: 'warning', message: '이 폴더로는 옮길 수 없어요', detail: '비어 있는 다른 폴더를 골라 주세요.' });
  moving = true; push({ check: { stage: 'move' } });
  try {
    let copied = false;
    if (!(await isEmpty(from))) {
      await mkdir(resolve(to, '..'), { recursive: true }); await rmdir(to).catch(() => {});
      // 다른 드라이브로는 바로 옮길 수 없어서, 모두 복사한 다음에 원래 폴더를 지워요.
      await rename(from, to).catch(async () => { copied = true; await cp(from, to, { recursive: true }); });
    }
    settings.dir = to; await save();
    if (copied) await rm(from, { recursive: true, force: true }).catch((e) => console.error('move:', e.message));
  } catch (e) { console.error('move:', e.message); dialog.showMessageBox(win, { type: 'error', message: '폴더를 옮기지 못했어요', detail: '남은 공간과 폴더 권한을 확인해 주세요. 원래 폴더를 계속 사용해요.' }); }
  finally { moving = false; push({ check: { stage: '' } }); }
}

const actions = {
  state: () => state, signIn, signOut, play, check, moveFolder,
  look: async () => { await look(); return state.server.status; },
  setting: async (key, value) => { const next = clean({ ...settings, [key]: value }, limits, settings.dir); if (['memory', 'full', 'join', 'hide'].includes(key)) { settings = next; await save(); } },
  shader: chooseShader,
  stopShader: () => { shaderJob?.abort(); shaderJob = null; push({ shader: null }); },
  openFolder: async () => { await mkdir(settings.dir, { recursive: true }); await shell.openPath(settings.dir); },
  copyLog: async () => { clipboard.writeText(await game.errorLog(settings.dir, crashed ?? 0, [session?.access, session?.refresh])); },
  buy: () => shell.openExternal('https://www.minecraft.net/'),
  minimize: () => win.minimize(), close: () => win.close(),
};
ipcMain.handle('do', (e, name, ...args) => {
  if (e.senderFrame !== win?.webContents.mainFrame || !Object.hasOwn(actions, name)) throw new Error('unknown action');
  return actions[name](...args);
});

async function ready() {
  useFetch((url, options) => net.fetch(url, options));
  if (test) safeStorage.setUsePlainTextEncryption(true);
  store = accounts(data('account.bin'), safeStorage);
  settings = clean(await readJson(data('settings.json')), limits, test?.dir ?? join(app.getPath('appData'), '.mchdf'));
  [pack, session] = await Promise.all([loadPack(data('pack.json')), store.load()]);
  state.settings = settings;
  win = new BrowserWindow({ width: 1280, height: 720, useContentSize: true, frame: false, resizable: false, maximizable: false, fullscreenable: false, show: false, backgroundColor: '#1A1420', title: 'MCHDF 런처', icon: file('../../build/icon.png'), webPreferences: { preload: file('../preload.cjs'), sandbox: true, contextIsolation: true } });
  win.removeMenu(); win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', (e) => e.preventDefault());
  showAccount(); look();
  setInterval(() => { if (!win.isDestroyed() && !win.isMinimized()) look(); }, 30_000);
  win.on('restore', look);
  await win.loadFile(file('../ui/index.html'));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(ready).catch((e) => { console.error(e); dialog.showErrorBox('MCHDF 런처', '런처를 열지 못했어요. 다시 설치해 주세요.'); app.exit(1); });
}
