# MCHDF 런처

> **NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.**
> MCHDF 런처는 Mojang이나 Microsoft와 관계없는 비공식 런처예요.

MCHDF 마인크래프트 서버에 바로 접속하는 윈도우용 런처예요. 게임, Java, Fabric과 모드를 알아서 받고, 서버 상태와 접속 인원을 보여 주고, 셰이더를 골라 쓸 수 있어요.

## 로그인

마인크래프트 자바 에디션을 가진 Microsoft 계정으로만 게임을 켤 수 있어요. 오프라인 모드나 닉네임만 넣고 하는 방법은 없어요.

1. 런처가 사람이 쓰는 브라우저로 Microsoft 로그인 페이지(`login.microsoftonline.com`)를 열어요. 런처 안에는 로그인 화면이 없어서 비밀번호를 볼 수 없어요.
2. 로그인을 마치면 브라우저가 이 컴퓨터 안에서만 열리는 주소(`http://localhost`)로 코드를 돌려줘요. PKCE와 `state`로 우리가 시작한 로그인인지 확인해요.
3. 그 코드로 Microsoft, Xbox Live, XSTS, 마인크래프트 서비스에 차례로 로그인해요.
4. 게임을 가진 계정인지(`/entitlements/license`), 게임 프로필이 있는지(`/minecraft/profile`) 확인해요. 하나라도 확인되지 않으면 로그인되지 않아요.

로그인 정보는 윈도우 계정으로 암호화해서 이 컴퓨터에만 저장하고, Microsoft와 마인크래프트 말고는 어디에도 보내지 않아요. 로그아웃하면 지워요. 오류 기록을 복사할 때는 토큰을 가려요.

Microsoft 앱은 이 런처용으로 직접 등록했고, `pack.json`의 `microsoftClientId`에 ID가 들어 있어요. 아직 마인크래프트 API 승인을 받지 못해서, 지금은 로그인해도 "아직 로그인할 수 없어요"라고 나와요. 승인이 나면 고칠 것 없이 바로 로그인돼요.

앱을 새로 등록하면 승인도 다시 받아야 해요. 그때는 개인 Microsoft 계정용으로 등록하고, "모바일 및 데스크톱 애플리케이션" 플랫폼에 리디렉션 주소 `http://localhost`를 넣어요. 클라이언트 비밀은 필요 없어요.

## pack.json

런처는 켜질 때 `main` 브랜치의 `pack.json`을 읽어요. 그래서 고쳐서 `main`에 올리기만 하면 이미 설치한 사람에게도 적용돼요. **고칠 때마다 `revision`을 1 올려야 해요.** 숫자가 더 큰 쪽을 쓰거든요.

| 이름 | 뜻 |
| --- | --- |
| `server` | 서버 이름, 주소, 포트 |
| `minecraft` | 게임 버전. 서버에 닿으면 서버의 버전을 써요 |
| `fabricLoader` | Fabric 로더 버전. `latest`면 가장 새 정식 버전 |
| `mods` | Modrinth 프로젝트 이름. 필요한 다른 모드는 따라서 받아요. Iris가 맞는 Sodium 버전을 고르도록 `iris`를 `sodium`보다 먼저 적어요 |
| `shaders` | 셰이더마다 Modrinth 프로젝트 이름. `file`은 파일 이름에 들어 있어야 하는 말 |

## 접속자 목록

화면 위쪽의 접속 인원을 누르면 접속한 사람의 얼굴과 닉네임이 나와요. 플러그인은 필요 없고, 서버가 인원과 함께 보내 주는 이름을 써요.

- **서버 설정**: `server.properties`의 `hide-online-players`가 `false`(기본값)여야 해요. 서버는 기본으로 12명까지만 보내고, 나머지는 "외 3명"처럼 나와요. 더 보여 주려면 `spigot.yml`의 `sample-count`를 올려요. 이름이 오지 않으면 인원만 보여요.
- **새로고침**: 인원은 30초마다 저절로 바뀌고, 옆의 새로고침 버튼으로 바로 바꿀 수도 있어요. 서버에만 다시 묻고, Mojang에는 처음 보는 사람만 물어요.
- **얼굴**: Mojang에서 스킨을 받아 얼굴만 잘라 써요. 받은 얼굴은 저장해 두고 하루 동안 다시 묻지 않아요. 여러 명이어도 한 명씩 0.5초 넘게 사이를 두고 묻고, Mojang이 요청이 많다고 하면 10분 쉬어요.

## 업데이트

런처를 켤 때마다 세 가지를 확인해요.

- **게임 버전**: 서버가 알려 주는 버전을 따라가요. 서버를 새 마인크래프트 버전으로 올리면 게임, Fabric, 같은 모드와 셰이더를 그 버전용으로 다시 받아요. 게임 시작을 누를 때도 한 번 더 확인해요. `pack.json`의 `minecraft`는 서버에 한 번도 닿지 못했을 때 써요.
- **모드와 셰이더**: Modrinth에 새 버전이 있으면 받아요. 새 게임 버전용이 아직 없는 모드는 빼고 알려 준 다음, 나오면 넣어요. 새 버전에 맞는 셰이더가 없으면 가장 최근 것을 써요. 사람들이 직접 넣은 모드는 건드리지 않아요.
- **런처**: GitHub Releases에 더 새 버전이 있으면 물어보고 설치해요.

확인하지 못하면 이미 설치된 것으로 그대로 켜요.

## 개발

```bash
npm install
npm start
```

- `npm test`: 가짜 서버로 하는 빠른 테스트
- `xvfb-run -a npm run test:app`: 실제 앱 창으로 로그인부터 게임 종료까지 확인 (리눅스, `npm install --no-save playwright` 필요). 서버도 게임도 모두 가짜라서 진짜 게임은 받지도 켜지도 않아요
- `npm run smoke`: 실제 게임, 모드, 셰이더 파일을 받아 온전한지 확인 (리눅스). 로그인하지 않으므로 게임은 켜지 않아요
- `npm run dist`: 윈도우 설치 파일 만들기

푸시할 때마다 GitHub Actions가 위 검사를 모두 하고 설치 파일을 만들어요. `package.json`의 `version`을 올리고 `v1.0.0`처럼 태그를 푸시하거나 GitHub에서 그 태그로 새 릴리즈를 만들면, 검사가 끝난 뒤 Releases에 설치 파일이 올라가요.

## 쓰인 것

[Galmuri](https://github.com/quiple/galmuri)와 Gothic A1 글꼴(SIL OFL 1.1), [skinview3d](https://github.com/bs-community/skinview3d)(MIT), Electron(MIT). 게임, Java, 모드, 셰이더 파일은 이 저장소에 없고, Mojang, Fabric, Modrinth의 공식 주소에서 받아요.

## About this application (English)

MCHDF Launcher is an independent, third-party Windows launcher for players of one community server, `play.mchdf.moe`. It is not an official Minecraft product and is not approved by or associated with Mojang or Microsoft.

**What it does.** It installs Minecraft: Java Edition, Java, Fabric and a short list of mods, starts the game, and joins the server. It also shows the server status and online players, and lets the player choose a shader pack. All settings are public in [`pack.json`](pack.json).

**Sign-in and ownership.** Code: [`src/main/auth.js`](src/main/auth.js).

- The launcher opens Microsoft's own sign-in page in the player's default browser (authorization code flow with PKCE, public client, no secret). It has no sign-in form or embedded login window and never sees a password.
- Microsoft returns the code to a temporary `http://localhost` listener bound to 127.0.0.1. The launcher then signs in to Xbox Live, XSTS and Minecraft services.
- The launcher checks `/entitlements/license` and `/minecraft/profile`. Without both, sign-in fails and the game cannot be started.
- There is no offline mode, local-username profile, demo mode or alternative authentication service, including in development and testing. Automated tests use a mock server on 127.0.0.1 with a fake game file; they never download or start Minecraft.
- It uses only its own Entra application ID, and identifies itself as `MCHDF/mchdf-launcher` in its User-Agent.

**Account data.** Tokens are encrypted with Windows account protection (DPAPI), stay on the player's computer, are sent only to Microsoft, Xbox and Minecraft services and to the game itself, and are deleted on sign-out. There is no telemetry or launcher server.

**Minecraft files.** No Minecraft code or game files are included. Game files come from Mojang's servers, and mods and shaders from Modrinth and Fabric, each checked against its published checksum.

**Skins and capes.** The launcher shows the signed-in player's own active skin and official cape from their Minecraft profile, and the faces of online players from their public Mojang profiles. It does not sell, add or enable any capes.
