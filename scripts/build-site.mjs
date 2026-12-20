// 배포용 사이트를 site/ 폴더에 만든다.
//   - 허브(index.html, games.js, shared/, icons/ 등)를 복사
//   - games/<id>/ 마다: package.json 이 있으면 npm 빌드 후 dist/ 를 복사, 없으면 폴더를 그대로 복사
// 사용: node scripts/build-site.mjs   (또는 npm run build)
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const out = join(root, 'site');
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'games'), { recursive: true });

for (const f of ['index.html', 'games.js', 'manifest.webmanifest']) cpSync(join(root, f), join(out, f));
for (const d of ['shared', 'icons', 'thumbs']) {
  if (existsSync(join(root, d))) cpSync(join(root, d), join(out, d), { recursive: true });
}

const skip = new Set(['node_modules', 'dist', '.git']);
for (const id of readdirSync(join(root, 'games'))) {
  const dir = join(root, 'games', id);
  if (id.startsWith('.')) continue;
  if (existsSync(join(dir, 'package.json'))) {
    console.log(`▶ ${id}: npm 빌드`);
    if (!existsSync(join(dir, 'node_modules'))) execSync('npm ci', { cwd: dir, stdio: 'inherit' });
    execSync('npm run build', { cwd: dir, stdio: 'inherit' });
    cpSync(join(dir, 'dist'), join(out, 'games', id), { recursive: true });
  } else {
    console.log(`▶ ${id}: 그대로 복사`);
    cpSync(dir, join(out, 'games', id), { recursive: true, filter: (p) => !p.split('/').some((s) => skip.has(s)) });
  }
}
console.log('✅ site/ 완성');
