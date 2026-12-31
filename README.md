# MCHDF 런처

> **NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.**
>
> 공식 MINECRAFT 제품이 아닙니다. MOJANG 또는 MICROSOFT에 의해 승인되지 않았거나 관련되지 않았습니다.

**English:** [About this application](#about-this-application-english)

MCHDF 마인크래프트 서버(`play.mchdf.moe`)에 바로 접속하는 윈도우용 런처예요.

- 로그인하고 게임 시작을 누르면 서버 버전에 맞는 게임, Java, Fabric과 모드를 알아서 받아요.
- 서버가 열려 있는지, 지금 몇 명이 접속했는지 보여 줘요.
- 셰이더를 네 가지 중에서 골라 쓸 수 있어요.

**[설치 파일 받기](https://github.com/MCHDF/mchdf-launcher/releases/latest)** (윈도우 64비트)

아직 마인크래프트 API 사용 승인을 받지 못했어요. 승인이 나기 전에는 로그인해도 "아직 로그인할 수 없어요"라고 나오고, 이 런처로 게임을 켤 수 없어요.

| 로그인하기 전 첫 화면 | 물음표 버튼을 눌렀을 때 | 로그인할 때 |
| --- | --- | --- |
| ![로그인하기 전 첫 화면. 위에는 서버 상태가, 왼쪽 아래에는 설정, 셰이더, 물음표 버튼이 있어요](docs/home.jpg) | ![런처 정보 팝업. 런처 소개, 공식 제품이 아니라는 안내, 만든 곳, 문의 이메일, 라이선스가 있어요](docs/about.jpg) | ![브라우저에서 로그인해 달라는 안내. 이용 약관과 개인정보 처리 방침으로 가는 링크가 있어요](docs/sign-in.jpg) |

## 로그인과 소유 확인

마인크래프트 자바 에디션을 가진 Microsoft 계정으로 로그인해야만 게임을 받고 켤 수 있어요. 오프라인 모드나 체험 모드, 닉네임만 넣고 하는 방법, 다른 로그인 서버는 없어요.

1. 런처가 평소에 쓰는 브라우저로 Microsoft 로그인 페이지(`login.microsoftonline.com`)를 열어요. 런처 안에는 로그인 화면이 없어서 비밀번호를 볼 수 없어요.
2. 로그인을 마치면 브라우저가 이 컴퓨터 안에서만 열리는 주소(`http://localhost`)로 코드를 돌려줘요. PKCE와 `state`로 런처가 시작한 로그인인지 확인해요.
3. 런처가 그 코드로 Microsoft, Xbox Live, XSTS, 마인크래프트 서비스에 차례로 로그인해요.
4. 게임을 가진 계정인지(`/entitlements/license`), 게임 프로필이 있는지(`/minecraft/profile`) 확인해요. 하나라도 확인되지 않으면 로그인되지 않아요.

확인을 마친 로그인도 마인크래프트 토큰이 만료되면 게임을 켜기 전에 처음부터 다시 확인해요. 로그인하지 않아도 서버 상태를 보고 설정과 셰이더를 고를 수는 있지만, 게임 파일은 받지 않아요.

로그인 정보는 윈도우 계정으로 암호화해서 이 컴퓨터에만 저장해요. Microsoft, Xbox, 마인크래프트 서비스와 런처가 켜는 게임에만 보내고, 로그아웃하면 지워요. 런처는 사용 기록을 모으지 않아요. 자세한 내용은 [개인정보 처리 방침](PRIVACY.md)에 있어요.

## 만든 곳과 문의

이 런처는 `play.mchdf.moe` 서버를 운영하는 MCHDF가 만들고 배포해요. 런처에 대한 책임은 모두 MCHDF에 있고, Mojang과 Microsoft에는 없어요. 런처 왼쪽 아래의 물음표 버튼을 눌러도 만든 곳과 문의 이메일, 라이선스를 볼 수 있어요.

문의는 이메일로 해 주세요: [admin@mchdf.moe](mailto:admin@mchdf.moe)

- [이용 약관](TERMS.md)
- [개인정보 처리 방침](PRIVACY.md)
- [변경 기록](CHANGELOG.md)
- [보안 문제 신고](SECURITY.md)

## About this application (English)

> **NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.**

MCHDF Launcher is an independent, third-party Windows launcher for the players of one community server, `play.mchdf.moe`.

**Publisher and contact.** MCHDF, which runs that server, makes and publishes this launcher and alone is responsible for it. Mojang and Microsoft are not. Contact MCHDF by email: [admin@mchdf.moe](mailto:admin@mchdf.moe)

In the launcher, the question mark button at the bottom left opens a popup with the notice above, the publisher, the contact address, the license and links to the terms and the privacy statement. The message shown at sign-in also says that this is not an official product.

**Status.** Approval to use the Minecraft API is still pending. Until it is granted, nobody can complete sign-in, so nobody can start the game with this launcher.

**What it does.** After a player signs in with an account that owns Minecraft: Java Edition and presses the start button, the launcher downloads the game, Java, Fabric and a short list of mods, starts the game and joins the server. Without signing in, a player can see the server status and online players, change settings and pick a shader pack, but no game files are downloaded. The launcher has no ads, payments or telemetry.

The mods and shader packs are listed in [`pack.json`](pack.json). At the moment:

- **Mods:** Fabric API, Iris, Sodium, Lithium, FerriteCore, ImmediatelyFast, Dynamic FPS, Just Enough Items, AppleSkin and Chat Heads, plus any mod these require
- **Optional shader packs:** Sildur's Vibrant Shaders, BSL, Complementary Reimagined and Rethinking Voxels

Screenshots: [home screen before sign-in](docs/home.jpg), [popup behind the question mark button](docs/about.jpg), [message shown during sign-in](docs/sign-in.jpg).

### Sign-in and ownership

- The launcher opens Microsoft's own sign-in page in the player's default browser (authorization code flow with PKCE, public client, no secret). It has no sign-in form or embedded login window and never sees a password.
- Microsoft returns the code to a temporary `http://localhost` listener bound to 127.0.0.1. The launcher then signs in to Xbox Live, XSTS and Minecraft services.
- It checks `/entitlements/license` and `/minecraft/profile`. If Java Edition ownership or the profile is missing or cannot be checked, sign-in fails.
- Until ownership is verified, the launcher downloads no game files and does not build a command to start the game.
- The game starts only with a verified session whose Minecraft token is still valid. Once the token has expired, the whole check runs again before the game can start.
- There is no offline mode, local-username profile, demo mode or alternative authentication service, and no test or developer switch that skips the check. The service addresses are constants that cannot be changed while the launcher runs.
- It uses only its own Entra application ID and identifies itself as `MCHDF/mchdf-launcher/<version>` in its API requests.

The code is in [`auth.js`](src/main/auth.js), [`game.js`](src/main/game.js), [`main.js`](src/main/main.js) and [`endpoints.js`](src/main/endpoints.js).

### Automated tests

- No automated test signs in, downloads Minecraft or starts it. The test code is not part of the installer.
- One test runs the unmodified launcher signed out and confirms that it cannot download or start the game, and that it contacts no web server that is missing from the [privacy statement](PRIVACY.md#mchdf-launcher-privacy-statement).
- Another draws the signed-in screens from sample values, without loading the sign-in, install or launch code.
- The unit tests call single functions with canned answers, for example to confirm that an account without Java Edition is refused.
- A separate check downloads the listed mods, shader packs and Fabric files to confirm that they are intact. From Mojang it reads only public version and file lists, not game files.

### Account data

Tokens are encrypted for the current Windows user (DPAPI) and stay on the player's computer. They are sent only to Microsoft, Xbox and Minecraft services and passed to the game the launcher starts. Signing out deletes them. The launcher contacts MCHDF's game server only to show its status and to join it. See the [privacy statement](PRIVACY.md).

### Minecraft content

- No Minecraft code or game files are in this repository or the installer. The game and Java come from Mojang's servers, Fabric from Fabric's, and mods and shader packs from Modrinth. Each file is checked against its published checksum.
- The background pictures are Minecraft screenshots.
- The launcher shows the signed-in player's own active skin and official cape, and the faces of online players from their public Mojang profiles. It does not sell, add or enable capes.

### Documents

- [Terms of use](TERMS.md)
- [Privacy statement](PRIVACY.md)
- [Changelog](CHANGELOG.md)
- [Reporting security problems](SECURITY.md)
- [License](LICENSE) (Apache License 2.0, source code only), [notice](NOTICE) and [third-party notices](THIRD-PARTY-NOTICES.md)

The pictures in `src/ui/assets/photos`, `src/ui/assets/shaders` and `docs` show Minecraft and are not covered by the Apache License. The license also gives no right to use the MCHDF name or icon. Anyone who reuses the code must still follow the [Minecraft EULA](https://www.minecraft.net/en-us/eula) and the [Minecraft Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines).

## pack.json

여기부터는 런처를 관리하는 사람을 위한 설명이에요.

런처는 켜질 때 `main` 브랜치의 `pack.json`을 읽어요. 그래서 고쳐서 `main`에 올리기만 하면 이미 설치한 사람에게도 적용돼요. **고칠 때마다 `revision`을 1 올려야 해요.** 숫자가 더 큰 쪽을 쓰거든요.

| 이름 | 뜻 |
| --- | --- |
| `contact` | 문의를 받는 이메일. 런처의 물음표 버튼을 누르면 나와요. 이 저장소의 문서에 적힌 주소와 같아야 해요 |
| `microsoftClientId` | 이 런처용으로 등록한 Microsoft 앱의 ID |
| `server` | 서버 이름, 주소, 포트 |
| `minecraft` | 게임 버전. 서버에 닿으면 서버의 버전을 써요 |
| `fabricLoader` | Fabric 로더 버전. `latest`면 가장 새 정식 버전 |
| `mods` | Modrinth 프로젝트 이름. 필요한 다른 모드는 따라서 받아요. Iris가 맞는 Sodium 버전을 고르도록 `iris`를 `sodium`보다 먼저 적어요 |
| `shaders` | 셰이더마다 Modrinth 프로젝트 이름. `file`은 파일 이름에 들어 있어야 하는 말 |

Microsoft 앱을 새로 등록하면 마인크래프트 API 승인도 다시 받아야 해요. 그때는 개인 Microsoft 계정용으로 등록하고, "모바일 및 데스크톱 애플리케이션" 플랫폼에 리디렉션 주소 `http://localhost`를 넣어요. 클라이언트 비밀은 필요 없어요.

## 접속자 목록

화면 위쪽의 접속 인원을 누르면 접속한 사람의 얼굴과 닉네임이 나와요. 플러그인은 필요 없고, 서버가 인원과 함께 보내 주는 이름을 써요.

- **서버 설정**: `server.properties`의 `hide-online-players`가 `false`(기본값)여야 해요. 서버는 기본으로 12명까지만 보내고, 나머지는 "외 3명"처럼 나와요. 더 보여 주려면 `spigot.yml`의 `sample-count`를 올려요. 이름이 오지 않으면 인원만 보여요.
- **새로고침**: 인원은 30초마다 저절로 바뀌고, 옆의 새로고침 버튼으로 바로 바꿀 수도 있어요. 서버에만 다시 묻고, Mojang에는 처음 보는 사람만 물어요.
- **얼굴**: Mojang에서 스킨을 받아 얼굴만 잘라 써요. 아직 받지 못했으면 회색 물음표가 나와요. 받은 얼굴은 저장해 두고 하루 동안 다시 묻지 않아요. 여러 명이어도 한 명씩 0.5초 넘게 사이를 두고 묻고, Mojang이 요청이 많다고 하면 10분 쉬어요.

## 업데이트

런처를 켤 때 세 가지를 확인해요. 게임, 모드, 셰이더는 게임을 가진 계정으로 로그인했을 때만 업데이트해요.

- **게임 버전**: 서버가 알려 주는 버전을 따라가요. 서버를 새 마인크래프트 버전으로 올리면 게임, Fabric, 같은 모드와 셰이더를 그 버전용으로 다시 받아요. 게임 시작을 누를 때도 한 번 더 확인해요. `pack.json`의 `minecraft`는 서버에 한 번도 닿지 못했을 때 써요.
- **모드와 셰이더**: Modrinth에 새 버전이 있으면 받아요. 새 게임 버전용이 아직 없는 모드는 빼고 알려 준 다음, 나오면 넣어요. 새 버전에 맞는 셰이더가 없으면 가장 최근 것을 써요. 사람들이 직접 넣은 모드는 건드리지 않아요.
- **런처**: GitHub Releases에 더 새 버전이 있으면 물어보고 설치해요. 받은 파일이 GitHub에 적힌 확인값과 다르면 설치하지 않아요.

확인하지 못하면 이미 설치된 것으로 그대로 켜요.

## 개발

```bash
npm install
npm start
```

앱 코드에는 테스트용 기능이 없어요. 접속하는 주소는 고정돼 있고, 게임을 가진 계정인지 확인을 마친 로그인이 아니면 실행 명령을 만들지 않아요.

자동 테스트는 로그인하지 않고, 마인크래프트를 받거나 켜지도 않아요. 그래서 로그인부터 게임이 켜질 때까지는, 승인이 난 뒤에 게임을 가진 계정으로 직접 확인해야 해요.

- `npm test`: 함수를 하나씩, 미리 정해 둔 답으로 확인해요.
- `npm run test:app`: 고치지 않은 런처를 로그인하지 않은 상태로 띄워서, 게임을 받거나 켤 수 없는지, [개인정보 처리 방침](PRIVACY.md)에 적지 않은 웹 서버에 연결하지 않는지 확인해요.
- `npm run test:screens`: 로그인한 다음의 화면을 예시 값으로 그려 봐요. 로그인, 설치, 실행 코드는 읽지 않아요.
- `npm run check:mods`: 모드, 셰이더, Fabric 파일을 실제로 받아 온전한지 확인해요. Mojang에서는 공개된 버전 목록과 파일 목록만 읽고, 게임 파일은 받지 않아요.
- `npm run dist`: 윈도우 설치 파일을 만들어요.

`test:app`과 `test:screens`는 리눅스에서 `npm install --no-save playwright`를 한 다음, 앞에 `xvfb-run -a`를 붙여서 실행해요.

`main`에 푸시할 때마다 GitHub Actions가 위 검사를 모두 하고 설치 파일을 만들어요. 새 버전은 이렇게 내요.

1. `package.json`의 `version`을 올리고, [변경 기록](CHANGELOG.md)에 `## 1.3.0 (2026-12-31)`처럼 제목을 달아 바뀐 점을 적어요. 변경 기록에 그 버전이 없으면 설치 파일이 올라가지 않아요.
2. `v1.3.0`처럼 태그를 푸시하거나, GitHub에서 그 태그로 새 릴리즈를 만들어요.
3. 검사가 끝나면 Releases에 설치 파일이 올라가요.

## 라이선스

코드는 [Apache License 2.0](LICENSE)으로 공개해요. `src/ui/assets/photos`, `src/ui/assets/shaders`, `docs`의 사진에는 마인크래프트 화면이 들어 있어서 이 라이선스가 적용되지 않아요. MCHDF의 이름과 아이콘을 쓸 권리도 들어 있지 않아요. 이 코드를 가져다 쓸 때도 [Minecraft EULA](https://www.minecraft.net/ko-kr/eula)와 [Minecraft 이용 가이드라인](https://www.minecraft.net/ko-kr/usage-guidelines)은 지켜야 해요.

함께 들어 있는 글꼴(Galmuri, Gothic A1)과 skinview3d, Electron의 라이선스는 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)에 있어요. 게임, Java, 모드, 셰이더 파일은 이 저장소에 없고, Mojang, Fabric, Modrinth의 공식 주소에서 받아요.
