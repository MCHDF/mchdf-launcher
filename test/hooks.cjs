// 앱 테스트에서만 앱보다 먼저 읽혀요(electron -r). 앱 안에는 테스트용 길이 없고, 설치 파일에도 이 폴더는 들어가지 않아요.
// 모든 주소를 이 컴퓨터의 가짜 서버로 바꾸고, 저장 위치를 임시 폴더로 옮기고, 브라우저를 여는 대신 주소를 적어 둬요.
const { app, net, safeStorage, shell } = require('electron');
const { set } = require('../src/main/endpoints.js');

const { endpoints, appData } = JSON.parse(process.env.FAKE_LAUNCHER);
set(endpoints);
app.setPath('appData', appData);
Object.defineProperty(app, 'isPackaged', { value: true });
app.whenReady().then(() => safeStorage.setUsePlainTextEncryption(true));
net.isOnline = () => true;
globalThis.opened = [];
shell.openExternal = async (url) => { globalThis.opened.push(url); };
