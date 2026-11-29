import { describe, expect, it } from 'vitest';
import { checkVersions, layoutFingerprint } from '../../src/levels/pull';
import type { LevelRecord } from '../../src/levels/schema';
import { board, exit } from '../helpers';

function rec(over: Partial<LevelRecord> = {}): LevelRecord {
  const lv = board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'left', 0, 0)] });
  return { ...lv, levelId: 'L01', variant: 'a', version: 1, status: 'live', ...over };
}

describe('levels:pull sürüm kontrolü', () => {
  it('parmak izi yerleşime bağlıdır, brief ve sıraya değil', () => {
    const a = rec();
    const b = rec({ order: 5, brief: { intent: 'x' } });
    expect(layoutFingerprint(a)).toBe(layoutFingerprint(b));
    const c = rec({ timeLimitSec: 99 });
    expect(layoutFingerprint(a)).not.toBe(layoutFingerprint(c));
    // Sayaç yerleşimin parçasıdır: değişince parmak izi değişir.
    const g = board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'left', 0, 0), exit('eg', 'blue', 'right', 1, 0)] });
    const g1 = { ...g, levelId: 'L08', variant: 'a', version: 1, status: 'live' as const };
    const g2 = { ...g1, blocks: g1.blocks.map((b) => (b.id === 'G' ? { ...b, ghostCounter: 2 } : b)) };
    expect(layoutFingerprint(g1)).not.toBe(layoutFingerprint(g2));
    // Flip Door da yerleşimin parçasıdır; alan yokken parmak izi eskisiyle aynı kalır.
    const f = rec({ exits: [exit('e', 'red', 'left', 0, 0, 1, { flip: true })] });
    expect(layoutFingerprint(f)).not.toBe(layoutFingerprint(a));
    expect(layoutFingerprint(a)).not.toContain('flip');
  });

  it('yayındaki level değişmiş ama sürüm artmamışsa hata', () => {
    const prev = [rec()];
    const next = [rec({ timeLimitSec: 99 })];
    const errors = checkVersions(prev, next);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/L01.*a.*version/);
  });

  it('sürüm artmışsa ya da level draft ise sorun yok', () => {
    const prev = [rec()];
    expect(checkVersions(prev, [rec({ timeLimitSec: 99, version: 2 })])).toEqual([]);
    expect(checkVersions([rec({ status: 'draft' })], [rec({ timeLimitSec: 99, status: 'draft' })])).toEqual([]);
    expect(checkVersions(prev, [rec({ timeLimitSec: 99, status: 'draft' })])).toEqual([]);
  });

  it('yerleşim aynıysa sürüm artmasa da sorun yok', () => {
    expect(checkVersions([rec()], [rec({ brief: { notes: 'n' } })])).toEqual([]);
  });

  it('geçmişteki aynı sürüm farklı yerleşimse hata', () => {
    const history = { 'L01-a-v1': layoutFingerprint(rec()) };
    const errors = checkVersions([], [rec({ timeLimitSec: 99 })], history);
    expect(errors[0]).toMatch(/history/);
  });
});
