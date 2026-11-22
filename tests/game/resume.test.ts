import { describe, expect, it } from 'vitest';
import { nextLevelIndex } from '../../src/game/flow';
import { ProgressStore } from '../../src/game/progress';
import type { LevelRecord } from '../../src/levels/schema';
import { board, exit } from '../helpers';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(k: string): string | null {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.map.set(k, v);
  }
  removeItem(k: string): void {
    this.map.delete(k);
  }
}

function rec(levelId: string, order: number, version = 1): LevelRecord {
  const lv = board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'left', 0, 0)] });
  return { ...lv, levelId, order, variant: 'a', version, status: 'live' };
}

describe('ilerleme level kimliğine bağlıdır (5. aşama)', () => {
  it('geçilen level\'lar kimlikle saklanır, sıradaki ilk çözülmemiş level açılır', () => {
    const p = new ProgressStore(new MemoryStorage(), () => 'id');
    p.markResolved('L01', 'win');
    p.markResolved('L02', 'skip');
    const levels = [rec('L01', 1), rec('L02', 2), rec('L03', 3)];
    expect(nextLevelIndex(levels, p.data.resolved)).toBe(2);
  });

  it('level sürümü artınca ilerleme bozulmaz', () => {
    const p = new ProgressStore(new MemoryStorage(), () => 'id');
    p.markResolved('L01', 'win');
    const levels = [rec('L01', 1, 2), rec('L02', 2, 3)];
    expect(nextLevelIndex(levels, p.data.resolved)).toBe(1);
  });

  it('araya yeni level girse de geçilmemiş ilk level açılır', () => {
    const p = new ProgressStore(new MemoryStorage(), () => 'id');
    p.markResolved('L01', 'win');
    p.markResolved('L03', 'win');
    const levels = [rec('L01', 1), rec('L02', 2), rec('L03', 3)];
    expect(nextLevelIndex(levels, p.data.resolved)).toBe(1);
  });

  it('hepsi çözülmüşse liste uzunluğu döner', () => {
    const p = new ProgressStore(new MemoryStorage(), () => 'id');
    p.markResolved('L01', 'win');
    expect(nextLevelIndex([rec('L01', 1)], p.data.resolved)).toBe(1);
  });

  it('eski kayıt (currentIndex) yeni biçime taşınır', () => {
    const storage = new MemoryStorage();
    storage.setItem('gb.progress.v1', JSON.stringify({ playerId: 'old', currentIndex: 2, attempts: {}, failed: {}, introsSeen: [] }));
    const p = new ProgressStore(storage, () => 'x');
    const levels = [rec('L01', 1), rec('L02', 2), rec('L03', 3)];
    expect(p.data.playerId).toBe('old');
    expect(p.pendingIndex).toBe(2);
    expect(nextLevelIndex(levels, p.data.resolved, p.pendingIndex)).toBe(2);
  });
});
