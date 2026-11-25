// Paralel ölçüm: jobs ≤ 1 seri; jobs > 1 node:worker_threads (tsx ile TypeScript işçi). İşçi başlatılamazsa
// uyarı basılır ve kalan işler seri yapılır. Sonuç sırası giriş sırasıdır.
import { Worker } from 'node:worker_threads';
import type { LevelRecord } from '../levels/schema';
import { evaluateCandidate, type EvaluateOptions, type Evaluation } from './evaluate';
import type { Evaluator } from './search';
import type { ResolvedSpec } from './spec';
import type { WorkerJob } from './worker';

export interface PoolOptions extends EvaluateOptions {
  jobs: number;
  warn?: (message: string) => void;
}

export type PooledEvaluator = Evaluator & { close(): Promise<void> };

export function makeEvaluator(spec: ResolvedSpec, opts: PoolOptions): PooledEvaluator {
  const { jobs, warn } = opts;
  // 'now' işçiye gönderilemez (fonksiyon); yalnız sayısal seçenekler taşınır.
  const evalOpts: EvaluateOptions = { maxStates: opts.maxStates, timeLimitMs: opts.timeLimitMs, simRuns: opts.simRuns };
  const serial = async (levels: LevelRecord[]): Promise<Evaluation[]> => levels.map((l) => evaluateCandidate(l, spec, evalOpts));
  if (jobs <= 1) return Object.assign(serial, { close: async () => {} });

  const workers: Worker[] = [];
  let broken = false;
  const spawn = (): Worker => {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { execArgv: ['--import', 'tsx'] });
    workers.push(w);
    return w;
  };

  const parallel = async (levels: LevelRecord[]): Promise<Evaluation[]> => {
    if (broken || levels.length === 0) return serial(levels);
    const results: (Evaluation | undefined)[] = new Array(levels.length);
    let next = 0;
    const count = Math.min(jobs, levels.length);
    while (workers.length < count) spawn();
    const runWorker = (w: Worker): Promise<void> =>
      new Promise((resolve) => {
        const onMessage = (m: { id: number; evaluation: Evaluation }): void => {
          results[m.id] = m.evaluation;
          dispatch();
        };
        const onError = (err: Error): void => {
          broken = true;
          warn?.(`işçi başlatılamadı, seri devam: ${err.message}`);
          cleanup();
          resolve();
        };
        const cleanup = (): void => {
          w.off('message', onMessage);
          w.off('error', onError);
        };
        const dispatch = (): void => {
          if (broken || next >= levels.length) {
            cleanup();
            resolve();
            return;
          }
          const id = next++;
          const job: WorkerJob = { id, level: levels[id]!, spec, opts: evalOpts };
          w.postMessage(job);
        };
        w.on('message', onMessage);
        w.on('error', onError);
        dispatch();
      });
    await Promise.all(workers.slice(0, count).map(runWorker));
    for (let i = 0; i < levels.length; i++) if (!results[i]) results[i] = evaluateCandidate(levels[i]!, spec, evalOpts);
    return results as Evaluation[];
  };
  const close = async (): Promise<void> => {
    await Promise.all(workers.map((w) => w.terminate()));
    workers.length = 0;
  };
  return Object.assign(parallel, { close });
}
