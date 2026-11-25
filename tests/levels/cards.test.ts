import { describe, expect, it } from 'vitest';
import { buildCards, cardsHaveBlocking, curvePoints, isCardLevel, renderCardsMarkdown, renderCurveSvg } from '../../src/levels/cards';
import { parseDifficulty, type DifficultyFile } from '../../src/levels/difficulty';
import type { LevelRecord } from '../../src/levels/schema';
import { board, exit } from '../helpers';

const base = board(['A..', 'CB.'], { A: 'red', B: 'blue', C: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 1)], timeLimitSec: 30 });
const rec = (over: Partial<LevelRecord>): LevelRecord => ({ ...base, levelId: 'L01', order: 1, variant: 'a', version: 2, status: 'live', brief: { section: 'normal', targetMedianAttempts: 2, targetFirstTryPass: 0.6, intent: 'Deneme.' }, ...over });

const levels: LevelRecord[] = [
  rec({}),
  rec({ levelId: 'L02', order: 2, brief: { section: 'hard', targetMedianAttempts: 3, intent: 'Zor.' } }),
  rec({ levelId: 'L75', order: 75, brief: { section: 'reference', intent: 'Referans.' } }),
  rec({ levelId: 'L03', order: 3, brief: { section: 'reference' } }),
];

const difficulty: DifficultyFile = {
  generatedAt: 't',
  weightsSource: 'default',
  levels: [
    {
      levelId: 'L01', variant: 'a', version: 1, order: 1, status: 'live', index: 2.4, flags: [], contributions: null, features: null, brief: null, real: null,
      metrics: { blocks: 3, exits: 2, ghosts: 0, iceDoors: 0, shutters: 0, timeLimitSec: 30, openers: 2, solvable: true, ghostRequired: false, optimalMoves: 4, repositions: 1, lowerBound: 4, decisionSteps: 1, forcedShare: 0.5, minGhostPasses: 0, orderFreedom: 0.6, exitOrdersTotal: 4, deadEnds: 0, gates: 0, gateDebt: 0, gatesUnreachable: 0, estimatedOptimalSec: 6, timeBudgetRatio: 5, simPass: { noisy25: 0.9, randomValid: 0.4 } },
      gates: { gates: [] },
    },
  ],
};

describe('kartlar', () => {
  it('referans ve sıra 16 üstü dışarıda; sıraya göre dizilir', () => {
    expect(isCardLevel(levels[2]!)).toBe(false);
    expect(isCardLevel(levels[3]!)).toBe(false);
    const cards = buildCards({ levels, difficulty, real: null, heat: null });
    expect(cards.map((c) => c.level.levelId)).toEqual(['L01', 'L02']);
  });

  it('eski rapor sürümü işaretlenir, çözücü verisi yoksa not düşer', () => {
    const cards = buildCards({ levels, difficulty, real: null, heat: null });
    expect(cards[0]!.stale).toBe(true);
    expect(cards[1]!.difficulty).toBeNull();
    const md = renderCardsMarkdown(cards, { generatedAt: 'now', curveFile: 'cards/zorluk-egrisi.svg' });
    expect(md).toContain('| 1 | L01 a v2 | Normal | 2.4 (eski) | 2 | – | 4 (+1) | 2 |');
    expect(md).toContain('> Eski veri: rapor v1, level v2.');
    expect(md).toContain('Çözücü verisi yok: `npm run levels:difficulty` çalıştır.');
    expect(md).toContain('![L01 a](cards/L01-a-v2.svg)');
    expect(md).toContain('![Zorluk eğrisi](cards/zorluk-egrisi.svg)');
    expect(md).toContain('## 2. L02 a v2 — Hard (live)');
  });

  it('gerçek veri ve ısı: kart satırı, katman etiketi ve ısı SVG', () => {
    const real = new Map([['L01/a/2', { levelId: 'L01', variant: 'a', version: 2, players: 12, attempts: 20, medianAttempts: 1, firstTryPass: 0.7, winDurationMedianMs: 20000, winMovesMedian: 4, smallSample: false }]]);
    const heat = new Map([['L01|2|a', { A: 1.5, B: 0.5 }]]);
    const cards = buildCards({ levels, difficulty, real, heat });
    const c = cards[0]!;
    expect(c.real!.players).toBe(12);
    expect(c.heatSvg).toContain('class="heat"');
    const md = renderCardsMarkdown(cards, { generatedAt: 'now' });
    expect(md).toContain('12 oyuncu, 20 deneme (ön sonuç). Medyan deneme 1, ilk denemede geçme 70%.');
    expect(md).toContain('![L01 a dokunuş ısısı](cards/L01-a-v2-isi.svg)');
    // Gerçek veriden hamle başına 5 s: 30 / (4 × 5) = 1,5× → normal bandı (1,8–4) dışında
    expect(c.warnings.some((w) => w.code === 'time.budget' && w.message.includes('1.5×'))).toBe(true);
  });

  it('engelleyici uyarı ve zorluk eğrisi', () => {
    const blocked: DifficultyFile = { ...difficulty, levels: [{ ...difficulty.levels[0]!, gates: { gates: [{ id: 'e9', kind: 'ice', count: 2, color: 'red', regionSupply: [], debt: 2, reachable: false, blocksBehind: ['A'], mustExitBefore: [] }] } }] };
    const cards = buildCards({ levels, difficulty: blocked, real: null, heat: null });
    expect(cardsHaveBlocking(cards)).toBe(true);
    expect(renderCardsMarkdown(cards, { generatedAt: 'now' })).toContain('HATA `door.unreachable`');
    const pts = curvePoints(cards);
    expect(pts[0]).toMatchObject({ order: 1, label: 'L01', section: 'normal', index: 2.4, target: 2, real: null });
    const svg = renderCurveSvg(cards);
    expect(svg).toContain('<svg');
    expect(svg).toContain('hedef medyan deneme');
    expect(svg).toContain('>L02<');
  });

  it('difficulty.json okuyucusu bozuk metinde null', () => {
    expect(parseDifficulty('{')).toBeNull();
    expect(parseDifficulty('{"levels": 1}')).toBeNull();
    expect(parseDifficulty(JSON.stringify(difficulty))!.levels).toHaveLength(1);
  });
});
