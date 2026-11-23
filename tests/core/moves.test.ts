import { describe, expect, it } from 'vitest';
import { createGame, getBlock } from '../../src/core/board';
import { applyExit, applyMove, exitOptions, exitableBlocks, reachablePositions } from '../../src/core/moves';
import { board, exit, shutter } from '../helpers';

const pos = (list: { x: number; y: number }[]) => list.map((c) => `${c.x},${c.y}`).sort();

describe('ayrık hamleler (çözücü için)', () => {
  it('ulaşılabilir konumlar: boş hücrelerden geçerek, köşe dönerek, mevcut konum hariç', () => {
    const game = createGame(board(['A.#', '..#', '...'], { A: 'red' }));
    expect(pos(reachablePositions(game, 'A'))).toEqual(pos([
      { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 0, y: 2 }, { x: 1, y: 2 }, { x: 2, y: 2 },
    ]));
  });

  it('başka blok yolu keser', () => {
    const game = createGame(board(['A.B.'], { A: 'red', B: 'blue' }));
    expect(pos(reachablePositions(game, 'A'))).toEqual(['1,0']);
  });

  it('çok hücreli blok yalnızca sığdığı yerlere gider', () => {
    const game = createGame(board(['AA..', '#...'], { A: 'red' }));
    expect(pos(reachablePositions(game, 'A'))).toEqual(pos([{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }]));
  });

  it('ghost hücreleri geçilir ama duruş konumu değildir', () => {
    const game = createGame(board(['AG.'], { A: 'red', G: 'blue' }, { ghosts: ['G'] }));
    expect(pos(reachablePositions(game, 'A'))).toEqual(['2,0']);
  });

  it('kapalı Shutter altındaki blok hareket edemez, bölgeye girilemez', () => {
    const game = createGame(board(['A.B'], { A: 'red', B: 'blue' }, { shutters: [shutter('s', 2, 0, 1, 1, 1)] }));
    expect(reachablePositions(game, 'B')).toEqual([]);
    expect(pos(reachablePositions(game, 'A'))).toEqual(['1,0']);
  });

  it('çıkış seçenekleri: bloğun ulaşıp dışarı itilebileceği çıkışlar', () => {
    const game = createGame(board(['A..'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 2, 0)] }));
    const opts = exitOptions(game, 'A');
    expect(opts).toHaveLength(1);
    expect(opts[0]!.exit.id).toBe('e');
    expect(opts[0]!.from).toEqual({ x: 2, y: 0 });
  });

  it('yanlış renk, kapalı Ice Door ya da dar çıkış seçenek vermez', () => {
    const wrong = createGame(board(['A.'], { A: 'red' }, { exits: [exit('e', 'blue', 'right', 1, 0)] }));
    expect(exitOptions(wrong, 'A')).toEqual([]);
    const ice = createGame(board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0, 1, 1)] }));
    expect(exitOptions(ice, 'A')).toEqual([]);
    const tall = createGame(board(['A.', 'A.'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] }));
    expect(exitOptions(tall, 'A')).toEqual([]);
  });

  it('ghost üstünden doğrudan çıkış seçeneği', () => {
    const game = createGame(board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'right', 1, 0)] }));
    const opts = exitOptions(game, 'A');
    expect(opts.map((o) => o.exit.id)).toEqual(['e']);
  });

  it('açılışta çıkabilen bloklar', () => {
    const game = createGame(board(['A.B'], { A: 'red', B: 'blue' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'green', 'right', 2, 0)],
    }));
    expect(exitableBlocks(game)).toEqual(['A']);
  });

  it('applyMove ve applyExit durumu ve sayaçları günceller', () => {
    let game = createGame(board(['A..'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 2, 0)] }));
    game = applyMove(game, 'A', 2, 0);
    expect(getBlock(game, 'A').x).toBe(2);
    expect(game.moves).toBe(1);
    game = applyExit(game, 'A');
    expect(getBlock(game, 'A').exited).toBe(true);
    expect(game.exitedCount).toBe(1);
    expect(game.moves).toBe(2);
    expect(game.status).toBe('won');
  });
});

describe('iç duvar çıkışı ve ayrık hamleler', () => {
  it('öbür bölmedeki aynı renkli blok için çıkış seçeneği yoktur', () => {
    const level = board(['A.', '#.', 'B.'], { A: 'red', B: 'red' }, { exits: [exit('e', 'red', 'bottom', 0, 0)] });
    const game = createGame(level);
    expect(exitOptions(game, 'A').map((o) => o.exit.id)).toEqual(['e']);
    expect(exitOptions(game, 'B')).toEqual([]);
    expect(exitableBlocks(game)).toEqual(['A']);
  });
});

describe('aynı şeritte iki çıkış ve ayrık hamleler', () => {
  it('çıkış seçeneği en yakın çıkışı verir, level sırası gölgelemez', () => {
    const exits = [exit('e_frame', 'blue', 'bottom', 0, 2), exit('e_inner', 'blue', 'bottom', 0, 0)];
    const describe = (o: { exit: { id: string }; from: { x: number; y: number } }) => `${o.exit.id}@${o.from.x},${o.from.y}`;
    const top = createGame(board(['A.', '#.', '..'], { A: 'blue' }, { exits }));
    expect(exitOptions(top, 'A').map(describe).sort()).toEqual(['e_frame@0,2', 'e_inner@0,0']);
    const walled = createGame(board(['A#', '#.', '..'], { A: 'blue' }, { exits }));
    expect(exitOptions(walled, 'A').map(describe)).toEqual(['e_inner@0,0']);
    const bottom = createGame(board(['.#', '#.', 'A.'], { A: 'blue' }, { exits }));
    expect(exitOptions(bottom, 'A').map(describe)).toEqual(['e_frame@0,2']);
  });
});
