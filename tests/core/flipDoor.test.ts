import { describe, expect, it } from 'vitest';
import { createGame, getBlock } from '../../src/core/board';
import { moveDrag, startDrag } from '../../src/core/drag';
import { isExitOpen, isFlipClosed, exitRemaining } from '../../src/core/exits';
import { hasLockingElements } from '../../src/core/ghost';
import { blockMoves } from '../../src/core/moves';
import { board, exit } from '../helpers';

// A ve B soldan çıkar; C'nin çıkışı sağda ve Flip Door: kapalı başlar, her çıkışta döner.
const level = () =>
  board(['A.C', 'B..'], { A: 'red', B: 'blue', C: 'green' }, {
    exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('flip', 'green', 'right', 2, 0, 1, { flip: true })],
  });

function exitBlock(state: ReturnType<typeof createGame>, id: string, tx: number, ty: number) {
  return moveDrag(state, startDrag(state, id)!, tx, ty);
}

describe('Flip Door (RULES 14)', () => {
  it('kapalı başlar ve içinden çıkılamaz', () => {
    const game = createGame(level());
    const flip = game.level.exits[2]!;
    expect(isExitOpen(game, flip)).toBe(false);
    expect(isFlipClosed(game, flip)).toBe(true);
    expect(exitRemaining(game, flip)).toBe(0);
    expect(blockMoves(game, 'C').exits).toHaveLength(0);
    const r = exitBlock(game, 'C', 3, 0);
    expect(r.exited).toBe(false);
  });

  it('bir çıkıştan sonra açılır, ikincisinden sonra yeniden kapanır', () => {
    let game = createGame(level());
    const flip = game.level.exits[2]!;
    game = exitBlock(game, 'A', -1, 0).state;
    expect(isExitOpen(game, flip)).toBe(true);
    expect(isFlipClosed(game, flip)).toBe(false);
    expect(blockMoves(game, 'C').exits).toHaveLength(1);
    game = exitBlock(game, 'B', -1, 1).state;
    expect(isExitOpen(game, flip)).toBe(false);
    expect(blockMoves(game, 'C').exits).toHaveLength(0);
  });

  it('açıkken blok çıkar ve çıkışı sayılır', () => {
    let game = createGame(level());
    game = exitBlock(game, 'A', -1, 0).state;
    const r = exitBlock(game, 'C', 3, 0);
    expect(r.exited).toBe(true);
    expect(getBlock(r.state, 'C').exited).toBe(true);
    expect(r.state.exitedCount).toBe(2);
  });

  it('normal çıkış için kapalı sayılmaz', () => {
    const game = createGame(level());
    expect(isFlipClosed(game, game.level.exits[0]!)).toBe(false);
  });

  it('Ice Door sayısıyla birlikte tanımlanamaz', () => {
    const bad = board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0, 1, { flip: true, iceCount: 1 })] });
    expect(() => createGame(bad)).toThrow(/Flip Door/);
  });

  it('kilitleyen öğe sayılır', () => {
    expect(hasLockingElements(level())).toBe(true);
    const plain = board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] });
    expect(hasLockingElements(plain)).toBe(false);
  });
});
