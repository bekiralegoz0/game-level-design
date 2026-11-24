import { describe, expect, it } from 'vitest';
import { MOVE_LOG_LIMIT, decodeMoveLog, encodeMoveLog, type MoveLogEntry } from '../../src/game/movelog';
import { Session } from '../../src/game/session';
import { board, exit } from '../helpers';

const level = () =>
  board(['A.B', '...'], { A: 'red', B: 'blue' }, {
    exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)],
    timeLimitSec: 10,
  });

describe('hamle kaydı (Session)', () => {
  it('hamle, yerinde bırakma ve çıkış girişleri süre başlangıcına göre zamanlanır', () => {
    const s = new Session(level());
    s.pointerDown(1, 0.5, 0.5, 1000);
    s.pointerMove(1, 0.5, 1.5, 1500);
    s.pointerUp(1, 1600);
    expect(s.moveLog).toEqual([{ t: 600, b: 'A', k: 'move', from: [0, 0], to: [0, 1] }]);
    s.pointerDown(1, 0.5, 1.5, 2000);
    s.pointerUp(1, 2100);
    expect(s.moveLog[1]).toEqual({ t: 1100, b: 'A', k: 'noop', from: [0, 1], to: [0, 1] });
    s.pointerDown(1, 2.5, 0.5, 3000);
    s.pointerMove(1, 3.6, 0.5, 3400);
    expect(s.moveLog[2]).toEqual({ t: 2400, b: 'B', k: 'exit', from: [2, 0], to: [3, 0], exitId: 'eb' });
    expect(s.exitTimesMs).toEqual([2400]);
    // Çıkıştan sonra parmak kalkınca ek giriş yazılmaz.
    s.pointerUp(1, 3500);
    expect(s.moveLog).toHaveLength(3);
    expect(s.state.moves).toBe(2);
  });

  it('nowMs verilmeyen pointerUp son hareketin zamanını kullanır', () => {
    const s = new Session(level());
    s.pointerDown(1, 0.5, 0.5, 0);
    s.pointerMove(1, 0.5, 1.5, 700);
    s.pointerUp(1);
    expect(s.moveLog[0]!.t).toBe(700);
  });

  it('ghost içinden geçen hamle işaretlenir', () => {
    const lv = board(['AG.'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('ea', 'red', 'right', 2, 0)], timeLimitSec: 10 });
    const s = new Session(lv);
    s.pointerDown(1, 0.5, 0.5, 0);
    s.pointerMove(1, 2.5, 0.5, 100);
    s.pointerUp(1, 200);
    expect(s.moveLog[0]).toMatchObject({ b: 'A', k: 'move', from: [0, 0], to: [2, 0], ghostPass: true });
  });

  it('süre biterken açık sürükleme kapanır ve kayda girer', () => {
    const s = new Session(level());
    s.pointerDown(1, 0.5, 0.5, 0);
    s.pointerMove(1, 0.5, 1.5, 500);
    s.tick(10_000);
    expect(s.outcome).toBe('lost');
    expect(s.moveLog).toEqual([{ t: 10_000, b: 'A', k: 'move', from: [0, 0], to: [0, 1] }]);
  });

  it('sınır aşılınca en eski giriş düşer ve sayılır', () => {
    const s = new Session(level());
    for (let i = 0; i <= MOVE_LOG_LIMIT; i++) {
      s.pointerDown(1, 0.5, 0.5, i);
      s.pointerUp(1, i + 1);
    }
    expect(s.moveLog).toHaveLength(MOVE_LOG_LIMIT);
    expect(s.moveLogDropped).toBe(1);
    expect(s.moveLog[0]!.t).toBe(2);
  });

  it('restart kaydı sıfırlar', () => {
    const s = new Session(level());
    s.pointerDown(1, 0.5, 0.5, 0);
    s.pointerUp(1, 10);
    s.restart();
    expect(s.moveLog).toEqual([]);
    expect(s.moveLogDropped).toBe(0);
  });
});

describe('tel biçimi', () => {
  const entries: MoveLogEntry[] = [
    { t: 600, b: 'A', k: 'move', from: [0, 0], to: [0, 1] },
    { t: 1100, b: 'A', k: 'noop', from: [0, 1], to: [0, 1] },
    { t: 2400, b: 'B', k: 'exit', from: [2, 0], to: [3, 0], exitId: 'eb', ghostPass: true },
  ];

  it('kısa anahtarlarla yazılır ve geri okunur', () => {
    const wire = encodeMoveLog(entries);
    expect(wire[0]).toEqual({ t: 600, b: 'A', k: 'm', f: [0, 0], o: [0, 1] });
    expect(wire[2]).toEqual({ t: 2400, b: 'B', k: 'x', f: [2, 0], o: [3, 0], g: 1, e: 'eb' });
    expect(JSON.stringify(wire[0]).length).toBeLessThan(50);
    expect(decodeMoveLog(wire)).toEqual(entries);
    expect(decodeMoveLog(JSON.stringify(wire))).toEqual(entries);
  });

  it('uzun biçim de okunur; bozuk kayıt null', () => {
    expect(decodeMoveLog(entries)).toEqual(entries);
    expect(decodeMoveLog('')).toBeNull();
    expect(decodeMoveLog('{')).toBeNull();
    expect(decodeMoveLog([{ t: 1, b: 'A', k: 'z', f: [0, 0], o: [0, 0] }])).toBeNull();
    expect(decodeMoveLog([{ t: 1, b: 'A', k: 'm', f: [0], o: [0, 0] }])).toBeNull();
  });
});
