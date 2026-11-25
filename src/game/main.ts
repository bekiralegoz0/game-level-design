import { GameApp } from './app';
import { Designer } from './designer';
import { EventLogger } from './events';
import { bundledLevels, sheetUrl } from './levels';
import { selectLevels } from './flow';
import { PlayFlow } from './play';
import { ProgressStore, randomId } from './progress';

const params = new URLSearchParams(location.search);

function deviceLabel(): string {
  const ua = navigator.userAgent;
  const platform = /iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : /Mac/.test(ua) ? 'mac' : /Windows/.test(ua) ? 'windows' : 'other';
  const inApp = /FBAN|FBAV|Instagram|Line\/|WhatsApp|LinkedIn/i.test(ua) ? ';inapp' : '';
  return `${platform}${inApp};${screen.width}x${screen.height}`;
}

if (params.get('design') === '1') {
  let designer: Designer;
  const app = new GameApp({
    onOutcome: (o, s) => designer.onOutcome(o, s),
    onRestart: (s) => designer.onRestart(s),
  });
  designer = new Designer(app, params.get('source'));
} else {
  const progress = new ProgressStore(localStorage);
  const isTest = params.get('test') === '1';
  const logger = new EventLogger({
    url: sheetUrl(),
    storage: localStorage,
    fetchFn: (input, init) => fetch(input, init),
    beaconFn: (url, body) => navigator.sendBeacon(url, new Blob([body], { type: 'text/plain;charset=utf-8' })),
    schedule: (fn, ms) => void setTimeout(fn, ms),
    common: {
      playerId: progress.data.playerId,
      sessionId: randomId(),
      build: typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev',
      isTest,
      experienced: progress.data.experienced ?? null,
      device: deviceLabel(),
    },
  });
  const levels = selectLevels(bundledLevels(), progress.data.playerId);
  let flow: PlayFlow;
  const app = new GameApp({
    onOutcome: (o, s) => flow.onOutcome(o, s),
    onRestart: (s) => flow.onRestart(s),
  });
  flow = new PlayFlow(app, progress, logger, levels);
  if (isTest) document.body.classList.add('test-mode');
  flow.start();
}
