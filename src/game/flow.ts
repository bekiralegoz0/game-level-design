// Akış kuralları: level sırası, varyant ataması, geç hakkı, engel tanıtımları. Saf, DOM yok.
import type { LevelRecord } from '../levels/schema';

export const SKIP_AFTER_FAILS = 5;

/** FNV-1a 32 bit. Oyuncu kimliğinden deterministik sayı. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function assignVariant(playerId: string, variants: string[]): string {
  const sorted = [...variants].sort();
  return sorted[hashString(playerId) % sorted.length]!;
}

/** Sıraya göre tek level listesi: yayında level varsa yalnızca onlar; her sıra için oyuncuya atanan varyant. */
export function selectLevels(levels: LevelRecord[], playerId: string): LevelRecord[] {
  const live = levels.filter((l) => l.status === 'live');
  const pool = live.length > 0 ? live : levels;
  const byOrder = new Map<number, LevelRecord[]>();
  for (const l of pool) {
    const list = byOrder.get(l.order) ?? [];
    list.push(l);
    byOrder.set(l.order, list);
  }
  return [...byOrder.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, group]) => {
      const variant = assignVariant(playerId, group.map((g) => g.variant));
      return group.find((g) => g.variant === variant)!;
    });
}

export function canSkip(failedAttempts: number): boolean {
  return failedAttempts >= SKIP_AFTER_FAILS;
}

export type Obstacle = 'iceDoor' | 'ghost' | 'shutter' | 'counterGhost' | 'flipDoor';

export function levelObstacles(level: LevelRecord): Obstacle[] {
  const out: Obstacle[] = [];
  if (level.exits.some((e) => e.iceCount !== undefined)) out.push('iceDoor');
  if (level.blocks.some((b) => b.ghost)) out.push('ghost');
  if (level.blocks.some((b) => b.ghost && b.ghostCounter !== undefined)) out.push('counterGhost');
  if ((level.shutters ?? []).length > 0) out.push('shutter');
  if (level.exits.some((e) => e.flip === true)) out.push('flipDoor');
  return out;
}

/** Her engelin sıralı listede ilk göründüğü level kimliği. */
export function firstObstacleLevels(ordered: LevelRecord[]): Partial<Record<Obstacle, string>> {
  const out: Partial<Record<Obstacle, string>> = {};
  for (const level of ordered) {
    for (const o of levelObstacles(level)) if (!out[o]) out[o] = level.levelId;
  }
  return out;
}

export type Resolution = 'win' | 'skip';

/**
 * Sıralı listede oyuncunun açacağı level'ın konumu: çözülmemiş (kazanılmamış ya da geçilmemiş) ilk level.
 * pendingIndex: eski kayıtlardan gelen sıra; o konuma kadarki level'lar çözülmüş sayılır.
 */
export function nextLevelIndex(levels: LevelRecord[], resolved: Record<string, Resolution>, pendingIndex = 0): number {
  for (let i = 0; i < levels.length; i++) {
    if (i < pendingIndex) continue;
    if (!resolved[levels[i]!.levelId]) return i;
  }
  return levels.length;
}

/** Deney turu: tek linkten (`?deney=1`) seçilen engelin level'ları, sırayla; ilerleme kendi deposunda. */
export interface Tour {
  obstacle: Obstacle;
  title: string;
  storageKey: string;
}

export const TOURS: readonly Tour[] = [
  { obstacle: 'counterGhost', title: 'Sayaçlı Ghost deneyi', storageKey: 'gb.progress.deney-counterGhost.v1' },
  { obstacle: 'flipDoor', title: 'Flip Door deneyi', storageKey: 'gb.progress.deney-flipDoor.v1' },
];

/** Seçilmiş (sıralı, tek varyantlı) listede o engeli içeren level'lar; sıra korunur. */
export function tourLevels(levels: LevelRecord[], obstacle: Obstacle): LevelRecord[] {
  return levels.filter((l) => levelObstacles(l).includes(obstacle));
}

/** Seçici ekrandaki deneyler: level'ı olmayan deney listelenmez (ör. Flip Door Sheet'e girmeden). */
export function tourOptions(levels: LevelRecord[]): { tour: Tour; levels: LevelRecord[] }[] {
  return TOURS.map((tour) => ({ tour, levels: tourLevels(levels, tour.obstacle) })).filter((x) => x.levels.length > 0);
}

