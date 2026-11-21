import { describe, expect, it } from 'vitest';
import { createGame, getBlock } from '../../src/core/board';
import { endDrag, moveDrag, startDrag } from '../../src/core/drag';
import { board } from '../helpers';

function dragTo(level: ReturnType<typeof board>, id: string, tx: number, ty: number) {
  const game = createGame(level);
  const drag = startDrag(game, id)!;
  return moveDrag(game, drag, tx, ty);
}

describe('hareket (RULES 3)', () => {
  it('blok boş alanda parmağı iki eksende izler', () => {
    const r = dragTo(board(['A..', '...', '...'], { A: 'red' }), 'A', 1.5, 1.25);
    expect(r.drag!.fx).toBeCloseTo(1.5);
    expect(r.drag!.fy).toBeCloseTo(1.25);
  });

  it('blok duvarın içinden geçemez', () => {
    const r = dragTo(board(['A.#.'], { A: 'red' }), 'A', 3, 0);
    expect(r.drag!.fx).toBeCloseTo(1);
  });

  it('blok başka bloğun içinden geçemez', () => {
    const r = dragTo(board(['A.B.'], { A: 'red', B: 'blue' }), 'A', 3, 0);
    expect(r.drag!.fx).toBeCloseTo(1);
  });

  it('hızlı sürüklemede blok tahta dışına çıkamaz', () => {
    const r = dragTo(board(['A..'], { A: 'red' }), 'A', 9, -4);
    expect(r.drag!.fx).toBeCloseTo(2);
    expect(r.drag!.fy).toBeCloseTo(0);
  });

  it('çok hücreli blok her hücresiyle çarpışır', () => {
    // AA bloğu sağa giderken sağ ucu B'ye takılır.
    const r = dragTo(board(['AA..B'], { A: 'red', B: 'blue' }), 'A', 4, 0);
    expect(r.drag!.fx).toBeCloseTo(2);
  });

  it('tek sürüklemede köşe dönebilir', () => {
    const r = dragTo(board(['A##', '.##', '...'], { A: 'red' }), 'A', 2, 2);
    expect(r.drag!.fx).toBeCloseTo(2);
    expect(r.drag!.fy).toBeCloseTo(2);
  });

  it('hücreler arasındayken diğer eksende hareket edemez', () => {
    const r = dragTo(board(['A..', '...'], { A: 'red' }), 'A', 0.5, 0);
    const r2 = moveDrag(r.state, r.drag!, 0.5, 1);
    expect(r2.drag!.fx).toBeCloseTo(0.5);
    expect(r2.drag!.fy).toBeCloseTo(1);
    // Sağındaki hücre doluysa y'de de ilerleyemez: 0.5 konumu iki sütunu kaplar.
    const r3 = dragTo(board(['A..', '.B.'], { A: 'red', B: 'blue' }), 'A', 0.5, 0);
    const r4 = moveDrag(r3.state, r3.drag!, 0.5, 1);
    expect(r4.drag!.fy).toBeCloseTo(0);
  });

  it('bırakılınca en yakın hücreye oturur', () => {
    const r = dragTo(board(['A...'], { A: 'red' }), 'A', 1.4, 0);
    expect(getBlock(endDrag(r.state, r.drag!).state, 'A').x).toBe(1);
    const r2 = dragTo(board(['A...'], { A: 'red' }), 'A', 1.6, 0);
    expect(getBlock(endDrag(r2.state, r2.drag!).state, 'A').x).toBe(2);
  });

  it('başladığı hücrede biten sürükleme hamle sayılmaz', () => {
    const r = dragTo(board(['A...'], { A: 'red' }), 'A', 0.3, 0);
    const end = endDrag(r.state, r.drag!);
    expect(end.moved).toBe(false);
    expect(end.state.moves).toBe(0);
  });

  it('farklı hücrede biten sürükleme bir hamledir', () => {
    const r = dragTo(board(['A...'], { A: 'red' }), 'A', 2.2, 0);
    const end = endDrag(r.state, r.drag!);
    expect(end.moved).toBe(true);
    expect(end.state.moves).toBe(1);
    expect(getBlock(end.state, 'A').x).toBe(2);
  });

  it('çıkmış blok sürüklenemez', () => {
    const game = createGame(board(['A.'], { A: 'red' }));
    const gone = { ...game, blocks: game.blocks.map((b) => ({ ...b, exited: true })) };
    expect(startDrag(gone, 'A')).toBeNull();
  });
});
