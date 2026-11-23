import type { LevelDef } from '../core/types';
import { solveOptimal, type OptimalResult } from '../solver/optimal';
import { solveLevel, type SolveResult } from '../solver/solve';

/** Worker iki mesaj gönderir: önce açgözlü sonuç, sonra en kısa çözüm. */
export type SolverMessage = { kind: 'greedy'; result: SolveResult } | { kind: 'optimal'; result: OptimalResult };

self.onmessage = (e: MessageEvent<{ level: LevelDef }>) => {
  const greedy: SolverMessage = { kind: 'greedy', result: solveLevel(e.data.level, { maxStates: 150_000, timeLimitMs: 10_000 }) };
  self.postMessage(greedy);
  const optimal: SolverMessage = {
    kind: 'optimal',
    result: solveOptimal(e.data.level, { maxStates: 1_000_000, scanMaxStates: 300_000, timeLimitMs: 5_000 }),
  };
  self.postMessage(optimal);
};
