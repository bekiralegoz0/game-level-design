// Renk paleti: oyun çizimi (canvas) ve analiz tarafındaki tahta SVG'si aynı renkleri kullanır. DOM yok.
import type { Color } from '../core/types';

export const COLORS: Record<Color, string> = {
  red: '#ff5f6d',
  blue: '#4f8dff',
  green: '#3fd08f',
  yellow: '#ffc543',
  purple: '#aa6cff',
};

export const BOARD_COLORS = {
  tray: '#2a2f4a',
  trayEdge: '#3a4066',
  floor: '#1c2038',
  floorInner: '#232848',
  ice: '#cfeeff',
  iceDark: '#7fc4e8',
  wall: '#141729',
  shutter: '#8a93b8',
  /** Kapalı Flip Door (RULES §14). */
  flip: '#3b3f4a',
};
