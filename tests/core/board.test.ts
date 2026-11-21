import { describe, expect, it } from 'vitest';
import { createGame, getBlock, isFloor } from '../../src/core/board';
import { board } from '../helpers';

describe('tahta (RULES 1)', () => {
  it('duvar olmayan hücreler zemindir, duvarlar ve tahta dışı zemin değildir', () => {
    const level = board(['.#.', '...'], {});
    expect(isFloor(level, 0, 0)).toBe(true);
    expect(isFloor(level, 1, 0)).toBe(false);
    expect(isFloor(level, 3, 0)).toBe(false);
    expect(isFloor(level, 0, -1)).toBe(false);
    expect(isFloor(level, 0, 2)).toBe(false);
  });

  it('düzensiz şekil kurulabilir: koridorla bağlı iki bölme', () => {
    const level = board(['..#..', '.....', '..#..'], {});
    expect(isFloor(level, 2, 1)).toBe(true);
    expect(isFloor(level, 2, 0)).toBe(false);
  });
});

describe('bloklar (RULES 2)', () => {
  it('createGame blokları level hücrelerine yerleştirir, şekil sol üst köşeye göre tutulur', () => {
    const level = board(['.AA', '..A'], { A: 'red' });
    const game = createGame(level);
    const a = getBlock(game, 'A');
    expect(a.x).toBe(1);
    expect(a.y).toBe(0);
    expect(a.shape).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ]);
    expect(a.exited).toBe(false);
    expect(game.status).toBe('playing');
    expect(game.exitedCount).toBe(0);
    expect(game.moves).toBe(0);
  });

  it('L bloğu üç hücredir, dört yönde yerleştirilebilir', () => {
    const level = board(['A.', 'AA'], { A: 'blue' });
    const a = getBlock(createGame(level), 'A');
    expect(a.shape).toHaveLength(3);
  });

  it('duvarın üstündeki blok hatadır', () => {
    const level = board(['A#'], { A: 'red' });
    level.blocks[0]!.cells.push({ x: 1, y: 0 });
    expect(() => createGame(level)).toThrow(/A/);
  });

  it('üst üste binen bloklar hatadır', () => {
    const level = board(['AB'], { A: 'red', B: 'blue' });
    level.blocks[1]!.cells = [{ x: 0, y: 0 }];
    expect(() => createGame(level)).toThrow(/B/);
  });
});
