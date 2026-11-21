import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/core/board';
import { moveDrag, startDrag } from '../../src/core/drag';
import { resolveTimeUp } from '../../src/core/game';
import { board, exit } from '../helpers';

const level = () =>
  board(['A.', 'B.'], { A: 'red', B: 'blue' }, {
    exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1)],
  });

function out(state: ReturnType<typeof createGame>, id: string, y: number) {
  return moveDrag(state, startDrag(state, id)!, -1, y).state;
}

describe('kazanma ve kaybetme (RULES 5)', () => {
  it('tüm bloklar çıkınca level kazanılır', () => {
    let game = createGame(level());
    game = out(game, 'A', 0);
    expect(game.status).toBe('playing');
    game = out(game, 'B', 1);
    expect(game.status).toBe('won');
  });

  it('kazanıldıktan sonra sürükleme başlamaz', () => {
    let game = createGame(level());
    game = out(game, 'A', 0);
    game = out(game, 'B', 1);
    expect(startDrag(game, 'A')).toBeNull();
  });
});

describe('süre (RULES 6)', () => {
  it('süre bittiğinde blok kalmışsa kaybedilir', () => {
    const game = createGame(level());
    expect(resolveTimeUp(game)).toBe('lost');
  });

  it('süre biterken çıkışı başlamış son blok sayılır ve kazanılır', () => {
    let game = createGame(level());
    game = out(game, 'A', 0);
    // B yarım hücre dışarı itildi: çıkış başladı ve motor onu çıkmış sayar.
    game = moveDrag(game, startDrag(game, 'B')!, -0.5, 1).state;
    expect(resolveTimeUp(game)).toBe('won');
  });
});
