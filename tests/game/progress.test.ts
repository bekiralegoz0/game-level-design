import { describe, expect, it } from 'vitest';
import { ProgressStore } from '../../src/game/progress';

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

describe('ilerleme kaydı', () => {
  it('ilk açılışta rastgele oyuncu kimliği üretir ve saklar', () => {
    const storage = new MemoryStorage();
    const a = new ProgressStore(storage, () => 'id-1');
    expect(a.data.playerId).toBe('id-1');
    const b = new ProgressStore(storage, () => 'id-2');
    expect(b.data.playerId).toBe('id-1');
  });

  it('deneyim cevabı, sıra, deneme sayıları ve görülen tanıtımlar saklanır', () => {
    const storage = new MemoryStorage();
    const p = new ProgressStore(storage, () => 'id');
    p.setExperienced(true);
    p.recordAttempt('L01', false);
    p.recordAttempt('L01', false);
    p.markResolved('L01', 'win');
    p.markIntroSeen('ghost');
    const q = new ProgressStore(storage, () => 'x');
    expect(q.data.experienced).toBe(true);
    expect(q.failedAttempts('L01')).toBe(2);
    expect(q.attempts('L01')).toBe(2);
    expect(q.data.resolved).toEqual({ L01: 'win' });
    expect(q.introSeen('ghost')).toBe(true);
    expect(q.introSeen('shutter')).toBe(false);
  });

  it('kazanılan deneme başarısız sayılmaz', () => {
    const p = new ProgressStore(new MemoryStorage(), () => 'id');
    p.recordAttempt('L02', false);
    p.recordAttempt('L02', true);
    expect(p.attempts('L02')).toBe(2);
    expect(p.failedAttempts('L02')).toBe(1);
  });

  it('bozuk kayıt sıfırdan başlatır', () => {
    const storage = new MemoryStorage();
    storage.setItem('gb.progress.v1', '{bozuk');
    const p = new ProgressStore(storage, () => 'fresh');
    expect(p.data.playerId).toBe('fresh');
    expect(p.data.currentIndex).toBe(0);
  });
});

describe('deney turu depoları', () => {
  it('ayrı anahtar ayrı ilerleme, oyuncu kimliği paylaşılır, var olan depo ezilmez', () => {
    const storage = new MemoryStorage();
    const main = new ProgressStore(storage, () => 'ana');
    main.markResolved('L08', 'win');
    const tour = new ProgressStore(storage, () => 'yeni', { key: 'gb.progress.deney-x.v1', playerId: main.data.playerId });
    expect(tour.data.playerId).toBe('ana');
    expect(tour.data.resolved).toEqual({});
    tour.markResolved('L11', 'skip');
    expect(new ProgressStore(storage, () => 'z').data.resolved).toEqual({ L08: 'win' });
    expect(new ProgressStore(storage, () => 'z', { key: 'gb.progress.deney-x.v1', playerId: 'baska' }).data).toMatchObject({ playerId: 'ana', resolved: { L11: 'skip' } });
  });
});

