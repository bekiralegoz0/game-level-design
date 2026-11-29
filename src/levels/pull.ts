// levels:pull için saf yardımcılar: yerleşim parmak izi ve sürüm kontrolü.
import type { LevelRecord } from './schema';

const sortCells = <T extends { x: number; y: number }>(cells: T[]): T[] => [...cells].sort((a, b) => a.y - b.y || a.x - b.x);

/** Yalnızca oynanışı etkileyen alanlardan üretilen anahtar. */
export function layoutFingerprint(level: LevelRecord): string {
  const layout = {
    width: level.width,
    height: level.height,
    walls: sortCells(level.walls),
    blocks: [...level.blocks]
      .map((b) => ({ id: b.id, color: b.color, ghost: b.ghost ?? false, ghostCounter: b.ghostCounter ?? 0, cells: sortCells(b.cells) }))
      .sort((a, b) => a.id.localeCompare(b.id)),
    exits: [...level.exits]
      .map((e) => ({ color: e.color, side: e.side, x: e.x, y: e.y, length: e.length, iceCount: e.iceCount ?? 0, ...(e.flip ? { flip: true } : {}) }))
      .sort((a, b) => a.y - b.y || a.x - b.x || a.side.localeCompare(b.side)),
    shutters: [...(level.shutters ?? [])].sort((a, b) => a.id.localeCompare(b.id)),
    timeLimitSec: level.timeLimitSec,
  };
  return JSON.stringify(layout);
}

export const historyKey = (level: LevelRecord): string => `${level.levelId}-${level.variant}-v${level.version}`;

/**
 * Yayındaki (live) bir level'ın yerleşimi değişmiş ama version artmamışsa hata döner.
 * history: daha önce yayınlanmış sürümlerin parmak izleri (anahtar: historyKey).
 */
export function checkVersions(previous: LevelRecord[], next: LevelRecord[], history: Record<string, string> = {}): string[] {
  const errors: string[] = [];
  const prevMap = new Map(previous.filter((l) => l.status === 'live').map((l) => [`${l.levelId}/${l.variant}`, l]));
  for (const level of next) {
    if (level.status !== 'live') continue;
    const fp = layoutFingerprint(level);
    const prev = prevMap.get(`${level.levelId}/${level.variant}`);
    if (prev && layoutFingerprint(prev) !== fp && level.version <= prev.version) {
      errors.push(
        `${level.levelId} ${level.variant}: yayındaki yerleşim değişmiş ama version ${prev.version}'den artmamış. Sheet'te version değerini artırın.`,
      );
      continue;
    }
    const past = history[historyKey(level)];
    if (past !== undefined && past !== fp) {
      errors.push(
        `${level.levelId} ${level.variant}: version ${level.version} daha önce farklı bir yerleşimle yayınlanmış (levels/history). Version değerini artırın.`,
      );
    }
  }
  return errors;
}
