# 정인&해인 게임방 ❤️

접속하면 게임 목록이 나오고, 카드를 누르면 게임이 전체 화면으로 열리는 정적 웹사이트입니다.
게임 화면 오른쪽 위 🏠 버튼을 누르면 목록으로 돌아옵니다.
게임을 하는 동안에는 화면이 저절로 꺼지지 않습니다 (지원하는 브라우저에서).

## 폴더 구조

```
index.html              게임 목록(허브) 페이지
games.js                게임 목록 데이터  ← 새 게임은 여기에 한 줄 추가
shared/
  coins.js              🎟 코인 규칙 (지갑, 하루 지급, 시간 차감, 기록)
  hub.js, hub.css       목록 화면, 시간 재기, 보호자 설정
  learn.js, learn.css   공부 놀이 공통 진행(5문제 한 판, 결과와 코인 알림)
  guard.js              게임 주소를 직접 열면 게임방으로 보내는 코드
games/
  bunny-vroom/          붕붕! 토끼와 친구들 (Vite + React, 빌드 필요)
  dino-cook/            공룡 요리사 (HTML 파일 하나, 빌드 불필요)
  block-stack/          차곡차곡 블록 (빌드 불필요, 규칙은 rules.js)
  dino-keeper/          공룡 키우기 (빌드 불필요, 규칙은 rules.js, 공룡과 숫자는 dinos.js)
  blocky-fishing/       네모네모 낚시 (빌드 불필요, three.js 는 vendor/, 글꼴은 fonts/ 에 들어 있음)
  learn-math/           수학 놀이터 (빌드 불필요)
  learn-english/        영어 놀이터 (빌드 불필요)
  spot-diff/            틀린그림찾기 (빌드 불필요)
tests/                  코인, 학습 놀이터, 틀린그림찾기, 블록, 공룡 규칙 테스트 (npm test)
scripts/build-site.mjs  배포용 site/ 폴더를 만드는 스크립트
scripts/dino-art/       공룡 그림을 agy 에게 맡기고 다듬는 스크립트 (배포되지 않음)
```

## 🎟 놀이 코인

- 매일 10코인을 받습니다(기기마다 아이 한 명). 1코인은 3분이고, 남은 코인은 다음 날로 넘어가지 않습니다.
- 게임이 화면에 보이는 동안만 시간이 줄어듭니다. 2분 동안 만지지 않으면 멈춥니다.
- 수학, 영어 놀이터에서 5문제 중 4개를 맞히면 1코인을 받습니다.
- 틀린그림찾기는 별 4개 이상이면 1코인입니다(힌트를 쓰거나 잘못 누르면 별이 줄어듦).
- 공부 놀이로 받는 코인은 모두 합쳐 하루 10개까지입니다.
- 놀이와 공부를 합쳐 하루 90분이 지나면 멈춥니다.
- 숫자는 목록 화면의 ⚙️ 보호자 설정에서 바꿉니다. 곱셈 문제(예: 13 × 7)를 맞히면 열립니다.
- 브라우저 설정에서 이 사이트의 데이터를 지우면 코인, 설정, 게임 기록이 함께 지워집니다.
- 모든 기록은 그 기기의 브라우저에만 저장됩니다.
- 시험할 때 주소에 `?speed=60` 을 붙이면 시간이 60배 빨리 흐릅니다.

## 🦕 공룡 키우기

- 공룡을 돌보면 하트가 차고, 어른 공룡은 평생 한 번 알을 낳습니다. 첫 알은 그날, 다음 알부터는 하룻밤 뒤에 깨어납니다.
- 알에서는 아직 못 만난 공룡이 먼저 나옵니다. 모은 공룡은 `공룡 동산`에 있고, `태어나던 날`을 다시 볼 수 있습니다.
- 놀이 시간이 1분 남으면 해가 지고 공룡이 잠듭니다. 게임을 꺼 둔 동안 나빠지는 것은 없습니다.
- 놀이 시간이 4분 30초 넘게 남아야 알이 빛나고, 2분이 안 남으면 깨울 수 없습니다. 태어나는 장면이 끊기지 않게 하려는 것입니다.
- 시험할 때 주소에 `?nextday=1` 을 붙이면 하룻밤 지난 것으로 봅니다. 이때 한 것도 저장되므로 아이의 기기에서는 쓰지 마세요.
- 공룡 추가: 그림 9장을 `art/<id>-0/` 에 넣고 `dinos.js` 의 `DINOS` 에 한 줄을 더합니다. 그림이 빠지면 `npm test` 가 실패합니다.

## 새 게임 추가하기

1. `games/<영문-폴더이름>/` 에 게임을 넣습니다.
   - HTML 게임: `index.html` 이 폴더 바로 안에 있으면 됩니다.
   - npm 프로젝트(Vite 등): `package.json` 의 `build` 가 `dist/` 를 만들면 됩니다.
     Vite라면 `vite.config.ts` 에 `base: './'` 를 넣고, 코드 안의 경로를 `/assets/...` 대신
     `./assets/...` 또는 `import.meta.env.BASE_URL` 기준으로 적어야 하위 주소에서도 동작합니다.
2. `games.js` 배열에 항목을 하나 추가합니다 (`id` 는 폴더 이름과 같게, 코인을 쓰는 게임은 `kind: 'play'`).
3. 게임의 `<head>` 에 `<script src="../../shared/guard.js"></script>` 를 넣습니다(코인 없이 직접 여는 것을 막음).

## 내 컴퓨터에서 확인하기

```bash
npm run build     # site/ 폴더 생성 (토끼 게임도 자동 빌드)
npm run preview   # http://localhost:4000 에서 확인
```

## 배포 (GitHub Pages)

1. 배포 설정 파일을 제자리로 옮기고, GitHub에 새 저장소를 만들어 push 합니다.
   ```bash
   mkdir -p .github/workflows && mv deploy/github-pages.yml .github/workflows/deploy.yml
   git init && git add . && git commit -m "정인&해인 게임방"
   git branch -M main
   git remote add origin https://github.com/<아이디>/<저장소>.git
   git push -u origin main
   ```
2. 저장소 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 바꿉니다.
3. `main` 에 push 할 때마다 자동으로 빌드·배포되고, 주소는 `https://<아이디>.github.io/<저장소>/` 입니다.

> 무료 플랜에서 GitHub Pages는 **공개(public) 저장소**에서만 쓸 수 있습니다.
> 코드를 비공개로 두고 싶다면 Cloudflare Pages를 쓰세요(아래).

## 배포 (Cloudflare Pages, 비공개 저장소 가능)

Cloudflare 대시보드 → Workers & Pages → Create → Pages → GitHub 저장소 연결 후
- Build command: `node scripts/build-site.mjs`
- Build output directory: `site`
