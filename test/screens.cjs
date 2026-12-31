// 화면 파일만 띄워서, 로그인한 다음에 나올 화면을 예시 값으로 그려요.
// 런처의 로그인, 설치, 실행 코드(src/main)는 읽지 않아서 여기서는 로그인할 수도, 게임을 받거나 켤 수도 없어요.
const { BrowserWindow, app, ipcMain } = require('electron');
const { join } = require('node:path');

let win, state = { version: '1.0.0', contact: '', account: null, skin: null, signing: false, server: { status: 'open', players: 3, list: [] }, job: null, check: { stage: '' }, shader: null, limits: { max: 14, best: 8 }, settings: { memory: 8, full: false, join: true, hide: true, shader: 'off', dir: 'C:\\Users\\player\\AppData\\Roaming\\.mchdf' }, game: '26.3', missing: [], release: null };
const asked = globalThis.asked = [];
ipcMain.handle('do', (_, name, ...args) => { if (name === 'state') return state; asked.push([name, ...args]); return name === 'look' ? state.server.status : undefined; });
globalThis.show = (next) => { state = { ...state, ...next }; win.webContents.send('state', state); };
globalThis.popup = (id) => win.webContents.send('popup', id);
app.whenReady().then(() => { win = new BrowserWindow({ width: 1280, height: 720, useContentSize: true, frame: false, webPreferences: { preload: join(__dirname, '../src/preload.cjs') } }); return win.loadFile(join(__dirname, '../src/ui/index.html')); });
