// Simüle oyuncular. Oyunun içinde bot yoktur; bunlar yalnız ölçüm içindir (CLAUDE.md 8. kural).
// Her ajan saf bir seçim fonksiyonudur: rastgelelik dışarıdan verilen tohumlu üreteçten gelir.
import { exitableCount, type SimEngine, type SimMove } from './engine';
import { pick, type Rng } from './rng';

export interface LastMove {
  block: number;
  /** Hamleden önceki konum. */
  from: number;
}

export interface Agent {
  name: string;
  label: string;
  choose(engine: SimEngine, moves: SimMove[], rng: Rng, last: LastMove | null): SimMove;
}

const exitsOf = (moves: SimMove[]): SimMove[] => moves.filter((m) => m.exit);
const repositionsOf = (moves: SimMove[]): SimMove[] => moves.filter((m) => !m.exit);

/** Son hamlenin tam tersi (aynı bloğu geldiği yere geri götürmek) dışındakiler; başka seçenek yoksa hepsi. */
function notUndo(moves: SimMove[], last: LastMove | null): SimMove[] {
  if (!last) return moves;
  const rest = moves.filter((m) => !(m.block === last.block && m.to === last.from));
  return rest.length > 0 ? rest : moves;
}

function evalAfter(engine: SimEngine, m: SimMove): number {
  engine.push(m);
  const v = engine.exitedCount() * 100 + exitableCount(engine.moves());
  engine.pop();
  return v;
}

/** Çıkış varsa rastgele birini alır; yoksa geri dönüş dışında rastgele yer değiştirir. */
export const greedyExit: Agent = {
  name: 'greedyExit',
  label: 'açgözlü',
  choose(_engine, moves, rng, last) {
    const exits = exitsOf(moves);
    if (exits.length > 0) return pick(rng, exits);
    return pick(rng, notUndo(repositionsOf(moves), last));
  },
};

/** Tüm hamleler arasından düzgün rastgele. */
export const randomValid: Agent = {
  name: 'randomValid',
  label: 'rastgele',
  choose(_engine, moves, rng) {
    return pick(rng, moves);
  },
};

/**
 * k adım ileri bakış: çıkış varsa çıkışlar arasından sonrasında en çok seçenek bırakanı; yoksa k katmanlı
 * arama ile (çıkmış sayısı × 100 + çıkabilen) en iyi olan. Eşitlikte rastgele.
 */
export function lookahead(depth: number): Agent {
  const search = (engine: SimEngine, moves: SimMove[], d: number): number => {
    let best = -Infinity;
    for (const m of moves) {
      engine.push(m);
      const next = engine.moves();
      let v = engine.exitedCount() * 100 + exitableCount(next);
      if (d > 1 && next.length > 0 && engine.exitedCount() < engine.blockCount) v = Math.max(v, search(engine, next, d - 1));
      engine.pop();
      if (v > best) best = v;
    }
    return best;
  };
  return {
    name: `lookahead${depth}`,
    label: `ileri bakış ${depth}`,
    choose(engine, moves, rng, last) {
      const exits = exitsOf(moves);
      const candidates = exits.length > 0 ? exits : notUndo(repositionsOf(moves), last);
      let best = -Infinity;
      let bestMoves: SimMove[] = [];
      for (const m of candidates) {
        engine.push(m);
        const next = engine.moves();
        let v = engine.exitedCount() * 100 + exitableCount(next);
        if (exits.length === 0 && depth > 1 && next.length > 0) v = Math.max(v, search(engine, next, depth - 1));
        engine.pop();
        if (v > best) {
          best = v;
          bestMoves = [m];
        } else if (v === best) bestMoves.push(m);
      }
      return pick(rng, bestMoves);
    },
  };
}

/** Önce çıkış; yoksa çıkabilen sayısını düşürmeyen (tercihen artıran) yer değiştirme. */
export const cautious: Agent = {
  name: 'cautious',
  label: 'temkinli',
  choose(engine, moves, rng, last) {
    const exits = exitsOf(moves);
    if (exits.length > 0) return pick(rng, exits);
    const now = exitableCount(moves);
    const options = notUndo(repositionsOf(moves), last);
    let bestGain = -Infinity;
    let best: SimMove[] = [];
    for (const m of options) {
      const gain = evalAfter(engine, m) % 100 - now;
      if (gain > bestGain) {
        bestGain = gain;
        best = [m];
      } else if (gain === bestGain) best.push(m);
    }
    return pick(rng, best.length > 0 ? best : options);
  },
};

/**
 * Dalgın oyuncu: epsilon olasılıkla rastgele bir hamle, yoksa açgözlü. Kusursuz ajanlar her çıkışı anında
 * gördüğü için çoğu level'ı %100 geçer; bu ajan gerçek oyuncunun gözden kaçırmasını ve boşa hamlesini taklit eder.
 */
export function noisyGreedy(epsilon: number): Agent {
  return {
    name: `noisy${Math.round(epsilon * 100)}`,
    label: `dalgın ${Math.round(epsilon * 100)}%`,
    choose(engine, moves, rng, last) {
      if (rng() < epsilon) return pick(rng, moves);
      return greedyExit.choose(engine, moves, rng, last);
    },
  };
}

export const AGENTS: Agent[] = [greedyExit, noisyGreedy(0.25), randomValid, lookahead(2), cautious];
