// Motor ile core'u karşılaştırmak için ortak yardımcılar.
import { blockMoves } from '../../src/core/moves';
import type { GameState } from '../../src/core/types';
import { EXITED, type CompiledLevel, type MoveList } from '../../src/engine';

/** Core hamle kümesi: "id>x,y" yer değiştirme, "id x exitId@x,y" çıkış. */
export function coreMoveSet(state: GameState): string[] {
  const out: string[] = [];
  for (const b of state.blocks) {
    if (b.exited) continue;
    const m = blockMoves(state, b.id);
    for (const p of m.positions) out.push(`${b.id}>${p.x},${p.y}`);
    for (const e of m.exits) out.push(`${b.id}x${e.exit.id}@${e.from.x},${e.from.y}`);
  }
  return out.sort();
}

export function fastMoveSet(cl: CompiledLevel, moves: MoveList): string[] {
  const out: string[] = [];
  const xy = (p: number): string => `${p % cl.width},${(p - (p % cl.width)) / cl.width}`;
  for (let i = 0; i < moves.count; i++) {
    const id = cl.blockIds[moves.block[i]!]!;
    if (moves.to[i] === EXITED) out.push(`${id}x${cl.exits[moves.exit[i]!]!.id}@${xy(moves.from[i]!)}`);
    else out.push(`${id}>${xy(moves.to[i]!)}`);
  }
  return out.sort();
}
