import { BrowserWindow, app, clipboard, dialog, ipcMain, nativeImage, net, safeStorage, session as sessions, shell } from 'electron';
import { spawn } from 'node:child_process';
import { chmod, cp, mkdir, rename, rm, rmdir } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as auth from './auth.js';
import { endpoints, set } from './endpoints.js';
import { BadSkin, cutFace, faces } from './faces.js';
import * as game from './game.js';
import { install, isEmpty, readPlan, repair } from './install.js';
import { HttpError, download, useFetch } from './net.js';
import { loadPack } from './pack.js';
import { ping } from './ping.js';
import { getShader, updateShaders, useShader } from './shaders.js';
import { accounts, clean, memoryLimits, readJson, writeSafe } from './store.js';
import { findLauncher, isRelease, versionIn } from './updates.js';

// 테스트에서만 가짜 서버와 따로 만든 폴더를 써요. 설치된 런처에서는 무시해요.
const test = !app.isPackaged && process.env.MCHDF_TEST ? JSON.parse(process.env.MCHDF_TEST) : null;
app.setPath('userData', test?.userData ?? join(app.getPath('appData'), 'mchdf-launcher'));
if (test) set(test.endpoints);

const file = (p) => fileURLToPath(new URL(p, import.meta.url));
const data = (name) => join(app.getPath('userData'), name);
const limits = memoryLimits();
let win, pack, session, settings, store, heads, job = null, running = null, crashed = null, shaderJob = null, login = null, pinging = null, moving = false, saving = Promise.resolve();
// seen: 마지막으로 확인한 서버의 게임 버전, checkedAt: 모드와 셰이더의 새 버전을 마지막으로 찾아본 때
let seen, serverSays = '', lookedAt = 0, checkedAt = 0, release = null, replacing = false, begun = false;

const state = { version: app.getVersion(), account: null, skin: null, signing: false, server: { status: 'wait', players: 0, list: [] }, job: null, check: { stage: '' }, shader: null, limits, settings: null, game: '', missing: [], release: null };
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
async function bytes(url) {
  const res = await net.fetch(url.replace(/^http:/, test ? 'http:' : 'https:'), { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new HttpError(res.status, url);
  return Buffer.from(await res.arrayBuffer());
}
const picture = async (url) => (url ? `data:image/png;base64,${(await bytes(url)).toString('base64')}` : null);
// 접속자 목록에 넣을 8×8칸짜리 얼굴 그림
async function drawFace(url) {
  const image = nativeImage.createFromBuffer(await bytes(url)), { width, height } = image.getSize();
  if (image.isEmpty()) throw new BadSkin('unreadable skin');
  return nativeImage.createFromBitmap(cutFace(image.toBitmap(), width, height), { width: 8, height: 8 }).toDataURL();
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
  // 로그인하느라 멈춘 업데이트 확인을 이어서 해요.
  if (!checkedAt) update();
}
async function signOut() { halt(); await remember(null); showAccount(); }

// ── 서버 상태 ──────────────────────────────
const withFaces = (server) => ({ ...server, list: server.list.map((p) => ({ ...p, face: heads.get(p.id) })) });
function look() {
  return pinging ??= (async () => {
    let next;
    for (let n = 0; n < 2 && !next; n++) next = await ping(pack.server).then((r) => { serverSays = r.version; return { status: 'open', players: r.players, list: r.list }; }, () => null);
    lookedAt = Date.now();
    push({ server: withFaces(next ?? { status: online() ? 'closed' : 'offline', players: 0, list: [] }) });
    heads.load(state.server.list.map((p) => p.id), () => push({ server: withFaces(state.server) }));
    return state.server.status;
  })().finally(() => { pinging = null; });
}

// ── 업데이트 ───────────────────────────────
// 게임 버전은 서버를 따라가요. 서버가 닫혀 있으면 마지막으로 확인한 버전을, 한 번도 못 봤으면 pack.json의 버전을 써요.
async function wanted(signal) {
  const found = versionIn(serverSays);
  if (found && found !== seen.version && await isRelease(found, signal).catch(() => false)) {
    seen = { host: pack.server.host, pack: pack.minecraft, version: found };
    await writeSafe(data('server-version.json'), JSON.stringify(seen));
  }
  push({ game: seen.version });
  return { ...pack, minecraft: seen.version };
}
// 게임, 모드, 셰이더를 서버 버전에 맞춰요. check를 켜면 새로 나온 모드와 셰이더도 찾아봐요.
async function prepare({ signal, check, alone = false, ...hooks }) {
  const want = await wanted(signal), before = await readPlan(settings.dir);
  let plan;
  try { plan = await install(want, settings.dir, { signal, check, ...hooks }); }
  // 새 버전이 아직 준비되지 않았어도, 혼자 할 때는 설치돼 있는 버전으로 켤 수 있어요.
  catch (e) { if (alone && before && e.kind === 'notYet') return before; throw e; }
  if (check || plan.key !== before?.key) { await updateShaders(want, settings.dir, { signal }); checkedAt = Date.now(); }
  push({ missing: plan.missingMods });
  if (plan.missingMods.some((m) => !before?.missingMods.includes(m))) popup('missing');
  return plan;
}
// 화면에 보일 진행 상황. mine은 이 작업이 아직 멈추지 않았는지 알려 줘요.
function progress(mine) {
  let update = false, last = 0, p = 0;
  const show = (v) => { if (mine()) push({ job: { update, ...v } }); };
  return {
    show, fail: () => show({ stage: 'fail', p, reason: online() ? 'problem' : 'offline' }),
    onStart: (v) => { update = v.update; show({ stage: 'run', p: 0 }); },
    onProgress: ({ group, got, total }) => { p = total ? 100 * got / total : 0; if (Date.now() - last > 100) { last = Date.now(); show({ stage: 'run', p, group, got, total }); } },
  };
}
// 런처를 켰을 때, 이미 설치한 게임이 있으면 한 번 확인해요.
async function update() {
  if (working() || !(await readPlan(settings.dir)) || working()) return;
  const me = job = new AbortController(), { signal } = me, mine = () => job === me, { show, fail, onStart, onProgress } = progress(mine);
  show({ stage: 'check' });
  try { await look(); signal.throwIfAborted(); await prepare({ signal, check: true, onStart, onProgress }); if (mine()) { job = null; push({ job: null }); } }
  catch (e) {
    if (!mine()) return;
    console.error('update:', e.message);
    if (e.kind) { job = null; push({ job: null }); return popup(e.kind); }
    fail(); job = null;
  }
}
async function checkLauncher() {
  if (!test && !(app.isPackaged && process.platform === 'win32')) return;
  await rm(data('update'), { recursive: true, force: true }).catch(() => {});
  try { release = await findLauncher(app.getVersion()); } catch (e) { return console.error('release:', e.message); }
  if (release) { push({ release: { version: release.version, p: 0 } }); popup('launcher'); }
}
// 설치 파일을 받아 조용히 설치하고, 새 런처를 다시 켜요.
async function updateLauncher() {
  if (!release || replacing) return;
  replacing = true; halt();
  try {
    const path = data(`update/${release.name}`); let got = 0;
    const show = () => push({ release: { version: release.version, p: Math.min(100, Math.floor(100 * got / release.size)) } }); show();
    await download(release, path, { onBytes: (n) => { got += n; show(); } });
    if (process.platform !== 'win32') await chmod(path, 0o755);
    const child = spawn(path, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' });
    await new Promise((ok, no) => { child.once('spawn', ok); child.once('error', no); });
    child.unref(); app.quit();
  } catch (e) { console.error('launcher update:', e.message); replacing = false; popup('launcherFail'); }
}

// ── 게임 ─────────────────────────────────
const working = () => !!job || !!running || moving || replacing || state.check.stage === 'run';
function halt() { job?.abort(new Error('stopped')); job = null; if (!running) push({ job: null }); }

async function play({ alone = false } = {}) {
  if (working() || state.signing) return;
  if (!session) return signIn();
  const me = job = new AbortController(), { signal } = me, mine = () => job === me;
  const { show, fail, onStart, onProgress } = progress(mine), recent = () => (Date.now() - lookedAt < 15_000 ? state.server.status : look());
  try {
    if (!(await readPlan(settings.dir))) show({ stage: 'run', p: 0 }); else show({ stage: 'open' });
    // 그사이 서버의 게임 버전이 바뀌었을 수 있어서 서버부터 확인해요.
    const [fresh] = await Promise.all([auth.refresh(pack.microsoftClientId, session), alone ? recent() : look()]); signal.throwIfAborted();
    if (fresh !== session) await remember(fresh);
    const plan = await prepare({ signal, alone, check: Date.now() - checkedAt > 3_600_000, onStart, onProgress });
    show({ stage: 'open' });
    const visit = settings.join && !alone;
    if (visit && await recent() !== 'open') { signal.throwIfAborted(); job = null; push({ job: null }); return popup('server'); }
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
    job = me; fail(); job = null;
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
  // 화면이 팝업을 띄울 준비가 되면 한 번 불러요.
  ready: () => { if (!begun) { begun = true; checkLauncher(); update(); } },
  state: () => state, signIn, signOut, play, check, moveFolder, updateLauncher,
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
  heads = await faces(data('faces.json'), { draw: drawFace });
  settings = clean(await readJson(data('settings.json')), limits, test?.dir ?? join(app.getPath('appData'), '.mchdf'));
  [pack, session] = await Promise.all([loadPack(data('pack.json')), store.load()]);
  const last = await readJson(data('server-version.json'));
  seen = last?.host === pack.server.host && last.pack === pack.minecraft && versionIn(last.version) ? last : { version: pack.minecraft };
  state.settings = settings; state.game = seen.version;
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
