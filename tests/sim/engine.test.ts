import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { LevelDef } from '../../src/core/types';
import { coreSimEngine, fastSimEngine, exitableCount, movableCount, type SimEngine } from '../../src/sim/engine';
import { board, exit, shutter } from '../helpers';

const list = (e: SimEngine): string[] => e.moves().map((m) => `${e.blockIds[m.block]}${m.exit ? 'x' : `>${m.to}`}`);

describe('simülasyon motorları', () => {
  const boards: LevelDef[] = [
    board(['A.B.', '....'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 3, 1)] }),
    board(['AG..', 'B...'], { A: 'red', G: 'blue', B: 'green' }, { ghosts: ['G'], exits: [exit('e', 'red', 'right', 3, 0), exit('eg', 'blue', 'left', 0, 0)] }),
    board(['A.B'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)], shutters: [shutter('s', 2, 0, 1, 1, 1)] }),
  ];

  it('iki motor aynı kanonik hamle listesini verir; push/pop durumu geri getirir', () => {
    for (const level of boards) {
      const fast = fastSimEngine(level);
      const core = coreSimEngine(level);
      expect(list(fast)).toEqual(list(core));
      const k0 = fast.key();
      const moves = fast.moves();
      for (const m of moves) {
        fast.push(m);
        core.push(m);
        expect(fast.key()).toBe(core.key());
        expect(fast.exitedCount()).toBe(core.exitedCount());
        expect(list(fast)).toEqual(list(core));
        fast.pop();
        core.pop();
        expect(fast.key()).toBe(k0);
        expect(core.key()).toBe(k0);
      }
    }
  });

  it('levels.json: başlangıçta ve birkaç hamle sonra aynı listeler', () => {
    const raw = JSON.parse(readFileSync('levels/levels.json', 'utf8')) as LevelDef[] | { levels: LevelDef[] };
    const levels = Array.isArray(raw) ? raw : raw.levels;
    for (const level of levels.slice(0, 8)) {
      const fast = fastSimEngine(level);
      const core = coreSimEngine(level);
      for (let step = 0; step < 6; step++) {
        const a = fast.moves();
        expect(list(fast), `${level.levelId} adım ${step}`).toEqual(list(core));
        if (a.length === 0) break;
        const m = a[step % a.length]!;
        fast.push(m);
        core.push(m);
      }
    }
  });

  it('sayaçlar: çıkabilen ve hareket edebilen blok', () => {
    const e = fastSimEngine(boards[0]!);
    const moves = e.moves();
    expect(exitableCount(moves)).toBe(2);
    expect(movableCount(moves)).toBe(2);
    e.push(moves.find((m) => m.exit)!);
    expect(e.exitedCount()).toBe(1);
    expect(movableCount(e.moves())).toBe(1);
  });
});
