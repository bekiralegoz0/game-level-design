// Zaman modeli: simüle oyuncunun bir hamleye harcadığı süre. Sabitler ilk tahmindir; gerçek verinin
// tempo eğrileriyle yeniden ayarlanır (docs/karar-gunlugu.md).
export interface TimeModel {
  /** Çıkış sürüklemesi (s). */
  exitSec: number;
  /** Yer değiştirme sürüklemesi (s). */
  repositionSec: number;
  /** Hareket edebilen blok başına düşünme süresi (s). */
  thinkPerBlockSec: number;
  /** Düşünmede sayılan en fazla blok. */
  thinkMaxBlocks: number;
  /** Yer değiştirme kararına ek düşünme (s). */
  repositionExtraSec: number;
}

export const DEFAULT_TIME_MODEL: TimeModel = {
  exitSec: 0.9,
  repositionSec: 1.2,
  thinkPerBlockSec: 0.25,
  thinkMaxBlocks: 12,
  repositionExtraSec: 0.3,
};

/**
 * Bir hamlenin süresi. Süre ilk dokunuşla başlar (RULES §6): ilk hamlenin düşünme payı sayılmaz,
 * yalnız sürükleme süresi sayılır.
 */
export function moveSeconds(model: TimeModel, exit: boolean, movableBlocks: number, first: boolean): number {
  const base = exit ? model.exitSec : model.repositionSec;
  if (first) return base;
  const think = model.thinkPerBlockSec * Math.min(movableBlocks, model.thinkMaxBlocks) + (exit ? 0 : model.repositionExtraSec);
  return base + think;
}
