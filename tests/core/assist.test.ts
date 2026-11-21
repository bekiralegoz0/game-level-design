import { describe, expect, it } from 'vitest';
import { createGame, getBlock } from '../../src/core/board';
import { endDrag, moveDrag, startDrag } from '../../src/core/drag';
import { board, exit } from '../helpers';

describe('hizalama yardımı: parmak hafif kaymışken köşe ve çıkış', () => {
  it('çıkışa itilen blok yarım hücreden az kaymışsa hizalanır ve çıkar', () => {
    const level = board(['..', 'A.', '..'], { A: 'red' }, { exits: [exit('e', 'red', 'left', 0, 1)] });
    const game = createGame(level);
    const r1 = moveDrag(game, startDrag(game, 'A')!, 0, 1.3);
    expect(r1.drag!.fy).toBeCloseTo(1.3);
    const r2 = moveDrag(r1.state, r1.drag!, -1, 1.3);
    expect(r2.exited).toBe(true);
  });

  it('koridora girerken küçük sapma düzeltilir', () => {
    const level = board(['A..', '#.#'], { A: 'red' });
    const game = createGame(level);
    const r1 = moveDrag(game, startDrag(game, 'A')!, 0.7, 0);
    const r2 = moveDrag(r1.state, r1.drag!, 0.7, 1);
    expect(r2.drag!.fx).toBeCloseTo(1);
    expect(r2.drag!.fy).toBeCloseTo(1);
  });

  it('sapma, istenen hareketten büyükse düzeltilmez', () => {
    const level = board(['A..', '#.#'], { A: 'red' });
    const game = createGame(level);
    const r1 = moveDrag(game, startDrag(game, 'A')!, 0.7, 0);
    const r2 = moveDrag(r1.state, r1.drag!, 0.7, 0.2);
    expect(r2.drag!.fx).toBeCloseTo(0.7);
    expect(r2.drag!.fy).toBeCloseTo(0);
  });

  it('yarım hücreden fazla kaymış blok hizalanmaz', () => {
    const level = board(['..', 'A.', '..'], { A: 'red' }, { exits: [exit('e', 'red', 'left', 0, 1)] });
    const game = createGame(level);
    const r1 = moveDrag(game, startDrag(game, 'A')!, 0, 0.4);
    const r2 = moveDrag(r1.state, r1.drag!, -1, 0.4);
    expect(r2.exited).toBe(false);
    expect(getBlock(endDrag(r2.state, r2.drag!).state, 'A').y).toBe(0);
  });
});
