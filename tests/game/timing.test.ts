import { describe, expect, it } from 'vitest';
import { Session } from '../../src/game/session';
import { board, exit, shutter } from '../helpers';

const level = () =>
  board(['A.B', 'C..'], { A: 'red', B: 'blue', C: 'green' }, {
    exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0, 1, 1), exit('ec', 'green', 'left', 0, 1, 1, 2)],
    shutters: [shutter('s', 2, 1, 1, 1, 1)],
    timeLimitSec: 30,
  });

describe('oturum zaman ölçümleri (olay alanları için)', () => {
  it('preTouchMs: level gösterildikten ilk dokunuşa kadar geçen süre', () => {
    const s = new Session(level());
    s.shownAt(1000);
    s.pointerDown(1, 0.5, 0.5, 3500);
    expect(s.preTouchMs).toBe(2500);
  });

  it('exitTimesMs: her çıkışın süre başlangıcına göre zamanı', () => {
    const s = new Session(level());
    s.shownAt(0);
    s.pointerDown(1, 0.5, 0.5, 1000);
    s.pointerMove(1, -0.5, 0.5, 1400);
    s.pointerDown(1, 2.5, 0.5, 2000);
    s.pointerMove(1, 3.5, 0.5, 2600);
    expect(s.exitTimesMs).toEqual([400, 1600]);
  });

  it('lastGateOpenMs: son Ice Door ya da Shutter açıldığı an', () => {
    const s = new Session(level());
    s.shownAt(0);
    s.pointerDown(1, 0.5, 0.5, 1000);
    s.pointerMove(1, -0.5, 0.5, 1400); // 1. çıkış: eb (1) ve shutter (1) açılır
    expect(s.lastGateOpenMs).toBeNull();
    s.pointerDown(1, 2.5, 0.5, 2000);
    s.pointerMove(1, 3.5, 0.5, 2600); // 2. çıkış: ec (2) açılır, son kapı
    expect(s.lastGateOpenMs).toBe(1600);
  });

  it('kapı yoksa lastGateOpenMs null kalır', () => {
    const s = new Session(board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'left', 0, 0)] }));
    s.shownAt(0);
    s.pointerDown(1, 0.5, 0.5, 100);
    s.pointerMove(1, -0.5, 0.5, 300);
    expect(s.lastGateOpenMs).toBeNull();
    expect(s.outcome).toBe('won');
  });

  it('blocksLeft ve kalan süre özeti', () => {
    const s = new Session(level());
    s.shownAt(0);
    s.pointerDown(1, 0.5, 0.5, 1000);
    s.pointerMove(1, -0.5, 0.5, 1400);
    s.tick(31000);
    expect(s.outcome).toBe('lost');
    const sum = s.summary(31000);
    expect(sum.blocksLeft).toBe(2);
    expect(sum.timeLeftMs).toBe(0);
    expect(sum.durationMs).toBe(30000);
    expect(sum.moves).toBe(1);
  });
});
