// Level kaynakları: derlemeye gömülü levels.json, yoksa 1. aşama fixture'ı; Sheet adresi.
import type { LevelDef } from '../core/types';
import type { LevelRecord } from '../levels/schema';
import fixture from '../../tests/fixtures/phase1-ice-door.json';

const bundled = import.meta.glob('../../levels/levels.json', { eager: true, import: 'default' }) as Record<string, LevelRecord[]>;
const source = import.meta.glob('../../levels/source.json', { eager: true, import: 'default' }) as Record<string, { url?: string }>;
const difficulty = import.meta.glob('../../levels/difficulty.json', { eager: true, import: 'default' }) as Record<string, DifficultyJson>;

/** levels/difficulty.json'un tasarımcı modunda kullanılan kısmı. */
export interface DifficultyJson {
  generatedAt: string;
  weightsSource: string;
  levels: {
    levelId: string;
    variant: string;
    version: number;
    index: number | null;
    flags: string[];
    contributions: Record<string, number> | null;
    metrics: { optimalMoves: number | null; repositions: number | null; decisionSteps: number; simPass: Record<string, number> } | null;
  }[];
}

export function bundledDifficulty(): DifficultyJson | null {
  return Object.values(difficulty)[0] ?? null;
}

export function bundledLevels(): LevelRecord[] {
  const list = Object.values(bundled)[0];
  if (list && list.length > 0) return list;
  return [fixture as LevelDef];
}

export function sheetUrl(): string | null {
  const url = Object.values(source)[0]?.url ?? null;
  if (!url || url.includes('BURAYA')) return null;
  return url;
}
