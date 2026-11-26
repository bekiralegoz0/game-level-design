import { describe, expect, it } from 'vitest';
import { createGame, getBlock } from '../../src/core/board';
import { endDrag, moveDrag, startDrag } from '../../src/core/drag';
import { exitRemaining } from '../../src/core/exits';
import { ghostRemaining, hasLockingElements, isGhostSolid } from '../../src/core/ghost';
import { applyExit, blockMoves } from '../../src/core/moves';
import { board, exit } from '../helpers';

type Level = ReturnType<typeof board>;

function drag(level: Level, id: string, tx: number, ty: number) {
  const game = createGame(level);
  return moveDrag(game, startDrag(game, id)!, tx, ty);
}

describe('Ghost Block (RULES 9)', () => {
  it('diğer bloklar ghost hücrelerinden boşmuş gibi geçer', () => {
    const level = board(['AG..'], { A: 'red', G: 'blue' }, { ghosts: ['G'] });
    const r = drag(level, 'A', 2, 0);
    expect(r.drag!.fx).toBeCloseTo(2);
    const end = endDrag(r.state, r.drag!);
    expect(getBlock(end.state, 'A').x).toBe(2);
  });

  it('bir blok ghost içinde duramaz: tam üstünde bırakılırsa en yakın geçerli konuma oturur', () => {
    const level = board(['AG..'], { A: 'red', G: 'blue' }, { ghosts: ['G'] });
    const r = drag(level, 'A', 1, 0);
    const end = endDrag(r.state, r.drag!);
    expect(getBlock(end.state, 'A').x).toBe(0);
    expect(end.moved).toBe(false);
  });

  it('ghost üstünde bırakılınca yakın tarafa oturur, eşitlikte başladığı tarafa döner', () => {
    const level = board(['AG..'], { A: 'red', G: 'blue' }, { ghosts: ['G'] });
    // 1.4: öbür taraf (2) daha yakın.
    const r1 = drag(level, 'A', 1.4, 0);
    expect(getBlock(endDrag(r1.state, r1.drag!).state, 'A').x).toBe(2);
    // 0.6: geri (0) daha yakın.
    const r2 = drag(level, 'A', 0.6, 0);
    expect(getBlock(endDrag(r2.state, r2.drag!).state, 'A').x).toBe(0);
  });

  it('öbür tarafta bloğun tamamına yetecek yer yoksa blok ghost üstünde bırakılamaz ve geri döner', () => {
    const level = board(['AG#'], { A: 'red', G: 'blue' }, { ghosts: ['G'] });
    const r = drag(level, 'A', 1, 0);
    expect(r.drag!.fx).toBeCloseTo(1);
    const end = endDrag(r.state, r.drag!);
    expect(getBlock(end.state, 'A').x).toBe(0);
  });

  it('kısmi çakışma da yasaktır: 1x2 blok ghost üstünde yarım kalamaz', () => {
    const level = board(['AAG.'], { A: 'red', G: 'blue' }, { ghosts: ['G'] });
    const r = drag(level, 'A', 1, 0);
    const end = endDrag(r.state, r.drag!);
    expect(getBlock(end.state, 'A').x).toBe(0);
  });

  it('ghost normal bir blok gibi hareket eder ve kendi rengindeki çıkıştan çıkar', () => {
    const level = board(['G..'], { G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'blue', 'right', 2, 0)] });
    const r = drag(level, 'G', 3, 0);
    expect(r.exited).toBe(true);
  });

  it('ghost normal blokların ve duvarların içinden geçemez', () => {
    const r1 = drag(board(['G.A.'], { G: 'blue', A: 'red' }, { ghosts: ['G'] }), 'G', 3, 0);
    expect(r1.drag!.fx).toBeCloseTo(1);
    const r2 = drag(board(['G.#.'], { G: 'blue' }, { ghosts: ['G'] }), 'G', 3, 0);
    expect(r2.drag!.fx).toBeCloseTo(1);
  });

  it('iki ghost birbirinin içinden geçebilir ama üst üste duramaz', () => {
    const level = board(['GH.'], { G: 'blue', H: 'red' }, { ghosts: ['G', 'H'] });
    const r = drag(level, 'G', 2, 0);
    expect(r.drag!.fx).toBeCloseTo(2);
    const r2 = drag(level, 'G', 1, 0);
    expect(getBlock(endDrag(r2.state, r2.drag!).state, 'G').x).toBe(0);
  });

  it('bir tahtada en fazla iki ghost bulunur', () => {
    const level = board(['GHI'], { G: 'blue', H: 'red', I: 'green' }, { ghosts: ['G', 'H', 'I'] });
    expect(() => createGame(level)).toThrow(/ghost/i);
  });

  it('ghost, Ice Door sayacı için bir çıkış sayılır', () => {
    const level = board(['G.', 'A.'], { G: 'blue', A: 'red' }, {
      ghosts: ['G'],
      exits: [exit('eg', 'blue', 'left', 0, 0), exit('ea', 'red', 'left', 0, 1, 1, 1)],
    });
    const r = drag(level, 'G', -1, 0);
    expect(exitRemaining(r.state, r.state.level.exits[1]!)).toBe(0);
  });

  it('bir blok ghost içinden geçerek doğrudan çıkışa ulaşabilir ve çıkabilir', () => {
    const level = board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'right', 1, 0)] });
    const r = drag(level, 'A', 2, 0);
    expect(r.exited).toBe(true);
    expect(getBlock(r.state, 'A').exited).toBe(true);
    expect(getBlock(r.state, 'G').exited).toBe(false);
  });

  it('blok ghost hücrelerinin üstündeyken köşe dönebilir', () => {
    const level = board(['AG', '#.'], { A: 'red', G: 'blue' }, { ghosts: ['G'] });
    const r = drag(level, 'A', 1, 1);
    expect(r.drag!.fx).toBeCloseTo(1);
    expect(r.drag!.fy).toBeCloseTo(1);
    expect(getBlock(endDrag(r.state, r.drag!).state, 'A')).toMatchObject({ x: 1, y: 1 });
  });

  it("ghost'un kendi çıkışı Ice Door olabilir", () => {
    const level = board(['G.', 'A.'], { G: 'blue', A: 'red' }, {
      ghosts: ['G'],
      exits: [exit('eg', 'blue', 'left', 0, 0, 1, 1), exit('ea', 'red', 'left', 0, 1)],
    });
    expect(drag(level, 'G', -1, 0).exited).toBe(false);
    const after = drag(level, 'A', -1, 1).state;
    const r = moveDrag(after, startDrag(after, 'G')!, -1, 0);
    expect(r.exited).toBe(true);
  });

  it('ghost geçişi, hamlenin ghost\'un öbür tarafında bitmesiyle sayılır', () => {
    const level = board(['AG..'], { A: 'red', G: 'blue' }, { ghosts: ['G'] });
    const r = drag(level, 'A', 2, 0);
    const end = endDrag(r.state, r.drag!);
    expect(end.ghostPass).toBe(true);
    expect(end.state.ghostPasses).toBe(1);
    // Ghost'a değmeden yapılan hamle sayılmaz.
    const level2 = board(['A..G'], { A: 'red', G: 'blue' }, { ghosts: ['G'] });
    const r2 = drag(level2, 'A', 1, 0);
    expect(endDrag(r2.state, r2.drag!).ghostPass).toBe(false);
  });

  it('ghost içinden geçerek çıkmak da ghost geçişi sayılır', () => {
    const level = board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'right', 1, 0)] });
    const r = drag(level, 'A', 2, 0);
    expect(r.state.ghostPasses).toBe(1);
  });
});

describe('Sayaçlı Ghost (RULES 13)', () => {
  // A kırmızı, çıkışı sağda G'nin ardında ve tek yol G'nin içinden (alt satırda duvar); G yeşil ghost (sayaç 1), çıkışı sağ altta; B mavi, çıkışı solunda (açıcı).
  const exits = [exit('ea', 'red', 'right', 2, 0), exit('eb', 'blue', 'left', 0, 1), exit('eg', 'green', 'bottom', 2, 1)];
  const lvl = board(['AG.', 'B#.'], { A: 'red', G: 'green', B: 'blue' }, { ghosts: ['G'], ghostCounters: { G: 1 }, exits });

  it('sayaç dolmadan ghost geçilir, dolunca katıdır', () => {
    const s0 = createGame(lvl);
    expect(blockMoves(s0, 'A').exits.length).toBe(1);
    expect(ghostRemaining(s0, getBlock(s0, 'G'))).toBe(1);
    const s1 = applyExit(s0, 'B');
    expect(isGhostSolid(s1, getBlock(s1, 'G'))).toBe(true);
    expect(ghostRemaining(s1, getBlock(s1, 'G'))).toBe(0);
    expect(blockMoves(s1, 'A').exits.length).toBe(0);
  });

  it('katı ghost yine kendi çıkışından çıkar ve çıkışı sayılır', () => {
    const s1 = applyExit(createGame(lvl), 'B');
    expect(blockMoves(s1, 'G').exits.length).toBe(1);
    const s2 = applyExit(s1, 'G');
    expect(s2.exitedCount).toBe(2);
    expect(blockMoves(s2, 'A').exits.length).toBe(1);
  });

  it('sayaçsız ghost hiç katılaşmaz', () => {
    const plain = board(['AG.', 'B#.'], { A: 'red', G: 'green', B: 'blue' }, { ghosts: ['G'], exits });
    const s1 = applyExit(createGame(plain), 'B');
    expect(isGhostSolid(s1, getBlock(s1, 'G'))).toBe(false);
    expect(ghostRemaining(s1, getBlock(s1, 'G'))).toBeNull();
    expect(blockMoves(s1, 'A').exits.length).toBe(1);
  });

  it('sürükleme ortasında katılaşma: ghost üstündeki blok en yakın geçerli konuma oturur', () => {
    const s0 = createGame(lvl);
    const r = moveDrag(s0, startDrag(s0, 'A')!, 1, 0);
    expect(r.drag!.fx).toBeCloseTo(1);
    const solidified = applyExit(r.state, 'B');
    const end = endDrag(solidified, r.drag!);
    const a = getBlock(end.state, 'A');
    expect(a.x === 0 && a.y === 0).toBe(true);
    expect(isGhostSolid(end.state, getBlock(end.state, 'G'))).toBe(true);
  });

  it('iki sayaçlı ghost aynı anda katılaşır', () => {
    const two = board(['AGH', 'B..'], { A: 'red', G: 'green', H: 'purple', B: 'blue' }, { ghosts: ['G', 'H'], ghostCounters: { G: 1, H: 1 }, exits: [exit('ea', 'red', 'right', 2, 0), exit('eb', 'blue', 'left', 0, 1), exit('eg', 'green', 'bottom', 1, 1), exit('eh', 'purple', 'bottom', 2, 1)] });
    const s1 = applyExit(createGame(two), 'B');
    expect(isGhostSolid(s1, getBlock(s1, 'G'))).toBe(true);
    expect(isGhostSolid(s1, getBlock(s1, 'H'))).toBe(true);
    expect(hasLockingElements(two)).toBe(true);
    expect(hasLockingElements(lvl)).toBe(true);
    expect(hasLockingElements(board(['AG.'], { A: 'red', G: 'blue' }, { ghosts: ['G'] }))).toBe(false);
  });

  it('createGame: sayaç ghost olmayan blokta ya da 0 ise hata', () => {
    const notGhost = board(['AG.', 'B#.'], { A: 'red', G: 'green', B: 'blue' }, { ghostCounters: { G: 1 }, exits });
    expect(() => createGame(notGhost)).toThrow(/ghostCounter/);
    const zero = board(['AG.', 'B#.'], { A: 'red', G: 'green', B: 'blue' }, { ghosts: ['G'], ghostCounters: { G: 0 }, exits });
    expect(() => createGame(zero)).toThrow(/ghostCounter/);
  });
});
