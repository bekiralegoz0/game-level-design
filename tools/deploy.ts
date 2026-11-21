// npm run deploy
// Sırayla: levels:check, build, levels/ değişikliklerini commit, main'e push. Yayını Netlify yapar (repo bağlı olmalı).
import { execSync } from 'node:child_process';

function run(cmd: string): void {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

try {
  run('npm run levels:check');
  run('npm run check');
  run('npm run build');
  const status = execSync('git status --porcelain').toString().trim();
  if (status) {
    const files = status.split('\n').map((l) => l.slice(3));
    const onlyLevels = files.every((f) => f.startsWith('levels/'));
    if (!onlyLevels) {
      console.error('Commit edilmemiş kod değişiklikleri var. Önce commit edin:');
      console.error(status);
      process.exit(1);
    }
    run('git add levels');
    run('git commit -m "levels: yayın"');
  }
  run('git push origin main');
  console.log('Push tamam. Netlify 1–2 dakika içinde yayınlar: app.netlify.com üzerinden izleyin.');
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
