import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { LevelDef } from '../../src/core/types';
import { AGENTS, cautious, greedyExit, noisyGreedy, randomValid, type Agent } from '../../src/sim/agents';
import { coreSimEngine, exitableCount, fastSimEngine, type SimMove } from '../../src/sim/engine';
import { mulberry32 } from '../../src/sim/rng';
import { median, runAgent, runAllAgents, runOnce } from '../../src/sim/run';
import { DEFAULT_TIME_MODEL, moveSeconds } from '../../src/sim/timeModel';
import { board, exit } from '../helpers';

const traceOf = (level: LevelDef, agent: Agent, core: boolean, seed = 3): string =>
  runAgent(level, agent, { runs: 4, seed, engine: core ? coreSimEngine(level) : fastSimEngine(level), trace: true })
    .records!.map((r) => `${r.outcome}:${r.trace!.map((m) => `${m.block}${m.exit ? 'x' : '>' + m.to}`).join(',')}`)
    .join('|');

describe('simüle oyuncular', () => {
  const raw = JSON.parse(readFileSync('levels/levels.json', 'utf8')) as LevelDef[] | { levels: LevelDef[] };
  const levels = Array.isArray(raw) ? raw : raw.levels;
  const small = board(['AB.', '...', 'C..'], { A: 'red', B: 'blue', C: 'green' }, {
    exits: [exit('ea', 'red', 'right', 2, 0), exit('eb', 'blue', 'bottom', 1, 2), exit('ec', 'green', 'left', 0, 2)],
    timeLimitSec: 20,
  });

  it('aynı tohum: core ve hızlı motorda birebir aynı izler (her ajan)', () => {
    for (const level of [small, ...levels.slice(0, 5)]) {
      for (const agent of AGENTS) {
        expect(traceOf(level, agent, false), `${level.levelId} ${agent.name}`).toBe(traceOf(level, agent, true));
      }
    }
  });

  it('farklı tohum farklı iz verir', () => {
    expect(traceOf(small, randomValid, false, 1)).not.toBe(traceOf(small, randomValid, false, 2));
  });

  it('açgözlü çıkış varsa alır; dalgın ajan bazen almaz', () => {
    const e = fastSimEngine(small);
    const moves = e.moves();
    const rng = mulberry32(9);
    for (let i = 0; i < 20; i++) expect(greedyExit.choose(e, moves, rng, null).exit).toBe(true);
    const noisy = noisyGreedy(0.5);
    let skipped = 0;
    for (let i = 0; i < 40; i++) if (!noisy.choose(e, moves, rng, null).exit) skipped++;
    expect(skipped).toBeGreaterThan(5);
  });

  it('temkinli: çıkış yokken çıkabilen sayısını düşürmeyen yer değiştirmeyi seçer', () => {
    // A sağa çıkacak ama B önünde, altı duvar; B'nin kendi çıkışı yok. B'yi (2,0)'a taşımak kapalı tutar, alt satıra indirmek açar.
    const level = board(['AB.', '#..'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'right', 2, 0)] });
    const e = fastSimEngine(level);
    const moves = e.moves();
    expect(exitableCount(moves)).toBe(0);
    const rng = mulberry32(4);
    for (let i = 0; i < 10; i++) {
      const m = cautious.choose(e, moves, rng, null);
      e.push(m);
      expect(exitableCount(e.moves())).toBeGreaterThanOrEqual(1);
      e.pop();
    }
  });

  it('zaman modeli: ilk hamlede düşünme yok; sınırı aşan çıkış sayılır, yer değiştirme sayılmaz', () => {
    expect(moveSeconds(DEFAULT_TIME_MODEL, true, 5, true)).toBe(0.9);
    expect(moveSeconds(DEFAULT_TIME_MODEL, false, 5, false)).toBeCloseTo(1.2 + 1.25 + 0.3);
    expect(moveSeconds(DEFAULT_TIME_MODEL, true, 20, false)).toBeCloseTo(0.9 + 3);
    const twoExits = board(['A.B'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)], timeLimitSec: 1.5 });
    const win = runOnce(twoExits, greedyExit, fastSimEngine(twoExits), 1, { timeModel: DEFAULT_TIME_MODEL, maxMoves: 50, trace: false });
    expect(win.outcome).toBe('win');
    expect(win.moves).toBe(2);
    expect(win.exited).toBe(2);
    const repo = board(['AB', '#.'], { A: 'blue', B: 'red' }, { exits: [exit('er', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 1, 0)], timeLimitSec: 1 });
    const loss = runOnce(repo, greedyExit, fastSimEngine(repo), 1, { timeModel: DEFAULT_TIME_MODEL, maxMoves: 50, trace: false });
    expect(loss.outcome).toBe('timeout');
    expect(loss.exited).toBe(0);
    expect(loss.moves).toBe(1);
  });

  it('döngü tespiti: iki durum arasında salınan ajan takılma olarak işaretlenir', () => {
    const level = board(['A..'], { A: 'red' }, { timeLimitSec: 1000 });
    const oscillate: Agent = {
      name: 'osc',
      label: 'salınım',
      choose(engine, moves) {
        const target = engine.positionOf(0) === 0 ? 1 : 0;
        return moves.find((m: SimMove) => m.to === target)!;
      },
    };
    const r = runOnce(level, oscillate, fastSimEngine(level), 1, { timeModel: DEFAULT_TIME_MODEL, maxMoves: 20, trace: false });
    expect(r.stuck).toBe(true);
    expect(r.stuckAt).toEqual([]);
    expect(r.outcome).toBe('limit');
  });

  it('tek hamlelik level her ajanda %100 geçer; özet alanları dolu', () => {
    const level = board(['A..'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 2, 0)], timeLimitSec: 1000 });
    for (const s of runAllAgents(level, { runs: 10, seed: 2, optimalMoves: 1 })) {
      expect(s.passRate, s.agent).toBe(1);
      expect(s.firstTouch).toEqual({ A: 10 });
      expect(s.firstExit).toEqual({ A: 10 });
      if (s.agent === 'greedyExit' || s.agent === 'lookahead2' || s.agent === 'cautious') {
        expect(s.medianMoves, s.agent).toBe(1);
        expect(s.medianWastedMoves, s.agent).toBe(0);
        expect(s.stuckPoints, s.agent).toEqual([]);
      }
    }
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it('rastgele ajan kaybedince kayıpta medyan çıkan ve süre aşımı sayılır', () => {
    const level = levels[1]!;
    const s = runAgent(level, randomValid, { runs: 30, seed: 1 });
    expect(s.passRate).toBeLessThan(0.5);
    expect(s.timeouts + s.limits).toBeGreaterThan(0);
    expect(s.medianExitedOnLoss).not.toBeNull();
  });
});

describe('simüle oyuncular: Flip Door', () => {
  // A ve B soldan, C sağdaki Flip Door'dan çıkar; C yalnız tek sayıda çıkıştan sonra çıkabilir.
  const flip = board(['A.C', 'B..'], { A: 'red', B: 'blue', C: 'green' }, {
    exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 2, 0, 1, { flip: true })],
    timeLimitSec: 30,
  });

  it('açgözlü ajan yanlış sırada kilitlenir ve koşu kayıpla biter; takılma noktası çıkmış kümeyi yazar', () => {
    const s = runAgent(flip, greedyExit, { runs: 40, seed: 1 });
    expect(s.passRate).toBeLessThan(1);
    expect(s.stuckRuns).toBeGreaterThan(0);
    expect(s.stuckPoints.some((p) => p.exited.includes('A') && p.exited.includes('B'))).toBe(true);
  });

  it('2 adım ileri bakan ajan doğru sırayı bulur', () => {
    const look = AGENTS.find((a) => a.name === 'lookahead2')!;
    const s = runAgent(flip, look, { runs: 20, seed: 1 });
    expect(s.passRate).toBe(1);
  });

  it('core ve hızlı motor Flip Door tahtasında aynı izi verir', () => {
    for (const agent of AGENTS) expect(traceOf(flip, agent, false), agent.name).toBe(traceOf(flip, agent, true));
  });
});

