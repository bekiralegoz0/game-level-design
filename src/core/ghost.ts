// Sayaçlı Ghost (RULES §13): sayaç her çıkışta bir azalır, sıfırda ghost katılaşır. Katılık exitedCount'un
// fonksiyonudur; Ice Door ve Shutter gibi ayrı durum tutulmaz.
import type { BlockState, GameState, LevelDef } from './types';

/** Sayaçlı ghost ve sayaç dolmuşsa katı: içinden geçilmez. Sayaçsız ghost hiç katılaşmaz. */
export function isGhostSolid(state: GameState, block: BlockState): boolean {
  return block.ghost && block.ghostCounter !== undefined && state.exitedCount >= block.ghostCounter;
}

/** Üstünde gösterilecek kalan sayı; sayaçsız ghost için null. */
export function ghostRemaining(state: GameState, block: BlockState): number | null {
  if (!block.ghost || block.ghostCounter === undefined) return null;
  return Math.max(0, block.ghostCounter - state.exitedCount);
}

/** Level'da kilitleyebilen öğe var mı: sayaçlı ghost ya da Flip Door (ileride tek yönlü Arrow). */
export function hasLockingElements(level: LevelDef): boolean {
  return level.blocks.some((b) => b.ghost === true && b.ghostCounter !== undefined) || level.exits.some((e) => e.flip === true);
}
