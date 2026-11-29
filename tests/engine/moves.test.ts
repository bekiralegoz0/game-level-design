import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/core/board';
import { applyExit, applyMove, blockMoves } from '../../src/core/moves';
import type { GameState, LevelDef } from '../../src/core/types';
import { EXITED, compileLevel, createMoveList, createWorkspace, fromCoreState, generateMoves } from '../../src/engine';
import { mulberry32, randInt } from '../../src/sim/rng';
import { board, exit, shutter } from '../helpers';
import { coreMoveSet, fastMoveSet } from './helpers';

function sameMoves(level: LevelDef, state: GameState = createGame(level)): void {
  const cl = compileLevel(level);
  const moves = generateMoves(cl, fromCoreState(cl, state), createWorkspace(cl), createMoveList());
  expect(fastMoveSet(cl, moves)).toEqual(coreMoveSet(state));
}

describe('generateMoves = core blockMoves', () => {
  const boards: LevelDef[] = [
    board(['A.#', '..#', '...'], { A: 'red' }),
    board(['A.B.'], { A: 'red', B: 'blue' }),
    board(['AA..', '#...'], { A: 'red' }),
    board(['AG.'], { A: 'red', G: 'blue' }, { ghosts: ['G'] }),
    board(['A.B'], { A: 'red', B: 'blue' }, { shutters: [shutter('s', 2, 0, 1, 1, 1)] }),
    board(['A..'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 2, 0)] }),
    board(['A.'], { A: 'red' }, { exits: [exit('e', 'blue', 'right', 1, 0)] }),
    board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0, 1, 1)] }),
    board(['A.', 'A.'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] }),
    board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'right', 1, 0)] }),
    board(['A.B'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'green', 'right', 2, 0)] }),
    board(['AG..'], { A: 'red', G: 'blue' }, { ghosts: ['G'] }),
    board(['AG#'], { A: 'red', G: 'blue' }, { ghosts: ['G'] }),
    board(['AAG.'], { A: 'red', G: 'blue' }, { ghosts: ['G'] }),
    board(['GH.'], { G: 'blue', H: 'red' }, { ghosts: ['G', 'H'] }),
    board(['AG', '#.'], { A: 'red', G: 'blue' }, { ghosts: ['G'] }),
    board(['G.', 'A.'], { G: 'blue', A: 'red' }, { ghosts: ['G'], exits: [exit('eg', 'blue', 'left', 0, 0, 1, 1), exit('ea', 'red', 'left', 0, 1)] }),
    board(['A.', '#.', 'B.'], { A: 'red', B: 'red' }, { exits: [exit('e', 'red', 'bottom', 0, 0)] }),
    board(['A.C.', 'B...'], { A: 'red', B: 'blue', C: 'green' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 3, 0, 1, 2)],
      shutters: [shutter('s', 2, 1, 2, 1, 1)],
    }),
    board(['..', '.A'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0, 2)] }),
    board(['AAA'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 2, 0)] }),
  ];

  it.each(boards.map((b, i) => [i, b] as const))('tahta %i başlangıçta aynı hamleler', (_i, level) => {
    sameMoves(level);
  });

  it('sayaçlı ghost: sayaç dolunca generateMoves ghost\'u katı sayar (core ile aynı küme)', () => {
    const level = board(['AG.', 'B#.'], { A: 'red', G: 'green', B: 'blue' }, {
      ghosts: ['G'], ghostCounters: { G: 1 },
      exits: [exit('ea', 'red', 'right', 2, 0), exit('eb', 'blue', 'left', 0, 1), exit('eg', 'green', 'bottom', 2, 1)],
    });
    let state = createGame(level);
    sameMoves(level, state);
    expect(coreMoveSet(state).some((m) => m.startsWith('Ax'))).toBe(true);
    state = applyExit(state, 'B');
    sameMoves(level, state);
    expect(coreMoveSet(state).some((m) => m.startsWith('Ax'))).toBe(false);
    state = applyExit(state, 'G');
    sameMoves(level, state);
  });

  it('bir hamleden sonra da aynı (Shutter açılır, Ice Door açılır)', () => {
    const level = board(['A.C.', 'B...'], { A: 'red', B: 'blue', C: 'green' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 3, 0, 1, 2)],
      shutters: [shutter('s', 2, 1, 2, 1, 1)],
    });
    let state = createGame(level);
    state = applyExit(state, 'A');
    sameMoves(level, state);
    state = applyExit(state, 'B');
    sameMoves(level, state);
    state = applyMove(state, 'C', 3, 0);
    sameMoves(level, state);
  });

  it('Flip Door: kapalı, açık ve yeniden kapalı paritede core ile aynı', () => {
    const level = board(['A.C', 'B..'], { A: 'red', B: 'blue', C: 'green' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 2, 0, 1, { flip: true })],
    });
    let state = createGame(level);
    sameMoves(level, state);
    state = applyExit(state, 'A');
    sameMoves(level, state);
    state = applyExit(state, 'B');
    sameMoves(level, state);
  });

  it('ghost geçişi: ghost içinden geçmeden ulaşılamayan hedefler işaretlenir', () => {
    const level = board(['AG..', 'B...'], { A: 'red', G: 'blue', B: 'green' }, { ghosts: ['G'], exits: [exit('e', 'red', 'right', 3, 0)] });
    const cl = compileLevel(level);
    const moves = generateMoves(cl, fromCoreState(cl, createGame(level)), createWorkspace(cl), createMoveList());
    const via: Record<string, number> = {};
    for (let i = 0; i < moves.count; i++) {
      const id = cl.blockIds[moves.block[i]!]!;
      const key = moves.to[i] === EXITED ? `${id}x` : `${id}>${moves.to[i]}`;
      via[key] = moves.viaGhost[i]!;
    }
    expect(via['A>2']).toBe(1);
    expect(via['A>3']).toBe(1);
    expect(via['Ax']).toBe(1);
    expect(via['B>5']).toBe(0);
    expect(via['B>2']).toBe(0);
  });

  it('ghost üstünden çıkış ghost geçişi sayılır; ghost olmadan ulaşılan çıkış sayılmaz', () => {
    const cl = compileLevel(board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'right', 1, 0)] }));
    const m = generateMoves(cl, fromCoreState(cl, createGame(cl.level)), createWorkspace(cl), createMoveList());
    expect(m.count).toBe(1);
    expect(m.viaGhost[0]).toBe(1);
    const cl2 = compileLevel(board(['A.', '.G'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'right', 1, 0)] }));
    const m2 = generateMoves(cl2, fromCoreState(cl2, createGame(cl2.level)), createWorkspace(cl2), createMoveList());
    const exitIdx = [...Array(m2.count).keys()].find((i) => m2.to[i] === EXITED)!;
    expect(m2.viaGhost[exitIdx]).toBe(0);
  });

  it('kazanılmış durumda hamle yok', () => {
    const level = board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] });
    const cl = compileLevel(level);
    const state = applyExit(applyMove(createGame(level), 'A', 1, 0), 'A');
    expect(state.status).toBe('won');
    expect(generateMoves(cl, fromCoreState(cl, state), createWorkspace(cl), createMoveList()).count).toBe(0);
  });

  it('levels.json: her level başlangıçta ve rastgele yürüyüş boyunca aynı hamleler', () => {
    const raw = JSON.parse(readFileSync('levels/levels.json', 'utf8')) as LevelDef[] | { levels: LevelDef[] };
    const levels = Array.isArray(raw) ? raw : raw.levels;
    expect(levels.length).toBeGreaterThan(0);
    const rng = mulberry32(7);
    for (const level of levels) {
      const cl = compileLevel(level);
      const ws = createWorkspace(cl);
      const out = createMoveList();
      let state = createGame(level);
      for (let step = 0; step < 12; step++) {
        const fast = fastMoveSet(cl, generateMoves(cl, fromCoreState(cl, state), ws, out));
        expect(fast, `${level.levelId} ${level.variant} adım ${step}`).toEqual(coreMoveSet(state));
        const movers = state.blocks.filter((b) => !b.exited);
        if (movers.length === 0) break;
        const options = movers.flatMap((b) => {
          const m = blockMoves(state, b.id);
          return [...m.exits.map(() => ({ id: b.id, exit: true, x: 0, y: 0 })), ...m.positions.map((p) => ({ id: b.id, exit: false, x: p.x, y: p.y }))];
        });
        if (options.length === 0) break;
        const o = options[randInt(rng, options.length)]!;
        state = o.exit ? applyExit(state, o.id) : applyMove(state, o.id, o.x, o.y);
      }
    }
  });
});
