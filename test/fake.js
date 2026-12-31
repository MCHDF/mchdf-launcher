// 게임 목록, Fabric, Modrinth, GitHub, Mojang 프로필의 답을 흉내 내서, 인터넷 없이 함수를 하나씩 확인해요.
// 로그인 서버는 흉내 내지 않고 파일 내용도 짧은 글자뿐이라, 이것으로는 로그인할 수도 게임을 켤 수도 없어요.
import { createHash } from 'node:crypto';
import { createServer } from 'node:net';
import { endpoints as at } from '../src/main/endpoints.js';

const hash = (b, algorithm = 'sha1') => createHash(algorithm).update(b).digest('hex');
const FILES = 'https://files.invalid/';

export function fake() {
  const o = { hits: [], agents: new Set() }, blobs = new Map();
  const blob = (name, data) => { const b = Buffer.from(data), url = FILES + name; blobs.set(url, b); return { url, sha1: hash(b), size: b.length }; };
  const json = (name, v) => blob(name, JSON.stringify(v));

  const mod = (id, v, deps = [], ext = 'jar', games = ['26.3']) => ({ id: `${id}-${v}`, project_id: id, version_type: 'release', game_versions: games, dependencies: deps, files: [(({ url, sha1, size }) => ({ primary: true, url, size, filename: `${id}-${v}.${ext}`, hashes: { sha1 } }))(blob(encodeURIComponent(`${id}-${v}.${ext}`), `${id} ${v}`.repeat(50)))] });
  // 게임 버전을 골라서 물어보면 그 버전용만 답해요.
  const only264 = (id, v, deps) => mod(id, v, deps, 'jar', ['26.4']), forGame = (url, list) => { const g = url.searchParams.get('game_versions'); return g ? list.filter((v) => v.game_versions.includes(JSON.parse(g)[0])) : list; };
  const lib = (name, path, data, rules) => ({ name, rules, downloads: { artifact: { path, ...blob(path.replaceAll('/', '_'), data) } } });
  const only = (name) => [{ action: 'allow', os: { name } }];

  const obj = Buffer.from('sound'); blobs.set(`${at.assets}/${hash(obj).slice(0, 2)}/${hash(obj)}`, obj);
  const index = json('index.json', { objects: { 'a.ogg': { hash: hash(obj), size: obj.length }, 'b.ogg': { hash: hash(obj), size: obj.length } } });
  const version = json('version.json', {
    id: '26.3', type: 'release', mainClass: 'net.minecraft.client.main.Main', javaVersion: { component: 'java-runtime-test' }, assetIndex: { id: '99', ...index }, downloads: { client: blob('client.jar', 'client'.repeat(20000)) },
    libraries: [lib('org.ow2.asm:asm:9.0', 'org/ow2/asm/asm/9.0/asm-9.0.jar', 'old asm'), lib('a:both:1', 'a/both/1/both-1.jar', 'both'), lib('a:win:1:natives-windows', 'a/win/1/win-1-natives-windows.jar', 'win', only('windows')), lib('a:lin:1:natives-linux', 'a/lin/1/lin-1-natives-linux.jar', 'lin', only('linux'))],
    arguments: { jvm: [{ rules: only('osx'), value: ['-XstartOnFirstThread'] }, '-Djava.library.path=${natives_directory}', '-cp', '${classpath}'], game: ['--username', '${auth_player_name}', '--uuid', '${auth_uuid}', '--accessToken', '${auth_access_token}', '--gameDir', '${game_directory}', '--assetIndex', '${assets_index_name}', { rules: [{ action: 'allow', features: { is_demo_user: true } }], value: '--demo' }, { rules: [{ action: 'allow', features: { is_quick_play_multiplayer: true } }], value: ['--quickPlayMultiplayer', '${quickPlayMultiplayer}'] }] },
  });
  const java = [{ manifest: json('java.json', { files: { bin: { type: 'directory' }, 'bin/java': { type: 'file', executable: true, downloads: { raw: blob('java', 'not a program') } }, 'bin/javaw.exe': { type: 'file', executable: true, downloads: { raw: blob('javaw', 'not a program') } }, link: { type: 'link', target: 'bin' } } }) }];
  const asm = blob('maven/org/ow2/asm/asm/9.9/asm-9.9.jar', 'new asm'), loader = blob('maven/net/fabricmc/fabric-loader/1/fabric-loader-1.jar', 'loader'); blob('maven/org/ow2/asm/asm/9.9/asm-9.9.jar.sha1', asm.sha1);
  const loaders = [{ loader: { version: '2', stable: false } }, { loader: { version: '1', stable: true } }];
  const profile = { id: 'fabric-loader-1-26.3', mainClass: 'net.fabricmc.loader.impl.launch.knot.KnotClient', arguments: { game: [], jvm: ['-DFabricMcEmu= net.minecraft.client.main.Main '] }, libraries: [{ name: 'org.ow2.asm:asm:9.9', url: `${FILES}maven/` }, { name: 'net.fabricmc:fabric-loader:1', url: `${FILES}maven/`, sha1: loader.sha1, size: loader.size }] };

  const pack = () => ({ revision: o.revision, microsoftClientId: 'client', server: { name: 'MCHDF', host: '127.0.0.1', port: 1 }, minecraft: '26.3', fabricLoader: 'latest', mods: ['fabric-api', 'iris', 'sodium'], shaders: { sildurs: { project: 'sildurs-vibrant-shaders', file: 'medium' }, bsl: { project: 'bsl-shaders' }, complementary: { project: 'complementary-reimagined' }, rethinking: { project: 'missing' } } });
  const release = (v) => { const b = Buffer.from('not a program'); blobs.set(`${FILES}setup.exe`, b); return { tag_name: `v${v}`, assets: [{ name: `MCHDF-Launcher-Setup-${v}.exe`, size: b.length, digest: `sha256:${o.badRelease ? '0'.repeat(64) : hash(b, 'sha256')}`, browser_download_url: `${FILES}setup.exe` }] }; };
  const answers = {
    [at.pack]: pack,
    [at.versions]: () => ({ versions: ['26.4', '26.3'].map((id) => ({ id, type: 'release', url: version.url })) }),
    [at.java]: () => Object.fromEntries(['linux', 'windows-x64', 'mac-os', 'mac-os-arm64'].map((k) => [k, { 'java-runtime-test': java }])),
    [at.release]: () => o.release && release(o.release),
    [`${at.fabric}/versions/loader/26.3`]: () => loaders, [`${at.fabric}/versions/loader/26.3/1/profile/json`]: () => profile,
    [`${at.fabric}/versions/loader/26.4`]: () => (o.fabric264 ? loaders : []), [`${at.fabric}/versions/loader/26.4/1/profile/json`]: () => profile,
    [`${at.modrinth}/project/fabric-api/version`]: (url) => forGame(url, [only264('fabric-api', '2.0'), mod('fabric-api', '1.0')]),
    [`${at.modrinth}/project/iris/version`]: (url) => forGame(url, [only264('iris', '3.0', [{ project_id: 'lost', dependency_type: 'required' }]), mod('iris', o.iris, [{ project_id: 'sodium', version_id: 'sodium-0.8', dependency_type: 'required' }, { project_id: 'nope', dependency_type: 'optional' }])]),
    [`${at.modrinth}/project/sodium/version`]: (url) => forGame(url, [only264('sodium', '1.0'), mod('sodium', '0.9')]),
    [`${at.modrinth}/version/sodium-0.8`]: () => mod('sodium', '0.8'),
    [`${at.modrinth}/project/bsl-shaders/version`]: () => [...(o.bsl11 ? [mod('BSL', '11', [], 'zip', ['26.4'])] : []), mod('BSL', '10', [], 'zip')],
    [`${at.modrinth}/project/sildurs-vibrant-shaders/version`]: () => [mod("Sildur's Extreme", '1', [], 'zip'), mod("Sildur's Medium", '1', [], 'zip')],
  };

  // 테스트하는 동안 fetch 대신 써요. 여기에 없는 주소는 모두 404라서 진짜 인터넷에는 나가지 않아요.
  async function fetch(address, { headers } = {}) {
    const url = new URL(address), page = url.origin + url.pathname; o.hits.push(address); o.agents.add(headers?.['User-Agent']);
    if (o.down?.(address)) throw new TypeError('fetch failed');
    if (address.startsWith(at.sessions)) {
      const id = url.pathname.split('/').pop();
      if (o.busy) return Response.json({}, { status: 429 });
      if (o.noProfile?.includes(id)) return new Response(null, { status: 204 });
      return Response.json({ id, properties: [{ name: 'textures', value: Buffer.from(JSON.stringify({ textures: { SKIN: { url: `${FILES}skin.png` } } })).toString('base64') }] });
    }
    const b = blobs.get(address); if (b) return new Response(b);
    const found = answers[page]?.(url); return found ? Response.json(found) : Response.json({}, { status: 404 });
  }
  return { o, blobs, pack, fetch, file: (name) => FILES + name };
}

// 접속자 n명. 앞의 이름은 순서를 섞어 두고, 이름을 숨긴 사람과 안내 문구도 하나씩 섞어요.
export const crowd = (n) => [
  { name: 'Anonymous Player', id: '00000000-0000-0000-0000-000000000000' }, { name: '§a어서 오세요!', id: '11111111-1111-4111-8111-111111111111' },
  ...Array.from({ length: n }, (_, i) => ({ name: `Player_${String(n - i).padStart(2, '0')}`, id: `${String(n - i).padStart(8, '0')}-0000-4000-8000-000000000000` })),
];

// 서버 목록에 인원만 알려 주는 서버. 들어가서 할 수 있는 게임은 없어요.
export async function fakeServer(players = 12, port = 0, version = 'Paper 26.3', sample) {
  const s = createServer((c) => {
    c.on('error', () => {}); c.once('data', () => {
      const text = Buffer.from(JSON.stringify({ version: { name: version, protocol: 1 }, players: { online: players, max: 20, sample }, description: '한글'.repeat(200) }));
      const vi = (n) => { const out = []; do { let b = n & 127; n >>>= 7; if (n) b |= 128; out.push(b); } while (n); return Buffer.from(out); };
      const inner = Buffer.concat([vi(0), vi(text.length), text]), all = Buffer.concat([vi(inner.length), inner]);
      c.write(all.subarray(0, 100)); setTimeout(() => c.write(all.subarray(100)), 20);
    });
  });
  await new Promise((r) => s.listen(port, '127.0.0.1', r));
  return { port: s.address().port, close: () => new Promise((r) => s.close(r)) };
}
