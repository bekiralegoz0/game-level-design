import { solveLevel } from '../solver/solve';
import type { LevelDef } from '../core/types';

self.onmessage = (e: MessageEvent<{ level: LevelDef }>) => {
  const result = solveLevel(e.data.level, { maxStates: 150_000, timeLimitMs: 10_000 });
  self.postMessage(result);
};
