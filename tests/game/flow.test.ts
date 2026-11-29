import { describe, expect, it } from 'vitest';
import { assignVariant, canSkip, firstObstacleLevels, levelObstacles, hashString, selectLevels, tourLevels, tourOptions } from '../../src/game/flow';
import type { LevelRecord } from '../../src/levels/schema';
import { board, exit, shutter } from '../helpers';

function rec(levelId: string, order: number, variant = 'a', status: 'draft' | 'live' = 'draft', extra: Partial<LevelRecord> = {}): LevelRecord {
  const lv = board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'left', 0, 0)] });
  return { ...lv, levelId, order, variant, status, ...extra };
}

describe('akış (PLAN 3. aşama)', () => {
  it('level\'lar sıraya göre dizilir, varyantlar tek seçime iner', () => {
    const levels = [rec('L02', 2), rec('L07', 7, 'b'), rec('L01', 1), rec('L07', 7, 'a'), rec('L07', 7, 'c')];
    const chosen = selectLevels(levels, 'oyuncu-1');
    expect(chosen.map((l) => l.order)).toEqual([1, 2, 7]);
    expect(['a', 'b', 'c']).toContain(chosen[2]!.variant);
  });

  it('varyant ataması deterministik ve kabaca eşit dağılımlı', () => {
    const counts = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < 300; i++) {
      const v = assignVariant(`player-${i}`, ['a', 'b', 'c']);
      expect(assignVariant(`player-${i}`, ['a', 'b', 'c'])).toBe(v);
      counts[v as 'a' | 'b' | 'c']++;
    }
    for (const n of Object.values(counts)) expect(n).toBeGreaterThan(60);
  });

  it('hash kararlıdır', () => {
    expect(hashString('abc')).toBe(hashString('abc'));
    expect(hashString('abc')).not.toBe(hashString('abd'));
  });

  it('yayında (live) level varsa yalnızca onlar kullanılır', () => {
    const levels = [rec('L01', 1, 'a', 'live'), rec('L02', 2, 'a', 'draft'), rec('L03', 3, 'a', 'live')];
    expect(selectLevels(levels, 'p').map((l) => l.levelId)).toEqual(['L01', 'L03']);
    const drafts = [rec('L01', 1), rec('L02', 2)];
    expect(selectLevels(drafts, 'p').map((l) => l.levelId)).toEqual(['L01', 'L02']);
  });

  it('5 başarısız denemeden sonra geç seçeneği çıkar', () => {
    expect(canSkip(4)).toBe(false);
    expect(canSkip(5)).toBe(true);
    expect(canSkip(9)).toBe(true);
  });

  it('her engelin ilk göründüğü level bulunur', () => {
    const ice = rec('L03', 3, 'a', 'draft', { exits: [exit('e', 'red', 'left', 0, 0, 1, 2)] });
    const ghostLv = board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'left', 0, 0), exit('g', 'blue', 'right', 1, 0)] });
    const ghost: LevelRecord = { ...ghostLv, levelId: 'L05', order: 5, variant: 'a', status: 'draft' };
    const shutterLv = board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'left', 0, 0)], shutters: [shutter('s', 1, 0, 1, 1, 1)] });
    const sh: LevelRecord = { ...shutterLv, levelId: 'L13', order: 13, variant: 'a', status: 'draft' };
    const list = selectLevels([rec('L01', 1), ice, ghost, sh, rec('L14', 14, 'a', 'draft', { exits: [exit('e', 'red', 'left', 0, 0, 1, 3)] })], 'p');
    expect(firstObstacleLevels(list)).toEqual({ iceDoor: 'L03', ghost: 'L05', shutter: 'L13' });
  });

  it('Flip Door ayrı engel: flipDoor', () => {
    const lv = board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'left', 0, 0, 1, { flip: true })] });
    expect(levelObstacles({ ...lv, levelId: 'L12', order: 12, variant: 'a', status: 'draft' })).toEqual(['flipDoor']);
  });

  it('sayaçlı ghost ayrı engel: counterGhost (sayaçsız ghost yalnız ghost)', () => {
    const plain = board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'left', 0, 0), exit('g', 'blue', 'right', 1, 0)] });
    const counter = board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], ghostCounters: { G: 1 }, exits: [exit('e', 'red', 'left', 0, 0), exit('g', 'blue', 'right', 1, 0)] });
    expect(levelObstacles({ ...plain, levelId: 'L05', order: 5, variant: 'a', status: 'draft' })).toEqual(['ghost']);
    expect(levelObstacles({ ...counter, levelId: 'L08', order: 8, variant: 'a', status: 'draft' })).toEqual(['ghost', 'counterGhost']);
  });
});

describe('deney turu', () => {
  const counter = (id: string, order: number): LevelRecord => ({
    ...board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], ghostCounters: { G: 1 }, exits: [exit('e', 'red', 'left', 0, 0), exit('g', 'blue', 'right', 1, 0)] }),
    levelId: id, order, variant: 'a', status: 'draft',
  });
  const flip = (id: string, order: number): LevelRecord => rec(id, order, 'a', 'draft', { exits: [exit('e', 'red', 'left', 0, 0, 1, { flip: true })] });

  it('engeli içeren level\'lar sırayla; level yoksa deney listelenmez', () => {
    const base = [rec('L01', 1), counter('L08', 8), rec('L09', 9), counter('L11', 11)];
    expect(tourLevels(base, 'counterGhost').map((l) => l.levelId)).toEqual(['L08', 'L11']);
    expect(tourLevels(base, 'flipDoor')).toEqual([]);
    expect(tourOptions(base).map((o) => o.tour.obstacle)).toEqual(['counterGhost']);
    const withFlip = [...base, flip('L12', 12), flip('L13', 13)];
    expect(tourOptions(withFlip).map((o) => [o.tour.obstacle, o.levels.map((l) => l.levelId)])).toEqual([
      ['counterGhost', ['L08', 'L11']],
      ['flipDoor', ['L12', 'L13']],
    ]);
  });
});

