// Level ve oyun durumu tipleri. Saf veri, DOM yok.

export type Color = 'red' | 'blue' | 'green' | 'yellow' | 'purple';

export type Side = 'top' | 'bottom' | 'left' | 'right';

export interface Cell {
  x: number;
  y: number;
}

export interface BlockDef {
  id: string;
  color: Color;
  /** Tahtadaki mutlak hücreler. */
  cells: Cell[];
  ghost?: boolean;
  /** Sayaçlı Ghost (RULES §13): bu kadar çıkıştan sonra katılaşır. Yalnız ghost blokta, en az 1. */
  ghostCounter?: number;
}

export interface ExitDef {
  id: string;
  color: Color;
  side: Side;
  /** Çıkışın bağlı olduğu ilk zemin hücresi. top/bottom için x boyunca, left/right için y boyunca uzar. */
  x: number;
  y: number;
  length: number;
  /** Ice Door: açılması için gereken toplam çıkış sayısı. */
  iceCount?: number;
  /** Flip Door (RULES §14): kapalı başlar, her çıkışta açılır ya da kapanır. iceCount ile birlikte olamaz. */
  flip?: true;
}

export interface ShutterDef {
  id: string;
  /** Dikdörtgen bölge: sol üst köşe ve boyut. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Kalkması için gereken toplam çıkış sayısı. */
  count: number;
}

export interface LevelDef {
  levelId: string;
  order: number;
  variant: string;
  version: number;
  status: 'draft' | 'live';
  width: number;
  height: number;
  walls: Cell[];
  blocks: BlockDef[];
  exits: ExitDef[];
  shutters?: ShutterDef[];
  timeLimitSec: number;
}

export interface BlockState {
  id: string;
  color: Color;
  ghost: boolean;
  ghostCounter?: number;
  /** Bloğun sol üst köşesine göre hücreler (min x ve min y sıfır). */
  shape: Cell[];
  x: number;
  y: number;
  exited: boolean;
}

export type GameStatus = 'playing' | 'won';

export interface GameState {
  level: LevelDef;
  blocks: BlockState[];
  exitedCount: number;
  moves: number;
  /** Ghost'un öbür tarafında biten hamle sayısı. */
  ghostPasses: number;
  status: GameStatus;
}
