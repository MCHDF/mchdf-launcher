// 런처가 접속하는 주소
export const endpoints = {
  pack: 'https://raw.githubusercontent.com/MCHDF/mchdf-launcher/main/pack.json',
  msAuth: 'https://login.microsoftonline.com/consumers/oauth2/v2.0',
  xbl: 'https://user.auth.xboxlive.com/user/authenticate',
  xsts: 'https://xsts.auth.xboxlive.com/xsts/authorize',
  minecraft: 'https://api.minecraftservices.com',
  sessions: 'https://sessionserver.mojang.com',
  versions: 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json',
  java: 'https://piston-meta.mojang.com/v1/products/java-runtime/2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json',
  assets: 'https://resources.download.minecraft.net',
  fabric: 'https://meta.fabricmc.net/v2',
  modrinth: 'https://api.modrinth.com/v2',
  // 런처 업데이트는 윈도우용 설치 파일만 있어요.
  release: process.platform === 'win32' ? 'https://api.github.com/repos/MCHDF/mchdf-launcher/releases/latest' : null,
};
// test 폴더의 자동 테스트만 써요. 모든 주소를 이 컴퓨터의 가짜 서버로 한꺼번에 바꿀 때만 되고, 로그인 주소만 바꿔서 진짜 게임을 받을 수는 없어요.
export function set(other) {
  for (const k of Object.keys(endpoints)) if (URL.parse(other[k] ?? '')?.hostname !== '127.0.0.1') throw new Error(`${k}: 테스트 주소가 아니에요`);
  Object.assign(endpoints, other);
}
