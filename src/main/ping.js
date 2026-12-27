import { resolveSrv } from 'node:dns/promises';
import { connect, isIP } from 'node:net';

const varint = (n) => { const out = []; n >>>= 0; do { let b = n & 127; n >>>= 7; if (n) b |= 128; out.push(b); } while (n); return Buffer.from(out); };
const text = (s) => { const b = Buffer.from(s); return Buffer.concat([varint(b.length), b]); };
const packet = (...parts) => { const b = Buffer.concat(parts); return Buffer.concat([varint(b.length), b]); };
// 아직 다 오지 않았으면 null
function readVarint(buf, at) {
  let value = 0;
  for (let i = 0; i < 5; i++) { if (at + i >= buf.length) return null; const b = buf[at + i]; value |= (b & 127) << (7 * i); if (!(b & 128)) return [value, at + i + 1]; }
  throw new Error('bad varint');
}

async function address({ host, port }) {
  if (port !== 25565 || isIP(host) || host === 'localhost') return { host, port };
  try { const [r] = await resolveSrv(`_minecraft._tcp.${host}`); return r ? { host: r.name, port: r.port } : { host, port }; } catch { return { host, port }; }
}

// 서버가 함께 보내 준 접속자. 이름을 숨긴 사람과, 서버가 이름 자리에 넣은 안내 문구는 빼요. 서버는 매번 순서를 섞어 보내서 이름순으로 놓아요.
function people(sample) {
  const found = new Map();
  for (const p of Array.isArray(sample) ? sample.slice(0, 200) : []) {
    const name = String(p?.name ?? ''), id = String(p?.id ?? '').replaceAll('-', '').toLowerCase();
    if (/^[.*]?\w{1,16}$/.test(name) && /^[0-9a-f]{32}$/.test(id) && !/^0+$/.test(id)) found.set(id, { id, name });
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

// 마인크래프트의 서버 목록과 같은 방법으로 물어봐요. 답이 없으면 오류가 나요.
export async function ping(server, timeout = 5000) {
  const to = await address(server);
  return new Promise((ok, no) => {
    const socket = connect(to); let buf = Buffer.alloc(0);
    const end = (f, v) => { clearTimeout(timer); socket.destroy(); f(v); };
    const timer = setTimeout(() => end(no, new Error('server did not answer')), timeout);
    socket.on('error', (e) => end(no, e));
    socket.on('close', () => end(no, new Error('server hung up')));
    socket.on('connect', () => {
      const port = Buffer.alloc(2); port.writeUInt16BE(to.port);
      socket.write(Buffer.concat([packet(varint(0), varint(-1), text(server.host), port, varint(1)), packet(varint(0))]));
    });
    socket.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      if (buf.length > 1 << 20) return end(no, new Error('answer too long'));
      try {
        const len = readVarint(buf, 0); if (!len || buf.length < len[1] + len[0]) return;
        const id = readVarint(buf, len[1]), size = readVarint(buf, id[1]);
        const s = JSON.parse(buf.subarray(size[1], size[1] + size[0]).toString());
        end(ok, { players: Math.max(0, Number(s.players?.online) || 0), version: String(s.version?.name ?? ''), list: people(s.players?.sample) });
      } catch (e) { end(no, e); }
    });
  });
}
