import { describe, expect, it } from 'vitest';
import { getBlock } from '../../src/core/board';
import { Session } from '../../src/game/session';
import { board, exit } from '../helpers';

const level = () =>
  board(['A.B', '...'], { A: 'red', B: 'blue' }, {
    exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)],
    timeLimitSec: 10,
  });

describe('oturum: süre ve giriş (RULES 3, 6)', () => {
  it('süre bir bloğa ilk dokunuşla başlar', () => {
    const s = new Session(level());
    expect(s.remainingMs(5000)).toBe(10000);
    s.pointerDown(1, 0.5, 0.5, 5000);
    expect(s.remainingMs(5000)).toBe(10000);
    expect(s.remainingMs(7000)).toBe(8000);
  });

  it('boş hücreye dokunmak süreyi başlatmaz ve sürükleme açmaz', () => {
    const s = new Session(level());
    s.pointerDown(1, 1.5, 0.5, 1000);
    expect(s.drag).toBeNull();
    expect(s.remainingMs(9000)).toBe(10000);
  });

  it('aynı anda tek blok sürüklenir, ikinci parmak yok sayılır', () => {
    const s = new Session(level());
    s.pointerDown(1, 0.5, 0.5, 0);
    s.pointerDown(2, 2.5, 0.5, 0);
    expect(s.drag!.blockId).toBe('A');
    s.pointerMove(2, 2.5, 1.5);
    expect(s.drag!.fy).toBeCloseTo(0);
    s.pointerUp(2);
    expect(s.drag).not.toBeNull();
    s.pointerMove(1, 0.5, 1.5);
    expect(s.drag!.fy).toBeCloseTo(1);
    s.pointerUp(1);
    expect(s.drag).toBeNull();
    expect(getBlock(s.state, 'A').y).toBe(1);
  });

  it('parmak hareketi bloğun başlangıç konumuna göre uygulanır', () => {
    const s = new Session(level());
    s.pointerDown(1, 0.8, 0.2, 0);
    s.pointerMove(1, 1.8, 0.2);
    expect(s.drag!.fx).toBeCloseTo(1);
  });

  it('süre bitince kaybedilir ve sürüklenen blok hücreye oturur', () => {
    const s = new Session(level());
    s.pointerDown(1, 0.5, 0.5, 0);
    s.pointerMove(1, 0.5, 1.2);
    s.tick(10000);
    expect(s.outcome).toBe('lost');
    expect(s.drag).toBeNull();
    expect(getBlock(s.state, 'A').y).toBe(1);
    s.pointerDown(1, 0.5, 1.5, 10001);
    expect(s.drag).toBeNull();
  });

  it('son blok çıkınca kazanılır ve çıkış bilgisi animasyon için verilir', () => {
    const s = new Session(level());
    s.pointerDown(1, 0.5, 0.5, 0);
    s.pointerMove(1, -0.5, 0.5);
    expect(s.exits).toHaveLength(1);
    expect(s.exits[0]!.exit.id).toBe('ea');
    expect(s.drag).toBeNull();
    s.pointerDown(1, 2.5, 0.5, 100);
    s.pointerMove(1, 3.5, 0.5);
    expect(s.outcome).toBe('won');
    s.tick(20000);
    expect(s.outcome).toBe('won');
  });

  it('yeniden başlat tahtayı ve süreyi sıfırlar', () => {
    const s = new Session(level());
    s.pointerDown(1, 0.5, 0.5, 0);
    s.pointerMove(1, 0.5, 1.5);
    s.pointerUp(1);
    s.restart();
    expect(getBlock(s.state, 'A').y).toBe(0);
    expect(s.remainingMs(5000)).toBe(10000);
    expect(s.outcome).toBe('playing');
  });
});
