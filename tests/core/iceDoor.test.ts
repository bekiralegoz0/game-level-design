import { describe, expect, it } from 'vitest';
import { createGame, getBlock } from '../../src/core/board';
import { moveDrag, startDrag } from '../../src/core/drag';
import { exitRemaining, isExitOpen } from '../../src/core/exits';
import { board, exit } from '../helpers';

// A ve B soldan çıkar, C'nin çıkışı sağda ve Ice Door (2).
const level = () =>
  board(['A.C', 'B..'], { A: 'red', B: 'blue', C: 'green' }, {
    exits: [
      exit('ea', 'red', 'left', 0, 0),
      exit('eb', 'blue', 'left', 0, 1),
      exit('ice', 'green', 'right', 2, 0, 1, 2),
    ],
  });

function exitBlock(state: ReturnType<typeof createGame>, id: string, tx: number, ty: number) {
  const r = moveDrag(state, startDrag(state, id)!, tx, ty);
  return r;
}

describe('Ice Door (RULES 7)', () => {
  it('sayısı sıfırlanana kadar kapalıdır ve içinden çıkılamaz', () => {
    const game = createGame(level());
    const ice = game.level.exits[2]!;
    expect(isExitOpen(game, ice)).toBe(false);
    expect(exitRemaining(game, ice)).toBe(2);
    const r = exitBlock(game, 'C', 3, 0);
    expect(r.exited).toBe(false);
    expect(r.drag!.fx).toBeCloseTo(2);
  });

  it('sayaç tahtanın neresinden olursa olsun her çıkışta bir azalır', () => {
    let game = createGame(level());
    const ice = game.level.exits[2]!;
    game = exitBlock(game, 'A', -1, 0).state;
    expect(exitRemaining(game, ice)).toBe(1);
    game = exitBlock(game, 'B', -1, 1).state;
    expect(exitRemaining(game, ice)).toBe(0);
  });

  it('sayı sıfırlanınca açılır ve blok çıkabilir', () => {
    let game = createGame(level());
    game = exitBlock(game, 'A', -1, 0).state;
    game = exitBlock(game, 'B', -1, 1).state;
    const ice = game.level.exits[2]!;
    expect(isExitOpen(game, ice)).toBe(true);
    const r = exitBlock(game, 'C', 3, 0);
    expect(r.exited).toBe(true);
    expect(getBlock(r.state, 'C').exited).toBe(true);
  });

  it('Ice Door olmayan çıkışın sayacı yoktur', () => {
    const game = createGame(level());
    expect(exitRemaining(game, game.level.exits[0]!)).toBe(0);
    expect(isExitOpen(game, game.level.exits[0]!)).toBe(true);
  });
});
