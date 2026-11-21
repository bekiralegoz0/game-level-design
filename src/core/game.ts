import type { GameState } from './types';

/** Süre bittiğinde sonuç. Çıkışı başlamış blok motor tarafından çıkmış sayıldığı için burada bakılmaz. */
export function resolveTimeUp(state: GameState): 'won' | 'lost' {
  return state.status === 'won' ? 'won' : 'lost';
}
