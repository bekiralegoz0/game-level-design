import { GameApp } from './app';
import { Designer } from './designer';
import { bundledLevels } from './levels';

const params = new URLSearchParams(location.search);
const app = new GameApp();

if (params.get('design') === '1') {
  new Designer(app, params.get('source'));
} else {
  // 3. aşamada akış: 1'den 16'ya sıralı. Şimdilik ilk level.
  app.load(bundledLevels()[0]!);
}
