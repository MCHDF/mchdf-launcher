// Microsoft, Xbox, Mojang, Fabric, Modrinth와 마인크래프트 서버를 흉내 내는 테스트용 서버
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createServer as createTcp } from 'node:net';

const sha1 = (b) => createHash('sha1').update(b).digest('hex');
const JAVA = `#!/bin/sh
echo "$@" > "$PWD/launched.txt"
echo "Backend library: LWJGL version 3"
[ -f "$PWD/crash-now" ] && { echo "boom token-mc"; sleep 1; exit 1; }
sleep \${FAKE_GAME_SECONDS:-2}
`;
const INSTALLER = '#!/bin/sh\necho "$@" > "$(dirname "$0")/installed.txt"\n';
// 64x64 크기의 까만 스킨. FAKE_SKIN으로 다른 스킨 파일을 써 볼 수 있어요.
const SKIN = process.env.FAKE_SKIN ? readFileSync(process.env.FAKE_SKIN) : Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAYklEQVR42u3QMREAAAgAoe9fWnN4MlCAqnlOgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIuG4BWHzw4uJRQGoAAAAASUVORK5CYII=', 'base64');

export async function fake(options = {}) {
  const o = { game: '26.3', revision: 1, clientId: 'client', xerr: 0, approved: true, owns: true, slow: 0, refreshOk: true, iris: '1.0', hits: [], ...options };
  const blobs = new Map(); let base;
  const blob = (name, data) => { const b = Buffer.from(data); blobs.set('/blob/' + name, b); return { url: `${base}/blob/${name}`, sha1: sha1(b), size: b.length }; };
  const json = (name, v) => blob(name, JSON.stringify(v));

  const mod = (id, v, deps = [], ext = 'jar', games = ['26.3']) => ({ id: `${id}-${v}`, project_id: id, version_type: 'release', game_versions: games, dependencies: deps, files: [(({ url, sha1: h, size }) => ({ primary: true, url, size, filename: `${id}-${v}.${ext}`, hashes: { sha1: h } }))(blob(`${id}-${v}.${ext}`, `${id} ${v}`.repeat(50)))] });
  // 게임 버전을 골라서 물어보면 그 버전용만 답해요.
  const only264 = (id, v, deps) => mod(id, v, deps, 'jar', ['26.4']), forGame = (url, list) => { const g = url.searchParams.get('game_versions'); return g ? list.filter((v) => v.game_versions.includes(JSON.parse(g)[0])) : list; };
  const routes = {
    'GET /pack.json': () => ({ revision: o.revision, microsoftClientId: o.clientId, server: { name: 'MCHDF', host: '127.0.0.1', port: o.port ?? 1 }, minecraft: o.game, fabricLoader: 'latest', mods: ['fabric-api', 'iris', 'sodium'], shaders: { sildurs: { project: 'sildurs-vibrant-shaders', file: 'medium' }, bsl: { project: 'bsl-shaders' }, complementary: { project: 'complementary-reimagined' }, rethinking: { project: 'missing' } } }),
    'POST /ms/token': (body) => { const q = new URLSearchParams(body); if (q.get('grant_type') === 'refresh_token' && !o.refreshOk) return [400, { error: 'invalid_grant' }]; if (q.get('grant_type') === 'authorization_code' && (q.get('code') !== 'good' || !q.get('code_verifier'))) return [400, { error: 'invalid_request' }]; return { access_token: 'token-ms', refresh_token: 'token-refresh', expires_in: 3600 }; },
    'POST /xbl': (b) => (JSON.parse(b).Properties.RpsTicket === 'd=token-ms' ? { Token: 'xbl', DisplayClaims: { xui: [{ uhs: 'uhs' }] } } : [401, {}]),
    'POST /xsts': () => (o.xerr ? [401, { XErr: o.xerr }] : { Token: 'xsts', DisplayClaims: { xui: [{ uhs: 'uhs' }] } }),
    'POST /mc/authentication/login_with_xbox': (b) => (!o.approved ? [403, { errorMessage: 'Invalid app registration' }] : JSON.parse(b).identityToken === 'XBL3.0 x=uhs;xsts' ? { access_token: 'token-mc', expires_in: 86400 } : [401, {}]),
    'GET /mc/entitlements/license': (_, url) => (!url.searchParams.get('requestId') ? [400, {}] : { items: o.owns ? [{ name: 'product_minecraft', source: 'PURCHASE' }, { name: 'game_minecraft', source: 'PURCHASE' }] : o.bedrock ? [{ name: 'product_minecraft_bedrock', source: 'PURCHASE' }] : [] }),
    'GET /mc/minecraft/profile': () => (o.owns || o.named ? { id: 'abc123', name: 'MCHDF', skins: [{ state: 'ACTIVE', url: `${base}/blob/skin.png`, variant: 'SLIM' }], capes: [] } : [404, {}]),
  };
  const web = createServer(async (req, res) => {
    let body = ''; for await (const c of req) body += c; (o.agents ??= new Set()).add(req.headers['user-agent']);
    const url = new URL(req.url, base); o.hits.push(url.pathname);
    if (o.down?.(url.pathname)) return res.destroy();
    if (url.pathname === '/ms/authorize') { res.setHeader('Content-Type', 'text/html'); return res.end(`<title>login</title><a id="ok" href="${url.searchParams.get('redirect_uri')}/?code=good&state=${url.searchParams.get('state')}">sign in</a>`); }
    // 접속자의 스킨 주소. o.busy를 켜면 너무 많이 물었다고 답해요.
    if (url.pathname.startsWith('/sessions/')) { if (o.busy) { res.statusCode = 429; return res.end('{}'); } const id = url.pathname.split('/').pop(); if (o.noProfile?.includes(id)) { res.statusCode = 204; return res.end(); } return res.end(JSON.stringify({ id, properties: [{ name: 'textures', value: Buffer.from(JSON.stringify({ textures: { SKIN: { url: `${base}/blob/skin.png` } } })).toString('base64') }] })); }
    const hit = routes[`${req.method} ${url.pathname}`]?.(body, url);
    if (hit) { const [status, v] = Array.isArray(hit) && typeof hit[0] === 'number' ? hit : [200, hit]; res.statusCode = status; return res.end(JSON.stringify(v)); }
    const b = blobs.get(decodeURIComponent(url.pathname)); if (!b) { res.statusCode = 404; return res.end('{}'); }
    if (o.slow && url.pathname.includes(o.slowName ?? '')) await new Promise((r) => setTimeout(r, o.slow));
    res.setHeader('Content-Length', b.length); res.end(b);
  });
  await new Promise((r) => web.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${web.address().port}`;

  blobs.set('/blob/skin.png', SKIN);
  const obj = Buffer.from('sound'); blobs.set(`/assets/${sha1(obj).slice(0, 2)}/${sha1(obj)}`, obj);
  const index = json('index.json', { objects: { 'a.ogg': { hash: sha1(obj), size: obj.length }, 'b.ogg': { hash: sha1(obj), size: obj.length } } });
  const lib = (name, path, data, rules) => ({ name, rules, downloads: { artifact: { path, ...blob(path.replaceAll('/', '_'), data) } } });
  const only = (name) => [{ action: 'allow', os: { name } }];
  const version = json('version.json', {
    id: '26.3', type: 'release', mainClass: 'net.minecraft.client.main.Main', javaVersion: { component: 'java-runtime-test' }, assetIndex: { id: '99', ...index }, downloads: { client: blob('client.jar', 'client'.repeat(20000)) },
    libraries: [lib('org.ow2.asm:asm:9.0', 'org/ow2/asm/asm/9.0/asm-9.0.jar', 'old asm'), lib('a:both:1', 'a/both/1/both-1.jar', 'both'), lib('a:win:1:natives-windows', 'a/win/1/win-1-natives-windows.jar', 'win', only('windows')), lib('a:lin:1:natives-linux', 'a/lin/1/lin-1-natives-linux.jar', 'lin', only('linux'))],
    arguments: { jvm: [{ rules: only('osx'), value: ['-XstartOnFirstThread'] }, '-Djava.library.path=${natives_directory}', '-cp', '${classpath}'], game: ['--username', '${auth_player_name}', '--uuid', '${auth_uuid}', '--accessToken', '${auth_access_token}', '--gameDir', '${game_directory}', '--assetIndex', '${assets_index_name}', { rules: [{ action: 'allow', features: { is_demo_user: true } }], value: '--demo' }, { rules: [{ action: 'allow', features: { is_quick_play_multiplayer: true } }], value: ['--quickPlayMultiplayer', '${quickPlayMultiplayer}'] }] },
  });
  routes['GET /versions'] = () => ({ versions: ['26.4', '26.3'].map((id) => ({ id, type: 'release', url: version.url })) });
  const java = json('java.json', { files: { bin: { type: 'directory' }, 'bin/java': { type: 'file', executable: true, downloads: { raw: blob('java', JAVA) } }, 'bin/javaw.exe': { type: 'file', executable: true, downloads: { raw: blob('javaw', 'exe') } }, link: { type: 'link', target: 'bin' } } });
  const entry = { 'java-runtime-test': [{ manifest: java }] };
  routes['GET /java'] = () => ({ linux: entry, 'windows-x64': entry, 'mac-os': entry, 'mac-os-arm64': entry });
  const asm = blob('maven/org/ow2/asm/asm/9.9/asm-9.9.jar', 'new asm'); blob('maven/org/ow2/asm/asm/9.9/asm-9.9.jar.sha1', asm.sha1);
  const loader = blob('maven/net/fabricmc/fabric-loader/1/fabric-loader-1.jar', 'loader');
  routes['GET /fabric/versions/loader/26.3'] = () => [{ loader: { version: '2', stable: false } }, { loader: { version: '1', stable: true } }];
  routes['GET /fabric/versions/loader/26.3/1/profile/json'] = () => ({ id: 'fabric-loader-1-26.3', mainClass: 'net.fabricmc.loader.impl.launch.knot.KnotClient', arguments: { game: [], jvm: ['-DFabricMcEmu= net.minecraft.client.main.Main '] }, libraries: [{ name: 'org.ow2.asm:asm:9.9', url: `${base}/blob/maven/` }, { name: 'net.fabricmc:fabric-loader:1', url: `${base}/blob/maven/`, sha1: loader.sha1, size: loader.size }] });
  routes['GET /fabric/versions/loader/26.4'] = () => (o.fabric264 ? routes['GET /fabric/versions/loader/26.3']() : []);
  routes['GET /fabric/versions/loader/26.4/1/profile/json'] = () => routes['GET /fabric/versions/loader/26.3/1/profile/json']();
  routes['GET /modrinth/project/fabric-api/version'] = (_, url) => forGame(url, [only264('fabric-api', '2.0'), mod('fabric-api', '1.0')]);
  routes['GET /modrinth/project/iris/version'] = (_, url) => forGame(url, [only264('iris', '3.0', [{ project_id: 'lost', dependency_type: 'required' }]), mod('iris', o.iris, [{ project_id: 'sodium', version_id: 'sodium-0.8', dependency_type: 'required' }, { project_id: 'nope', dependency_type: 'optional' }])]);
  routes['GET /modrinth/project/sodium/version'] = (_, url) => forGame(url, [only264('sodium', '1.0'), mod('sodium', '0.9')]);
  routes['GET /modrinth/version/sodium-0.8'] = () => mod('sodium', '0.8');
  routes['GET /modrinth/project/bsl-shaders/version'] = () => [...(o.bsl11 ? [mod('BSL', '11', [], 'zip', ['26.4'])] : []), mod('BSL', '10', [], 'zip')];
  routes['GET /release'] = () => { if (!o.release) return [404, {}]; const b = Buffer.from(INSTALLER); blobs.set('/blob/setup.exe', b); return { tag_name: `v${o.release}`, assets: [{ name: `MCHDF-Launcher-Setup-${o.release}.exe`, size: b.length, digest: `sha256:${o.badRelease ? '0'.repeat(64) : createHash('sha256').update(b).digest('hex')}`, browser_download_url: `${base}/blob/setup.exe` }] }; };
  routes['GET /modrinth/project/complementary-reimagined/version'] = () => [mod('Complementary', '5', [], 'zip')];
  routes['GET /modrinth/project/sildurs-vibrant-shaders/version'] = () => [mod("Sildur's Extreme", '1', [], 'zip'), mod("Sildur's Medium", '1', [], 'zip')];

  const endpoints = { sessions: `${base}/sessions`, pack: `${base}/pack.json`, msAuth: `${base}/ms`, xbl: `${base}/xbl`, xsts: `${base}/xsts`, minecraft: `${base}/mc`, versions: `${base}/versions`, java: `${base}/java`, assets: `${base}/assets`, fabric: `${base}/fabric`, modrinth: `${base}/modrinth`, release: `${base}/release` };
  return { o, base, blobs, endpoints, pack: () => routes['GET /pack.json'](), close: () => { web.closeAllConnections(); web.close(); } };
}

// 접속자 n명. 앞의 이름은 순서를 섞어 두고, 이름을 숨긴 사람과 안내 문구도 하나씩 섞어요.
export const crowd = (n) => [
  { name: 'Anonymous Player', id: '00000000-0000-0000-0000-000000000000' }, { name: '§a어서 오세요!', id: '11111111-1111-4111-8111-111111111111' },
  ...Array.from({ length: n }, (_, i) => ({ name: `Player_${String(n - i).padStart(2, '0')}`, id: `${String(n - i).padStart(8, '0')}-0000-4000-8000-000000000000` })),
];

export async function fakeServer(players = 12, port = 0, version = 'Paper 26.3', sample) {
  const seen = [];
  const s = createTcp((c) => {
    c.on('error', () => {}); c.once('data', (d) => {
      seen.push(d);
      const text = Buffer.from(JSON.stringify({ version: { name: version, protocol: 1 }, players: { online: players, max: 20, sample }, description: '한글'.repeat(200) }));
      const vi = (n) => { const out = []; do { let b = n & 127; n >>>= 7; if (n) b |= 128; out.push(b); } while (n); return Buffer.from(out); };
      const inner = Buffer.concat([vi(0), vi(text.length), text]), all = Buffer.concat([vi(inner.length), inner]);
      c.write(all.subarray(0, 100)); setTimeout(() => c.write(all.subarray(100)), 20);
    });
  });
  await new Promise((r) => s.listen(port, '127.0.0.1', r));
  return { port: s.address().port, seen, close: () => new Promise((r) => s.close(r)) };
}
