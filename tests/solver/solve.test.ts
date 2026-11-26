import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/core/board';
import { solveLevel, stateKey } from '../../src/solver/solve';
import { board, exit, shutter } from '../helpers';

describe('çözücü', () => {
  it('tek hamlelik level çözülür', () => {
    const level = board(['A..'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 2, 0)] });
    const r = solveLevel(level);
    expect(r.status).toBe('solved');
    expect(r.path).toEqual([{ blockId: 'A', kind: 'exit' }]);
  });

  it('çıkışı olmayan blok level\'ı çözümsüz yapar', () => {
    const level = board(['A.'], { A: 'red' }, { exits: [exit('e', 'blue', 'right', 1, 0)] });
    expect(solveLevel(level).status).toBe('unsolvable');
  });

  it('yolu açmak için önce başka blok taşınır', () => {
    // A sağdan çıkar ama B önünde; B aşağı inince yol açılır.
    const level = board(['AB.', '...'], { A: 'red', B: 'blue' }, {
      exits: [exit('ea', 'red', 'right', 2, 0), exit('eb', 'blue', 'left', 0, 1)],
    });
    const r = solveLevel(level);
    expect(r.status).toBe('solved');
    expect(r.path.length).toBe(2);
  });

  it('Ice Door sırası gözetilir', () => {
    const level = board(['A.C', 'B..'], { A: 'red', B: 'blue', C: 'green' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 2, 0, 1, 2)],
    });
    const r = solveLevel(level);
    expect(r.status).toBe('solved');
    expect(r.path.at(-1)).toEqual({ blockId: 'C', kind: 'exit' });
  });

  it('Shutter altındaki blok örtü kalkınca çıkar', () => {
    const level = board(['A.B'], { A: 'red', B: 'blue' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)],
      shutters: [shutter('s', 2, 0, 1, 1, 1)],
    });
    expect(solveLevel(level).status).toBe('solved');
  });

  it('seçenek eğrisi: her adımda çıkabilen blok sayısı', () => {
    const level = board(['A.', 'B.'], { A: 'red', B: 'blue' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1)],
    });
    const r = solveLevel(level);
    expect(r.openingExitable).toBe(2);
    expect(r.optionCurve).toEqual([2, 1]);
  });

  it('ghost zorunluysa raporlanır', () => {
    // A yalnızca ghost içinden geçerek çıkabilir.
    const needs = board(['AG'], { A: 'red', G: 'blue' }, {
      ghosts: ['G'],
      exits: [exit('ea', 'red', 'right', 1, 0), exit('eg', 'blue', 'left', 0, 0, 1, 1)],
    });
    expect(solveLevel(needs).ghostRequired).toBe(true);
    // Ghost katı sayılsa da çözülüyor.
    const free = board(['AG.'], { A: 'red', G: 'blue' }, {
      ghosts: ['G'],
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eg', 'blue', 'right', 2, 0)],
    });
    expect(solveLevel(free).ghostRequired).toBe(false);
  });

  it('durum sınırı aşılınca doğrulanamadı der', () => {
    const level = board(['A....', '.....', '.....', '....B'], { A: 'red', B: 'blue' }, {
      exits: [exit('ea', 'red', 'right', 4, 3), exit('eb', 'blue', 'left', 0, 0)],
    });
    const r = solveLevel(level, { maxStates: 1 });
    expect(r.status).toBe('unverified');
  });

  it('geçersiz level hata olarak raporlanır', () => {
    const level = board(['A#'], { A: 'red' });
    level.blocks[0]!.cells.push({ x: 1, y: 0 });
    const r = solveLevel(level);
    expect(r.status).toBe('invalid');
    expect(r.error).toMatch(/A/);
  });

  it('stateKey: sayaçlı ghost sayaçsız ghost ile aynı sınıf değildir', () => {
    const a = board(['G.H'], { G: 'red', H: 'red' }, { ghosts: ['G', 'H'] });
    const b = board(['G.H'], { G: 'red', H: 'red' }, { ghosts: ['G', 'H'], ghostCounters: { H: 2 } });
    expect(stateKey(createGame(a))).not.toBe(stateKey(createGame(b)));
  });
});
