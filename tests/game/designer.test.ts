import { describe, expect, it } from 'vitest';
import { liveSummary, warningHtml } from '../../src/game/designer';
import { Session } from '../../src/game/session';
import type { LevelRecord } from '../../src/levels/schema';
import { board, exit } from '../helpers';

const level: LevelRecord = {
  ...board(['A.B', '...'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)], timeLimitSec: 10 }),
  levelId: 'L01', order: 1, variant: 'a', version: 1, status: 'draft',
};

describe('tasarımcı modu canlı ölçüm', () => {
  it('deneme sonu özeti hamle, boşa hamle, ilk çıkış ve en uzun beklemeyi yazar', () => {
    const s = new Session(level);
    s.pointerDown(1, 0.5, 0.5, 0);
    s.pointerMove(1, 0.5, 1.5, 400);
    s.pointerUp(1, 500);
    s.pointerDown(1, 0.5, 1.5, 600);
    s.pointerUp(1, 700);
    s.pointerDown(1, 2.5, 0.5, 2000);
    s.pointerMove(1, 3.6, 0.5, 2400);
    const text = liveSummary(level, s, 'restart', 2);
    expect(text).toContain('Yarıda bırakıldı: 2 hamle (1 yer değiştirme, 1 çıkış), en kısanın 1.00 katı');
    expect(text).toContain('boşa hamle 67% (1 yerinde, 1 uzaklaşma, 0 geri)');
    expect(text).toContain('ilk çıkış 2.4 s');
    expect(text).toContain('en uzun bekleme 1.7 s (A@0,1)');
    const lost = liveSummary(level, s, 'lost', null);
    expect(lost).toContain('Süre bitti');
    expect(lost).not.toContain('katı');
    expect(lost).toContain('en uzun bekleme 7.6 s (B@3,0 (son))');
  });

  it('uyarı satırı kaçışlanır', () => {
    expect(warningHtml({ code: 'x.y', severity: 'warn', message: 'a < b' })).toBe('<div class="warn-warn"><span>uyarı</span> <code>x.y</code> a &lt; b</div>');
  });
});
