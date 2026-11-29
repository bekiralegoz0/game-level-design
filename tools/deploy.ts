// npm run deploy
// Sırayla: levels:check --difficulty, check, build, levels/ değişikliklerini commit, main'e push. Yayını GitHub Pages yapar (.github/workflows/pages.yml) (repo bağlı olmalı).
import { execSync } from 'node:child_process';
import { changedFiles } from './git-status';

function run(cmd: string): void {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

try {
  run('npm run levels:check -- --difficulty');
  run('npm run check');
  run('npm run build');
  const status = execSync('git status --porcelain').toString();
  const files = changedFiles(status);
  if (files.length > 0) {
    const onlyLevels = files.every((f) => f.startsWith('levels/'));
    if (!onlyLevels) {
      console.error('Commit edilmemiş kod değişiklikleri var. Önce commit edin:');
      console.error(status.trimEnd());
      process.exit(1);
    }
    run('git add levels');
    run('git commit -m "levels: yayın"');
  }
  run('git push origin main');
  console.log('Push tamam. GitHub Pages 1–2 dakika içinde yayınlar: repo → Actions → "Yayın (GitHub Pages)".');
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
