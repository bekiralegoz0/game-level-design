import { describe, expect, it } from 'vitest';
import { createGame, getBlock } from '../../src/core/board';
import { endDrag, moveDrag, startDrag } from '../../src/core/drag';
import { isBlockHidden, isShutterOpen, shutterRemaining } from '../../src/core/shutter';
import { board, exit, shutter } from '../helpers';

// A ve B soldan çıkar. C ve boş bir hücre sağdaki Shutter(2) altında.
const level = () =>
  board(['A.C.', 'B...'], { A: 'red', B: 'blue', C: 'green' }, {
    exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 3, 0)],
    shutters: [shutter('s', 2, 0, 2, 1, 2)],
  });

function out(state: ReturnType<typeof createGame>, id: string, y: number) {
  return moveDrag(state, startDrag(state, id)!, -1, y).state;
}

describe('Shutter (RULES 8)', () => {
  it('örtü kalkana kadar altındaki bloklar görünmez ve hareket etmez', () => {
    const game = createGame(level());
    const s = game.level.shutters![0]!;
    expect(isShutterOpen(game, s)).toBe(false);
    expect(isBlockHidden(game, getBlock(game, 'C'))).toBe(true);
    expect(startDrag(game, 'C')).toBeNull();
  });

  it('diğer bloklar örtülü hücrelere giremez, boş olsa bile', () => {
    const game = createGame(level());
    const r = moveDrag(game, startDrag(game, 'A')!, 3, 0);
    expect(r.drag!.fx).toBeCloseTo(1);
    const empty = board(['A..'], { A: 'red' }, { shutters: [shutter('s', 2, 0, 1, 1, 1)] });
    const g2 = createGame(empty);
    const r2 = moveDrag(g2, startDrag(g2, 'A')!, 2, 0);
    expect(r2.drag!.fx).toBeCloseTo(1);
  });

  it('üzerindeki sayı her çıkışta bir azalır', () => {
    let game = createGame(level());
    const s = game.level.shutters![0]!;
    expect(shutterRemaining(game, s)).toBe(2);
    game = out(game, 'A', 0);
    expect(shutterRemaining(game, s)).toBe(1);
  });

  it('toplam N çıkıştan sonra kalkar ve altındaki bloklar hemen oynatılabilir', () => {
    let game = createGame(level());
    game = out(game, 'A', 0);
    game = out(game, 'B', 1);
    const s = game.level.shutters![0]!;
    expect(isShutterOpen(game, s)).toBe(true);
    expect(isBlockHidden(game, getBlock(game, 'C'))).toBe(false);
    const r = moveDrag(game, startDrag(game, 'C')!, 4, 0);
    expect(r.exited).toBe(true);
    expect(r.state.status).toBe('won');
  });

  it('örtü kalkınca diğer bloklar bölgeye girebilir', () => {
    let game = createGame(level());
    game = out(game, 'A', 0);
    game = out(game, 'B', 1);
    // Tek kalan C; test için D ekleyelim: yeni level kuralım.
    const lv = board(['A..', 'B..'], { A: 'red', B: 'blue' }, {
      exits: [exit('ea', 'red', 'left', 0, 0)],
      shutters: [shutter('s', 2, 0, 1, 2, 1)],
    });
    let g = createGame(lv);
    g = out(g, 'A', 0);
    const r = moveDrag(g, startDrag(g, 'B')!, 2, 1);
    expect(r.drag!.fx).toBeCloseTo(2);
    expect(getBlock(endDrag(r.state, r.drag!).state, 'B').x).toBe(2);
  });

  it('ghost bir Shutter altında gizlenebilir; örtülüyken içinden geçilmez', () => {
    const lv = board(['A.G'], { A: 'red', G: 'blue' }, {
      ghosts: ['G'],
      shutters: [shutter('s', 2, 0, 1, 1, 1)],
    });
    const game = createGame(lv);
    expect(isBlockHidden(game, getBlock(game, 'G'))).toBe(true);
    const r = moveDrag(game, startDrag(game, 'A')!, 2, 0);
    expect(r.drag!.fx).toBeCloseTo(1);
  });

  it('bölgenin yarısında kalan blok hatadır', () => {
    const lv = board(['AA.'], { A: 'red' }, { shutters: [shutter('s', 1, 0, 2, 1, 1)] });
    expect(() => createGame(lv)).toThrow(/A/);
  });

  it('tahta dışına taşan bölge hatadır', () => {
    const lv = board(['...'], {}, { shutters: [shutter('s', 2, 0, 2, 1, 1)] });
    expect(() => createGame(lv)).toThrow(/s/);
  });
});
