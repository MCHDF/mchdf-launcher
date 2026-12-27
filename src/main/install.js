import { chmod, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { endpoints } from './endpoints.js';
import { HttpError, download, getJson, hashFile, pool, request, sizeOf } from './net.js';

const PLAN = 'launcher/plan.json';
const OS = { win32: 'windows', darwin: 'osx', linux: 'linux' };

export function allowed(rules, { platform = process.platform, arch = process.arch, features = {} } = {}) {
  if (!rules?.length) return true;
  let ok = false;
  for (const r of rules) {
    if (r.os?.name && r.os.name !== OS[platform]) continue;
    if (r.os?.arch && r.os.arch !== { ia32: 'x86', x64: 'x86_64' }[arch] && r.os.arch !== arch) continue;
    if (r.os?.version) continue;
    if (r.features && Object.entries(r.features).some(([k, v]) => !!features[k] !== v)) continue;
    ok = r.action === 'allow';
  }
  return ok;
}

export function mavenPath(name) {
  const [coords, ext = 'jar'] = name.split('@'), [group, artifact, version, classifier] = coords.split(':');
  return `${group.replaceAll('.', '/')}/${artifact}/${version}/${artifact}-${version}${classifier ? '-' + classifier : ''}.${ext}`;
}
// 버전을 뺀 이름. 게임과 Fabric이 같은 라이브러리를 다른 버전으로 쓰면 Fabric의 것만 남겨요.
const libraryKey = (name) => { const [g, a, , c = ''] = name.split('@')[0].split(':'); return `${g}:${a}:${c}`; };

// 받은 목록에 적힌 경로가 게임 폴더 밖을 가리키면 쓰지 않아요.
export function safe(path) {
  const parts = path.split(/[\\/]/);
  if (/^([\\/]|[a-z]:)/i.test(path) || parts.includes('..')) throw new Error(`unsafe path: ${path}`);
  return path;
}
const plain = (name) => { if (!/^[^\\/:*?"<>|]+$/.test(name) || name.startsWith('.')) throw new Error(`unsafe file name: ${name}`); return name; };

const javaPlatform = () => ({ 'win32-x64': 'windows-x64', 'win32-arm64': 'windows-arm64', 'win32-ia32': 'windows-x86', 'linux-x64': 'linux', 'darwin-x64': 'mac-os', 'darwin-arm64': 'mac-os-arm64' })[`${process.platform}-${process.arch}`];

async function planJava(component, signal) {
  const all = await getJson(endpoints.java, { signal }), entry = all[javaPlatform()]?.[component]?.[0];
  if (!entry) throw new Error(`no Java runtime: ${component}`);
  const { files } = await getJson(entry.manifest.url, { signal }), root = `runtime/${component}`, out = [];
  for (const [path, f] of Object.entries(files)) if (f.type === 'file') out.push({ path: safe(`${root}/${path}`), ...pick(f.downloads.raw), group: '게임', ...(f.executable && { exec: true }) });
  const home = process.platform === 'darwin' ? `${root}/jre.bundle/Contents/Home` : root;
  return { files: out, java: `${home}/bin/${process.platform === 'win32' ? 'javaw.exe' : 'java'}` };
}
const pick = ({ url, sha1, size }) => ({ url, sha1, size });

async function planFabric(game, loader, signal) {
  if (loader === 'latest') {
    const list = await getJson(`${endpoints.fabric}/versions/loader/${game}`, { signal });
    loader = (list.find((v) => v.loader.stable) ?? list[0])?.loader.version;
    if (!loader) throw new NotYet(`Fabric does not support ${game} yet`);
  }
  return getJson(`${endpoints.fabric}/versions/loader/${game}/${loader}/profile/json`, { signal });
}

// 정식 버전을 먼저, 없으면 베타라도 골라요. 필요한 다른 모드도 함께 받고, 그중 하나라도 이 게임 버전용이 없으면 그 모드는 빼요.
// 필요한 모드 없이 넣으면 게임이 켜지지 않거든요.
async function planMods(slugs, game, signal) {
  const picked = new Map(), missing = [], query = `loaders=${encodeURIComponent('["fabric"]')}&game_versions=${encodeURIComponent(JSON.stringify([game]))}`;
  const collect = async (project, exact, chain) => {
    // Iris처럼 특정 버전의 Sodium이 필요한 모드는 그 버전을 그대로 받아요. 그래서 pack.json에는 Iris를 Sodium보다 먼저 적어요.
    const ask = exact ? `version/${exact}` : `project/${project}/version?${query}`;
    const got = await getJson(`${endpoints.modrinth}/${ask}`, { signal }).catch((e) => { if (e instanceof HttpError && e.status === 404) return []; throw e; });
    const list = [got].flat(), v = list.find((x) => x.version_type === 'release') ?? list[0];
    if (!v) return false;
    if (picked.has(v.project_id) || chain.has(v.project_id)) return true;
    chain.set(v.project_id, v);
    for (const d of v.dependencies) {
      if (d.dependency_type !== 'required' || !(d.project_id || d.version_id) || picked.has(d.project_id) || chain.has(d.project_id)) continue;
      if (!(await collect(d.project_id, d.version_id, chain))) return false;
    }
    return true;
  };
  for (const s of slugs) {
    const chain = new Map();
    if (await collect(s, null, chain)) for (const [id, v] of chain) picked.set(id, v); else missing.push(s);
  }
  const files = [...picked.values()].map((v) => { const f = v.files.find((x) => x.primary) ?? v.files[0]; return { path: `mods/${plain(f.filename)}`, url: f.url, sha1: f.hashes.sha1, size: f.size, group: '모드' }; });
  return { files, missing };
}

// 서버의 게임 버전에 맞는 게임이나 Fabric이 아직 나오지 않았을 때
export class NotYet extends Error { kind = 'notYet'; }

export const packKey = (p) => JSON.stringify([p.revision, p.minecraft, p.fabricLoader, p.mods, process.platform, process.arch]);

export async function makePlan(pack, root, signal) {
  const manifest = await getJson(endpoints.versions, { signal }), entry = manifest.versions.find((v) => v.id === pack.minecraft);
  if (!entry) throw new NotYet(`unknown Minecraft version: ${pack.minecraft}`);
  const game = await getJson(entry.url, { signal }), index = await getJson(game.assetIndex.url, { signal });
  const [java, fabric, mods] = await Promise.all([planJava(game.javaVersion.component, signal), planFabric(pack.minecraft, pack.fabricLoader, signal), planMods(pack.mods, pack.minecraft, signal)]);

  const files = [...java.files], libraries = new Map();
  for (const l of game.libraries) if (allowed(l.rules) && l.downloads?.artifact) libraries.set(libraryKey(l.name), { path: `libraries/${l.downloads.artifact.path}`, ...pick(l.downloads.artifact), group: '게임' });
  await pool(fabric.libraries, 6, async (l, any) => {
    const path = mavenPath(l.name), url = `${(l.url ?? 'https://maven.fabricmc.net/').replace(/\/?$/, '/')}${path}`;
    // 목록에 확인값이 없는 라이브러리는 옆에 있는 .sha1 파일에서 가져와요.
    const sha1 = l.sha1 ?? String(await request(`${url}.sha1`, { signal: any })).trim().slice(0, 40);
    libraries.set(libraryKey(l.name), { path: `libraries/${path}`, url, sha1, size: l.size, group: '게임' });
  }, signal);
  const client = `versions/${plain(pack.minecraft)}/${pack.minecraft}.jar`;
  files.push(...libraries.values(), { path: client, ...pick(game.downloads.client), group: '게임' });
  const objects = new Map(Object.values(index.objects).map((o) => [o.hash, o]));
  for (const { hash, size } of objects.values()) files.push({ path: `assets/objects/${hash.slice(0, 2)}/${hash}`, url: `${endpoints.assets}/${hash.slice(0, 2)}/${hash}`, sha1: hash, size, group: '게임' });
  files.push({ path: `assets/indexes/${plain(game.assetIndex.id)}.json`, ...pick(game.assetIndex), group: '게임' }, ...mods.files);
  for (const f of files) safe(f.path);

  return {
    key: packKey(pack), files, java: java.java, mods: mods.files.map((f) => f.path), missingMods: mods.missing,
    launch: {
      version: fabric.id, mainClass: fabric.mainClass, assetIndex: game.assetIndex.id, type: game.type,
      jvm: [...game.arguments.jvm, ...(fabric.arguments?.jvm ?? [])], game: [...game.arguments.game, ...(fabric.arguments?.game ?? [])],
      classpath: [...[...libraries.values()].map((l) => l.path), client],
    },
  };
}

export const readPlan = (root) => readFile(join(root, PLAN), 'utf8').then(JSON.parse).catch(() => null);
async function savePlan(root, plan) {
  const to = join(root, PLAN); await mkdir(dirname(to), { recursive: true });
  await writeFile(to + '.part', JSON.stringify(plan)); await rename(to + '.part', to);
}

// 평소에는 크기만 보고 빠르게, 파일 검사 때는 내용까지 모두 확인해요.
export async function broken(root, plan, { deep = false, signal } = {}) {
  const bad = [];
  await pool(plan.files, deep ? 8 : 64, async (f) => {
    const path = join(root, f.path), size = await sizeOf(path);
    if (size < 0 || (f.size != null && size !== f.size) || (deep && f.sha1 && await hashFile(path) !== f.sha1)) bad.push(f);
  }, signal);
  return bad;
}

async function fetchAll(root, files, { signal, onProgress }) {
  const order = { 게임: 0, 모드: 1 }, list = [...files].sort((a, b) => order[a.group] - order[b.group]);
  const total = list.reduce((n, f) => n + (f.size ?? 0), 0); let got = 0;
  await pool(list, 16, async (f, any) => {
    await download(f, join(root, f.path), { signal: any, onBytes: (n) => { got += n; onProgress?.({ group: f.group, got: Math.min(got, total), total }); } });
    if (f.exec && process.platform !== 'win32') await chmod(join(root, f.path), 0o755);
  }, signal);
}

// 예전에 런처가 받았지만 이제 쓰지 않는 파일을 지워요. 직접 넣은 모드는 건드리지 않아요.
async function dropOld(root, before, plan) {
  const keep = new Set(plan.files.map((f) => f.path));
  for (const { path } of before?.files ?? []) if (!keep.has(path)) await rm(join(root, safe(path)), { force: true }).catch((e) => { if (path.startsWith('mods/')) throw e; });
}

// check를 켜면 이미 설치했어도 모드와 Fabric의 새 버전을 찾아봐요. 그러다 문제가 생기면 지금 설치된 것을 그대로 써요.
export async function install(pack, root, { signal, check = false, onStart, onProgress } = {}) {
  const before = await readPlan(root), changed = before?.key !== packKey(pack), start = () => onStart?.({ update: !!before });
  const fill = async (plan) => {
    const bad = await broken(root, plan, { signal });
    if (bad.length) { start(); await fetchAll(root, bad, { signal, onProgress }); }
  };
  if (changed) start();
  else if (!check) { await fill(before); return before; }
  let plan;
  try {
    plan = await makePlan(pack, root, changed ? signal : AbortSignal.any([AbortSignal.timeout(20_000), ...(signal ? [signal] : [])]));
    await fill(plan); await dropOld(root, before, plan); await savePlan(root, plan);
    return plan;
  } catch (e) {
    if (changed || signal?.aborted) throw e;
    console.error('update:', e.message);
    await fill(before); if (plan) await dropOld(root, plan, before);
    return before;
  }
}

export async function repair(root, { signal } = {}) {
  const plan = await readPlan(root);
  if (!plan) return null;
  const bad = await broken(root, plan, { deep: true, signal });
  await fetchAll(root, bad, { signal });
  return bad.length;
}

export const isEmpty = (dir) => readdir(dir).then((l) => !l.length, () => true);
