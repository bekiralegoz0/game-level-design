// Ölçüm işçisi: ana iş parçacığından { id, level, spec, opts } alır, evaluateCandidate çalıştırır, { id, evaluation } döner.
import { parentPort } from 'node:worker_threads';
import type { LevelRecord } from '../levels/schema';
import { evaluateCandidate, type EvaluateOptions } from './evaluate';
import type { ResolvedSpec } from './spec';

export interface WorkerJob {
  id: number;
  level: LevelRecord;
  spec: ResolvedSpec;
  opts: EvaluateOptions;
}

parentPort?.on('message', (job: WorkerJob) => {
  const evaluation = evaluateCandidate(job.level, job.spec, job.opts);
  // Koşu kayıtları büyük ve gereksiz; JSON'lanabilir kalan her şey gider.
  if (evaluation.entry?.sims) for (const s of evaluation.entry.sims) delete s.records;
  parentPort!.postMessage({ id: job.id, evaluation });
});
