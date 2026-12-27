# MCHDF 런처

MCHDF 마인크래프트 서버에 바로 접속하는 윈도우용 런처예요. 게임, Java, Fabric, Sodium, Iris를 알아서 받고, 서버 상태와 접속 인원을 보여 주고, 셰이더를 골라 쓸 수 있어요.

## 로그인 켜기

Microsoft 로그인을 쓰려면 앱 등록과 Mojang 승인이 필요해요. 그전에는 로그인을 누르면 "아직 로그인할 수 없어요"라고 나와요.

1. Microsoft Entra 관리 센터에서 앱을 등록해요. 계정 유형에는 개인 Microsoft 계정이 들어가야 하고, "모바일 및 데스크톱 애플리케이션" 플랫폼에 리디렉션 주소 `http://localhost`를 넣어요. 클라이언트 비밀은 필요 없어요.
2. 그 앱으로 마인크래프트 API 사용을 신청해요.
3. `pack.json`의 `microsoftClientId`에 애플리케이션(클라이언트) ID를 넣고 `revision`을 1 올려요.

## pack.json

런처는 켜질 때 `main` 브랜치의 `pack.json`을 읽어요. 그래서 고쳐서 `main`에 올리기만 하면 이미 설치한 사람에게도 적용돼요. **고칠 때마다 `revision`을 1 올려야 해요.** 숫자가 더 큰 쪽을 쓰거든요.

| 이름 | 뜻 |
| --- | --- |
| `server` | 서버 이름, 주소, 포트 |
| `minecraft` | 게임 버전 |
| `fabricLoader` | Fabric 로더 버전. `latest`면 설치할 때 가장 새 정식 버전 |
| `mods` | Modrinth 프로젝트 이름. 필요한 다른 모드는 따라서 받아요. Iris가 맞는 Sodium 버전을 고르도록 `iris`를 `sodium`보다 먼저 적어요 |
| `shaders` | 셰이더마다 Modrinth 프로젝트 이름. `file`은 파일 이름에 들어 있어야 하는 말 |

`latest`와 모드 버전은 설치할 때 정해지고, `revision`이 바뀔 때까지 그대로예요. 모드를 새 버전으로 올리고 싶을 때도 `revision`만 올리면 돼요.

## 개발

```bash
npm install
npm start
```

- `npm test`: 가짜 서버로 하는 빠른 테스트
- `xvfb-run -a npm run test:app`: 실제 앱 창으로 로그인부터 게임 종료까지 확인 (리눅스, `npm install --no-save playwright` 필요)
- `xvfb-run -a npm run smoke`: 실제 게임을 받아 첫 화면까지 켜 보기 (리눅스)
- `npm run dist`: 윈도우 설치 파일 만들기

푸시할 때마다 GitHub Actions가 위 검사를 모두 하고 설치 파일을 만들어요. `package.json`의 `version`을 올리고 `v1.0.0`처럼 태그를 푸시하면 Releases에 설치 파일이 올라가요.

## 쓰인 것

[Galmuri](https://github.com/quiple/galmuri)와 Gothic A1 글꼴(SIL OFL 1.1), [skinview3d](https://github.com/bs-community/skinview3d)(MIT), Electron(MIT). MCHDF 런처는 Mojang이나 Microsoft의 공식 제품이 아니에요.
