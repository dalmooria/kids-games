# 정인&해인 게임방 ❤️

접속하면 게임 목록이 나오고, 카드를 누르면 게임이 전체 화면으로 열리는 정적 웹사이트입니다.
게임 화면 오른쪽 위 🏠 버튼을 누르면 목록으로 돌아옵니다.
게임을 하는 동안에는 화면이 저절로 꺼지지 않습니다 (지원하는 브라우저에서).

## 폴더 구조

```
index.html              게임 목록(허브) 페이지
games.js                게임 목록 데이터  ← 새 게임은 여기에 한 줄 추가
games/
  bunny-vroom/          붕붕! 토끼와 친구들 (Vite + React, 빌드 필요)
  dino-cook/            공룡 요리사 (HTML 파일 하나, 빌드 불필요)
scripts/build-site.mjs  배포용 site/ 폴더를 만드는 스크립트
deploy/github-pages.yml GitHub Pages 자동 배포 설정 (아래 1번에서 .github/workflows 로 옮김)
```

## 새 게임 추가하기

1. `games/<영문-폴더이름>/` 에 게임을 넣습니다.
   - HTML 게임: `index.html` 이 폴더 바로 안에 있으면 됩니다.
   - npm 프로젝트(Vite 등): `package.json` 의 `build` 가 `dist/` 를 만들면 됩니다.
     Vite라면 `vite.config.ts` 에 `base: './'` 를 넣고, 코드 안의 경로를 `/assets/...` 대신
     `./assets/...` 또는 `import.meta.env.BASE_URL` 기준으로 적어야 하위 주소에서도 동작합니다.
2. `games.js` 배열에 항목을 하나 추가합니다 (`id` 는 폴더 이름과 같게).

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
