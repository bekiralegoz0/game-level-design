import { describe, expect, it } from 'vitest';
import { changedFiles } from '../../tools/git-status';

describe('changedFiles', () => {
  it('baştaki boşluklu satırlarda yolu bozmaz', () => {
    expect(changedFiles(' M levels/cards.md\n M levels/report.md\n')).toEqual(['levels/cards.md', 'levels/report.md']);
  });
  it('yeni, silinmiş ve yeniden adlandırılmış dosyalar', () => {
    expect(changedFiles('?? tools/x.ts\nD  src/a.ts\nR  a.md -> b.md\n')).toEqual(['tools/x.ts', 'src/a.ts', 'b.md']);
  });
  it('boş çıktı', () => {
    expect(changedFiles('')).toEqual([]);
  });
});
